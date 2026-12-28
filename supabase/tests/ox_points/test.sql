-- Fourteen members, three days, solo. Everything here is made up; the clock is moved by hand.
do $$ begin if current_database() <> 'ox_points_test' then raise exception 'only in ox_points_test'; end if; end $$;
begin;
create temp table clock (t timestamptz); insert into clock values ('2027-03-03 00:05+09');
create or replace function public.ox_now() returns timestamptz language sql volatile as $$ select t from clock $$;
create or replace function public.rate_ok(p_key text, p_max integer, p_window interval) returns boolean language sql volatile as $$ select true $$;
create temp table who (i int primary key, id uuid default gen_random_uuid());
insert into who (i) select generate_series(1, 14);
insert into auth.users (id, email) select id, 'op' || i || '@test.invalid' from who;
insert into public.profiles (id, nickname) select id, 'op' || i from who on conflict (id) do update set nickname = excluded.nickname;
update public.profiles set show_in_hall = true where id in (select id from who);
insert into public.ox_config values ('daily_from', '20270301'), ('grace_min', '10'), ('net_ms', '100'), ('away_ms', '100'), ('min_ms', '1'), ('fast_n', '20'), ('solo_min', '10');
insert into public.ox_questions (id, pool, kind, level, topic, ko, en, answer, note_ko, note_en) values ('d001', 'daily', 'ox', 1, 'space', 'a', 'a', 'O', 'n', 'n'), ('s001', 'solo', 'ox', 1, 'space', 'b', 'b', 'O', 'n', 'n');
insert into public.ox_days (seq, idx, question_id) values (0, 1, 'd001');
create or replace function pg_temp.ok(p_name text, p boolean) returns void language plpgsql as $$ begin raise notice '% %', case when p then 'PASS' else 'FAIL' end, p_name; end $$;
create or replace function pg_temp.uid(p_i int) returns uuid language sql as $$ select id from who where i = p_i $$;
create or replace function pg_temp.run(p_i int, p_day date, p_score int, p_ms int) returns uuid language sql as $$
  insert into public.ox_runs (id, user_id, day, started_at, finished_at, n, score, ms)
  values (gen_random_uuid(), pg_temp.uid(p_i), p_day, p_day::timestamptz, p_day::timestamptz + interval '1 hour', least(20, p_score + 1), p_score, p_ms) returning id $$;
create or replace function pg_temp.pts(p_i int) returns int language sql as $$ select points from public.ox_points_rows() where user_id = pg_temp.uid(p_i) $$;
create or replace function pg_temp.act(p_i int) returns void language sql as $$ select set_config('request.jwt.claims', coalesce(json_build_object('sub', pg_temp.uid(p_i), 'role', 'authenticated')::text, ''), true), set_config('request.jwt.claim.sub', coalesce(pg_temp.uid(p_i)::text, ''), true) $$;

-- day 1: i finishes i-th (12 of them); day 2: the other way round among 1..11, 13 first
select pg_temp.run(i, '2027-03-01', 15 - i, 1000) from generate_series(1, 12) i;
select pg_temp.run(i, '2027-03-02', i, 1000) from generate_series(1, 11) i;
create temp table v13 as select pg_temp.run(13, '2027-03-02', 20, 1000) as id;

do $$ declare b jsonb; d jsonb; begin
  perform pg_temp.act(12); b := public.ox_points();
  perform pg_temp.ok('days gone by before anybody looked are filled in; yesterday still waits for the grace', (b ->> 'days')::int = 1 and (b ->> 'last') = '2027-03-01');
  perform pg_temp.ok('10 points for 1st, 1 for 10th, none for 11th', pg_temp.pts(1) = 10 and pg_temp.pts(10) = 1 and pg_temp.pts(11) is null);
  perform pg_temp.ok('a member without points is not on the board', b -> 'me' = 'null'::jsonb and (b ->> 'players')::int = 10);
  d := public.ox_day_board('2027-03-02');
  perform pg_temp.ok('yesterday before it is closed: places, no points', not (d ->> 'settled')::boolean and d #> '{ranking,0,points}' = 'null'::jsonb and (d ->> 'players')::int = 12);
  update clock set t = '2027-03-03 00:11+09';
  perform pg_temp.act(3); b := public.ox_points();
  perform pg_temp.ok('after the grace the second day counts', (b ->> 'days')::int = 2);
  perform pg_temp.ok('points add up over days', pg_temp.pts(3) = 8 + 1 and pg_temp.pts(13) = 10 and pg_temp.pts(11) = 9 and pg_temp.pts(1) = 10);
  perform pg_temp.ok('every point handed out is on the board', (select sum(points) from public.ox_points_rows()) = 110);
  perform pg_temp.ok('on a tie of points and 1st places more questions passed is ahead', b #>> '{ranking,0,name}' = 'op13' and b #>> '{ranking,1,name}' = 'op1');
  perform pg_temp.ok('I am marked', (b #>> '{me,name}') = 'op3' and (b #>> '{me,me}')::boolean and (b #>> '{me,days}')::int = 2);
  d := public.ox_day_board('2027-03-01');
  perform pg_temp.ok('a day shows its places with points', d #>> '{ranking,0,name}' = 'op1' and (d #>> '{ranking,0,points}')::int = 10 and d #> '{ranking,10,points}' = 'null'::jsonb and (d #>> '{me,rank}')::int = 3 and (d #>> '{me,score}')::int = 12);
  perform pg_temp.ok('no board for today, the future or before the start', public.ox_day_board('2027-03-03') is null and public.ox_day_board('2027-03-09') is null and public.ox_day_board('2027-02-28') is null and public.ox_day_board(null) is null);
  perform public.ox_settle(); perform public.ox_settle();
  perform pg_temp.ok('closing again gives nothing twice', (select sum(points) from public.ox_points_rows()) = 110);
end $$;

do $$ declare b jsonb; d jsonb; begin
  update public.profiles set show_in_hall = false where id = pg_temp.uid(1);
  b := public.ox_points();
  perform pg_temp.ok('a hidden member is not listed and the others keep their points', b::text not like '%"op1"%' and pg_temp.pts(2) = 9 and pg_temp.pts(3) = 9);
  update public.profiles set show_in_hall = true where id = pg_temp.uid(1);
  perform public.ox_void_run((select id from v13));
  perform pg_temp.ok('a voided run loses its points and the rest move up', pg_temp.pts(13) is null and pg_temp.pts(11) = 10 and pg_temp.pts(2) = 9 + 1 and (select count(*) from public.ox_awards where day = '2027-03-02') = 10);
  perform pg_temp.ok('the other day is untouched', (select user_id from public.ox_awards where day = '2027-03-01' and rank = 1) = pg_temp.uid(1));
  perform public.ox_void_run(pg_temp.run(13, '2027-03-03', 20, 1000));
  perform pg_temp.ok('voiding a run of an open day gives nothing out', not exists (select 1 from public.ox_awards where day = '2027-03-03'));
  perform pg_temp.run(14, '2027-03-03', 0, 1000); perform pg_temp.run(2, '2027-03-03', 5, 1000);
  update clock set t = '2027-03-04 00:11+09'; perform pg_temp.act(14); d := public.ox_day_board('2027-03-03');
  perform pg_temp.ok('2nd without a question passed: a place, no points', (d #>> '{me,rank}')::int = 2 and d #> '{me,points}' = 'null'::jsonb and pg_temp.pts(14) is null and pg_temp.pts(2) = 20);
  perform public.delete_account_data(pg_temp.uid(11));
  perform pg_temp.ok('a member who left takes only their own points', pg_temp.pts(11) is null and pg_temp.pts(10) = 1 + 9);
end $$;

-- solo: 1 = 34 of 37 · 2 = 111 of 120 · 3 = 50 of 50 · 4 = 98 of 100 · 5 = 9 of 10 · 6 = 40 of 60 · 7 = 80 of 120 · 8 = 9 of 9 · 9 voided · 10 = 189 of 200 · 11 none
insert into public.ox_solo (user_id, n, hits, ms, at, void)
select pg_temp.uid(i), n, h, m, '2027-03-01', v from (values (1, 37, 34, 9, false), (2, 120, 111, 9, false), (3, 50, 50, 9, false), (4, 100, 98, 9, false), (5, 10, 9, 9, false), (6, 60, 40, 1, false), (7, 120, 80, 9, false), (8, 9, 9, 9, false), (9, 80, 80, 9, true), (10, 200, 189, 9, false)) x(i, n, h, m, v);
do $$ declare b jsonb; r record; s jsonb; begin
  perform pg_temp.act(1); b := public.ox_solo_board();
  perform pg_temp.ok('one percent for ten questions, five at most', (select array_agg(public.ox_solo_bonus(n) order by n) from unnest(array[0, 9, 10, 37, 49, 50, 120]) n) = array[0, 0, 1, 3, 4, 5, 5]);
  select * into r from public.ox_solo_rows() where user_id = pg_temp.uid(1);
  perform pg_temp.ok('34 of 37: 91.89 % + 3 % = 94.89 %', r.acc = 9189 and r.bonus = 300 and r.total = 9489);
  perform pg_temp.ok('never above 100 %', (select max(total) from public.ox_solo_rows()) = 10000 and public.ox_solo_total(98, 100) = 100);
  perform pg_temp.ok('sorted by the sum, then more questions', (select array_agg(w.i order by x.rnk) from public.ox_solo_rows() x join who w on w.id = x.user_id) = array[4, 3, 10, 2, 1, 5, 7, 6]);
  perform pg_temp.ok('the same share from more questions is a tie, not a hair apart', public.ox_solo_total(40, 60) = public.ox_solo_total(80, 120));
  perform pg_temp.ok('two shares that read the same are still told apart', public.ox_acc(199999, 300000) = public.ox_acc(199998, 300000) and public.ox_solo_total(199999, 300000) > public.ox_solo_total(199998, 300000));
  perform pg_temp.ok('too few questions or voided: not ranked', (b ->> 'players')::int = 8);
  perform pg_temp.ok('the page gets the parts and the sum', (b #>> '{ranking,4,name}') = 'op1' and (b #>> '{ranking,4,acc}')::int = 9189 and (b #>> '{ranking,4,bonus}')::int = 300 and (b #>> '{ranking,4,total}')::int = 9489 and (b #>> '{me,total}')::int = 9489 and (b #>> '{me,rank}')::int = 5);
  perform pg_temp.act(8); s := public.ox_solo_board() -> 'me';
  perform pg_temp.ok('below the least number: parts, no place', s -> 'rank' = 'null'::jsonb and (s ->> 'need')::int = 1 and (s ->> 'bonus')::int = 0 and (s ->> 'total')::int = 10000);
  insert into public.ox_solo (user_id) values (pg_temp.uid(14)); perform pg_temp.act(14); s := public.ox_solo_board() -> 'me';
  perform pg_temp.ok('nothing answered yet: no number', s -> 'acc' = 'null'::jsonb and s -> 'total' = 'null'::jsonb and (s ->> 'n')::int = 0);
end $$;

do $$ begin
  perform pg_temp.ok('guests may read, not re-award', has_function_privilege('anon', 'public.ox_points()', 'execute') and has_function_privilege('anon', 'public.ox_day_board(date)', 'execute') and has_function_privilege('anon', 'public.ox_solo_board()', 'execute')
    and not exists (select 1 from unnest(array['ox_reaward(date)', 'ox_void_run(uuid)', 'ox_points_rows()', 'ox_solo_rows()', 'ox_solo_bonus(integer)', 'ox_solo_total(integer, integer)', 'ox_solo_state(public.ox_solo)']) f, unnest(array['anon', 'authenticated']) w
                     where has_function_privilege(w, 'public.' || f, 'execute')));
end $$;
rollback;
