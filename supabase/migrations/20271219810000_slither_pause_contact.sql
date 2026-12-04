-- 슬리더링크 새로운 맵 / 맵 뺏기: the server's time no longer counts time away whose pause never reached it (12/04).
--
-- Leaving the board pauses the run (20271215000000_slither_pause_resume), but the pause request does not always arrive:
-- a phone freezes the page when the screen goes off or the app goes to the background, and the request goes out late
-- or never. The server then counted the time away as board time: the record came out far longer than the time on the
-- board (one clear: 2,626 s of moves, 8,603 s recorded), and the gap before the finish got the clear flagged (end_gap).
--
-- As for the logic challenges (20271219800000_logic_pause_clock, logic_contact): every call from the board (pause,
-- resume, finish, and a heartbeat every 20 s while the board is on screen: slither_beat) carries the page's own board
-- clock (`p_clock`, ms), and slither_contact settles the time since the last call:
--   - a heartbeat counts all of it as board time;
--   - a pause, resume or finish after a silence counts as board time only what the page says it spent on the board since
--     its last call, plus 3 s, never more than the silence itself; the rest is time away (paused_ms, kept in `pauses`);
--   - while the server has the run paused, a call ends the pause: board time since the pause is what the page says it
--     played since, never more than the time since the pause.
-- The time can only drop for a span in which the server heard nothing from the page. Calls without `p_clock` (older
-- pages) are settled the old way. The finish goes through the slither-finish edge function (slither_contact_as).
-- 대항전 runs are left as they are: there a leave keeps the clock running and voids the run (rw_away).

alter table public.slither_runs
  add column if not exists pauses jsonb not null default '[]'::jsonb, -- [board ms at the pause, time away ms]
  add column if not exists seen_at timestamptz,
  add column if not exists seen_c integer;

/** Settles a run's time up to now with a call from its board. `p_kind`: 'beat', 'pause', 'resume' or 'finish'. The caller holds the row lock. */
create or replace function public.slither_contact(p_run uuid, p_clock integer, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.slither_runs; slack constant integer := 3000; real_ms integer; claimed integer; board integer; away integer; at_c integer;
begin
  select * into r from public.slither_runs where id = p_run;
  if r.kind = 'region' then return; end if;
  if r.seen_at is null then
    if r.paused_at is not null then r.seen_at := r.paused_at; r.seen_c := public.slither_active_ms(r);
    elsif r.paused_ms = 0 then r.seen_at := r.started_at; r.seen_c := 0;
    else
      update public.slither_runs set seen_at = now(), seen_c = coalesce(p_clock, public.slither_active_ms(r)),
             paused_at = case when p_kind = 'pause' then coalesce(paused_at, now()) else null end,
             paused_ms = paused_ms + case when p_kind <> 'pause' and paused_at is not null then greatest(0, (extract(epoch from now() - paused_at) * 1000)::int) else 0 end
       where id = r.id;
      return;
    end if;
  end if;
  real_ms := greatest(0, (extract(epoch from now() - r.seen_at) * 1000)::int);
  claimed := case when p_clock is null or r.seen_c is null then null else greatest(0, p_clock - r.seen_c) end;
  if r.paused_at is not null then
    board := least(real_ms, coalesce(claimed, 0));
    at_c := r.seen_c;
  else
    board := case when claimed is null or p_kind = 'beat' then real_ms else least(real_ms, claimed + slack) end;
    at_c := coalesce(p_clock, r.seen_c);
  end if;
  away := real_ms - board;
  update public.slither_runs
     set paused_ms = paused_ms + away,
         pauses = case when away >= 1000 and jsonb_array_length(pauses) < 500 then pauses || jsonb_build_array(jsonb_build_array(coalesce(at_c, 0), away)) else pauses end,
         paused_at = case when p_kind = 'pause' then now() end,
         seen_at = now(), seen_c = coalesce(p_clock, r.seen_c + board)
   where id = r.id;
end; $$;

drop function if exists public.slither_pause(uuid, jsonb);
/** Pause my run: the clock stops and `p_steps` (the moves so far) are kept. 대항전: a leave (rw_away), as before. */
create or replace function public.slither_pause(p_run uuid, p_steps jsonb default null, p_clock integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if p_steps is not null and (jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) > 5000 or pg_column_size(p_steps) > 1048576) then
    raise exception 'bad_steps';
  end if;
  -- 대항전 (20271219300000): no paused-out time; this is a leave, void unless rw_away hears the return within 5 s
  if r.kind = 'region' then
    update public.slither_runs set away_at = coalesce(away_at, now()), away_n = away_n + case when away_at is null then 1 else 0 end,
           saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;
    return jsonb_build_object('ok', true, 'elapsed', public.slither_active_ms(r), 'away', true);
  end if;
  -- A second copy of the same pause (keepalive and normal request) only updates the moves.
  if r.paused_at is null or p_clock is distinct from r.seen_c then perform public.slither_contact(r.id, p_clock, 'pause'); end if;
  update public.slither_runs set saved = coalesce(p_steps, saved), away_n = away_n + case when r.paused_at is null then 1 else 0 end
   where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'elapsed', public.slither_active_ms(r));
end; $$;

drop function if exists public.slither_resume(uuid);
/** Resume my run: the clock runs again from where it stopped. `p_clock`: the page's board clock (null: as before). */
create or replace function public.slither_resume(p_run uuid, p_clock integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if r.kind = 'region' then
    if r.paused_at is not null then
      update public.slither_runs set paused_ms = paused_ms + (extract(epoch from now() - paused_at) * 1000)::int, paused_at = null
       where id = r.id;
    end if;
  else
    perform public.slither_contact(r.id, p_clock, 'resume');
  end if;
  select * into r from public.slither_runs where id = p_run;
  return public.slither_run_state(r);
end; $$;

/** Heartbeat while my board is on screen (every 20 s): keeps the server's time in step, and ends a pause whose resume never arrived. */
create or replace function public.slither_beat(p_run uuid, p_clock integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  perform public.slither_contact(r.id, p_clock, 'beat');
  select * into r from public.slither_runs where id = p_run;
  return jsonb_build_object('ok', true, 'elapsed', public.slither_active_ms(r));
end; $$;

/** For the slither-finish edge function (service role): settles the time with the page's clock before a clear is checked. */
create or replace function public.slither_contact_as(p_run uuid, p_user uuid, p_clock integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = p_user and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  perform public.slither_contact(r.id, p_clock, 'finish');
  select * into r from public.slither_runs where id = p_run;
  return jsonb_build_object('started_at', r.started_at, 'paused_at', r.paused_at, 'paused_ms', r.paused_ms, 'pauses', r.pauses);
end; $$;

/** My run waiting to be resumed: paused, saved, or left without a pause reaching us (no call for a minute). Not 대항전's live runs. */
create or replace function public.slither_current()
returns jsonb language sql stable security definer set search_path = public as $$
  select public.slither_run_state(r) - 'steps' || jsonb_build_object('moves', jsonb_array_length(coalesce(r.saved, '[]'::jsonb)))
    from public.slither_runs r
   where r.user_id = auth.uid() and r.finished_at is null
     and (r.paused_at is not null or r.saved is not null or (r.kind <> 'region' and r.seen_at < now() - interval '1 minute'))
   order by r.started_at desc limit 1;
$$;

revoke execute on function public.slither_contact(uuid, integer, text), public.slither_contact_as(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.slither_contact_as(uuid, uuid, integer) to service_role;
revoke execute on function public.slither_pause(uuid, jsonb, integer), public.slither_resume(uuid, integer), public.slither_beat(uuid, integer) from public, anon;
grant execute on function public.slither_pause(uuid, jsonb, integer), public.slither_resume(uuid, integer), public.slither_beat(uuid, integer) to authenticated, service_role;

notify pgrst, 'reload schema';
