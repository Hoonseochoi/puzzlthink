-- 슬리더링크 대항전: a region run's seed no longer reaches the browser (12/02). With the seed the page rebuilt the whole
-- board, answer included (generatePuzzle), so the answer could be read out of the page and traced line by line.
-- Now rw_start and slither_run_state (behind rw_my_run, slither_resume and slither_current) send no seed for kind 'region';
-- the page asks the slither-finish Edge Function for the board as numbers ({ run, board: true } → { dots, clues }) and
-- spots the clear by the numbers and the loop. The Edge Function still replays every move on its own copy of the board.
-- 새로운 맵 / 맵 뺏기 (kind 'new' / 'beat') keep their seed for now (hints and the answer reveal are drawn in the page).
-- Also (owner, 12/02): leaving a region board for 5 s or more voids the run, and its clock no longer stops (section below).
--
-- Order: apply this, then deploy the slither-finish Edge Function (it reads the new away_* columns), then the browser
-- code (it calls rw_away). An older page needs the seed to draw the board: a region board open in an old tab can't be
-- cleared after this until it is reloaded.
-- Patched from LIVE (raises if the expected text is missing). One transaction, idempotent.
begin;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.rw_start(integer)'::regprocedure);
  if position('''seed''' in d) > 0 then
    if position('''challenge'', ch.id, ''seed'', ch.seed, ''dots''' in d) = 0 then raise exception 'unexpected rw_start: %', d; end if;
    d := replace(d, '''challenge'', ch.id, ''seed'', ch.seed, ''dots''', '''challenge'', ch.id, ''dots''');
    if position('''seed''' in d) > 0 then raise exception 'rw_start still sends a seed: %', d; end if;
    execute d;
  end if;

  d := pg_get_functiondef('public.slither_run_state(public.slither_runs)'::regprocedure);
  if position('when r.kind = ''region'' then null' in d) = 0 then
    if position('''seed'', c.seed,' in d) = 0 then raise exception 'unexpected slither_run_state: %', d; end if;
    d := replace(d, '''seed'', c.seed,', '''seed'', case when r.kind = ''region'' then null else c.seed end,');
    execute d;
  end if;
end $$;

-- ─── Leaving the board (owner, 12/02), 대항전 runs only ──────────────────────────────────────────────────────────
-- A region run's clock no longer stops: leaving the tab or window is a leave, and a leave of 5 s or more voids the run
-- (flag 'left_board', the 치팅 감시 notice and its appeal; the cell is not taken and the board can't be tried again:
-- rw_start already allows one run per board). The page reports the leave (slither_pause) and the return (rw_away);
-- the server measures it. A leave with no return is void at the finish (slither-finish) and on carrying on (rw_away).
-- 새로운 맵 / 맵 뺏기 keep pausing as before; away_n counts their pauses too (for review). Runs already played are unchanged.
alter table public.slither_runs
  add column if not exists away_at timestamptz,                    -- region: the leave going on now (null when on the board)
  add column if not exists away_n smallint not null default 0,      -- region: leaves; new/beat: pauses
  add column if not exists away_max_ms integer not null default 0;  -- region: the longest leave that ended

do $$
declare d text;
begin
  d := pg_get_functiondef('public.slither_pause(uuid,jsonb)'::regprocedure);
  if position('away_at' in d) = 0 then
    if position('  update public.slither_runs set paused_at = coalesce(paused_at, now()), saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;' in d) = 0 then raise exception 'unexpected slither_pause: %', d; end if;
    d := replace(d, '  update public.slither_runs set paused_at = coalesce(paused_at, now()), saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;', '  -- 대항전 (20271219300000): no paused-out time; this is a leave, void unless rw_away hears the return within 5 s
  if r.kind = ''region'' then
    update public.slither_runs set away_at = coalesce(away_at, now()), away_n = away_n + case when away_at is null then 1 else 0 end,
           saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;
    return jsonb_build_object(''ok'', true, ''elapsed'', public.slither_active_ms(r), ''away'', true);
  end if;
  update public.slither_runs set paused_at = coalesce(paused_at, now()), saved = coalesce(p_steps, saved),
         away_n = away_n + case when paused_at is null then 1 else 0 end where id = r.id
    returning * into r;');
    execute d;
  end if;
end $$;

/**
 * 대항전: back on the board after a leave (or carrying a run on from the map). A leave of 5 s or more ends the run as not
 * counted (flag 'left_board'); otherwise the run goes on and this returns its state (moves saved at the leave, time so far).
 * Also ends a run whose leave never reported its return, when it is carried on later.
 */
create or replace function public.rw_away(p_run uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs; d integer; took integer;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and kind = 'region' for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then
    return jsonb_build_object('ok', false, 'finished', true, 'left', r.flag = 'left_board', 'ms', r.ms);
  end if;
  -- A run paused under the old rule (before this file) carries on as slither_resume did: its pause is folded in once.
  if r.paused_at is not null then
    update public.slither_runs set paused_ms = paused_ms + (extract(epoch from now() - paused_at) * 1000)::int, paused_at = null
     where id = r.id returning * into r;
  end if;
  if r.away_at is not null then
    d := (extract(epoch from now() - r.away_at) * 1000)::int;
    update public.slither_runs set away_at = null, away_max_ms = greatest(away_max_ms, d) where id = r.id returning * into r;
  end if;
  if r.away_max_ms >= 5000 then
    took := public.slither_active_ms(r);
    update public.slither_runs set finished_at = now(), ms = took, result = 'fail', flag = 'left_board', paused_at = null, saved = null
     where id = r.id;
    return jsonb_build_object('ok', false, 'finished', true, 'left', true, 'ms', took, 'away_ms', r.away_max_ms);
  end if;
  return public.slither_run_state(r) || jsonb_build_object('ok', true, 'left', false, 'away_ms', coalesce(d, 0));
end $$;

-- The grants are unchanged by create or replace; stated again so this file reads on its own.
revoke all on function public.rw_start(integer) from public, anon;
grant execute on function public.rw_start(integer) to authenticated;
revoke all on function public.slither_run_state(public.slither_runs) from public, anon, authenticated;
grant execute on function public.slither_run_state(public.slither_runs) to service_role;
revoke all on function public.slither_pause(uuid, jsonb) from public, anon;
grant execute on function public.slither_pause(uuid, jsonb) to authenticated;
revoke all on function public.rw_away(uuid) from public, anon;
grant execute on function public.rw_away(uuid) to authenticated;

commit;
