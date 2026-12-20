-- 퍼즐띵크 지역대전: 붙어 있는 칸만 도전하는 규칙을 없애요 (owner, 2026-12-20). 어느 칸이든 도전할 수 있어요.
-- Removes the adjacency check ('not_adjacent') from rw_start, rw_fog_start and rw_td_start; everything else is unchanged
-- (bodies taken from the live definitions with pg_get_functiondef). Rollback: re-run these functions from
-- 20271230100000_pt_region_war.sql (rw_start, rw_td_start) and 20271226200000_rw_fog_season.sql (rw_fog_start).

CREATE OR REPLACE FUNCTION public.rw_start(p_idx integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_season integer; v_team text; c public.rw_cells; ch public.slither_challenges; s public.rw_seasons; rid uuid; g public.rw_retries; v_cid text;
begin
  /* pt_region_war: a cell's own game (fog / td) before the season-wide fog flag */
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if public.rw_is_blocked(auth.uid()) then raise exception 'blocked'; end if;
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if now() >= s.ends_at or s.finalized_at is not null then raise exception 'season_over'; end if;
  v_team := public.rw_join(auth.uid(), v_season);
  select * into c from public.rw_cells where season = v_season and idx = p_idx for update;
  if not found then raise exception 'not_found'; end if;
  if c.game = 'td' then return public.rw_td_start(c, v_team); end if;
  if c.game = 'fog' or (c.game is null and s.fog) then return public.rw_fog_start(c, v_team); end if;
  if c.challenge_id is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = auth.uid()) then
    -- tried: only a retake earned by losing this cell, on a new board of its own
    select * into g from public.rw_retries x where x.season = v_season and x.idx = c.idx and x.user_id = auth.uid() and x.used_at is null
     order by x.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    perform public.slither_drop_saved(auth.uid());
    v_cid := 'rw' || v_season || '-' || lpad(c.idx::text, 3, '0') || '-r' || g.id;
    insert into public.slither_challenges (id, seed, dots, attempts)
    values (v_cid, case when s.mode = 'pt' then public.rw_pt_seed(c.dots, v_season) else public.rw_new_seed(c.dots, v_season) end, c.dots, 1) returning * into ch;
    update public.rw_retries set used_at = now(), challenge_id = v_cid where id = g.id;
    update public.rw_members set tries = tries + 1 where season = v_season and user_id = auth.uid();
    insert into public.slither_runs (challenge_id, user_id, kind) values (v_cid, auth.uid(), 'region') returning id into rid;
    return jsonb_build_object('run', rid, 'challenge', ch.id, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
      'team', v_team, 'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', true);
  end if;
  perform public.slither_drop_saved(auth.uid());
  update public.slither_challenges set attempts = attempts + 1 where id = c.challenge_id returning * into ch;
  update public.rw_members set tries = tries + 1 where season = v_season and user_id = auth.uid();
  perform public.rw_grant(auth.uid(), 'rw-join');
  insert into public.slither_runs (challenge_id, user_id, kind) values (c.challenge_id, auth.uid(), 'region') returning id into rid;
  return jsonb_build_object('run', rid, 'challenge', ch.id, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
    'team', v_team, 'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', false);
end $function$
;

CREATE OR REPLACE FUNCTION public.rw_fog_start(c rw_cells, p_team text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare uid uuid := auth.uid(); g public.rw_retries; b int; r public.fog_runs; x public.fog_runs; v_retry boolean := false;
begin
  if c.fog_board is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.fog_runs f where f.mode = 'region' and f.rw_season = c.season and f.rw_idx = c.idx and f.user_id = uid and f.rw_retry is null) then
    -- tried: only a retake earned by losing this cell, on a new board of its own
    select * into g from public.rw_retries y where y.season = c.season and y.idx = c.idx and y.user_id = uid and y.used_at is null
     order by y.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    b := public.rw_fog_board(c.dots);
    if b is null then raise exception 'pool_empty'; end if;
    update public.rw_retries set used_at = now(), fog_board = b where id = g.id;
    v_retry := true;
  else
    b := c.fog_board;
    perform public.rw_grant(uid, 'rw-join');
  end if;
  -- one region board at a time: an open one is over (not counted)
  for x in select * from public.fog_runs where user_id = uid and mode = 'region' and finished_at is null for update loop
    perform public.fog_end(x, 'fail', 'left');
  end loop;
  perform public.slither_drop_saved(uid);
  update public.rw_members set tries = tries + 1 where season = c.season and user_id = uid;
  r := public.fog_new_run(b, 'region', null, null, c.holder_ms, uid, null);
  update public.fog_runs set rw_season = c.season, rw_idx = c.idx, rw_retry = g.id where id = r.id returning * into r;
  return jsonb_build_object('fog', true, 'run', r.id, 'dots', c.dots, 'idx', c.idx, 'season', c.season, 'team', p_team, 'owner', c.owner,
    'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', v_retry, 'view', public.fog_run_view(r));
end $function$
;

CREATE OR REPLACE FUNCTION public.rw_td_start(c rw_cells, p_team text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare uid uuid := auth.uid(); r public.td_runs;
begin
  -- one open 3개의 문 run per member (td_runs_one_open): an open one ends with the rooms it had
  for r in select * from public.td_runs where user_id = uid and finished_at is null for update loop
    perform public.td_end(r, 'left');
  end loop;
  update public.rw_members set tries = tries + 1 where season = c.season and user_id = uid;
  perform public.rw_grant(uid, 'rw-join');
  insert into public.td_runs (user_id, ranked, rw_season, rw_idx) values (uid, false, c.season, c.idx) returning * into r;
  return jsonb_build_object('td', true, 'run', r.id, 'idx', c.idx, 'season', c.season, 'team', p_team, 'owner', c.owner,
    'target', c.holder_ms, 'need', public.rw_td_need(c), 'holder', public.rw_name(c.holder), 'view', public.td_view(r));
end $function$
;
