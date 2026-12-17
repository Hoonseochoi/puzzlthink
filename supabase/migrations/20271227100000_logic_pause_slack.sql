-- 로직 퍼즐 맵 뺏기: a clear the page timed well inside the holder's record came back as a time-out (켄켄 report, 12/14).
--
-- A player left the board twice on a phone. Neither pause nor resume reached the server (the phone dropped the requests
-- while the page was in the background), so the server never had the run paused. Back on the board, the page's next
-- heartbeat (logic_beat) arrived, and logic_contact counted a heartbeat's whole span since the last call as board time:
-- the time away became board time, the run was timed at the wall clock since the start, and the clear failed the
-- holder's time with no flag ("시간 안에 풀지 못했어요") although the page's clock showed it far inside.
--
-- 1. A heartbeat is settled like every other call from the board (20271219800000's rule for a silence): board time is what
--    the page says it played since its last call, plus the slack for the trip, never more than the real time. Between
--    two heartbeats that is the whole span, as before; only a long gap with no call (a pause that never arrived) is now
--    settled with the page's clock. That is the trust the other calls already had; a page that sends no heartbeats at
--    all was settled this way already. The time away is kept in `pauses` like any other pause (logic_rush reads it).
-- 2. The slack added at each settled call is kept (logic_runs.slack_ms: board time counted beyond the page's claim) and
--    logic_finish lowers its bound by it: took = greatest(least(srv, clock), srv - clock_lag - slack_ms). Before, the
--    slack of every pause that landed late added up while logic_finish allowed for it only once per run.
-- A page without a clock (p_clock null) is settled and judged as before.
--
-- logic_contact is re-created from its live definition (12/17) with only these changes; logic_finish is patched in place
-- from its live definition (its took line only), and stops if that line has changed.
-- Rollback: re-apply logic_contact from 20271219800000 and replace "srv_took - clock_lag - coalesce(r.slack_ms, 0)" with
-- "srv_took - clock_lag" in logic_finish; the column can stay.

begin;

alter table public.logic_runs add column if not exists slack_ms integer not null default 0;

create or replace function public.logic_contact(p_run uuid, p_clock integer, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.logic_runs; slack constant integer := 3000; real_ms integer; claimed integer; board integer; away integer; at_c integer; extra integer := 0;
begin
  select * into r from public.logic_runs where id = p_run;
  if r.seen_at is null then
    -- No call settled yet: from the start (no pause so far), from an open pause, or (a run paused before this file)
    -- from now on.
    if r.paused_at is not null then r.seen_at := r.paused_at; r.seen_c := public.logic_active_ms(r);
    elsif r.paused_ms = 0 then r.seen_at := r.started_at; r.seen_c := 0;
    else
      update public.logic_runs set seen_at = now(), seen_c = coalesce(p_clock, public.logic_active_ms(r)),
             paused_at = case when p_kind = 'pause' then coalesce(paused_at, now()) else null end,
             paused_ms = paused_ms + case when p_kind <> 'pause' and paused_at is not null then greatest(0, (extract(epoch from now() - paused_at) * 1000)::int) else 0 end
       where id = r.id;
      return;
    end if;
  end if;
  real_ms := greatest(0, (extract(epoch from now() - r.seen_at) * 1000)::int);
  claimed := case when p_clock is null or r.seen_c is null then null else greatest(0, p_clock - r.seen_c) end;
  if r.paused_at is not null then
    -- Paused on the server since seen_at: board time is what the page played since (an older page: none).
    board := least(real_ms, coalesce(claimed, 0));
    at_c := r.seen_c;
  else
    -- A heartbeat too (20271227100000): a gap with no call is settled with the page's clock, whatever call ends it.
    board := case when claimed is null then real_ms else least(real_ms, claimed + slack) end;
    at_c := coalesce(p_clock, r.seen_c);
    -- Board time counted beyond what the page claimed (20271227100000): logic_finish allows for it.
    if claimed is not null then extra := greatest(0, board - claimed); end if;
  end if;
  away := real_ms - board;
  update public.logic_runs
     set paused_ms = paused_ms + away,
         pauses = case when away >= 1000 and jsonb_array_length(pauses) < 500 then pauses || jsonb_build_array(jsonb_build_array(coalesce(at_c, 0), away)) else pauses end,
         paused_at = case when p_kind = 'pause' then now() end,
         seen_at = now(), seen_c = coalesce(p_clock, r.seen_c + board),
         slack_ms = slack_ms + extra
   where id = r.id;
end; $$;
revoke execute on function public.logic_contact(uuid, integer, text) from public, anon, authenticated;

do $$
declare def text;
  old_line constant text := 'greatest(least(srv_took, v_clock), srv_took - clock_lag) end;';
  new_line constant text := 'greatest(least(srv_took, v_clock), srv_took - clock_lag - coalesce(r.slack_ms, 0)) end;';
begin
  def := pg_get_functiondef('public.logic_finish(uuid, jsonb, jsonb, jsonb, jsonb, integer)'::regprocedure);
  if position(new_line in def) = 0 then
    if position(old_line in def) = 0 then raise exception 'logic_pause_slack: logic_finish has changed (took line not found)'; end if;
    -- The run's slack is read after logic_contact settled the finish (logic_finish re-reads the row before this line).
    if position('perform public.logic_contact(r.id, v_clock, ''finish'');
  select * into r from public.logic_runs where id = p_run;' in def) = 0 then raise exception 'logic_pause_slack: logic_finish no longer re-reads the run after logic_contact'; end if;
    execute replace(def, old_line, new_line);
  end if;
  -- Self-check.
  if position(new_line in pg_get_functiondef('public.logic_finish(uuid, jsonb, jsonb, jsonb, jsonb, integer)'::regprocedure)) = 0 then raise exception 'logic_pause_slack: logic_finish'; end if;
  if position('slack_ms = slack_ms + extra' in pg_get_functiondef('public.logic_contact(uuid, integer, text)'::regprocedure)) = 0
     or position('or p_kind = ''beat'' then real_ms' in pg_get_functiondef('public.logic_contact(uuid, integer, text)'::regprocedure)) > 0 then raise exception 'logic_pause_slack: logic_contact'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
