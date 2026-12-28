-- home_board / home_chart_refresh (20280101001900, 20280101004500). Run through run.sh: one transaction, rolled back.
create function pg_temp.ok(p_name text, p_ok boolean) returns void language plpgsql as $$
begin if p_ok is true then raise notice 'PASS %', p_name; else raise exception 'FAIL %', p_name; end if; end $$;
create function pg_temp.me(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when p is null then '{}' else jsonb_build_object('sub', p, 'role', 'authenticated')::text end, true),
         set_config('request.jwt.claim.sub', coalesce(p::text, ''), true) $$;

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a1', 'a1@test.invalid'), ('00000000-0000-4000-8000-0000000000a2', 'a2@test.invalid');
insert into public.profiles (id) values ('00000000-0000-4000-8000-0000000000a1'), ('00000000-0000-4000-8000-0000000000a2') on conflict do nothing;
delete from public.game_plays_daily;
update public.rw_seasons set finalized_at = now() where finalized_at is null;

-- ─── the chart
delete from public.home_chart;
select pg_temp.ok('no plays: nothing written', public.home_chart_refresh() = 0);
insert into public.game_plays_daily (day, game, mode, count) values
  (public.kst_today() - 1, 'janggi', 'ai', 5), (public.kst_today() - 3, 'janggi', 'friend', 5), (public.kst_today() - 4, 'wallgo', 'ai', 900), (public.kst_today(), 'wallgo', 'ai', 900),
  (public.kst_today() - 1, 'blockstack', 'solo', 6), (public.kst_today() - 2, 'blockglass', 'solo', 6), (public.kst_today() - 1, 'sudoku', 'solo', 1), (public.kst_today() - 1, 'hexagon', 'solo', 0);
select pg_temp.ok('three games in the window', public.home_chart_refresh() = 3);
select pg_temp.me(null);
select pg_temp.ok('order over three full days, glass with blockstack, today, old days and zeros out', public.home_board() -> 'chart' = '["blockstack", "janggi", "sudoku"]'::jsonb);
delete from public.game_plays_daily;
select pg_temp.ok('no plays: the last order stays', public.home_chart_refresh() = 0 and jsonb_array_length(public.home_board() -> 'chart') = 3);

-- ─── a guest
select pg_temp.ok('guest: no personal part', public.home_board() -> 'me' = 'null'::jsonb);
select pg_temp.ok('between seasons: no region', public.home_board() -> 'region' = 'null'::jsonb);
select pg_temp.ok('no number of plays leaves the database', (select array_agg(k order by k) from jsonb_object_keys(public.home_board()) k) = array['chart', 'day', 'ice', 'me', 'region']);
insert into public.rw_seasons (id, starts_at, ends_at) values (29990101, now() - interval '1 day', now() + interval '2 days');
select pg_temp.ok('open season: its end', (public.home_board() #>> '{region,ends}')::timestamptz = now() + interval '2 days');

-- ─── a member
select pg_temp.me('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok('nothing yet', (public.home_board() -> 'me') @> '{"prop": null, "parking": 0, "ice": 0, "fog": 0, "region": 0}');

insert into public.cube_config (key, value) values ('daily_from', to_char(public.kst_today() - 1, 'YYYYMMDD')::numeric), ('daily_tries', 3) on conflict (key) do update set value = excluded.value;
insert into public.cube_runs (user_id, day, sym, state, shown_at, finished_at, ended, ms, period, flag) values
  ('00000000-0000-4000-8000-0000000000a1', public.kst_today(), 0, repeat('U', 54), now(), now(), 'solved', 45100, 1, null),
  ('00000000-0000-4000-8000-0000000000a1', public.kst_today(), 0, repeat('U', 54), now(), now(), 'solved', 1000, 1, 'fast'),
  ('00000000-0000-4000-8000-0000000000a1', public.kst_today() - 1, 0, repeat('U', 54), now(), now(), 'solved', 30000, 1, null),
  ('00000000-0000-4000-8000-0000000000a2', public.kst_today(), 0, repeat('U', 54), now(), now(), 'solved', 20000, 1, null);
select pg_temp.ok('cube: my best of today, flagged and other days out, tries left', public.home_board() #> '{me,cube}' = '{"ms": 45100, "left": 1}');

insert into public.prop_runs (user_id, day) values ('00000000-0000-4000-8000-0000000000a1', public.kst_today());
select pg_temp.ok('prop: running', public.home_board() #>> '{me,prop}' = 'running');
update public.prop_runs set finished_at = now(), result = 'giveup';
select pg_temp.ok('prop: given up is not a clear', public.home_board() #>> '{me,prop}' = 'giveup');

set local session_replication_role = replica; -- the rows below stand without their boards and maps' own parents
insert into public.parking_runs (user_id, lot_id, kind, finished_at, result, flag) values
  ('00000000-0000-4000-8000-0000000000a1', 1, 'claim', now(), 'clear', null), ('00000000-0000-4000-8000-0000000000a1', 1, 'play', now(), 'clear', null),
  ('00000000-0000-4000-8000-0000000000a1', 2, 'steal', now(), 'clear', 'fast'), ('00000000-0000-4000-8000-0000000000a1', 3, 'steal', now(), 'fail', null),
  ('00000000-0000-4000-8000-0000000000a1', 4, 'steal', (public.kst_today()::timestamp at time zone 'Asia/Seoul') - interval '1 second', 'clear', null);
select pg_temp.ok('parking: lots cleared today, once each', (public.home_board() #>> '{me,parking}')::int = 1);

insert into public.ice_maps (id, day, slot, board_id, level, points, w, h, cells, start, target) values
  (900001, public.ice_today(), 1, 1, 'hard', 1, 5, 5, '.', 0, 1), (900002, public.ice_today(), 2, 1, 'hard', 1, 5, 5, '.', 0, 1), (900003, public.ice_today() - 1, 1, 1, 'hard', 1, 5, 5, '.', 0, 1);
insert into public.ice_runs (user_id, map_id, started_at, finished_at, score, flag) values
  ('00000000-0000-4000-8000-0000000000a1', 900001, now(), now(), 9000, null), ('00000000-0000-4000-8000-0000000000a1', 900002, now(), null, null, null),
  ('00000000-0000-4000-8000-0000000000a1', 900003, now(), now(), 9000, null);
select pg_temp.ok('ice: finished maps of today', (public.home_board() #>> '{me,ice}')::int = 1);

insert into public.fog_runs (user_id, mode, kind, map_id, board_id, n, level, sym, clues, answer, shown, known, finished_at, result) values
  ('00000000-0000-4000-8000-0000000000a1', 'map', 'new', 'm1', 1, 5, 'easy', 0, '', '', '', '', now(), 'clear'),
  ('00000000-0000-4000-8000-0000000000a1', 'map', 'new', 'm2', 1, 5, 'easy', 0, '', '', '', '', now(), 'fail'),
  ('00000000-0000-4000-8000-0000000000a1', 'practice', null, null, 1, 5, 'easy', 0, '', '', '', '', now(), 'clear');
select pg_temp.ok('fog: maps cleared today, practice out', (public.home_board() #>> '{me,fog}')::int = 1);

insert into public.rw_log (season, idx, kind, team, user_id, ms) values
  (29990101, 3, 'claim', 'x', '00000000-0000-4000-8000-0000000000a1', 1), (29990101, 3, 'defend', 'x', '00000000-0000-4000-8000-0000000000a1', 1), (29990101, 4, 'claim', 'x', '00000000-0000-4000-8000-0000000000a2', 1);
select pg_temp.ok('region: cells painted today', (public.home_board() #>> '{me,region}')::int = 1);
set local session_replication_role = origin;

-- ─── what a browser may call
set local role anon;
select pg_temp.ok('anon reads the board', public.home_board() ? 'chart');
do $$ begin perform public.home_chart_refresh(); raise exception 'FAIL anon refreshed the chart'; exception when insufficient_privilege then raise notice 'PASS anon cannot refresh'; end $$;
do $$ begin perform 1 from public.home_chart; raise exception 'FAIL anon read the table'; exception when insufficient_privilege then raise notice 'PASS anon cannot read the table'; end $$;
reset role;
