-- Members, a 고수 칼럼 and the three places as they are BEFORE the migration (slug and member, nothing else). Run only through run.sh.
\set QUIET on
\pset tuples_only on
\set a '''00000000-0000-0000-0000-0000000cb001'''
\set b '''00000000-0000-0000-0000-0000000cb002'''
\set c '''00000000-0000-0000-0000-0000000cb003'''
\set d '''00000000-0000-0000-0000-0000000cb004'''
insert into auth.users (id, email) values (:a, 'cp-a@example.com'), (:b, 'cp-b@example.com'), (:c, 'cp-c@example.com'), (:d, 'cp-d@example.com');
insert into public.profiles (id, nickname, show_in_hall) values (:a, 'cp-one', true), (:b, 'cp-two', true), (:c, 'cp-three', true), (:d, 'cp-four', true)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
insert into public.stone_choices (user_id, stone) values (:a, 'blue'), (:b, 'blue') on conflict (user_id) do update set stone = 'blue';
insert into public.profile_icons (user_id, icon) values (:b, 'c-sudoku'), (:d, 'c-sudoku');
insert into public.column_subjects (slug, user_id) values ('td-runs-1st', :a), ('td-runs-2nd', :b), ('td-runs-3rd', :c), ('ranker-cp-test', :d);
