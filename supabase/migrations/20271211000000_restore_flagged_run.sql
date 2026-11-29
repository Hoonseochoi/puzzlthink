-- 기록 미인정 이의 (docs/flag-appeal.md): after a reviewed appeal, give back a run the anti-cheat checks did not count.
-- Admin only: postgres and service_role can run it, members cannot. One run per call, in its own transaction.
--
--   select public.restore_flagged_run('slither', '<run id>');   -- slither_runs: result 'clear', flag cleared
--   select public.restore_flagged_run('logic',   '<run id>');   -- logic_runs (binairo … nonogram): the same
--   select public.restore_flagged_run('prop',    '<run id>');   -- prop_runs (명제 바둑): flag cleared (the clear was kept), crown refreshed
--   select public.restore_flagged_run('result',  '<id>');       -- game_results voided for leaving the board: 'voided' dropped
--
-- A 새로운 맵 run ('new') owns a board nobody else has seen, so restoring it also publishes that board with the player
-- as first clear and holder, as the clear would have. A 맵 뺏기 run ('beat') changes only its own row: whether it would
-- have taken the map is returned (`would_take`) and the runbook says how to move the map by hand if so.
-- Returns the row as it was (without the move log), and what else changed.
create or replace function public.restore_flagged_run(p_kind text, p_run uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sr public.slither_runs; sc public.slither_challenges; lr public.logic_runs; lb public.logic_boards;
        pr public.prop_runs; gr public.game_results; v_board jsonb;
begin
  if p_kind = 'slither' then
    select * into sr from public.slither_runs where id = p_run for update;
    if not found then raise exception 'not_found'; end if;
    if sr.finished_at is null or sr.ms is null then raise exception 'not_finished'; end if;
    if sr.result = 'clear' and sr.flag is null then raise exception 'already_clear'; end if;
    select * into sc from public.slither_challenges where id = sr.challenge_id for update;
    update public.slither_runs set result = 'clear', flag = null where id = sr.id;
    if sr.kind = 'new' and sc.published_at is null then
      update public.slither_challenges set published_at = sr.finished_at, first_user = sr.user_id, first_ms = sr.ms, holder = sr.user_id, holder_ms = sr.ms
       where id = sc.id;
      v_board := jsonb_build_object('board', sc.id, 'published', true);
    else
      v_board := jsonb_build_object('board', sc.id, 'published', false, 'holder_ms', sc.holder_ms, 'holder_is_player', sc.holder = sr.user_id,
        'would_take', sr.kind = 'beat' and sr.ms <= coalesce(sr.limit_ms, sc.holder_ms) + 1500 and sc.holder is distinct from sr.user_id);
    end if;
    return jsonb_build_object('kind', p_kind, 'before', to_jsonb(sr) - 'steps' - 'signals') || v_board;

  elsif p_kind = 'logic' then
    select * into lr from public.logic_runs where id = p_run for update;
    if not found then raise exception 'not_found'; end if;
    if lr.finished_at is null or lr.ms is null then raise exception 'not_finished'; end if;
    if lr.result = 'clear' and lr.flag is null then raise exception 'already_clear'; end if;
    select * into lb from public.logic_boards where id = lr.board_id for update;
    update public.logic_runs set result = 'clear', flag = null where id = lr.id;
    if lr.kind = 'new' and lb.published_at is null then
      update public.logic_boards set published_at = lr.finished_at, first_user = lr.user_id, first_ms = lr.ms, holder = lr.user_id, holder_ms = lr.ms
       where id = lb.id;
      v_board := jsonb_build_object('board', lb.id, 'published', true);
    else
      v_board := jsonb_build_object('board', lb.id, 'published', false, 'holder_ms', lb.holder_ms, 'holder_is_player', lb.holder = lr.user_id,
        'would_take', lr.kind = 'beat' and lr.ms <= coalesce(lr.limit_ms, lb.holder_ms) + 1500 and lb.holder is distinct from lr.user_id);
    end if;
    return jsonb_build_object('kind', p_kind, 'before', to_jsonb(lr) - 'steps' - 'signals') || v_board;

  elsif p_kind = 'prop' then
    select * into pr from public.prop_runs where id = p_run for update;
    if not found then raise exception 'not_found'; end if;
    if pr.result is distinct from 'clear' then raise exception 'not_a_clear'; end if;
    if pr.flag is null then raise exception 'already_clear'; end if;
    update public.prop_runs set flag = null where id = pr.id;
    perform public.prop_crown_refresh();
    -- The +1 piece for a clear within 5:00 is paid by a trigger on `result`, which this does not touch: say if it is due.
    return jsonb_build_object('kind', p_kind, 'before', to_jsonb(pr) - 'steps' - 'signals',
      'fast_reward_due', pr.ms + pr.penalty_ms <= public.prop_fast_ms()
        and not exists (select 1 from public.piece_grants g where g.user_id = pr.user_id and g.source = 'prop_fast' and g.day = pr.day));

  elsif p_kind = 'result' then
    select * into gr from public.game_results where id = p_run for update;
    if not found then raise exception 'not_found'; end if;
    if not (gr.detail ? 'voided') then raise exception 'already_clear'; end if;
    update public.game_results set detail = detail - 'voided' where id = gr.id;
    return jsonb_build_object('kind', p_kind, 'before', to_jsonb(gr));
  end if;
  raise exception 'kind';
end $$;
revoke all on function public.restore_flagged_run(text, uuid) from public, anon, authenticated;
grant execute on function public.restore_flagged_run(text, uuid) to service_role;
