-- 로직 퍼즐 (네모로직, 스타배틀, 컬러링크, 한붓그리기 … every game on logic_pool): a new board that its first player fails
-- (gives up, runs out of time, leaves for another board) never gets published, and until now its seed stayed spent.
-- Put the seed back in the pool instead, so the next player gets it as a fresh board. The player who failed it never
-- gets it again, as a new board or as a rival's board. Flagged runs (fast, pace) keep their seed out, since a review may
-- still restore them. Same rule as 안개 슬리더 (20271229130000).

begin;

create index if not exists logic_boards_seed on public.logic_boards (game, seed);

-- a failed first run gives its seed back to the pool
create or replace function public.logic_recycle_failed()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_seed int;
begin
  if new.kind = 'new' and new.result = 'fail' and new.flag is null
     and old.finished_at is null and new.finished_at is not null then
    select b.seed into v_seed from public.logic_boards b where b.id = new.board_id;
    if v_seed is not null and not exists (select 1 from public.logic_boards b where b.game = new.game and b.seed = v_seed and b.published_at is not null) then
      update public.logic_pool set used = false where game = new.game and seed = v_seed;
    end if;
  end if;
  return new;
end $$;

revoke all on function public.logic_recycle_failed() from public;

drop trigger if exists logic_runs_recycle_failed on public.logic_runs;
create trigger logic_runs_recycle_failed
  after update of finished_at on public.logic_runs
  for each row execute function public.logic_recycle_failed();

-- new boards skip seeds this player has already played
CREATE OR REPLACE FUNCTION public.logic_start_new(p_game text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pick public.logic_pool; bid text := substr(md5(random()::text || clock_timestamp()::text), 1, 10); rid uuid;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if p_game not in ('masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'blockglass', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro') then raise exception 'game'; end if;
  -- Any run of this game still open ends as a fail (one board at a time).
  update public.logic_runs set finished_at = now(), result = 'fail' where user_id = auth.uid() and game = p_game and finished_at is null;
  select * into pick from public.logic_pool lp where lp.game = p_game and not lp.used
     and not exists (select 1 from public.logic_runs r join public.logic_boards b on b.id = r.board_id
                      where r.user_id = auth.uid() and r.game = p_game and b.seed = lp.seed)
   order by random() limit 1 for update skip locked;
  if pick.seed is null then raise exception 'pool_empty'; end if;
  update public.logic_pool set used = true where game = pick.game and seed = pick.seed;
  insert into public.logic_boards (id, game, seed, size) values (bid, p_game, pick.seed, pick.size);
  insert into public.logic_runs (board_id, game, user_id, kind) values (bid, p_game, auth.uid(), 'new') returning id into rid;
  return jsonb_build_object('run', rid, 'board', bid, 'seed', pick.seed, 'size', pick.size);
end; $function$;

-- a rival's board on a seed this player already played is off limits too
CREATE OR REPLACE FUNCTION public.logic_start_beat(p_board text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare b public.logic_boards; rid uuid;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select * into b from public.logic_boards where id = p_board and published_at is not null for update;
  if not found then raise exception 'not_found'; end if;
  if b.holder = auth.uid() then raise exception 'mine'; end if;
  if exists (select 1 from public.logic_runs r join public.logic_boards x on x.id = r.board_id
              where r.user_id = auth.uid() and r.game = b.game and (r.board_id = b.id or x.seed = b.seed)) then raise exception 'tried'; end if;
  update public.logic_runs set finished_at = now(), result = 'fail' where user_id = auth.uid() and game = b.game and finished_at is null;
  update public.logic_boards set attempts = attempts + 1 where id = b.id;
  insert into public.logic_runs (board_id, game, user_id, kind, limit_ms) values (b.id, b.game, auth.uid(), 'beat', b.holder_ms) returning id into rid;
  return jsonb_build_object('run', rid, 'board', b.id, 'seed', b.seed, 'size', b.size, 'limit_ms', b.holder_ms,
    'holder', (select coalesce(nullif(p.nickname, ''), 'Player') from public.profiles p where p.id = b.holder));
end; $function$;

-- restoring a flagged first run publishes its board: its seed leaves the pool again (from the live definition)
CREATE OR REPLACE FUNCTION public.restore_flagged_run(p_kind text, p_run uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      -- the seed may have gone back to the pool when this run first failed: take it out again
      update public.logic_pool set used = true where game = lb.game and seed = lb.seed;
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
end $function$;

revoke all on function public.logic_start_new(text) from public;
grant execute on function public.logic_start_new(text) to authenticated;
revoke all on function public.logic_start_beat(text) from public;
grant execute on function public.logic_start_beat(text) to authenticated;
revoke all on function public.restore_flagged_run(text, uuid) from public, anon, authenticated;
grant execute on function public.restore_flagged_run(text, uuid) to service_role;

-- the seeds already spent on failed first runs go back too (never one with a published, flagged or open board)
update public.logic_pool lp set used = false
 where lp.used
   and exists (select 1 from public.logic_boards b join public.logic_runs r on r.board_id = b.id
                where b.game = lp.game and b.seed = lp.seed and r.kind = 'new' and r.result = 'fail' and r.flag is null)
   and not exists (select 1 from public.logic_boards b where b.game = lp.game and b.seed = lp.seed and b.published_at is not null)
   and not exists (select 1 from public.logic_boards b join public.logic_runs r on r.board_id = b.id
                    where b.game = lp.game and b.seed = lp.seed and (r.flag is not null or r.finished_at is null));

commit;
notify pgrst, 'reload schema';
