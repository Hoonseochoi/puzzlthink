-- Thirteen members, three days. The clock is moved by hand.
create temp table clock (t timestamptz); insert into clock values ('2026-12-29 00:10+09');
create or replace function public.half_now() returns timestamptz language sql as $$ select t from clock $$;
create temp table who (i int primary key, id uuid default gen_random_uuid());
insert into who (i) select generate_series(1, 13);
insert into auth.users (id, email) select id, 'hp' || i || '@test.local' from who;
insert into public.profiles (id, nickname) select id, 'hp' || i from who on conflict (id) do update set nickname = excluded.nickname;
update public.profiles set show_in_hall = true where id in (select id from who);
insert into public.half_config values ('daily_from', '20261227'), ('grace_min', '20'), ('min_cut_ms', '350') on conflict (key) do update set value = excluded.value;
insert into public.half_shapes (id, ko, en, family, level, skin, rings) values (1, 'a', 'a', 'x', 0, 'plain/rose', '0 0 100 0 100 100 0 100') on conflict do nothing;
insert into public.half_days (seq, idx, shape_id) values (1, 1, 1) on conflict do nothing;
create or replace function pg_temp.ok(p_name text, p boolean) returns void language plpgsql as $$ begin raise notice '% %', case when p then 'PASS' else 'FAIL' end, p_name; end $$;
create or replace function pg_temp.run(p_i int, p_day date, p_err int) returns uuid language sql as $$
  insert into public.half_runs (id, user_id, day, started_at, handed_at, finished_at, n, sum_err, ms, exact, void)
  select gen_random_uuid(), w.id, p_day, p_day::timestamptz, p_day::timestamptz, p_day::timestamptz + interval '1 hour', 10, p_err, 1000, 0, false from who w where w.i = p_i returning id $$;
create or replace function pg_temp.pts(p_i int) returns int language sql as $$ select points from public.half_points_rows() where user_id = (select id from who where i = p_i) $$;
create or replace function pg_temp.act(p_i int) returns void language sql as $$ select set_config('request.jwt.claims', coalesce((select json_build_object('sub', id, 'role', 'authenticated')::text from who where i = p_i), ''), true), set_config('request.jwt.claim.sub', coalesce((select id::text from who where i = p_i), ''), true) $$;

-- day 1: i finishes i-th (12 of them); day 2: the other way round among 1..11, 13 first
select pg_temp.run(i, '2026-12-27', i * 100) from generate_series(1, 12) i;
select pg_temp.run(i, '2026-12-28', (20 - i) * 100) from generate_series(1, 11) i;
create temp table v13 as select pg_temp.run(13, '2026-12-28', 50) as id;

do $$ declare b jsonb; d jsonb; begin
  perform pg_temp.act(12); b := public.half_points();
  perform pg_temp.ok('only the first day is settled ten minutes after midnight', (b ->> 'days')::int = 1 and (b ->> 'last') = '2026-12-27');
  perform pg_temp.ok('10 points for 1st, 1 for 10th, none for 11th', pg_temp.pts(1) = 10 and pg_temp.pts(10) = 1 and pg_temp.pts(11) is null);
  perform pg_temp.ok('a member without points is not on the board', b -> 'me' = 'null'::jsonb and (b ->> 'players')::int = 10);
  d := public.half_day_board('2026-12-28');
  perform pg_temp.ok('yesterday before it is settled: places, no points', (d ->> 'settled')::boolean = false and d #> '{ranking,0,points}' = 'null'::jsonb and (d ->> 'players')::int = 12);
  update clock set t = '2026-12-29 00:21+09';
  perform pg_temp.act(3); b := public.half_points();
  perform pg_temp.ok('after 00:20 the second day counts', (b ->> 'days')::int = 2);
  perform pg_temp.ok('points add up over days', pg_temp.pts(3) = 8 + 1 and pg_temp.pts(13) = 10 and pg_temp.pts(11) = 9 and pg_temp.pts(1) = 10);
  perform pg_temp.ok('every point handed out is on the board', (select sum(points) from public.half_points_rows()) = 110);
  perform pg_temp.ok('on a tie of points and 1st places the smaller error is ahead', b #>> '{ranking,0,name}' = 'hp13' and b #>> '{ranking,1,name}' = 'hp1');
  perform pg_temp.ok('I am marked', (b #>> '{me,name}') = 'hp3' and (b #>> '{me,me}')::boolean and (b #>> '{me,days}')::int = 2);
  d := public.half_day_board('2026-12-27');
  perform pg_temp.ok('a day shows its places with points', d #>> '{ranking,0,name}' = 'hp1' and (d #>> '{ranking,0,points}')::int = 10 and d #> '{ranking,10,points}' = 'null'::jsonb and (d #>> '{me,rank}')::int = 3);
  perform pg_temp.ok('no board for today, the future or before the start', public.half_day_board('2026-12-29') is null and public.half_day_board('2027-01-05') is null and public.half_day_board('2026-12-26') is null and public.half_day_board(null) is null);
end $$;

do $$ declare b jsonb; begin
  update public.profiles set show_in_hall = false where id = (select id from who where i = 1);
  b := public.half_points();
  perform pg_temp.ok('a hidden member is not listed and the others keep their points', b::text not like '%"hp1"%' and pg_temp.pts(2) = 9 + 0 and pg_temp.pts(3) = 9);
  update public.profiles set show_in_hall = true where id = (select id from who where i = 1);
  perform public.half_void((select id from v13));
  perform pg_temp.ok('a voided run loses its points and the rest move up', pg_temp.pts(13) is null and pg_temp.pts(11) = 10 and pg_temp.pts(2) = 9 + 1 and (select count(*) from public.half_awards where day = '2026-12-28') = 10);
  perform pg_temp.ok('the other day is untouched', (select user_id from public.half_awards where day = '2026-12-27' and rank = 1) = (select id from who where i = 1));
  perform public.half_void(pg_temp.run(13, '2026-12-29', 10));
  perform pg_temp.ok('voiding a run of an open day gives nothing out', not exists (select 1 from public.half_awards where day = '2026-12-29'));
  delete from public.half_awards where user_id = (select id from who where i = 11);
  perform pg_temp.ok('a member who left takes only their own points', pg_temp.pts(11) is null and pg_temp.pts(10) = 1 + 9);
  perform pg_temp.ok('guests may read, not re-award', has_function_privilege('anon', 'public.half_points()', 'execute') and has_function_privilege('anon', 'public.half_day_board(date)', 'execute')
    and not has_function_privilege('authenticated', 'public.half_reaward(date)', 'execute') and not has_function_privilege('authenticated', 'public.half_void(uuid)', 'execute') and not has_function_privilege('anon', 'public.half_points_rows()', 'execute'));
end $$;
