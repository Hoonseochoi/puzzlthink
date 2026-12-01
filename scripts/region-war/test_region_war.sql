-- 슬리더링크 대항전: checks for 20271217500000_slither_region_war.sql on a throwaway database (never the live one).
-- Made-up users; everything is rolled back.   psql -v ON_ERROR_STOP=1 -f scripts/region-war/test_region_war.sql
-- Needs auth.uid() reading request.jwt.claim.sub (as the Supabase stack has it).
begin;

create temp table t_users (k text primary key, id uuid not null);
insert into t_users values
  ('a', '00000000-0000-4000-8000-00000000000a'), ('b', '00000000-0000-4000-8000-00000000000b'),
  ('c', '00000000-0000-4000-8000-00000000000c'), ('e', '00000000-0000-4000-8000-00000000000e'),
  ('f', '00000000-0000-4000-8000-00000000000f'), ('g', '00000000-0000-4000-8000-000000000001'),
  ('h', '00000000-0000-4000-8000-000000000002');
insert into auth.users (id) select id from t_users;
insert into public.profiles (id, nickname) select id, 'rwtest_' || k from t_users;
create temp table t_ok (n serial, what text);
grant all on t_users, t_ok, t_ok_n_seq to anon, authenticated;

create or replace function pg_temp.as_user(k text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce((select id::text from t_users where t_users.k = $1), ''), true);
$$;
-- start a run on a cell as `k`, dated `ago` back (the run's open time), and finish it the way slither-finish does
create or replace function pg_temp.play(k text, cell int, ago interval, flag text default null, hints int default 0) returns jsonb language plpgsql as $$
declare st jsonb; u uuid := (select id from t_users where t_users.k = play.k);
begin
  perform pg_temp.as_user(k);
  st := public.rw_start(cell);
  update public.slither_runs set started_at = now() - ago where id = (st ->> 'run')::uuid;
  return public.slither_finish_checked((st ->> 'run')::uuid, u, true, hints, flag, 3, 20);
end $$;
create or replace function pg_temp.expect_error(sql text, want text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error % from: %', want, sql;
exception when others then
  if sqlerrm not like '%' || want || '%' then raise exception 'expected % from %, got %', want, sql, sqlerrm; end if;
end $$;

do $$
declare v_season int := public.rw_ensure_season(); n int := 12; nb int := 13; r jsonb; c public.rw_cells;
begin
  if exists (select 1 from public.rw_cells where season = v_season and owner is not null) then raise exception 'a new season is not empty'; end if;

  -- picking a region: once a season
  perform pg_temp.as_user('a');
  perform public.rw_set_team('seoul');
  perform pg_temp.expect_error($q$select public.rw_set_team('busan')$q$, 'locked');
  perform public.rw_set_team('seoul'); -- the same team again is fine
  perform pg_temp.as_user('h');
  perform pg_temp.expect_error($q$select public.rw_start(0)$q$, 'no_team');
  perform pg_temp.as_user('');
  perform pg_temp.expect_error($q$select public.rw_set_team('seoul')$q$, 'sign_in');
  -- a region picked before (an earlier season) is for good too
  update public.profiles set region = 'busan' where id = (select id from t_users where k = 'h');
  perform pg_temp.as_user('h');
  perform pg_temp.expect_error($q$select public.rw_set_team('seoul')$q$, 'locked');
  update public.profiles set region = null where id = (select id from t_users where k = 'h');
  if jsonb_typeof(public.rw_glance() -> 'leader') <> 'null' or jsonb_array_length(public.rw_glance() -> 'owners') <> 121 then raise exception 'glance: %', public.rw_glance(); end if;
  insert into t_ok (what) values ('team pick, lock for good, sign-in, no team, glance');

  -- attack rules: an empty cell anywhere; another region's cell only next to my land
  update public.rw_cells set owner = 'busan' where season = v_season and idx = 100;
  perform pg_temp.as_user('a');
  perform pg_temp.expect_error('select public.rw_start(100)', 'not_adjacent');
  r := pg_temp.play('a', n, interval '5 minutes');
  if r -> 'region' ->> 'result' <> 'claim' or not (r ->> 'ok')::boolean then raise exception 'claim: %', r; end if;
  select * into c from public.rw_cells where season = v_season and idx = n;
  if c.owner <> 'seoul' or c.holder <> (select id from t_users where k = 'a') or c.holder_ms < 299000 then raise exception 'cell after claim: %', row_to_json(c); end if;
  perform pg_temp.expect_error(format('select public.rw_start(%s)', n), 'tried');
  if not exists (select 1 from public.profile_icons where user_id = (select id from t_users where k = 'a') and icon = 'rw-badge') then raise exception 'no rw-badge'; end if;
  if (select stone from public.stone_choices where user_id = (select id from t_users where k = 'a')) <> 'rw-badge' then raise exception 'badge not equipped over no choice'; end if;
  insert into t_ok (what) values ('empty cell anywhere, not adjacent, claim, one try, badge');

  -- 부산 next to it (set by hand), a slower clear, then a faster one: 'a' loses the cell and earns a retake
  update public.rw_cells set owner = 'busan' where season = v_season and idx = nb;
  perform pg_temp.as_user('b'); perform public.rw_set_team('busan');
  perform pg_temp.as_user('e'); perform public.rw_set_team('busan');
  r := pg_temp.play('b', n, interval '7 minutes');
  if r -> 'region' ->> 'result' <> 'too_slow' or (r ->> 'ok')::boolean is not true then raise exception 'too slow: %', r; end if;
  r := pg_temp.play('e', n, interval '2 minutes');
  if r -> 'region' ->> 'result' <> 'capture' or r -> 'region' ->> 'prev_team' <> 'seoul' then raise exception 'capture: %', r; end if;
  if (select owner from public.rw_cells where season = v_season and idx = n) <> 'busan' then raise exception 'not taken'; end if;
  if (select count(*) from public.rw_retries where user_id = (select id from t_users where k = 'a') and idx = n and used_at is null) <> 1 then raise exception 'no retake for the loser'; end if;
  if exists (select 1 from public.rw_retries where user_id = (select id from t_users where k = 'b')) then raise exception 'a slow try earned a retake'; end if;
  insert into t_ok (what) values ('too slow, capture, the loser earns one retake');

  -- back to 서울 (next to its land, set by hand): 'e' loses it and earns a retake
  perform pg_temp.as_user('c'); perform public.rw_set_team('seoul');
  perform pg_temp.expect_error(format('select public.rw_start(%s)', n), 'not_adjacent');
  update public.rw_cells set owner = 'seoul' where season = v_season and idx = n + 11;
  r := pg_temp.play('c', n, interval '90 seconds');
  if r -> 'region' ->> 'result' <> 'capture' then raise exception 'recapture: %', r; end if;
  insert into t_ok (what) values ('recapture needs adjacency');

  -- e's retake: a new board of the same size, its own; 70 s takes the cell back; then e has no retake left
  perform pg_temp.as_user('e');
  if not ((public.rw_state() -> 'cells' -> n ->> 8)::boolean) then raise exception 'state: no retake shown'; end if;
  if not exists (select 1 from jsonb_array_elements(public.rw_state() -> 'news') x where (x ->> 'prev_me')::boolean and (x ->> 'idx')::int = n) then raise exception 'news: no prev_me'; end if;
  r := public.rw_start(n);
  if not (r ->> 'retry')::boolean or r ->> 'challenge' = (select challenge_id from public.rw_cells where season = v_season and idx = n)
     or (r ->> 'dots')::int <> (select dots from public.rw_cells where season = v_season and idx = n) then raise exception 'retake start: %', r; end if;
  if (public.rw_my_run() ->> 'idx')::int <> n or not (public.rw_my_run() ->> 'retry')::boolean then raise exception 'retake my run: %', public.rw_my_run(); end if;
  update public.slither_runs set started_at = now() - interval '70 seconds' where id = (r ->> 'run')::uuid;
  r := public.slither_finish_checked((r ->> 'run')::uuid, (select id from t_users where k = 'e'), true, 0, null, 3, 20);
  if r -> 'region' ->> 'result' <> 'capture' or not (r -> 'region' ->> 'retry')::boolean then raise exception 'retake capture: %', r; end if;
  if not (select holder_retry from public.rw_cells where season = v_season and idx = n) or not (select retry from public.rw_log order by id desc limit 1) then raise exception 'retake not noted'; end if;
  perform pg_temp.expect_error(format('select public.rw_start(%s)', n), 'tried');
  -- a's retake (from e's first take): slower than the record, so nothing changes; then a has none left
  perform pg_temp.as_user('a');
  r := public.rw_start(n);
  if not (r ->> 'retry')::boolean then raise exception 'a retake: %', r; end if;
  update public.slither_runs set started_at = now() - interval '10 minutes' where id = (r ->> 'run')::uuid;
  r := public.slither_finish_checked((r ->> 'run')::uuid, (select id from t_users where k = 'a'), true, 0, null, 3, 20);
  if r -> 'region' ->> 'result' <> 'too_slow' or (select owner from public.rw_cells where season = v_season and idx = n) <> 'busan' then raise exception 'slow retake: %', r; end if;
  perform pg_temp.expect_error(format('select public.rw_start(%s)', n), 'tried');
  insert into t_ok (what) values ('retake: own board, no adjacency, takes it back, noted, once; a slow retake changes nothing');

  -- f (서울) takes it from e again: e earns another retake; then c's retake while 서울 holds it is a record (no retake for f)
  perform pg_temp.as_user('f'); perform public.rw_set_team('seoul');
  r := pg_temp.play('f', n, interval '60 seconds');
  if r -> 'region' ->> 'result' <> 'capture' then raise exception 'f capture: %', r; end if;
  if (select count(*) from public.rw_retries where user_id = (select id from t_users where k = 'e') and idx = n and used_at is null) <> 1 then raise exception 'second loss, no new retake'; end if;
  perform pg_temp.as_user('c');
  r := public.rw_start(n);
  update public.slither_runs set started_at = now() - interval '50 seconds' where id = (r ->> 'run')::uuid;
  r := public.slither_finish_checked((r ->> 'run')::uuid, (select id from t_users where k = 'c'), true, 0, null, 3, 20);
  if r -> 'region' ->> 'result' <> 'defend' or not (r -> 'region' ->> 'retry')::boolean then raise exception 'retake defend: %', r; end if;
  if exists (select 1 from public.rw_retries where user_id = (select id from t_users where k = 'f')) then raise exception 'a teammate''s record gave a retake'; end if;
  insert into t_ok (what) values ('another loss, another retake; a retake on our own cell is a record');

  -- flagged clear, a hint
  perform pg_temp.as_user('g'); perform public.rw_set_team('busan');
  r := pg_temp.play('g', n, interval '30 seconds', 'pace');
  if r -> 'region' ->> 'result' <> 'no_clear' or not (r ->> 'flagged')::boolean then raise exception 'flagged: %', r; end if;
  perform pg_temp.as_user('b');
  r := public.rw_start(nb);
  if (public.slither_hint((r ->> 'run')::uuid) ->> 'error') <> 'region' then raise exception 'hint not refused'; end if;
  update public.slither_runs set started_at = now() - interval '3 minutes' where id = (r ->> 'run')::uuid;
  r := public.slither_finish_checked((r ->> 'run')::uuid, (select id from t_users where k = 'b'), true, 1, null, 3, 20);
  if r -> 'region' ->> 'result' <> 'hint' then raise exception 'hinted clear counted: %', r; end if;
  insert into t_ok (what) values ('flag, hint refused, hinted clear not counted');

  -- the throne: empty, so anyone may claim it
  r := pg_temp.play('a', 60, interval '20 minutes');
  if r -> 'region' ->> 'result' <> 'claim' or (r -> 'region' ->> 'score')::int <> 3 then raise exception 'throne: %', r; end if;
  insert into t_ok (what) values ('throne claim (3 points)');

  -- a resumable run, the state
  perform pg_temp.as_user('c');
  r := public.rw_start(60);
  if (public.rw_my_run() ->> 'idx')::int <> 60 then raise exception 'my run: %', public.rw_my_run(); end if;
  r := public.rw_state();
  if jsonb_array_length(r -> 'cells') <> 121 or jsonb_array_length(r -> 'teams') <> 9 or r -> 'me' ->> 'team' <> 'seoul' then raise exception 'state: %', r -> 'me'; end if;
  if (r -> 'teams' -> 0 ->> 'team') <> 'seoul' or (r -> 'teams' -> 0 ->> 'score')::int <> 5 then raise exception 'standings: %', r -> 'teams'; end if;
  if jsonb_array_length(r -> 'news') < 5 then raise exception 'news: %', r -> 'news'; end if;
  if (select count(*) from jsonb_array_elements(r -> 'mvp') x where x ->> 'team' = 'seoul') <> 3 then raise exception 'mvp: %', r -> 'mvp'; end if;
  if jsonb_array_length(public.rw_cell(n)) <> 6 then raise exception 'cell log: %', public.rw_cell(n); end if;
  perform pg_temp.as_user('');
  r := public.rw_state();
  if (r -> 'me' ->> 'signed_in')::boolean then raise exception 'guest state'; end if;
  insert into t_ok (what) values ('resumable run, state (member, guest), cell log');

  -- the season ends: a clear after the end takes nothing
  update public.rw_seasons set ends_at = now() - interval '1 second' where id = v_season;
  r := public.slither_finish_checked((select id from public.slither_runs where user_id = (select id from t_users where k = 'c') and kind = 'region' and finished_at is null),
         (select id from t_users where k = 'c'), true, 0, null, 3, 20);
  if r -> 'region' ->> 'result' <> 'season_over' then raise exception 'after the end: %', r; end if;
  insert into t_ok (what) values ('clear after the season''s end takes nothing');
end $$;

-- an icon holder keeps their look when a lower icon comes in
do $$
declare h uuid := (select id from t_users where k = 'h');
begin
  insert into public.profile_icons (user_id, icon) values (h, 'm2048');
  perform public.rw_grant(h, 'rw-badge');
  if public.effective_stone(h) <> 'm2048' then raise exception 'look changed to %', public.effective_stone(h); end if;
  insert into t_ok (what) values ('equip rule: an icon holder keeps their look');
end $$;

-- finishing the season: standings, kings, the winner's takers, the throne; once only
do $$
declare v_season int := (select max(id) from public.rw_seasons); s public.rw_seasons; a uuid := (select id from t_users where k = 'a');
begin
  perform public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if s.finalized_at is null or s.winner <> 'seoul' or s.throne_user <> a or s.throne_team <> 'seoul' then raise exception 'season: %', row_to_json(s); end if;
  if (select score from public.rw_results where season = v_season and team = 'seoul') <> 5 or (select place from public.rw_results where season = v_season and team = 'busan') <> 2 then
    raise exception 'results: %', (select json_agg(r) from public.rw_results r where r.season = v_season); end if;
  if (select user_id from public.rw_kings where season = v_season and team = 'seoul') <> a
     or (select user_id from public.rw_kings where season = v_season and team = 'busan') <> (select id from t_users where k = 'e') then raise exception 'kings'; end if;
  if (select array_agg(icon order by icon) from public.profile_icons where user_id = a) <> array['rw-badge', 'rw-champ-1', 'rw-join', 'rw-king', 'rw-throne', 'rw-win'] then raise exception 'a icons: %', (select array_agg(icon) from public.profile_icons where user_id = a); end if;
  if public.effective_stone(a) <> 'rw-throne' then raise exception 'a wears %', public.effective_stone(a); end if;
  if (select array_agg(icon order by icon) from public.profile_icons where user_id = (select id from t_users where k = 'c')) <> array['rw-badge', 'rw-champ-2', 'rw-join', 'rw-win'] then raise exception 'c icons'; end if;
  if (select array_agg(icon order by icon) from public.profile_icons where user_id = (select id from t_users where k = 'e')) <> array['rw-badge', 'rw-join', 'rw-king'] then raise exception 'e icons'; end if;
  if (select array_agg(icon order by icon) from public.profile_icons where user_id = (select id from t_users where k = 'f')) <> array['rw-badge', 'rw-champ-3', 'rw-join', 'rw-win'] then raise exception 'f icons'; end if;
  -- the winning region's top three: a (2 takes), then c and f (1 each): c still holds a record at the end, f doesn't
  if (select array_agg(user_id order by place) from public.rw_champs where season = v_season)
     <> array[a, (select id from t_users where k = 'c'), (select id from t_users where k = 'f')] then raise exception 'champs: %', (select json_agg(c) from public.rw_champs c where c.season = v_season); end if;
  if jsonb_array_length(public.rw_history(5) -> 0 -> 'champs') <> 3 then raise exception 'history champs'; end if;
  -- played but never took a cell: the join icon; in the winning region that also earns rw-win
  if (select array_agg(icon order by icon) from public.profile_icons where user_id = (select id from t_users where k = 'b')) <> array['rw-join'] then raise exception 'b icons'; end if;
  if exists (select 1 from public.profile_icons where user_id = (select id from t_users where k = 'h') and icon in ('rw-join', 'rw-win')) then raise exception 'h (never played) got a player icon'; end if;
  perform public.rw_finalize(v_season);
  if (select count(*) from public.rw_kings where season = v_season) <> 2 then raise exception 'finalize twice'; end if;
  if jsonb_array_length(public.rw_history(5)) <> 1 then raise exception 'history: %', public.rw_history(5); end if;
  perform pg_temp.as_user('a');
  perform pg_temp.expect_error('select public.rw_start(61)', 'season_over');
  insert into t_ok (what) values ('season end: results, kings, win (every player of the winning region), join, throne, icons, once, history, no more starts');
end $$;

-- a new season: 121 empty cells, each with a board, pool seeds for 12 and 13 dots
do $$
declare v int := 20991228;
begin
  perform public.rw_create_season(v, now(), now() + interval '7 days');
  if (select count(*) from public.rw_cells where season = v) <> 121 or (select count(*) from public.rw_cells where season = v and challenge_id is not null) <> 121 then raise exception 'cells'; end if;
  if (select count(*) from public.rw_cells c join public.slither_challenges ch on ch.id = c.challenge_id where c.season = v and c.dots = ch.dots) <> 121 then raise exception 'dots'; end if;
  if (select count(distinct ch.seed) from public.rw_cells c join public.slither_challenges ch on ch.id = c.challenge_id where c.season = v and c.dots >= 12) <> 25
     or (select count(*) from public.rw_seed_pool where used_season = v) <> 25 then raise exception 'pool seeds'; end if;
  if exists (select 1 from public.rw_cells where season = v and owner is not null) or (select cardinality(teams) from public.rw_seasons where id = v) <> 9 then raise exception 'empty start'; end if;
  insert into t_ok (what) values ('season creation: 121 empty cells, boards, pool seeds, teams');
end $$;

-- the top contributors' tie-breaks, on a season of its own: equal takes → points held at the end → the earlier last take
do $$
declare v int := 20991214; t0 timestamptz := now() - interval '1 day';
  b uuid := (select id from t_users where k = 'b'); g uuid := (select id from t_users where k = 'g');
  h uuid := (select id from t_users where k = 'h'); e uuid := (select id from t_users where k = 'e');
begin
  perform public.rw_create_season(v, t0 - interval '6 days', t0);
  insert into public.rw_members (season, user_id, team, tries) values (v, b, 'seoul', 3), (v, g, 'seoul', 1), (v, h, 'seoul', 1), (v, e, 'seoul', 1);
  -- b: 2 takes; g and h: 1 take each, neither holds a record, g took earlier; e: 1 take, holds one cell (1 point)
  insert into public.rw_log (season, idx, kind, team, user_id, ms, at) values
    (v, 1, 'claim', 'seoul', b, 300000, t0 - interval '5 days'), (v, 2, 'claim', 'seoul', b, 300000, t0 - interval '4 days'),
    (v, 3, 'claim', 'seoul', g, 300000, t0 - interval '3 days'), (v, 4, 'claim', 'seoul', h, 300000, t0 - interval '2 days'),
    (v, 5, 'claim', 'seoul', e, 300000, t0 - interval '1 day');
  update public.rw_cells set owner = 'seoul' where season = v and idx in (1, 2, 3, 4, 5);
  update public.rw_cells set holder = e where season = v and idx = 5;
  perform public.rw_finalize(v);
  if (select winner from public.rw_seasons where id = v) <> 'seoul' then raise exception 'tie season winner'; end if;
  if (select array_agg(user_id order by place) from public.rw_champs where season = v) <> array[b, e, g] then
    raise exception 'tie-breaks: %', (select json_agg(c order by c.place) from public.rw_champs c where c.season = v); end if;
  if exists (select 1 from public.profile_icons where user_id = h and icon like 'rw-champ-%') then raise exception 'h is fourth, got a champ icon'; end if;
  if not exists (select 1 from public.profile_icons where user_id = g and icon = 'rw-champ-3') then raise exception 'g has no champ-3'; end if;
  insert into t_ok (what) values ('top three: takes, then points held, then the earlier last take; the fourth gets none');
end $$;

-- who may call what
do $$
begin
  if has_function_privilege('anon', 'public.rw_on_finish(uuid,text,uuid,boolean,integer,integer)', 'execute')
     or has_function_privilege('authenticated', 'public.rw_finalize(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.rw_grant(uuid,text)', 'execute')
     or has_function_privilege('authenticated', 'public.rw_new_seed(smallint,integer)', 'execute')
     or has_table_privilege('authenticated', 'public.rw_retries', 'select')
     or has_table_privilege('anon', 'public.rw_champs', 'select')
     or has_function_privilege('anon', 'public.rw_start(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.slither_finish_checked(uuid,uuid,boolean,integer,text,integer,integer)', 'execute')
     or not has_function_privilege('anon', 'public.rw_state()', 'execute')
     or not has_function_privilege('anon', 'public.rw_glance()', 'execute')
     or not has_function_privilege('authenticated', 'public.rw_start(integer)', 'execute')
     or not has_function_privilege('anon', 'public.region_tags_public()', 'execute')
     or has_table_privilege('authenticated', 'public.rw_cells', 'update') then
    raise exception 'privileges';
  end if;
  insert into t_ok (what) values ('privileges');
end $$;

select n, what from t_ok order by n;
rollback;
