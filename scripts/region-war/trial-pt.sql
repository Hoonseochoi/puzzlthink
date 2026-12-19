-- 퍼즐띵크 지역대전 trial body (run through trial-pt.sh, which opens the transaction, applies the migration twice and
-- loads a fog pool). Every check raises on failure. Ends with rollback.

insert into public.rw_teams (id, sort, name_ko, name_en) values
  ('seoul', 1, '서울', 'Seoul'), ('gyeonggi', 2, '경기', 'Gyeonggi'), ('incheon', 3, '인천', 'Incheon'),
  ('busan', 4, '부산·울산·경남', 'Busan·Ulsan·Gyeongnam'), ('daegu', 5, '대구·경북', 'Daegu·Gyeongbuk'),
  ('chungcheong', 6, '대전·세종·충청', 'Daejeon·Sejong·Chungcheong'), ('honam', 7, '광주·전라', 'Gwangju·Jeolla'),
  ('gangwon_jeju', 8, '강원·제주', 'Gangwon·Jeju'), ('overseas', 9, '해외', 'Overseas')
on conflict (id) do nothing;
insert into public.rw_settings (id) values (true) on conflict (id) do nothing;
delete from public.rw_seasons;
-- private seeds for the big slitherlink cells (made-up values: this is a throwaway database)
insert into public.rw_seed_pool (dots, seed, private)
select d, 900000000 + d * 1000 + g, true from unnest('{12,13,14}'::int[]) d cross join generate_series(1, 40) g
on conflict do nothing;

-- A and C in 서울, B in 부산·울산·경남, D (blocked) in 서울
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000a701', 'pta@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000a702', 'ptb@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000a703', 'ptc@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000a704', 'ptd@test.invalid', 'authenticated', 'authenticated')
on conflict do nothing;
insert into public.profiles (id, nickname, show_in_hall, region) values
  ('00000000-0000-4000-8000-00000000a701', '띵크A', true, 'seoul'),
  ('00000000-0000-4000-8000-00000000a702', '띵크B', true, 'busan'),
  ('00000000-0000-4000-8000-00000000a703', '띵크C', true, 'seoul'),
  ('00000000-0000-4000-8000-00000000a704', '띵크D', true, 'seoul')
on conflict (id) do update set nickname = excluded.nickname, region = excluded.region;
insert into public.rw_blocked (user_id, reason) values ('00000000-0000-4000-8000-00000000a704', 'trial') on conflict do nothing;

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u, ''), true),
         set_config('request.jwt.claims', case when u is null then '{"role":"anon"}' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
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
create function pg_temp.expect(sql text, err text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected %: %', err, sql;
exception when raise_exception then
  if sqlerrm <> err then raise; end if;
end $$;
-- one door on a region 3개의 문 run that has `before` rooms, until a door passes (a hell door ends the run: a new run
-- on the same cell is started, as a player may); returns the pick's answer
create function pg_temp.td_pass(u text, idx int, before int) returns jsonb language plpgsql as $$
declare v jsonb; run uuid; k int := 0;
begin
  loop
    k := k + 1; if k > 60 then raise exception 'no door passed in 60 tries'; end if;
    perform pg_temp.as_user(u);
    v := public.rw_start(idx);
    run := (v ->> 'run')::uuid;
    if not (v ->> 'td')::boolean then raise exception 'not a td start: %', v; end if;
    update public.td_runs set rooms = before, last_at = clock_timestamp() - interval '2 s' where id = run;
    v := public.rw_td_pick(run, 0);
    if (v ->> 'pass')::boolean then return v || jsonb_build_object('run', run); end if;
  end loop;
end $$;

-- ═══ 1. the season running now stays as it is; the cut-over ══════════════════════════════════════════════════════
do $$
declare cur int; v jsonb; s public.rw_seasons; n int;
begin
  if (select pt_from from public.rw_settings where id) <> 20261221 then raise exception 'pt_from default'; end if;
  if not exists (select 1 from public.rw_settings where id and 14 = any (pool_dots)) then raise exception 'pool_dots has no 14'; end if;
  cur := public.rw_ensure_season();
  if cur >= 20261221 then raise exception 'this part needs a week before 2026-12-21 (now %)', cur; end if;
  select * into s from public.rw_seasons where id = cur;
  if s.mode is not null or (select count(*) from public.rw_cells where season = cur and game is null and challenge_id is not null) <> 121 then
    raise exception 'running season changed: % %', s.mode, (select count(*) from public.rw_cells where season = cur and game is null);
  end if;
  -- someone holds a cell in the old season, so its finalize has a winner
  update public.rw_cells set owner = 'busan', holder = '00000000-0000-4000-8000-00000000a702', holder_ms = 1000 where season = cur and idx = 0;
  insert into public.rw_members (season, user_id, team, tries) values (cur, '00000000-0000-4000-8000-00000000a702', 'busan', 1);

  v := public.rw_pt_cutover(now() - interval '1 minute');
  if not (v ->> 'done')::boolean or (v ->> 'old')::int <> cur or not (v ->> 'old_finalized')::boolean then raise exception 'cutover: %', v; end if;
  if (v ->> 'new')::int <> to_char((now() - interval '1 minute') at time zone 'Asia/Seoul', 'YYYYMMDD')::int then raise exception 'new id: %', v; end if;
  select * into s from public.rw_seasons where id = cur;
  if s.finalized_at is null or s.winner <> 'busan' or s.ends_at <> now() - interval '1 minute' then raise exception 'old season not ended: %', row_to_json(s); end if;
  if exists (select 1 from public.profile_icons where user_id = '00000000-0000-4000-8000-00000000a702' and icon = 'rw-pt1') then raise exception 'rw-pt1 in an old season'; end if;
  if not exists (select 1 from public.profile_icons where user_id = '00000000-0000-4000-8000-00000000a702' and icon = 'rw-win') then raise exception 'old season rw-win'; end if;
  cur := public.rw_ensure_season();
  if cur <> (v ->> 'new')::int then raise exception 'ensure gives % not %', cur, v ->> 'new'; end if;
  select * into s from public.rw_seasons where id = cur;
  if s.mode <> 'pt' or s.fog then raise exception 'new season mode %', s.mode; end if;
  if extract(isodow from s.ends_at at time zone 'Asia/Seoul') <> 1 or (s.ends_at at time zone 'Asia/Seoul')::time <> '00:00'
     or s.ends_at < s.starts_at + interval '3 days' then raise exception 'new season end %', s.ends_at; end if;
  -- the deal
  if (select count(*) from public.rw_cells where season = cur) <> 121 then raise exception 'cells'; end if;
  if (select count(*) from public.rw_cells where season = cur and game = 'td' and dots = 0 and score = 1 and challenge_id is null and fog_board is null) < 24 then raise exception 'td cells %', (select count(*) from public.rw_cells where season = cur and game = 'td'); end if;
  if (select count(*) from public.rw_cells where season = cur and game = 'slither' and challenge_id is not null) <> 31 then raise exception 'slither cells'; end if;
  if (select count(*) from public.rw_cells where season = cur and game = 'fog' and dots = 9 and score = 1 and fog_board is not null) <> 44 then raise exception 'fog 8x8 cells %', (select count(*) from public.rw_cells where season = cur and game = 'fog' and dots = 9); end if;
  if (select count(*) from public.rw_cells where season = cur and game = 'fog' and dots = 10 and score = 2) <> 11 then raise exception 'fog 9x9 cells'; end if;
  -- no 10×10 / 11×11 fog boards in this test pool: those 11 cells fell through to the next sizes and then to 3개의 문
  if (select count(*) from public.rw_cells where season = cur and game = 'td') <> 24 + 11 then raise exception 'fallback to td: %', (select count(*) from public.rw_cells where season = cur and game = 'td'); end if;
  select * into s from public.rw_seasons where id = cur;
  if (select game || dots || '/' || score from public.rw_cells where season = cur and idx = 60) <> 'slither14/5' then raise exception 'throne'; end if;
  if (select count(*) from public.rw_cells c join public.slither_challenges ch on ch.id = c.challenge_id where c.season = cur and ch.dots = c.dots and ch.dots in (12, 13, 14)) <> 31 then raise exception 'slither sizes'; end if;
  if exists (select 1 from public.rw_cells c join public.slither_challenges ch on ch.id = c.challenge_id
              where c.season = cur and not exists (select 1 from public.rw_seed_pool p where p.private and p.seed = ch.seed and p.used_season = cur)) then
    raise exception 'a slither cell did not take a private pool seed';
  end if;
  -- again: nothing changes
  v := public.rw_pt_cutover(now() - interval '1 minute');
  if (v ->> 'done')::boolean or (v ->> 'already')::int <> cur then raise exception 'cutover twice: %', v; end if;
  raise notice 'part 1 ok: season %', cur;
end $$;

-- ═══ 2. the line bonus ═══════════════════════════════════════════════════════════════════════════════════════════
do $$
declare cur int := public.rw_ensure_season(); v jsonb; t jsonb;
begin
  -- 서울: row 0 cols 0-4 (5 long: +5), all of row 2 (11 long: +10), the ↘ diagonal 0,12,24,36,48 (+5; it shares cells
  -- 0 and 24 with the rows)
  update public.rw_cells set owner = 'seoul' where season = cur and (idx in (0, 1, 2, 3, 4, 12, 24, 36, 48) or idx between 22 and 32);
  -- 부산: column 10 rows 4-7 (4 long: nothing) and the ↙ diagonal from (3,9) to (8,4) (6 long: +5)
  update public.rw_cells set owner = 'busan' where season = cur and idx in (54, 65, 76, 87, 42, 52, 62, 72, 82, 92);
  -- runs
  if (select count(*) from public.rw_line_runs(cur) l where l.team = 'seoul') <> 3 then raise exception 'seoul runs: %', (select jsonb_agg(l) from public.rw_line_runs(cur) l); end if;
  if not exists (select 1 from public.rw_line_runs(cur) l where l.team = 'seoul' and l.start_idx = 22 and l.dir = 0 and l.len = 11) then raise exception 'row run'; end if;
  if not exists (select 1 from public.rw_line_runs(cur) l where l.team = 'seoul' and l.start_idx = 0 and l.dir = 2 and l.len = 5) then raise exception 'diag run'; end if;
  if not exists (select 1 from public.rw_line_runs(cur) l where l.team = 'busan' and l.start_idx = 42 and l.dir = 3 and l.len = 6) then raise exception 'anti-diag run: %', (select jsonb_agg(l) from public.rw_line_runs(cur) l where l.team = 'busan'); end if;
  if exists (select 1 from public.rw_line_runs(cur) l where l.team = 'busan' and l.dir = 1) then raise exception 'a 4-long column counted'; end if;
  if (select bonus from public.rw_team_bonus(cur) where team = 'seoul') <> 20 then raise exception 'seoul bonus %', (select bonus from public.rw_team_bonus(cur) where team = 'seoul'); end if;
  if (select bonus from public.rw_team_bonus(cur) where team = 'busan') <> 5 then raise exception 'busan bonus'; end if;
  perform pg_temp.as_user(null);
  v := public.rw_state();
  select x into t from jsonb_array_elements(v -> 'teams') x where x ->> 'team' = 'seoul';
  if (t ->> 'bonus')::int <> 20 or (t ->> 'score')::int <> (t ->> 'cell_score')::int + 20 or jsonb_array_length(t -> 'lines') <> 3 then raise exception 'rw_state seoul: %', t; end if;
  if (v -> 'teams' -> 0 ->> 'team') <> 'seoul' then raise exception 'standings order'; end if;
  if (v -> 'season' ->> 'mode') <> 'pt' or jsonb_array_length(v -> 'cells' -> 0) <> 11 then raise exception 'rw_state cells/mode'; end if;
  if (public.rw_glance() -> 'leader' ->> 'score')::int <> (t ->> 'score')::int then raise exception 'glance leader %', public.rw_glance(); end if;
  -- a season that is not PUZZLTHINK has no lines
  if exists (select 1 from public.rw_line_runs((select min(id) from public.rw_seasons))) then raise exception 'old season lines'; end if;
  update public.rw_cells set owner = null where season = cur;
  raise notice 'part 2 ok';
end $$;

-- ═══ 3. 3개의 문 cells ═══════════════════════════════════════════════════════════════════════════════════════════
do $$
declare cur int := public.rw_ensure_season(); td int; td_far int; v jsonb; c public.rw_cells; run uuid; nb int;
begin
  -- a td cell with a neighbour (for 부산's land) and a td cell far from it
  select x.idx into td from public.rw_cells x where x.season = cur and x.game = 'td' and x.idx % 11 > 0 order by x.idx limit 1;
  nb := td - 1;
  -- A claims it at 5 rooms (a run that had 4 passes one more door)
  v := pg_temp.td_pass('00000000-0000-4000-8000-00000000a701', td, 4);
  run := (v ->> 'run')::uuid;
  if v -> 'region' ->> 'result' <> 'claim' or (v ->> 'rooms')::int <> 5 then raise exception 'td claim: %', v; end if;
  select * into c from public.rw_cells where season = cur and idx = td;
  if c.owner <> 'seoul' or c.holder_ms <> 5 or c.holder_run <> run then raise exception 'td cell after claim: %', row_to_json(c); end if;
  if (select ms from public.rw_log where season = cur and idx = td and run_id = run) <> 5 then raise exception 'td log'; end if;
  if exists (select 1 from public.td_runs where id = run and (ranked or recorded)) then raise exception 'region td run ranked'; end if;
  if exists (select 1 from public.game_results where id = run) then raise exception 'region td run in game_results'; end if;
  -- the same run goes on: each room raises the record (no new log line)
  loop
    update public.td_runs set last_at = clock_timestamp() - interval '2 s' where id = run;
    v := public.rw_td_pick(run, 0);
    exit when not (v ->> 'pass')::boolean;
    if v -> 'region' ->> 'result' <> 'raise' then raise exception 'td raise: %', v; end if;
    if (select holder_ms from public.rw_cells where season = cur and idx = td) <> (v ->> 'rooms')::int then raise exception 'td record not raised'; end if;
    exit when (v ->> 'rooms')::int >= 7;
  end loop;
  if (select count(*) from public.rw_log where season = cur and idx = td) <> 1 then raise exception 'td log lines'; end if;
  if (select ms from public.rw_log where season = cur and idx = td) <> (select holder_ms from public.rw_cells where season = cur and idx = td) then raise exception 'td log follows record'; end if;
  select * into c from public.rw_cells where season = cur and idx = td;
  -- B (부산) has no land next to it
  perform pg_temp.as_user('00000000-0000-4000-8000-00000000a702');
  perform pg_temp.expect(format('select public.rw_start(%s)', td), 'not_adjacent');
  update public.rw_cells set owner = 'busan' where season = cur and idx = nb;
  -- B with the record's rooms only: below (needs record + 1)
  loop
    v := pg_temp.td_pass('00000000-0000-4000-8000-00000000a702', td, c.holder_ms - 1);
    exit;
  end loop;
  if v -> 'region' ->> 'result' <> 'below' or (v -> 'region' ->> 'need')::int <> c.holder_ms + 1 then raise exception 'td below: %', v; end if;
  -- B passes the record: capture; unlimited runs, no daily cap, no 'tried'
  v := pg_temp.td_pass('00000000-0000-4000-8000-00000000a702', td, c.holder_ms);
  if v -> 'region' ->> 'result' <> 'capture' then raise exception 'td capture: %', v; end if;
  if (select owner from public.rw_cells where season = cur and idx = td) <> 'busan' then raise exception 'td owner after capture'; end if;
  if exists (select 1 from public.rw_retries where season = cur and idx = td) then raise exception 'td capture gave a retake'; end if;
  perform pg_temp.as_user('00000000-0000-4000-8000-00000000a702');
  if ((public.rw_state() -> 'cells' -> td ->> 6))::boolean then raise exception 'td cell marked tried'; end if;
  -- D is blocked
  perform pg_temp.as_user('00000000-0000-4000-8000-00000000a704');
  perform pg_temp.expect(format('select public.rw_start(%s)', td), 'blocked');
  -- someone else's run can't be picked through rw_td_pick
  perform pg_temp.as_user('00000000-0000-4000-8000-00000000a703');
  perform pg_temp.expect(format('select public.rw_td_pick(%L, 0)', run), 'not_found');
  raise notice 'part 3 ok: td cell %', td;
end $$;

-- ═══ 4. fog and slitherlink cells ═════════════════════════════════════════════════════════════════════════════════
do $$
declare cur int := public.rw_ensure_season(); fc int; sc int; v jsonb; run uuid; r jsonb; c public.rw_cells;
begin
  select x.idx into fc from public.rw_cells x where x.season = cur and x.game = 'fog' and x.dots = 9 and x.owner is null order by x.idx limit 1;
  perform pg_temp.as_user('00000000-0000-4000-8000-00000000a703');
  v := public.rw_start(fc);
  if not (v ->> 'fog')::boolean or (v ->> 'dots')::int <> 9 then raise exception 'fog start: %', v; end if;
  if (v -> 'view' ->> 'answer') is not null or v::text like '%"clues"%' then raise exception 'fog start leaks: %', v; end if;
  run := (v ->> 'run')::uuid;
  r := pg_temp.solve(run);
  select * into c from public.rw_cells where season = cur and idx = fc;
  if c.owner <> 'seoul' or c.holder_run <> run then raise exception 'fog claim: % %', r, row_to_json(c); end if;
  perform pg_temp.expect(format('select public.rw_start(%s)', fc), 'tried');
  if not ((public.rw_state() -> 'cells' -> fc ->> 6))::boolean then raise exception 'fog cell not marked tried'; end if;

  select x.idx into sc from public.rw_cells x where x.season = cur and x.game = 'slither' and x.idx <> 60 and x.owner is null order by x.idx limit 1;
  v := public.rw_start(sc);
  if v ? 'seed' or v ? 'fog' or v ? 'td' or (v ->> 'dots')::int not in (12, 13, 14) then raise exception 'slither start: %', v; end if;
  run := (v ->> 'run')::uuid;
  r := public.slither_finish_checked(run, '00000000-0000-4000-8000-00000000a703', true, 0, null, 0, 0);
  if r -> 'region' ->> 'result' <> 'claim' then raise exception 'slither claim: %', r; end if;
  if (public.rw_my_run()) is not null then raise exception 'rw_my_run after finish'; end if;
  raise notice 'part 4 ok: fog % slither %', fc, sc;
end $$;

-- ═══ 5. rebuild (the cheat sweep) keeps all three kinds; the season's end ═════════════════════════════════════════
do $$
declare cur int := public.rw_ensure_season(); before jsonb; after jsonb; v jsonb; s public.rw_seasons;
begin
  select jsonb_agg(jsonb_build_array(idx, owner, holder) order by idx) into before from public.rw_cells where season = cur and owner is not null;
  v := public.rw_rebuild_season(cur);
  select jsonb_agg(jsonb_build_array(idx, owner, holder) order by idx) into after from public.rw_cells where season = cur and owner is not null;
  -- the busan neighbour set by hand is not from a run, so it is gone after the rebuild
  if (select count(*) from jsonb_array_elements(after)) < 3 then raise exception 'rebuild lost cells: % -> % (%)', before, after, v; end if;
  if not exists (select 1 from public.rw_cells where season = cur and game = 'td' and owner is not null) then raise exception 'rebuild lost the td cell: %', v; end if;

  -- the season ends: 서울 also holds a line of 5 on the bottom row, and wins
  update public.rw_cells set owner = 'seoul' where season = cur and idx between 110 and 114;
  update public.rw_seasons set ends_at = now() where id = cur;
  perform public.rw_finalize(cur);
  select * into s from public.rw_seasons where id = cur;
  if s.winner <> 'seoul' then raise exception 'winner %', s.winner; end if;
  if (select bonus from public.rw_results where season = cur and team = 'seoul') < 5 then raise exception 'results bonus'; end if;
  if (select score - bonus from public.rw_results where season = cur and team = 'seoul') <> (select sum(score) from public.rw_cells where season = cur and owner = 'seoul') then raise exception 'results score'; end if;
  -- rw-pt1 for 서울 members who played (A, C), not for B; no rw-win from this season
  if (select count(*) from public.profile_icons where icon = 'rw-pt1' and user_id in ('00000000-0000-4000-8000-00000000a701', '00000000-0000-4000-8000-00000000a703')) <> 2 then raise exception 'rw-pt1 not granted'; end if;
  if exists (select 1 from public.profile_icons where icon = 'rw-pt1' and user_id = '00000000-0000-4000-8000-00000000a702') then raise exception 'rw-pt1 to a loser'; end if;
  if exists (select 1 from public.profile_icons where icon = 'rw-win' and user_id in ('00000000-0000-4000-8000-00000000a701', '00000000-0000-4000-8000-00000000a703')) then raise exception 'rw-win in a pt season'; end if;
  if public.rw_icon_rank('rw-pt1') <= public.rw_icon_rank('rw-win') or public.rw_icon_rank('rw-pt1') >= public.rw_icon_rank('rw-champ-3') then raise exception 'rw-pt1 rank'; end if;
  if (public.rw_history(1) -> 0 ->> 'mode') <> 'pt' then raise exception 'history mode'; end if;
  raise notice 'part 5 ok';
end $$;

-- ═══ 6. a cut-over set for later; the weekly season after pt_from opens as PUZZLTHINK ══════════════════════════════
do $$
declare cur int; v jsonb;
begin
  -- (a test only: seasons are never deleted on live; their board rows go with them here)
  delete from public.rw_seasons;
  delete from public.slither_runs where kind = 'region';
  delete from public.slither_challenges where id like 'rw2%';
  update public.rw_settings set pt_from = 20261221;
  cur := public.rw_ensure_season();
  v := public.rw_pt_cutover(now() + interval '2 hours');
  if not (v ->> 'done')::boolean or (v ->> 'old_finalized')::boolean then raise exception 'future cutover: %', v; end if;
  if public.rw_ensure_season() <> cur then raise exception 'the old season should still run'; end if;
  if (select ends_at from public.rw_seasons where id = cur) <> now() + interval '2 hours' then raise exception 'old end'; end if;
  if (select mode from public.rw_seasons where id = (v ->> 'new')::int) <> 'pt' then raise exception 'pending season mode'; end if;
  -- a weekly season from pt_from on is PUZZLTHINK without any cut-over
  delete from public.rw_seasons;
  delete from public.slither_challenges where id like 'rw2%';
  update public.rw_settings set pt_from = 20200101;
  cur := public.rw_ensure_season();
  if (select mode from public.rw_seasons where id = cur) <> 'pt' or (select count(*) from public.rw_cells where season = cur and game is not null) <> 121 then raise exception 'weekly pt season'; end if;
  -- the end too soon is refused
  perform pg_temp.expect(format('select public.rw_pt_cutover(%L, %L)', now() + interval '3 days', now() + interval '3 days 1 hour'), 'end_too_soon: ' || (now() + interval '3 days 1 hour')::text);
  raise notice 'part 6 ok';
end $$;

select 'pt region trial ok';
rollback;
