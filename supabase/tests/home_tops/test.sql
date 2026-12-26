-- 메인 인기 게임 칸의 1위 표시 (20280101002700_home_tops.sql). Run on ms_test ONLY through run.sh (begin; migrations; this file; rollback).
\set QUIET on
\pset tuples_only on
\set a '''00000000-0000-0000-0000-0000000470a1'''
\set b '''00000000-0000-0000-0000-0000000470a2'''
insert into auth.users (id, email) values (:a, 'ht-a@example.com'), (:b, 'ht-b@example.com');
insert into public.profiles (id, nickname, show_in_hall) values (:a, 'ht-test-a', true), (:b, '', true)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
set local session_replication_role = replica;
delete from public.home_chart; delete from public.game_crowns;
insert into public.home_chart (rank, game) values (1, 'wallgo'), (2, 'sudoku'), (3, 'janggi'), (21, 'parking');
insert into public.game_crowns (game, user_id, since) values ('wallgo', :a, now()), ('janggi', :b, now()), ('parking', :a, now()), ('nonogram', :a, now());
insert into public.stone_choices (user_id, stone) values (:a, 'blue') on conflict (user_id) do update set stone = 'blue';
set local session_replication_role = origin;
create temp table checks (n serial, name text, ok boolean);
create temp table hb as select public.home_board() as j;
insert into checks (name, ok) values
 ('tops is there', (select j ? 'tops' from hb)),
 ('a game with a holder: name and stone', (select j->'tops'->'wallgo' = '{"name":"ht-test-a","stone":"blue"}'::jsonb from hb)),
 ('no nickname reads Player', (select j->'tops'->'janggi'->>'name' = 'Player' from hb)),
 ('a game with no holder is left out', (select not (j->'tops' ? 'sudoku') from hb)),
 ('past the twentieth place is left out', (select not (j->'tops' ? 'parking') from hb)),
 ('a crown outside the chart is left out', (select not (j->'tops' ? 'nonogram') from hb)),
 ('the rest of the answer is as before', (select j ? 'day' and j ? 'chart' and j ? 'ice' and j ? 'me' and jsonb_array_length(j->'chart') = 4 from hb)),
 ('anyone may still call it', has_function_privilege('anon', 'public.home_board()', 'execute') and has_function_privilege('authenticated', 'public.home_board()', 'execute'));
delete from public.game_crowns;
insert into checks (name, ok) select 'no crowns at all: an empty object', public.home_board()->'tops' = '{}'::jsonb;
select case when ok then 'PASS ' else 'FAIL ' end || name from checks order by n;
select 'TOTAL ' || count(*) filter (where ok) || '/' || count(*) from checks;
