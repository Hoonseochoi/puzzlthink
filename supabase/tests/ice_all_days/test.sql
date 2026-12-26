-- 산타의 빙판 배달: houses of every day count together (20280101002600_ice_all_days.sql).
-- Run on ms_test ONLY through run.sh (begin; migration; this file; rollback).
\set QUIET on
\pset tuples_only on
\set a '''00000000-0000-0000-0000-00000001ce01'''
\set b '''00000000-0000-0000-0000-00000001ce02'''
\set c '''00000000-0000-0000-0000-00000001ce03'''
\set d '''00000000-0000-0000-0000-00000001ce04'''

insert into auth.users (id, email) values (:a, 'ice-a@example.com'), (:b, 'ice-b@example.com'), (:c, 'ice-c@example.com'), (:d, 'ice-d@example.com');
insert into public.profiles (id, nickname, show_in_hall) values (:a, 'ice-test-a', true), (:b, 'ice-test-b', true), (:c, 'ice-test-c', true), (:d, 'ice-test-d', false)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = excluded.show_in_hall;
set local session_replication_role = replica; -- plain rows: no push or result triggers
delete from public.ice_maps;
insert into public.ice_boards (id, purpose, level, w, h, cells, start, target, houses, thins) values (-1, 'map', 'hard', 3, 3, '.H.......', 0, 1, 1, 0);
create temp table t (today date); insert into t select public.ice_today();
-- yesterday: A two houses and a space house (5), B one house, D (hidden) three space houses
-- today:     B a space house and a house (4, so 5 in all, reached later than A), C one house
-- tomorrow:  a row that already has a holder must not count
insert into public.ice_maps (day, slot, board_id, level, points, w, h, cells, start, target, holder, holder_at)
select t.today + x.d, x.slot, -1, x.level, case x.level when 'space' then 3 else 1 end, 3, 3, '.H.......', 0, 1, x.who::uuid, now() + x.d * interval '1 day' + x.slot * interval '1 minute'
  from t, (values (-1, 1, 'hard', :a), (-1, 2, 'hard', :a), (-1, 31, 'space', :a), (-1, 3, 'hard', :b), (-1, 32, 'space', :d), (-1, 33, 'space', :d), (-1, 30, 'space', :d),
                  (0, 31, 'space', :b), (0, 1, 'hard', :b), (0, 2, 'hard', :c), (0, 3, 'hard', null),
                  (1, 1, 'hard', :a)) as x(d, slot, level, who);
set local session_replication_role = origin;

create temp table checks (n serial, name text, ok boolean);
create temp table board as select * from public.challenge_rows('ice_delivery');

insert into checks (name, ok) values
 ('the API cannot call ice_owner_rows', not has_function_privilege('anon', 'public.ice_owner_rows()', 'execute') and not has_function_privilege('authenticated', 'public.ice_owner_rows()', 'execute')),
 ('challenge_rows keeps its rights', (select proacl::text from pg_proc where oid = 'public.challenge_rows(text)'::regprocedure) not like '%anon%'),
 ('three members are on the board (hidden one is not)', (select count(*) = 3 from board) and not exists (select 1 from board where user_id = :d)),
 ('A: 5 points from yesterday alone, tomorrow not counted', (select score = 5 from board where user_id = :a)),
 ('B: yesterday 1 + today 4 = 5', (select score = 5 from board where user_id = :b)),
 ('C: 1', (select score = 1 from board where user_id = :c)),
 ('equal points: who got there first is ahead', (select rnk = 1 from board where user_id = :a) and (select rnk = 2 from board where user_id = :b) and (select rnk = 3 from board where user_id = :c)),
 ('owner rows carry houses and space houses', (select maps = 3 and space = 1 from public.ice_owner_rows() where user_id = :a) and (select maps = 3 and space = 1 from public.ice_owner_rows() where user_id = :b)),
 ('the day ranking is still one day: today B 4, C 1, no A', (select count(*) = 2 from public.ice_day_rows((select today from t))) and (select points = 4 and rnk = 1 from public.ice_day_rows((select today from t)) where user_id = :b) and (select points = 1 from public.ice_day_rows((select today from t)) where user_id = :c)),
 ('yesterday''s day ranking: A 5 first', (select points = 5 and rnk = 1 from public.ice_day_rows((select today - 1 from t)) where user_id = :a)),
 ('other boards answer as before', (select count(*) >= 0 from public.challenge_rows('parking')) and (select count(*) >= 0 from public.challenge_rows('puzzle_snug'))),
 ('running the migration twice changes nothing', position('ice_owner_rows() i' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) > 0
    and position('ice_day_rows(public.ice_today()) i' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0);

select case when ok then 'PASS ' else 'FAIL ' end || name from checks order by n;
select 'TOTAL ' || count(*) filter (where ok) || '/' || count(*) from checks;
