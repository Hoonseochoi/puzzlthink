-- 퍼즐 크라임 EP.1, from the owner's play analysis (12/02): say why a 신고 field was not proven, let a finished run go
-- back to the investigation without the door, and keep the time each step was reached for later analysis.
-- Additive only: two new ms_runs columns, one trigger, two new functions, ms_result gains one key. Nothing is deleted
-- and no existing run changes (old runs simply have no marks).
--
--   ms_runs.marks      { key: active ms at that moment } the first time a run reaches each step, written by a trigger
--                      on every path that changes a run (ms_try, ms_combine, ms_present, ms_event, ms_hint, ms_peek,
--                      ms_report, ms_report2, ms_skip). Keys: 'l:<lock>' solved, 'w:<lock>' first wrong code,
--                      'd:<deduction>' made, 's:<line>' statement line broken, 'e:<move>' culprit's move caught,
--                      'h:<target>:<tier>' hint tier bought, 'p:<card>' timeline peek, 'end' report filed, 'skip' the
--                      증거 수사 건너뛰기 (that one jump instead of a mark per lock), 'redo' where a 수사만 다시 run began.
--                      Analysis only: no RPC returns it.
--   ms_runs.redo_of    the finished run a 수사만 다시 run was copied from.
--   ms_why(run)        EP.1-style reports (no judge): per field, 'ok' | 'weak' (right answer, the evidence was not
--                      enough) | 'none' (right answer, no evidence) | 'answer' (another answer) | 'skip' (not asked or
--                      left out). Never which card would have counted. Null for an episode judged by rules (EP.2).
--   ms_result(run)     + 'why' (ms_why). Shown after the ending only.
--   ms_redo(run)       수사만 다시, a member's finished EP.1 run that did not reach the TRUE END: a new run that carries
--                      everything over (solved locks, found and combined cards, broken lines, caught moves, hints,
--                      peeks, wrong tries, tokens, the 건너뛰기 flag, the active time and the penalties) plus 5 minutes
--                      of penalty, and starts right at the investigation (no door, no locks). Refused for a guest
--                      ('member'), someone else's or an unfinished run ('run' / 'open'), a TRUE END ('true'), an episode
--                      judged by rules ('episode'), and a run already redone ('used': redo the newer one). Asking again
--                      while its redo is open hands that one back ('again').
-- How a 수사만 다시 run counts (fair to everyone who replayed from the door): ranked stays on the member's first finished
-- run (ms_report's rule, unchanged), so 명탐정 랭킹 and the 첫 플레이 board never see it. On the 재도전 board it is a later
-- run like any replay: its own 회차 number and replay penalty, and its time includes the whole investigation it carried
-- over plus 5 minutes for each redo. Its grade is worked out as usual from the carried hints, wrong tries and time.
-- Order: after 20271219300000. Idempotent. Then the regenerated EP.1 seed (free first hints, the album's reading line,
-- the TRUE END 사건 해설), then the deploy; any order works (an older bundle ignores 'why', a newer one shows the old
-- result card when 'why' is missing).
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271219400000_puzzle_crime_ep1_polish.sql
begin;

alter table public.ms_runs add column if not exists marks jsonb not null default '{}'::jsonb;
alter table public.ms_runs add column if not exists redo_of uuid references public.ms_runs(id) on delete set null;
create index if not exists ms_runs_redo_of_idx on public.ms_runs (redo_of) where redo_of is not null;

-- 1. When each step was reached ───────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_runs_marks_trg()
returns trigger language plpgsql set search_path to 'public'
as $$
declare m jsonb := coalesce(new.marks, '{}'::jsonb); t bigint := coalesce(new.active_ms, 0); x text; k text; v jsonb;
begin
  if coalesce(new.skipped, false) and not coalesce(old.skipped, false) then
    -- 증거 수사 건너뛰기 opens everything at once: one mark for the jump
    if not m ? 'skip' then m := m || jsonb_build_object('skip', t); end if;
  else
    foreach x in array coalesce(new.solved, '{}') loop
      if not (x = any (coalesce(old.solved, '{}'))) and not m ? ('l:' || x) then m := m || jsonb_build_object('l:' || x, t); end if;
    end loop;
    foreach x in array coalesce(new.deductions, '{}') loop
      if not (x = any (coalesce(old.deductions, '{}'))) and not m ? ('d:' || x) then m := m || jsonb_build_object('d:' || x, t); end if;
    end loop;
    foreach x in array coalesce(new.broken, '{}') loop
      if not (x = any (coalesce(old.broken, '{}'))) and not m ? ('s:' || x) then m := m || jsonb_build_object('s:' || x, t); end if;
    end loop;
    foreach x in array coalesce(new.events, '{}') loop
      if not (x = any (coalesce(old.events, '{}'))) and not m ? ('e:' || x) then m := m || jsonb_build_object('e:' || x, t); end if;
    end loop;
    foreach x in array coalesce(new.peeks, '{}') loop
      if not (x = any (coalesce(old.peeks, '{}'))) and not m ? ('p:' || x) then m := m || jsonb_build_object('p:' || x, t); end if;
    end loop;
    for k, v in select e.key, e.value from jsonb_each(coalesce(new.hints, '{}'::jsonb)) e loop
      if jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric > coalesce((old.hints ->> k)::numeric, 0)
         and not m ? ('h:' || k || ':' || (v #>> '{}')) then
        m := m || jsonb_build_object('h:' || k || ':' || (v #>> '{}'), t);
      end if;
    end loop;
    for k in select e.key from jsonb_each(coalesce(new.wrongs, '{}'::jsonb)) e loop
      if (old.wrongs -> k) is null and not m ? ('w:' || k) then m := m || jsonb_build_object('w:' || k, t); end if;
    end loop;
  end if;
  if new.finished_at is not null and old.finished_at is null and not m ? 'end' then m := m || jsonb_build_object('end', t); end if;
  new.marks := m;
  return new;
end $$;

drop trigger if exists ms_runs_marks on public.ms_runs;
create trigger ms_runs_marks before update of solved, deductions, broken, events, peeks, hints, wrongs, finished_at, skipped
  on public.ms_runs for each row execute function public.ms_runs_marks_trg();

-- 2. Why a field was not proven (EP.1's five fields) ──────────────────────────────────────────────────────────────────
create or replace function public.ms_why(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select case when r.answers is null or e.judge is not null then null else (
    select jsonb_object_agg(f.k, case
        when coalesce((r.answers -> 'checks' ->> f.k)::boolean, false) then 'ok'
        when nullif(r.answers ->> f.k, '') is null then 'skip'
        when (r.answers ->> f.k) is distinct from (e.key ->> f.k) then 'answer'
        when (case when f.k = 'nature'
                   then coalesce(r.answers -> 'evidence' -> 'nature' ->> 0, '') = '' or coalesce(r.answers -> 'evidence' -> 'nature' ->> 1, '') = ''
                   else coalesce(r.answers -> 'evidence' ->> f.k, '') = '' end) then 'none'
        else 'weak' end)
      from unnest(array['nature', 'culprit', 'motive', 'place', 'drawer']) f(k)) end
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_why(public.ms_runs) from public, anon, authenticated;

-- ms_result as live (last written in 20271217200000_puzzle_crime_explain_true_only.sql), plus 'why'
create or replace function public.ms_result(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'ending', r.ending, 'bonus', r.bonus, 'score', r.score, 'time_ms', r.active_ms + r.penalty_ms,
    'tokens', r.tokens, 'ranked', r.ranked, 'answers', r.answers, 'checks', r.answers -> 'checks',
    'why', public.ms_why(r),
    'script', case when r.ending = 'true' or (r.user_id is not null and exists (select 1 from public.ms_runs x where x.user_id = r.user_id
      and x.episode = r.episode and x.ending = 'true' and x.finished_at is not null)) then e.endings -> r.ending
      else (e.endings -> r.ending) - 'explain' end,
    'bonus_script', case when r.bonus and r.ending = 'true' then e.endings -> 'true' -> 'bonus' else null end,
    'rank', case when r.ranked then (select count(*) + 1 from public.ms_runs x where x.episode = r.episode and x.ranked and
      (x.score > r.score or (x.score = r.score and x.active_ms + x.penalty_ms < r.active_ms + r.penalty_ms))) else null end,
    'grade', public.ms_grade(r),
    'collection', public.ms_collection(r.user_id, r.episode, r.id),
    -- this run is the first time the member reached this ending (a guest run always is)
    'first_ending', r.user_id is null or not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode
      and x.id <> r.id and x.ending = r.ending and x.finished_at is not null and x.finished_at < r.finished_at),
    'icons', case when r.user_id is null then '[]'::jsonb else coalesce((select jsonb_agg(i.icon order by i.icon) from public.profile_icons i
      where i.user_id = r.user_id and i.icon like (case r.episode when 'ep2' then 'pm-%' else 'pc-%' end) and i.revoked_at is null), '[]'::jsonb) end)
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;

-- 3. 수사만 다시 ─────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_redo(p_run uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; e public.ms_episodes; n public.ms_runs; uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'member'); end if;
  select * into r from public.ms_runs where id = p_run for update;
  if r.id is null or r.user_id is distinct from uid or not public.ms_episode_open(r.episode) then
    return jsonb_build_object('ok', false, 'error', 'run');
  end if;
  select * into e from public.ms_episodes where id = r.episode;
  if e.judge is not null then return jsonb_build_object('ok', false, 'error', 'episode'); end if;
  if r.finished_at is null then return jsonb_build_object('ok', false, 'error', 'open'); end if;
  if r.ending = 'true' then return jsonb_build_object('ok', false, 'error', 'true'); end if;
  select * into n from public.ms_runs x where x.redo_of = r.id order by x.started_at desc limit 1;
  if n.id is not null then
    if n.finished_at is null then return jsonb_build_object('ok', true, 'again', true, 'state', public.ms_view(public.ms_get(n.id))); end if;
    return jsonb_build_object('ok', false, 'error', 'used');
  end if;
  insert into public.ms_runs (episode, user_id, tokens, bought, solved, found_clues, deductions, hints, wrongs, peeks, broken, events,
                              skipped, active_ms, penalty_ms, marks, redo_of)
  values (r.episode, r.user_id, r.tokens, r.bought, r.solved, r.found_clues, r.deductions, r.hints, r.wrongs, r.peeks, r.broken, r.events,
          r.skipped, r.active_ms, r.penalty_ms + 5 * 60000, coalesce(r.marks, '{}'::jsonb) || jsonb_build_object('redo', r.active_ms), r.id)
  returning * into n;
  return jsonb_build_object('ok', true, 'state', public.ms_view(n));
end $$;
revoke all on function public.ms_redo(uuid) from public;
grant execute on function public.ms_redo(uuid) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Rollback (by hand, if ever needed): ms_result from 20271217200000_puzzle_crime_explain_true_only.sql;
--   drop trigger ms_runs_marks on public.ms_runs; drop function public.ms_runs_marks_trg(), public.ms_why(public.ms_runs),
--   public.ms_redo(uuid). The two columns can stay (nothing else reads them).
