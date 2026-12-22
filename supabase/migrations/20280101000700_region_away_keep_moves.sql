-- 슬리더링크 대항전: a run left for 5 s or more is ended by rw_away as not counted (flag 'left_board').
-- Until now that wiped the moves saved at the leave (saved = null) and kept nothing, so a player's appeal
-- ("I only answered a text") could not be checked. Keep them: the saved moves become the run's steps, and the
-- away time goes into signals, the same columns slither-finish fills for finished runs.
create or replace function public.rw_away(p_run uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
    update public.slither_runs
       set finished_at = now(), ms = took, result = 'fail', flag = 'left_board', paused_at = null, saved = null,
           steps = coalesce(r.saved, r.steps),
           signals = coalesce(r.signals, '{}'::jsonb) || jsonb_build_object('left', jsonb_build_object(
             'away_max_ms', r.away_max_ms, 'away_n', r.away_n, 'moves', jsonb_array_length(coalesce(r.saved, '[]'::jsonb))))
     where id = r.id;
    return jsonb_build_object('ok', false, 'finished', true, 'left', true, 'ms', took, 'away_ms', r.away_max_ms);
  end if;
  return public.slither_run_state(r) || jsonb_build_object('ok', true, 'left', false, 'away_ms', coalesce(d, 0));
end $function$;
