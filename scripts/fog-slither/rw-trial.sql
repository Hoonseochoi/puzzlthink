-- 대항전 on 안개 boards (20271226200000_rw_fog_season.sql): trial on a throwaway copy (never on the live database), after
-- both fog migrations and a region pool. One transaction, rolled back. Every check raises on failure; the last line
-- prints 'rw fog trial ok'.
--   docker exec -i supabase-db psql -U postgres -d <test db> -v ON_ERROR_STOP=1 -q < scripts/fog-slither/rw-trial.sql
-- Part 1: the season running now (before rw_settings.fog_from) stays on ordinary boards; the season of 2026-12-21 opens
-- on fog boards; a season whose pool is short opens on ordinary boards. Part 2: a fog season played (the running week
-- is turned into a fog season for the test): claims, captures, one try, retakes, leaving the board, time up, lamps,
-- give-up, the map, a rebuild.
begin;

insert into public.rw_teams (id, sort, name_ko, name_en) values
  ('seoul', 1, '서울', 'Seoul'), ('gyeonggi', 2, '경기', 'Gyeonggi'), ('incheon', 3, '인천', 'Incheon'),
  ('busan', 4, '부산·울산·경남', 'Busan·Ulsan·Gyeongnam'), ('daegu', 5, '대구·경북', 'Daegu·Gyeongbuk'),
  ('chungcheong', 6, '대전·세종·충청', 'Daejeon·Sejong·Chungcheong'), ('honam', 7, '광주·전라', 'Gwangju·Jeolla'),
  ('gangwon_jeju', 8, '강원·제주', 'Gangwon·Jeju'), ('overseas', 9, '해외', 'Overseas')
on conflict (id) do nothing;
insert into public.rw_settings (id) values (true) on conflict (id) do nothing;
delete from public.rw_seasons;

-- three members: A and C in 서울, B in 부산·울산·경남
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-0000000fa001', 'rwa@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000fa002', 'rwb@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000fa003', 'rwc@test.invalid', 'authenticated', 'authenticated')
on conflict do nothing;
insert into public.profiles (id, nickname, show_in_hall, region) values
  ('00000000-0000-4000-8000-0000000fa001', '안개A', true, 'seoul'),
  ('00000000-0000-4000-8000-0000000fa002', '안개B', true, 'busan'),
  ('00000000-0000-4000-8000-0000000fa003', '안개C', true, 'seoul')
on conflict (id) do update set nickname = excluded.nickname, region = excluded.region;

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u, ''), true),
         set_config('request.jwt.claims', case when u is null then '{"role":"anon"}' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
-- clears a run by drawing every line of its answer (read here as the database owner, as a test only)
create function pg_temp.solve(run uuid) returns jsonb language plpgsql as $$
declare ans text := (select answer from public.fog_runs where id = run); e int; r jsonb; batch jsonb := '[]';
begin
  for e in 0 .. char_length(ans) - 1 loop
    continue when substr(ans, e + 1, 1) <> '1';
    batch := batch || jsonb_build_array(jsonb_build_array(e, 1));
    if jsonb_array_length(batch) = 20 then r := public.fog_move(run, batch, null); batch := '[]'; end if;
  end loop;
  if jsonb_array_length(batch) > 0 then r := public.fog_move(run, batch, null); end if;
  return r -> 'view';
end $$;
-- one wrong move on a run (an edge that has no line, drawn as a line)
create function pg_temp.miss(run uuid) returns jsonb language plpgsql as $$
declare f public.fog_runs; e int;
begin
  select * into f from public.fog_runs where id = run;
  select i - 1 into e from generate_series(1, char_length(f.answer)) i where substr(f.answer, i, 1) = '0' and substr(f.known, i, 1) = '.' limit 1;
  return public.fog_move(run, jsonb_build_array(jsonb_build_array(e, 1)), null) -> 'view';
end $$;
create function pg_temp.expect(sql text, err text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected %: %', err, sql;
exception when raise_exception then
  if sqlerrm <> err then raise; end if;
end $$;

-- ═══ Part 1: the season boundary ══════════════════════════════════════════════════════════════════════════════════
do $$
declare cur integer; s public.rw_seasons; v jsonb; before_unused int; n_cells int;
begin
  if (select fog_from from public.rw_settings where id) <> 20261221 then raise exception 'fog_from is not 20261221'; end if;
  -- the season running now (the week of 2026-12-14 at the time of writing) opens as it always has
  cur := public.rw_ensure_season();
  if cur >= 20261221 then raise exception 'this part needs a week before 2026-12-21 (now %)', cur; end if;
  select * into s from public.rw_seasons where id = cur;
  if s.fog then raise exception 'the running season is fog'; end if;
  if (select count(*) from public.rw_cells where season = cur and challenge_id is not null and fog_board is null) <> 121 then raise exception 'running season boards'; end if;
  perform pg_temp.as_user('00000000-0000-4000-8000-0000000fa001');
  v := public.rw_start(5);
  if v ? 'fog' or v ->> 'challenge' is null or not exists (select 1 from public.slither_runs r where r.id = (v ->> 'run')::uuid and r.kind = 'region') then
    raise exception 'running season start is not an ordinary run: %', v;
  end if;
  if (public.rw_state() -> 'season' ->> 'fog')::boolean then raise exception 'rw_state says fog'; end if;
  if not (public.rw_state() -> 'cells' -> 5 ->> 6)::boolean then raise exception 'ordinary tried flag'; end if;
  if public.rw_my_fog_run() is not null then raise exception 'fog run on an ordinary season'; end if;

  -- the season of 2026-12-21 opens on fog boards, one per cell, of the cell's size
  select count(*) into before_unused from public.fog_boards where purpose = 'region' and not used;
  perform public.rw_create_season(20261221, '2026-12-21 00:00+09', '2026-12-28 00:00+09');
  select * into s from public.rw_seasons where id = 20261221;
  if not s.fog then raise exception '20261221 is not fog'; end if;
  select count(*) into n_cells from public.rw_cells c join public.fog_boards b on b.id = c.fog_board
   where c.season = 20261221 and c.challenge_id is null and b.purpose = 'region' and b.used and b.n = c.dots - 1;
  if n_cells <> 121 then raise exception '20261221 fog boards: %', n_cells; end if;
  if (select count(distinct fog_board) from public.rw_cells where season = 20261221) <> 121 then raise exception 'a board used twice'; end if;
  if before_unused - (select count(*) from public.fog_boards where purpose = 'region' and not used) <> 121 then raise exception 'boards taken'; end if;
  if exists (select 1 from public.slither_challenges where id like 'rw20261221-%') then raise exception 'slither boards made for a fog season'; end if;
  -- the season before is untouched
  if (select fog from public.rw_seasons where id = cur) or (select count(*) from public.rw_cells where season = cur and fog_board is not null) > 0 then
    raise exception 'the running season changed';
  end if;
  raise notice 'season %: ordinary (121 slither boards); season 20261221: fog (121 fog boards: % of 10×10, % of 11×11, % of 12×12)', cur,
    (select count(*) from public.rw_cells where season = 20261221 and dots = 11), (select count(*) from public.rw_cells where season = 20261221 and dots = 12),
    (select count(*) from public.rw_cells where season = 20261221 and dots = 13);
end $$;

-- a short pool: the season opens on ordinary boards and takes no fog board
create temp table held_boards as select id from public.fog_boards where purpose = 'region' and not used and n = 12;
update public.fog_boards set used = true where id in (select id from held_boards);
do $$
begin
  perform public.rw_create_season(20261228, '2026-12-28 00:00+09', '2027-01-04 00:00+09');
  if (select fog from public.rw_seasons where id = 20261228) then raise exception 'short pool made a fog season'; end if;
  if (select count(*) from public.rw_cells where season = 20261228 and challenge_id is not null and fog_board is null) <> 121 then raise exception 'short pool boards'; end if;
end $$;
update public.fog_boards set used = false where id in (select id from held_boards);

-- ═══ Part 2: a fog season played (the running week made a fog season, for the test only) ══════════════════════════════
delete from public.rw_seasons;
update public.rw_settings set fog_from = 20200101;
create temp table t (k text primary key, v text);
do $$
declare cur integer; v jsonb; w jsonb; run uuid; runB uuid; cA public.rw_cells; ms0 int;
  A text := '00000000-0000-4000-8000-0000000fa001'; B text := '00000000-0000-4000-8000-0000000fa002'; C text := '00000000-0000-4000-8000-0000000fa003';
begin
  cur := public.rw_ensure_season();
  insert into t values ('season', cur::text);
  if not (select fog from public.rw_seasons where id = cur) then raise exception 'test season is not fog'; end if;

  -- A claims the empty corner (0,0): a fog run, no hint, no answer, most numbers hidden
  perform pg_temp.as_user(A);
  if not (public.rw_state() -> 'season' ->> 'fog')::boolean then raise exception 'rw_state fog flag'; end if;
  v := public.rw_start(0);
  run := (v ->> 'run')::uuid;
  if not (v ->> 'fog')::boolean or v ? 'challenge' or (v -> 'view' ->> 'maxHints')::int <> 0 or v -> 'view' -> 'answer' <> 'null'::jsonb then raise exception 'fog start: %', v; end if;
  if (v -> 'view' ->> 'n')::int <> 10 or position('?' in v -> 'view' ->> 'shown') = 0 then raise exception 'fog start board'; end if;
  if v::text ~ (select answer from public.fog_runs where id = run) then raise exception 'answer in the start reply'; end if;
  perform pg_temp.expect(format('select public.fog_hint(%L, 0, null)', run), 'no_hints');
  w := pg_temp.miss(run);
  if (w ->> 'mistakes')::int <> 1 or (w ->> 'lives')::int <> 2 then raise exception 'miss'; end if;
  w := pg_temp.solve(run);
  if not (w ->> 'over')::boolean or w ->> 'result' <> 'clear' or w -> 'outcome' ->> 'result' <> 'claim' or w -> 'answer' <> 'null'::jsonb then raise exception 'A claim: %', w; end if;
  select * into cA from public.rw_cells where season = cur and idx = 0;
  if cA.owner <> 'seoul' or cA.holder <> A::uuid or cA.holder_ms <> (w ->> 'scoreMs')::int or cA.holder_ms < 30000 then raise exception 'cell 0 after claim'; end if;
  if not exists (select 1 from public.rw_log where season = cur and idx = 0 and kind = 'claim' and run_id = run) then raise exception 'claim log'; end if;
  if not exists (select 1 from public.game_results where id = run and game = 'fog_slither' and detail ->> 'mode' = 'region' and (detail ->> 'took')::boolean) then raise exception 'game_results region'; end if;
  perform pg_temp.expect('select public.rw_start(0)', 'tried');
  if not (public.rw_state() -> 'cells' -> 0 ->> 6)::boolean then raise exception 'tried flag'; end if;
  if not exists (select 1 from public.profile_icons where user_id = A::uuid and icon in ('rw-join', 'rw-badge') having count(*) = 2) then raise exception 'A icons'; end if;

  -- B (another region) can't reach (0,0) until B holds land next to it; then a faster clear takes it
  perform pg_temp.as_user(B);
  perform pg_temp.expect('select public.rw_start(0)', 'not_adjacent');
  v := public.rw_start(1);
  w := pg_temp.solve((v ->> 'run')::uuid);
  if w -> 'outcome' ->> 'result' <> 'claim' then raise exception 'B claim 1: %', w; end if;
  v := public.rw_start(0);
  runB := (v ->> 'run')::uuid;
  if (v ->> 'target_ms')::int <> cA.holder_ms or v ->> 'owner' <> 'seoul' then raise exception 'B target'; end if;
  w := pg_temp.solve(runB);
  if w -> 'outcome' ->> 'result' <> 'capture' then raise exception 'B capture: %', w; end if;
  if (select owner from public.rw_cells where season = cur and idx = 0) <> 'busan' then raise exception 'cell 0 not busan'; end if;
  if not exists (select 1 from public.rw_retries where season = cur and idx = 0 and user_id = A::uuid and used_at is null) then raise exception 'A retake'; end if;
  insert into t values ('runB', runB::text);
end $$;

-- a rebuild from the season's counted runs gives the same map
create temp table snap as select idx, owner, holder, holder_ms from public.rw_cells where season = (select v::int from t where k = 'season');
do $$
declare cur int := (select v::int from t where k = 'season'); res jsonb;
begin
  res := public.rw_rebuild_season(cur);
  if exists (select idx, owner, holder, holder_ms from public.rw_cells where season = cur except select * from snap)
     or exists (select * from snap except select idx, owner, holder, holder_ms from public.rw_cells where season = cur) then
    raise exception 'rebuild changed the map: %', res;
  end if;
  if (res ->> 'claim')::int <> 2 or (res ->> 'capture')::int <> 1 then raise exception 'rebuild counts: %', res; end if;
end $$;

do $$
declare cur int := (select v::int from t where k = 'season'); v jsonb; w jsonb; run uuid; g public.rw_retries;
  A text := '00000000-0000-4000-8000-0000000fa001'; C text := '00000000-0000-4000-8000-0000000fa003';
begin
  -- A's retake: a new board of the same size, theirs alone; a faster clear takes the cell back
  update public.rw_cells set holder_ms = 3600000 where season = cur and idx = 0; -- (test) a slow record to beat
  perform pg_temp.as_user(A);
  v := public.rw_start(0);
  run := (v ->> 'run')::uuid;
  select * into g from public.rw_retries where season = cur and idx = 0 and user_id = A::uuid;
  if not (v ->> 'retry')::boolean or g.used_at is null or g.fog_board is null
     or g.fog_board = (select fog_board from public.rw_cells where season = cur and idx = 0)
     or (select board_id from public.fog_runs where id = run) <> g.fog_board
     or (select n from public.fog_boards where id = g.fog_board) <> 10 then raise exception 'retake board: %', v; end if;
  w := pg_temp.solve(run);
  if w -> 'outcome' ->> 'result' <> 'capture' or not (w -> 'outcome' ->> 'retry')::boolean then raise exception 'retake capture: %', w; end if;
  if (select owner from public.rw_cells where season = cur and idx = 0) <> 'seoul' or not (select holder_retry from public.rw_cells where season = cur and idx = 0) then raise exception 'retake cell'; end if;
  perform pg_temp.expect('select public.rw_start(0)', 'tried');

  -- C leaves the board for 5 s or more: over, not counted, no second try
  perform pg_temp.as_user(C);
  v := public.rw_start(22);
  run := (v ->> 'run')::uuid;
  perform public.fog_away(run, false);
  perform public.fog_away(run, false); -- a second report keeps the first time
  update public.fog_runs set away_at = away_at - interval '6 seconds' where id = run;
  w := public.fog_away(run, true);
  if not (w ->> 'left')::boolean or w -> 'view' ->> 'ended' <> 'away' or w -> 'view' -> 'region' ->> 'flag' <> 'left_board'
     or w -> 'view' -> 'outcome' ->> 'result' <> 'no_clear' then raise exception 'away 6 s: %', w; end if;
  if (select owner from public.rw_cells where season = cur and idx = 22) is not null then raise exception 'away took a cell'; end if;
  perform pg_temp.expect('select public.rw_start(22)', 'tried');

  -- back within 5 s: the run goes on and can still take the cell
  v := public.rw_start(23);
  run := (v ->> 'run')::uuid;
  perform public.fog_away(run, false);
  w := public.fog_away(run, true);
  if (w ->> 'left')::boolean or (w -> 'view' ->> 'over')::boolean or (select away_at from public.fog_runs where id = run) is not null
     or (select away_n from public.fog_runs where id = run) <> 1 then raise exception 'away short: %', w; end if;
  -- a leave with no return is void the next time the run is looked at
  perform public.fog_away(run, false);
  update public.fog_runs set away_at = away_at - interval '10 seconds' where id = run;
  w := public.rw_my_fog_run();
  if not (w ->> 'left')::boolean or not (w ->> 'over')::boolean then raise exception 'my run after a long leave: %', w; end if;

  -- carrying on; starting another cell ends the open one
  v := public.rw_start(24);
  run := (v ->> 'run')::uuid;
  w := public.rw_my_fog_run();
  if (w ->> 'run')::uuid <> run or (w ->> 'idx')::int <> 24 or (w ->> 'over')::boolean then raise exception 'my fog run: %', w; end if;
  v := public.rw_start(25);
  if (select ended from public.fog_runs where id = run) <> 'left' then raise exception 'open run not ended'; end if;
  run := (v ->> 'run')::uuid;
  -- after 3 hours: over, not counted
  update public.fog_runs set started_at = started_at - interval '3 hours 1 minute' where id = run;
  w := public.fog_view(run, null);
  if w ->> 'ended' <> 'slow' or w -> 'outcome' ->> 'result' <> 'no_clear' then raise exception '3 hours: %', w; end if;
  -- three misses: lamps out; give-up: no answer
  v := public.rw_start(26);
  run := (v ->> 'run')::uuid;
  perform pg_temp.miss(run); perform pg_temp.miss(run);
  w := pg_temp.miss(run);
  if w ->> 'ended' <> 'lamps' or w -> 'answer' <> 'null'::jsonb then raise exception 'lamps: %', w; end if;
  v := public.rw_start(27);
  w := public.fog_giveup((v ->> 'run')::uuid, null);
  if w ->> 'ended' <> 'giveup' or w -> 'answer' <> 'null'::jsonb or position('?' in w ->> 'shown') = 0 then raise exception 'give-up: %', w; end if;
  if exists (select 1 from public.rw_cells where season = cur and idx between 22 and 27 and owner is not null) then raise exception 'a failed run took a cell'; end if;
  -- another member's run can't be touched
  perform pg_temp.as_user(A);
  perform pg_temp.expect(format('select public.fog_away(%L, false)', (v ->> 'run')), 'not_found');
end $$;

-- the browser roles: guests can't call the member RPCs; nobody reads the tables or the helpers
set local role anon;
do $$ begin
  begin perform public.rw_my_fog_run(); raise exception 'anon my run'; exception when insufficient_privilege then null; end;
  begin perform public.fog_away(gen_random_uuid(), false); raise exception 'anon away'; exception when insufficient_privilege then null; end;
  begin perform public.rw_fog_board(11::smallint); raise exception 'anon board'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
do $$ begin
  begin perform public.rw_fog_fill(1); raise exception 'member fill'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.fog_boards; raise exception 'member reads boards'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.fog_runs; raise exception 'member reads runs'; exception when insufficient_privilege then null; end;
end $$;
reset role;

select 'rw fog trial ok';
rollback;
