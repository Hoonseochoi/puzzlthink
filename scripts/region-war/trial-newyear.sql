-- 지역대전 새해판 trial body (run through trial-newyear.sh). Every check raises on failure. Ends with rollback.
-- The clock cannot be moved in SQL, so "this week" stands in for the week of 12/28: the settings' season numbers are set
-- to this week's Monday, the old season ends a minute ago, and rw_tick does the rest, as cron will at 00:00.
insert into public.rw_teams (id, sort, name_ko, name_en) values
  ('seoul', 1, '서울', 'Seoul'), ('gyeonggi', 2, '경기', 'Gyeonggi'), ('incheon', 3, '인천', 'Incheon'),
  ('busan', 4, '부산·울산·경남', 'Busan·Ulsan·Gyeongnam'), ('daegu', 5, '대구·경북', 'Daegu·Gyeongbuk'),
  ('chungcheong', 6, '대전·세종·충청', 'Daejeon·Sejong·Chungcheong'), ('honam', 7, '광주·전라', 'Gwangju·Jeolla'),
  ('gangwon_jeju', 8, '강원·제주', 'Gangwon·Jeju'), ('overseas', 9, '해외', 'Overseas') on conflict (id) do nothing;
delete from public.rw_seasons;
insert into auth.users (id, email, aud, role) select ('00000000-0000-4000-8000-00000000a70' || g)::uuid, 'pt' || g || '@test.invalid', 'authenticated', 'authenticated' from generate_series(1, 4) g on conflict do nothing;
insert into public.profiles (id, nickname, show_in_hall, region) values
  ('00000000-0000-4000-8000-00000000a701', '띵크A', true, 'seoul'), ('00000000-0000-4000-8000-00000000a702', '띵크B', true, 'busan'),
  ('00000000-0000-4000-8000-00000000a703', '띵크C', true, 'honam'), ('00000000-0000-4000-8000-00000000a704', '띵크D', true, 'seoul')
on conflict (id) do update set nickname = excluded.nickname, region = excluded.region;
insert into public.rw_blocked (user_id, reason) values ('00000000-0000-4000-8000-00000000a704', 'trial') on conflict do nothing;

create function pg_temp.u(k int) returns text language sql as $$ select '00000000-0000-4000-8000-00000000a70' || k $$;
create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u, ''), true),
         set_config('request.jwt.claims', case when u is null then '{"role":"anon"}' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.expect(sql text, err text) returns void language plpgsql as $$
begin
  execute sql; raise exception 'expected %: %', err, sql;
exception when others then if sqlerrm <> err then raise exception 'wanted "%", got "%"', err, sqlerrm; end if;
end $$;
create function pg_temp.fog_solve(run uuid) returns jsonb language plpgsql as $$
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
/** The moves of a player who solves a rw_runs board in p_ms, with a player's uneven pace (null cells left out: `skip`). */
create function pg_temp.steps(run uuid, p_ms int, skip int default 0) returns jsonb language plpgsql as $$
declare r public.rw_runs; b public.rw_boards; ans text; outv jsonb := '[]'; k int; m int; o int; a int; p text; want int[]; got int[]; list int[]; ts int[];
begin
  select * into r from public.rw_runs where id = run; select * into b from public.rw_boards where id = r.board_id;
  if r.game = 'snug' then
    ans := public.snug_orient(b.answer, r.sym); m := char_length(b.puzzle ->> 'pieces') - skip;
    for k in 1 .. m loop
      p := substr(b.puzzle ->> 'pieces', k, 1); got := null;
      select array_agg(i - 1 order by i) into want from generate_series(1, r.n * r.n) i where substr(ans, i, 1) = p;
      <<find>> for o in 0 .. 7 loop for a in 0 .. r.n * r.n - 1 loop
        select array_agg(x order by x) into got from unnest(public.snug_cells(r.n, ascii(p) - 97, o, a)) x;
        if got = want then outv := outv || jsonb_build_array(jsonb_build_array(1, ascii(p) - 97, a, o, greatest(p_ms * k / m - 500, k * 10))); exit find; end if;
      end loop; end loop;
      if got is distinct from want then raise exception 'no place for % in %', p, ans; end if;
    end loop;
    return outv;
  end if;
  select array_agg(i - 1 order by i) into list from generate_series(1, length(b.answer)) i where substr(b.answer, i, 1) = '1';
  m := array_length(list, 1) - skip;
  select array_agg(x order by x) into ts from (select (10 + random() * (p_ms - 400))::int x from generate_series(1, m)) q;
  for k in 1 .. m loop outv := outv || jsonb_build_array(jsonb_build_array(list[k], 1, ts[k])); end loop;
  return outv;
end $$;
/** Player k plays cell idx to the end in p_ms (3개의 문: until p_rooms doors are passed). Returns what the cell did. */
create function pg_temp.play(k int, p_idx int, p_ms int, p_rooms int default 5) returns text language plpgsql as $$
declare v jsonb; run uuid; tries int := 0;
begin
  perform pg_temp.as_user(pg_temp.u(k));
  v := public.rw_start(p_idx); run := (v ->> 'run')::uuid;
  if v ? 'td' then
    loop
      update public.td_runs set rooms = p_rooms - 1, last_at = clock_timestamp() - interval '2 s' where id = run;
      v := public.rw_td_pick(run, 0);
      if (v ->> 'pass')::boolean then return 'td/' || (v -> 'region' ->> 'result'); end if;
      tries := tries + 1; if tries > 60 then raise exception 'no door passed'; end if;
      v := public.rw_start(p_idx); run := (v ->> 'run')::uuid;
    end loop;
  elsif v ? 'fog' then
    update public.fog_runs set started_at = clock_timestamp() - p_ms * interval '1 ms' where id = run;
    v := pg_temp.fog_solve(run); return 'fog/' || (v -> 'outcome' ->> 'result');
  elsif v ? 'rb' then
    if v -> 'puzzle' is null or v::text like '%answer%' or v ? 'board_id' then raise exception 'start payload: %', v; end if;
    update public.rw_runs set started_at = clock_timestamp() - p_ms * interval '1 ms' where id = run;
    v := public.rw_board_finish(run, pg_temp.steps(run, p_ms), p_ms);
    return (v ->> 'game') || '/' || coalesce(v -> 'region' ->> 'result', v ->> 'why', v ->> 'ended') || coalesce('/' || (v ->> 'flag'), '');
  end if;
  update public.slither_runs set started_at = now() - p_ms * interval '1 ms' where id = run;
  v := public.slither_finish_checked(run, pg_temp.u(k)::uuid, true, 0, null, 100, 0, p_ms);
  update public.slither_runs set finished_at = clock_timestamp() where id = run;
  return 'slither/' || (v -> 'region' ->> 'result');
end $$;
create function pg_temp.variety(p_season int) returns int language sql as $$ -- the fewest different games in five cells in a row
  select min(n)::int from (select count(distinct c.game) n from generate_series(0, 10) r cross join generate_series(0, 10) q cross join (values (0, 1), (1, 0), (1, 1), (1, -1)) d(dr, dc) cross join generate_series(0, 4) k
    join public.rw_cells c on c.season = p_season and c.idx = (r + dr * k) * 11 + q + dc * k
    where r + dr * 4 <= 10 and q + dc * 4 between 0 and 10 group by r, q, dr, dc) x $$;

-- ═══ 1. 00:00: the old season ends, is settled, and the eight-game season opens by itself ═══
do $$
declare wk int := to_char(date_trunc('week', now() at time zone 'Asia/Seoul'), 'YYYYMMDD')::int; s public.rw_seasons; v jsonb;
begin
  if (select (eight_from, edition, edition_from, edition_to)::text from public.rw_settings where id) <> '(20261228,ny27,20261228,20261228)' then raise exception 'defaults'; end if;
  -- the season before: three games, as now
  update public.rw_settings set pt_from = 20200101, eight_from = 99999999, edition_from = wk, edition_to = wk where id;
  perform public.rw_create_season(20261220, now() - interval '7 days', now() - interval '1 minute');
  if (select mode || eight || coalesce(edition, '-') from public.rw_seasons where id = 20261220) <> 'ptfalse-' then raise exception 'old season'; end if;
  insert into public.rw_members (season, user_id, team, tries) values (20261220, pg_temp.u(3)::uuid, 'honam', 1);
  update public.rw_cells set owner = 'honam', holder = pg_temp.u(3)::uuid, holder_ms = 1000 where season = 20261220 and idx = 60;
  update public.rw_settings set eight_from = wk where id;
  perform public.rw_tick();
  select * into s from public.rw_seasons where id = 20261220;
  if s.finalized_at is null or s.winner <> 'honam' then raise exception 'old season not settled: %', row_to_json(s); end if;
  if not exists (select 1 from public.profile_icons where user_id = pg_temp.u(3)::uuid and icon = 'rw-pt1') then raise exception 'old winner icon'; end if;
  select * into s from public.rw_seasons where id = wk;
  if not found or not s.eight or s.mode <> 'pt' or s.edition <> 'ny27' then raise exception 'new season: %', row_to_json(s); end if;
  if s.ends_at - s.starts_at <> interval '7 days' then raise exception 'length'; end if;
  if pg_temp.variety(wk) <> 5 then raise exception 'variety %', pg_temp.variety(wk); end if;
  if (select count(*) from public.rw_cells where season = wk and game = 'td') <> 5 or (select count(*) from public.rw_cells where season = wk and game = 'hexslither' and dots = 7) <> 5 then raise exception 'rare cells'; end if;
  if (select count(*) from public.rw_cells where season = wk and hard and score = 3) <> 13 then raise exception 'hard cells'; end if;
  if (select game || score from public.rw_cells where season = wk and idx = 60) <> 'hexslither5' then raise exception 'throne'; end if;
  if exists (select 1 from public.rw_cells c left join public.rw_boards b on b.id = c.board_id where c.season = wk and c.game in ('lightup','nonogram','snug','colorlink','hexslither')
              and (b.id is null or b.game <> c.game or b.n <> c.dots or (b.tier = 'hard') <> c.hard or b.used_season <> wk)) then raise exception 'a cell has the wrong board'; end if;
  if exists (select 1 from public.rw_cells c join public.fog_boards f on f.id = c.fog_board where c.season = wk and (f.n <> c.dots - 1 or not f.used)) then raise exception 'fog size'; end if;
  if exists (select 1 from public.rw_cells c join public.slither_challenges h on h.id = c.challenge_id where c.season = wk and not exists (select 1 from public.rw_seed_pool p where p.private and p.seed = h.seed and p.used_season = wk)) then raise exception 'a slitherlink cell without a private seed'; end if;
  perform pg_temp.as_user(null); v := public.rw_state();
  if (v -> 'season' ->> 'eight') <> 'true' or (v -> 'season' ->> 'edition') <> 'ny27' or jsonb_array_length(v -> 'cells' -> 0) <> 12 then raise exception 'rw_state: %', v -> 'season'; end if;
  if (public.rw_glance() ->> 'edition') <> 'ny27' then raise exception 'rw_glance'; end if;
  raise notice 'part 1 ok: season % open, % (dots/score/cells)', wk, (select string_agg(g || ' ' || n, ', ' order by g) from (select game || ' ' || dots || '/' || score g, count(*) n from public.rw_cells where season = wk group by 1) x);
end $$;

-- ═══ 2. one cell of every game (ordinary and 3-point): claim, a faster capture, the retake; a slower try does nothing ═══
do $$
declare cur int := public.rw_ensure_season(); x record; a text; b text; c text; d text;
begin
  for x in select distinct on (game, hard) idx, game, hard, score from public.rw_cells where season = cur order by game, hard, idx desc loop
    a := pg_temp.play(1, x.idx, 900000, 5); d := pg_temp.play(3, x.idx, 1000000, 5); b := pg_temp.play(2, x.idx, 700000, 6);
    if a <> x.game || '/claim' or b <> x.game || '/capture' then raise exception 'cell % %: % % % %', x.idx, x.game, a, d, b, (select jsonb_agg(signals) from public.rw_runs where season = cur and idx = x.idx); end if;
    c := pg_temp.play(1, x.idx, 600000, 7);
    if a <> x.game || '/claim' or b <> x.game || '/capture' or c <> x.game || '/capture' or d not in (x.game || '/too_slow', 'td/below') then raise exception 'cell % %: % % % %', x.idx, x.game, a, d, b, c; end if;
    if (select owner || (holder_ms between 600000 and 604000 or game = 'td')::text || (holder_retry or game = 'td')::text from public.rw_cells where season = cur and idx = x.idx) <> 'seoultruetrue' then raise exception 'cell after: %', (select row_to_json(z) from public.rw_cells z where season = cur and idx = x.idx); end if;
    if x.game <> 'td' then
      perform pg_temp.as_user(pg_temp.u(1)); perform pg_temp.expect(format('select public.rw_start(%s)', x.idx), 'tried');
      if not (public.rw_state() -> 'cells' -> x.idx ->> 6)::boolean then raise exception 'tried flag'; end if;
    end if;
    raise notice 'part 2: %', format('%-10s %-6s idx %-3s claim → slower → capture → retake ok', x.game, case when x.hard then 'hard' else '' end, x.idx);
  end loop;
  if not exists (select 1 from public.profile_icons where user_id = pg_temp.u(1)::uuid and icon = 'rw-ny27') then raise exception 'rw-ny27 not given'; end if;
end $$;

-- ═══ 3. what must not count ═══
do $$
declare cur int := public.rw_ensure_season(); x record; v jsonb; run uuid; w jsonb;
begin
  for x in select distinct on (game) idx, game from public.rw_cells c where season = cur and board_id is not null and not hard and owner is null order by game, idx loop
    perform pg_temp.as_user(pg_temp.u(1)); v := public.rw_start(x.idx); run := (v ->> 'run')::uuid;
    -- an unfinished board, nonsense and someone else: the run stays open and the cell empty
    update public.rw_runs set started_at = clock_timestamp() - interval '10 min' where id = run;
    w := public.rw_board_finish(run, pg_temp.steps(run, 600000, 1), 600000); if (w ->> 'over')::boolean or w ->> 'why' <> 'unsolved' then raise exception 'unfinished board: %', w; end if;
    foreach w in array array['[]'::jsonb, '{"a":1}', '[[0,1]]', '[[99999,1,5]]', '[["x","y","z"]]', '[[1,1,5,0,-4]]', '[[0,7,99999999]]', 'null'] loop
      w := public.rw_board_finish(run, w, 1); if (w ->> 'over')::boolean or coalesce(w ->> 'why', '') = '' then raise exception 'nonsense taken: %', w; end if;
    end loop;
    perform pg_temp.as_user(pg_temp.u(2)); perform pg_temp.expect(format('select public.rw_board_finish(%L, ''[]'', 1)', run), 'not_found');
    -- away 3 s: goes on (time runs); away 6 s: over, not counted
    perform pg_temp.as_user(pg_temp.u(1));
    perform public.rw_board_away(run, false, pg_temp.steps(run, 600000, 2)); update public.rw_runs set away_at = away_at - interval '3 s' where id = run;
    w := public.rw_board_away(run, true); if (w ->> 'over')::boolean then raise exception 'away 3 s ended it'; end if;
    w := public.rw_my_board_run(); if w ->> 'run' <> run::text or jsonb_array_length(w -> 'steps') < 3 then raise exception 'carry on: %', w; end if;
    perform public.rw_board_away(run, false); update public.rw_runs set away_at = away_at - interval '6 s' where id = run;
    w := public.rw_board_finish(run, pg_temp.steps(run, 600000), 600000);
    if not (w ->> 'left')::boolean or w ->> 'flag' <> 'left_board' or w -> 'region' ->> 'result' <> 'no_clear' then raise exception 'away 6 s: %', w; end if;
    if (select owner from public.rw_cells where season = cur and idx = x.idx) is not null then raise exception 'a left run took the cell'; end if;
    perform pg_temp.expect(format('select public.rw_start(%s)', x.idx), 'tried');
    -- solved faster than anyone can: kept, flagged, not counted
    perform pg_temp.as_user(pg_temp.u(2)); v := public.rw_start(x.idx); run := (v ->> 'run')::uuid;
    update public.rw_runs set started_at = clock_timestamp() - interval '3 s' where id = run;
    w := public.rw_board_finish(run, pg_temp.steps(run, 3000), 3000);
    if w ->> 'flag' is null or w -> 'region' ->> 'result' <> 'no_clear' then raise exception 'too fast: %', w; end if;
    -- giving up; and a page that died without a word
    perform pg_temp.as_user(pg_temp.u(3)); v := public.rw_start(x.idx); run := (v ->> 'run')::uuid;
    if x.game = 'snug' then update public.rw_runs set seen_at = clock_timestamp() - interval '40 s' where id = run; w := public.rw_my_board_run(); if not (w ->> 'left')::boolean then raise exception 'dead page: %', w; end if;
    else w := public.rw_board_giveup(run); if w ->> 'ended' <> 'giveup' then raise exception 'giveup'; end if; end if;
    if (select owner from public.rw_cells where season = cur and idx = x.idx) is not null then raise exception 'cell taken'; end if;
    raise notice 'part 3: % ok', x.game;
  end loop;
end $$;
do $$
declare cur int := public.rw_ensure_season(); ids int[]; v jsonb; f text;
begin
  select array_agg(idx) into ids from (select idx from public.rw_cells c where season = cur and board_id is not null and owner is null
     and not exists (select 1 from public.rw_runs r where r.season = cur and r.idx = c.idx) order by idx limit 2) z;
  perform pg_temp.as_user(pg_temp.u(3)); v := public.rw_start(ids[1]); perform public.rw_start(ids[2]);
  if (select ended from public.rw_runs where id = (v ->> 'run')::uuid) <> 'left' then raise exception 'the first run is still open'; end if;
  perform public.rw_run_leave(pg_temp.u(3)::uuid);
  perform pg_temp.as_user(pg_temp.u(4)); perform pg_temp.expect(format('select public.rw_start(%s)', ids[1]), 'blocked');
  -- who may call what
  foreach f in array array['rw_board_finish(uuid,jsonb,integer)', 'rw_board_away(uuid,boolean,jsonb)', 'rw_board_save(uuid,jsonb)', 'rw_board_giveup(uuid)', 'rw_my_board_run()'] loop
    if has_function_privilege('anon', 'public.' || f, 'execute') or not has_function_privilege('authenticated', 'public.' || f, 'execute') then raise exception 'grants of %', f; end if;
  end loop;
  foreach f in array array['rw_board_pick(text,boolean,integer)', 'rw_eight_fill(integer)', 'rw_run_end(public.rw_runs,text,text,integer,text,jsonb,jsonb)', 'rw_run_replay(public.rw_runs,jsonb,integer)', 'rw_run_view(public.rw_runs)', 'rw_board_start(public.rw_cells,text)', 'rw_pool_status()', 'rw_on_finish(uuid,text,uuid,boolean,integer,integer)'] loop
    if has_function_privilege('authenticated', 'public.' || f, 'execute') or has_function_privilege('anon', 'public.' || f, 'execute') then raise exception 'open: %', f; end if;
  end loop;
  foreach f in array array['rw_boards', 'rw_layouts', 'rw_runs'] loop
    if has_table_privilege('authenticated', 'public.' || f, 'select') or has_table_privilege('anon', 'public.' || f, 'select') then raise exception 'readable: %', f; end if;
  end loop;
  raise notice 'part 3 ok';
end $$;

-- ═══ 4. five in a row = five different games = +5; the standings ═══
do $$
declare cur int := public.rw_ensure_season(); base int; line int[]; i int; t jsonb; s0 int; games text[] := '{}';
begin
  -- a five-line nobody has touched, that would not lengthen another
  select z.l into line from (select array[r*11+q, r*11+q+1, r*11+q+2, r*11+q+3, r*11+q+4] l from generate_series(0, 10) r, generate_series(0, 6) q) z
   where not exists (select 1 from public.rw_cells c where c.season = cur and c.idx = any (z.l) and (c.owner is not null or c.game = 'td' or exists (select 1 from public.rw_runs r where r.season = cur and r.idx = c.idx))) limit 1;
  perform pg_temp.as_user(null);
  select coalesce((select bonus from public.rw_team_bonus(cur) where team = 'honam'), 0) into base;
  foreach i in array line loop games := games || split_part(pg_temp.play(3, i, 800000), '/', 1); end loop;
  if (select count(distinct g) from unnest(games) g) <> 5 then raise exception 'line games: %', games; end if;
  if (select bonus from public.rw_team_bonus(cur) where team = 'honam') <> base + 5 then raise exception 'bonus %', (select bonus from public.rw_team_bonus(cur) where team = 'honam'); end if;
  perform pg_temp.as_user(null);
  select x into t from jsonb_array_elements(public.rw_state() -> 'teams') x where x ->> 'team' = 'honam';
  if (t ->> 'score')::int <> (t ->> 'cell_score')::int + 5 or (t ->> 'cell_score')::int <> (select sum(score) from public.rw_cells where season = cur and owner = 'honam') then raise exception 'standing: %', t; end if;
  raise notice 'part 4 ok: % took % → +5, standing %', 'honam', games, (select string_agg((x ->> 'team') || ' ' || (x ->> 'score'), ', ') from jsonb_array_elements(public.rw_state() -> 'teams') x where (x ->> 'score')::int > 0);
end $$;

-- ═══ 5. rebuilding the season from its runs gives the same map; the season's end ═══
do $$
declare cur int := public.rw_ensure_season(); before text; after text; w text;
begin
  select string_agg(idx || owner || holder || holder_ms, ',' order by idx) into before from public.rw_cells where season = cur and owner is not null;
  raise notice 'part 5: rebuild %', public.rw_rebuild_season(cur);
  select string_agg(idx || owner || holder || holder_ms, ',' order by idx) into after from public.rw_cells where season = cur and owner is not null;
  if before is distinct from after then raise exception 'rebuild differs:% %', E'\n' || before, E'\n' || after; end if;
  update public.rw_seasons set ends_at = now() where id = cur;
  perform public.rw_finalize(cur);
  select winner into w from public.rw_seasons where id = cur;
  if w <> 'seoul' then raise exception 'winner %', w; end if;
  if not exists (select 1 from public.profile_icons where user_id = pg_temp.u(1)::uuid and icon = 'rw-ny27-1') or exists (select 1 from public.profile_icons where user_id = pg_temp.u(1)::uuid and icon = 'rw-pt1') then raise exception 'winner icon'; end if;
  if exists (select 1 from public.profile_icons where user_id = pg_temp.u(2)::uuid and icon = 'rw-ny27-1') then raise exception 'loser has the winner icon'; end if;
  raise notice 'part 5 ok: winner %, results %', w, (select string_agg(place || '. ' || team || ' ' || score || ' (+' || bonus || ')', ', ' order by place) from public.rw_results where season = cur and score > 0);
end $$;

-- ═══ 6. the weeks after: the deals still unused, then turned ones, then (no boards, no deal) a map that still opens ═══
do $$
declare k int; v int; n int := (select count(*)::int from public.rw_layouts where used_season is null) + 3; s public.rw_seasons;
begin
  for k in 1 .. n loop
    delete from public.rw_seasons where id >= 20270100; update public.rw_boards set used_season = null where used_season >= 20270100;
    update public.fog_boards f set used = false where not exists (select 1 from public.rw_cells c where c.fog_board = f.id) and not exists (select 1 from public.rw_retries c where c.fog_board = f.id); -- this trial's pools are small
    v := 20270100 + k; perform public.rw_create_season(v, now(), now() + interval '7 days');
    select * into s from public.rw_seasons where id = v;
    if not s.eight or s.edition is not null then raise exception 'week %: %', k, row_to_json(s); end if;
    if pg_temp.variety(v) <> 5 then raise exception 'week % variety %', k, pg_temp.variety(v); end if;
    if (select count(*) from public.rw_cells where season = v and hard) <> 13 or (select game from public.rw_cells where season = v and idx = 60) <> 'hexslither' then raise exception 'week % cells', k; end if;
    if exists (select 1 from public.rw_cells c join public.rw_boards b on b.id = c.board_id where c.season = v and (b.game <> c.game or b.n <> c.dots)) then raise exception 'week % boards', k; end if;
  end loop;
  raise notice 'part 6: % more weeks dealt (the last 3 from used deals, turned)', n;
  update public.rw_boards set used_season = 1; update public.fog_boards set used = true;
  perform public.rw_create_season(20270201, now(), now() + interval '7 days');
  if (select count(*) from public.rw_cells where season = 20270201 and game is not null and (game = 'td' or challenge_id is not null)) <> 121 then raise exception 'empty pools'; end if;
  delete from public.rw_layouts;
  perform public.rw_create_season(20270208, now(), now() + interval '7 days');
  if (select mode || eight from public.rw_seasons where id = 20270208) <> 'ptfalse' or exists (select 1 from public.rw_cells where season = 20270208 and game is null) then raise exception 'no deal: the older map did not open'; end if;
  raise notice 'part 6 ok';
end $$;
select 'newyear region trial ok';
rollback;
