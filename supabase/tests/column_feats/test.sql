-- 20280101003500_column_feats.sql. Run on ms_test ONLY through run.sh (begin; needed migrations; setup; migration twice; this; rollback).
\set art '''game-theory/three-doors-real-runs'''
create temp table checks (n serial, name text, ok boolean);
grant all on checks to anon, authenticated; grant usage on sequence checks_n_seq to anon, authenticated;
create function pg_temp.be(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true); $$;
insert into public.devlog_comments (section, slug, user_id, body) values
  ('game-theory', 'three-doors-real-runs', :a, 'a'), ('game-theory', 'three-doors-real-runs', :b, 'b'), ('game-theory', 'three-doors-real-runs', :d, 'd'),
  ('game-theory', 'three-doors-odds', :a, 'other'), ('devlog', 'ranker-cp-test', :d, 'mine'), ('devlog', 'ranker-cp-test', :a, 'not mine'), ('devlog', 'td-runs-1st', :a, 'no page');
create function pg_temp.subj(s text, g text) returns text language sql as $$
  select string_agg((i->>'body') || '=' || (i->>'is_subject'), ',' order by i->>'body') from jsonb_array_elements(public.article_comment_list(s, g)->'items') i $$;
create function pg_temp.names() returns text language sql as $$ select coalesce(string_agg(right(slug, 3) || ':' || nickname, ',' order by slug), '') from public.column_subjects_public() where slug like 'td-runs-%' $$;
-- Everything a browser can learn about 2등 as a subject, in one line. 'nothing' is the only safe answer once they are hidden.
create function pg_temp.second() returns text language sql as $$
  select case when not exists (select 1 from public.column_subjects_public() where slug = 'td-runs-2nd' or nickname = 'cp-two')
      and not exists (select 1 from public.column_subject_icons('td-runs-2nd'))
      and not exists (select 1 from jsonb_array_elements(public.article_comment_list('game-theory', 'three-doors-real-runs')->'items') i
                       where i->>'body' = 'b' and ((i->>'is_subject')::boolean or i->>'stone' is not null))
    then 'nothing' else 'something' end $$;

insert into checks (name, ok) values
 ('three names under the live slugs', pg_temp.names() = '1st:cp-one,2nd:cp-two,3rd:cp-three'),
 ('the stone they have now', (select stone = 'blue' from public.column_subjects_public() where slug = 'td-runs-1st')),
 ('a 고수 칼럼 is listed as before', exists (select 1 from public.column_subjects_public() where slug = 'ranker-cp-test' and nickname = 'cp-four')),
 ('a 고수 칼럼''s icons as before', (select count(*) = 1 from public.column_subject_icons('ranker-cp-test'))),
 ('2등 can be seen while shown (the check itself works)', pg_temp.second() = 'something'),
 ('comments: the places are marked', pg_temp.subj('game-theory', 'three-doors-real-runs') = 'a=true,b=true,d=false'),
 ('comments: not under another article', pg_temp.subj('game-theory', 'three-doors-odds') = 'other=false'),
 ('comments: not under a 개발 노트 of the row''s own slug', pg_temp.subj('devlog', 'td-runs-1st') = 'no page=false'),
 ('comments: a 고수 칼럼 as before', pg_temp.subj('devlog', 'ranker-cp-test') = 'mine=true,not mine=false'),
 ('grants', has_function_privilege('anon', 'public.column_subjects_public()', 'execute') and has_function_privilege('anon', 'public.column_subject_icons(text)', 'execute')
   and has_function_privilege('anon', 'public.article_comment_list(text,text,integer,bigint)', 'execute')
   and not has_function_privilege('anon', 'public.am_column_subject(text)', 'execute') and not has_function_privilege('anon', 'public.my_column_popups()', 'execute')
   and not has_function_privilege('anon', 'public.column_subject_shown(text,uuid)', 'execute') and not has_function_privilege('authenticated', 'public.column_subject_shown(text,uuid)', 'execute')),
 ('the table itself stays closed', not has_table_privilege('anon', 'public.column_subjects', 'select') and not has_table_privilege('authenticated', 'public.column_subjects', 'select'));

-- as the browser: signed out, the first place, someone else
set local role anon;
insert into checks (name, ok) values ('signed out: reads the three names', pg_temp.names() = '1st:cp-one,2nd:cp-two,3rd:cp-three');
reset role;
select pg_temp.be(:a); set local role authenticated;
insert into checks (name, ok) values
 ('1등: is a subject of this article only', public.am_column_subject(:art) and not public.am_column_subject('devlog/td-runs-1st') and not public.am_column_subject('devlog/ranker-cp-test')),
 ('1등: one tribute popup, their own', (select string_agg(slug || '/' || nickname, ',') = 'td-runs-1st/cp-one' from public.my_column_popups())),
 ('1등: cannot mark 2등''s popup', not public.mark_column_popup_seen('td-runs-2nd')),
 ('1등: marks it seen', public.mark_column_popup_seen('td-runs-1st'));
insert into checks (name, ok) values ('1등: seen once is enough', not exists (select 1 from public.my_column_popups())), ('1등: still a subject afterwards (no general popup later)', public.am_column_subject(:art));
reset role;
select pg_temp.be(:d); set local role authenticated;
insert into checks (name, ok) values ('others: not a subject', not public.am_column_subject(:art)), ('others: their 고수 칼럼 popup as before', (select string_agg(slug, ',') = 'ranker-cp-test' from public.my_column_popups()));
reset role;

-- 2등 hides from the rankings
update public.profiles set show_in_hall = false where id = :b;
insert into checks (name, ok) values ('hidden: nothing left of 2등, the others stay', pg_temp.second() = 'nothing' and pg_temp.names() = '1st:cp-one,3rd:cp-three');
select pg_temp.be(:b); set local role authenticated;
insert into checks (name, ok) values ('hidden: an ordinary member', not exists (select 1 from public.my_column_popups()) and not public.am_column_subject(:art));
reset role;
-- the row written again by hand is guarded too
delete from public.column_subjects where slug = 'td-runs-2nd'; insert into public.column_subjects (slug, user_id) values ('td-runs-2nd', :b);
insert into checks (name, ok) values ('hidden: also when the row is written again', pg_temp.second() = 'nothing');
update public.profiles set show_in_hall = true where id = :b;
insert into checks (name, ok) values ('shown again: back', pg_temp.second() = 'something');

-- 2등 presses 회원탈퇴; then each trace of it alone is enough
select pg_temp.be(:b); set local role authenticated;
select public.withdraw_my_account('WITHDRAW') \g /dev/null
reset role;
insert into checks (name, ok) values ('withdrawn: nothing', pg_temp.second() = 'nothing');
update public.profiles set show_in_hall = true where id = :b;
insert into checks (name, ok) values ('withdrawn: also with the hall switch on', pg_temp.second() = 'nothing');
update auth.users set banned_until = null where id = :b;
insert into checks (name, ok) values ('withdrawn: the request alone is enough', pg_temp.second() = 'nothing');
update public.account_withdrawals set status = 'done' where user_id = :b;
insert into checks (name, ok) values ('withdrawn: also when set aside as done', pg_temp.second() = 'nothing');
delete from public.account_withdrawals where user_id = :b; update auth.users set banned_until = now() + interval '1 year' where id = :b;
insert into checks (name, ok) values ('cannot sign in: nothing', pg_temp.second() = 'nothing');
update auth.users set banned_until = null where id = :b;
insert into checks (name, ok) values ('withdrawal undone: back', pg_temp.second() = 'something');

-- names
update public.profiles set nickname = 'cp-new' where id = :a;
insert into checks (name, ok) values ('a new nickname shows', pg_temp.names() like '1st:cp-new,%');
update public.profiles set nickname = '운영자' where id = :c;
insert into checks (name, ok) values ('a reserved name is not shown', pg_temp.names() = '1st:cp-new,2nd:cp-two');
update public.profiles set nickname = null where id = :a;
insert into checks (name, ok) values ('no nickname, no name', pg_temp.names() = '2nd:cp-two');
delete from public.profiles where id = :b;
insert into checks (name, ok) values ('no profile row: nothing', pg_temp.second() = 'nothing');
delete from auth.users where id = :b;
insert into checks (name, ok) values ('a deleted account leaves the place', not exists (select 1 from public.column_subjects where slug = 'td-runs-2nd') and pg_temp.names() = '');
select case when ok then 'PASS ' else 'FAIL ' end || name from checks order by n;
select 'TOTAL ' || count(*) filter (where ok) || '/' || count(*) from checks;
