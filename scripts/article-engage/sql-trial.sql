-- Trial for supabase/migrations/20271220250000_article_engage.sql in a throwaway postgres:17 (never the live DB).
-- Setup, in order, into `docker run --rm -d --name ae-scratch -m 384m -e POSTGRES_PASSWORD=x -v $PWD/supabase/migrations:/mig:ro postgres:17`:
--   1. stand-ins: roles anon/authenticated/service_role, auth.users, auth.uid() reading request.jwt.claim.sub
--   2. schema-only copies (pg_dump -s / pg_get_functiondef, read-only) of profiles, lounge_*, rate_buckets,
--      devlog_comments(+reports) and the functions lounge_norm/lounge_check/lounge_words_form/rate_ok/member_nick/
--      name_problem/name_reserved/devlog_comment_*; the lounge_words list copied in
--   3. the "before" part below (a devlog comment + report through the old functions), then \i the migration, then the rest
-- 45 checks; prints ALL PASSED. Keeps nothing (the container is removed).
-- ── before the migration ──
-- Throwaway members (only in this scratch container)
insert into auth.users (id, aud, role, email, created_at, updated_at) values
  ('00000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'a@test.invalid', now(), now()),
  ('00000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'b@test.invalid', now(), now()),
  ('00000000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated', 'c@test.invalid', now(), now()),
  ('00000000-0000-4000-8000-00000000000d', 'authenticated', 'authenticated', 'd@test.invalid', now(), now()),
  ('00000000-0000-4000-8000-00000000000e', 'authenticated', 'authenticated', 'e@test.invalid', now(), now());
insert into public.profiles (id, nickname, nickname_set) values ('00000000-0000-4000-8000-00000000000a', '퍼즐러A', true);
insert into public.lounge_staff (user_id) values ('00000000-0000-4000-8000-00000000000d');
-- Before the migration: a devlog comment by A (old functions), reported once by B
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000000a', false);
select public.devlog_comment_post('x-note', '예전 개발 노트 댓글') ->> 'id' as old_id \gset
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000000b', false);
select public.devlog_comment_report(:old_id);
reset role;
select set_config('request.jwt.claim.sub', '', false);

-- ── apply: \i /mig/20271220250000_article_engage.sql, then ──
\set ON_ERROR_STOP 1
\set A '00000000-0000-4000-8000-00000000000a'
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create temp table r (k text primary key, v jsonb);
grant all on r to anon, authenticated;

-- existing devlog comment kept
select pg_temp.check((select count(*) = 1 and bool_and(section = 'devlog') from public.devlog_comments), 'old devlog comment kept, section devlog');
select pg_temp.check((select count(*) = 1 from public.devlog_comment_reports), 'old report kept');

-- privileges
select pg_temp.check(has_function_privilege('anon', 'public.article_comment_list(text,text,integer,bigint)', 'execute'), 'anon can list');
select pg_temp.check(not has_function_privilege('anon', 'public.article_comment_post(text,text,text)', 'execute'), 'anon cannot post');
select pg_temp.check(not has_function_privilege('anon', 'public.devlog_comment_post(text,text)', 'execute'), 'anon cannot devlog post');
select pg_temp.check(has_function_privilege('anon', 'public.devlog_comment_list(text,integer,bigint)', 'execute'), 'anon can devlog list');
select pg_temp.check(has_function_privilege('authenticated', 'public.article_comment_post(text,text,text)', 'execute'), 'member can post');
select pg_temp.check(has_function_privilege('anon', 'public.article_heart_set(text,text,boolean,text)', 'execute') and has_function_privilege('anon', 'public.article_heart_get(text,text,text)', 'execute'), 'anon can heart');
select pg_temp.check(not has_function_privilege('anon', 'public.article_heart_device(text)', 'execute') and not has_function_privilege('authenticated', 'public.article_heart_device(text)', 'execute'), 'device hash helper private');
select pg_temp.check(not has_table_privilege('anon', 'public.article_hearts', 'select') and not has_table_privilege('authenticated', 'public.article_hearts', 'select') and not has_table_privilege('authenticated', 'public.article_hearts', 'insert'), 'no table grants on hearts');
select pg_temp.check(not has_table_privilege('authenticated', 'public.devlog_comments', 'select'), 'no table grants on comments');

-- anon list
set role anon; select pg_temp.as_user('');
insert into r select 'anon devlog', public.devlog_comment_list('x-note');
insert into r select 'anon art devlog', public.article_comment_list('devlog', 'x-note');
reset role;
select pg_temp.check((select (v->>'count')::int = 1 and v->'items'->0->>'body' = '예전 개발 노트 댓글' and not (v->'items'->0 ? 'user_id') and (v->'items'->0->>'mine')::boolean = false from r where k = 'anon devlog'), 'devlog list via old function: the old comment, no user id');
select pg_temp.check((select v from r where k = 'anon devlog') = (select v from r where k = 'anon art devlog'), 'devlog_comment_list = article_comment_list(devlog)');

-- member A in game-theory: fast across sections, then ok after waiting
set role authenticated; select pg_temp.as_user(:'A');
insert into r select 'A gt fast', public.article_comment_post('game-theory', 'x-note', '게임이론 첫 댓글');
reset role;
select pg_temp.check((select v->>'reason' = 'fast' from r where k = 'A gt fast'), '15 s limit counts across sections');
update public.devlog_comments set created_at = created_at - interval '1 minute';
set role authenticated; select pg_temp.as_user(:'A');
insert into r select 'A gt ok', public.article_comment_post('game-theory', 'x-note', '게임이론 첫 댓글');
insert into r select 'A bad section', public.article_comment_post('Game_Theory', 'x-note', 'hi');
insert into r select 'A bad slug', public.article_comment_post('game-theory', '../x', 'hi');
insert into r select 'A long slug', public.article_comment_post('game-theory', repeat('a', 65), 'hi');
insert into r select 'A empty', public.article_comment_post('game-theory', 'x-note', '   ');
insert into r select 'A long', public.article_comment_post('game-theory', 'x-note', repeat('가', 501));
reset role;
update public.devlog_comments set created_at = created_at - interval '1 minute';
set role authenticated; select pg_temp.as_user(:'A');
insert into r select 'A profanity', public.article_comment_post('guide', 'slitherlink', '이거 시.발 뭐야');
insert into r select 'A link', public.article_comment_post('guide', 'slitherlink', 'example.com 가 보세요');
insert into r select 'A repeat', public.article_comment_post('show-game', 'devils-plan-3--hit-stay', '게임이론  첫 댓글');
insert into r select 'A gt list', public.article_comment_list('game-theory', 'x-note');
insert into r select 'A devlog list', public.devlog_comment_list('x-note');
reset role;
select pg_temp.check((select v->>'ok' = 'true' from r where k = 'A gt ok'), 'member posts on game-theory');
select pg_temp.check((select v->>'reason' = 'section' from r where k = 'A bad section'), 'bad section refused');
select pg_temp.check((select v->>'reason' = 'slug' from r where k = 'A bad slug') and (select v->>'reason' = 'slug' from r where k = 'A long slug'), 'bad slug refused');
select pg_temp.check((select v->>'reason' = 'empty' from r where k = 'A empty') and (select v->>'reason' = 'long' from r where k = 'A long'), 'empty / long refused');
select pg_temp.check((select v->>'reason' = 'profanity' from r where k = 'A profanity'), 'lounge_check: profanity');
select pg_temp.check((select v->>'reason' = 'link' from r where k = 'A link'), 'lounge_check: link');
select pg_temp.check((select v->>'reason' = 'repeat' from r where k = 'A repeat'), 'repeat check across sections');
select pg_temp.check((select (v->>'count')::int = 1 and (v->'items'->0->>'mine')::boolean and v->'items'->0->>'nickname' = '퍼즐러A' from r where k = 'A gt list'), 'gt list: own comment, mine, nickname');
select pg_temp.check((select (v->>'count')::int = 1 and v->'items'->0->>'body' = '예전 개발 노트 댓글' from r where k = 'A devlog list'), 'same slug in devlog does not show the gt comment');
select pg_temp.check((select section = 'game-theory' from public.devlog_comments where id = (select (v->>'id')::bigint from r where k = 'A gt ok')), 'stored with its section');

-- delete: B forbidden, staff D ok on another; reports: 3 members hide
select (v->>'id') as gt_id from r where k = 'A gt ok' \gset
set role authenticated; select pg_temp.as_user('00000000-0000-4000-8000-00000000000b');
insert into r select 'B delete A', public.devlog_comment_delete(:gt_id);
insert into r select 'B report 1', public.devlog_comment_report(:gt_id);
select pg_temp.as_user('00000000-0000-4000-8000-00000000000c');
insert into r select 'C report 2', public.devlog_comment_report(:gt_id);
select pg_temp.as_user('00000000-0000-4000-8000-00000000000e');
insert into r select 'E report 3', public.devlog_comment_report(:gt_id);
insert into r select 'E gt list', public.article_comment_list('game-theory', 'x-note');
reset role;
select pg_temp.check((select v->>'reason' = 'forbidden' from r where k = 'B delete A'), 'others cannot delete');
select pg_temp.check((select (v->>'hidden')::boolean from r where k = 'E report 3') and (select (v->>'count')::int = 0 from r where k = 'E gt list'), '3 reports hide (any section)');
select public.devlog_comment_hide(:gt_id, false);
-- own delete
set role authenticated; select pg_temp.as_user(:'A');
insert into r select 'A delete own', public.devlog_comment_delete(:gt_id);
reset role;
select pg_temp.check((select v->>'ok' = 'true' from r where k = 'A delete own') and not exists (select 1 from public.devlog_comments where id = :gt_id), 'own delete');
-- staff post: no rate limits, links allowed
set role authenticated; select pg_temp.as_user('00000000-0000-4000-8000-00000000000d');
insert into r select 'D1', public.article_comment_post('board-games', 'go', 'https://example.org 참고');
insert into r select 'D2', public.article_comment_post('board-games', 'go', '두 번째');
reset role;
select pg_temp.check((select v->>'ok' = 'true' from r where k = 'D1') and (select v->>'ok' = 'true' from r where k = 'D2'), 'staff: links and no 15 s wait');
-- banned member
insert into public.lounge_bans (user_id, until, reason) values ('00000000-0000-4000-8000-00000000000c', now() + interval '5 minutes', 'test');
set role authenticated; select pg_temp.as_user('00000000-0000-4000-8000-00000000000c');
insert into r select 'C banned', public.article_comment_post('board-games', 'go', '안녕하세요');
reset role;
select pg_temp.check((select v->>'reason' = 'banned' from r where k = 'C banned'), 'lounge ban blocks comments');
-- anon post blocked by grant
set role anon; select pg_temp.as_user('');
do $$ begin perform public.article_comment_post('devlog', 'x-note', 'hi'); raise exception 'anon post should fail'; exception when insufficient_privilege then raise notice 'ok: anon post → 42501'; end $$;
reset role;

-- ── hearts ──
\set T1 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA1'
\set T2 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB2'
set role anon; select pg_temp.as_user('');
insert into r select 'h no device', public.article_heart_set('devlog', 'x-note', true, null);
insert into r select 'h bad device', public.article_heart_set('devlog', 'x-note', true, 'short');
insert into r select 'h bad section', public.article_heart_set('X', 'x-note', true, :'T1');
insert into r select 'h T1 on', public.article_heart_set('devlog', 'x-note', true, :'T1');
insert into r select 'h T1 on again', public.article_heart_set('devlog', 'x-note', true, :'T1');
insert into r select 'h T1 get', public.article_heart_get('devlog', 'x-note', :'T1');
insert into r select 'h T2 get', public.article_heart_get('devlog', 'x-note', :'T2');
insert into r select 'h none get', public.article_heart_get('devlog', 'x-note', null);
insert into r select 'h T2 on', public.article_heart_set('devlog', 'x-note', true, :'T2');
insert into r select 'h T1 off', public.article_heart_set('devlog', 'x-note', false, :'T1');
insert into r select 'h other article', public.article_heart_get('game-theory', 'x-note', :'T2');
reset role;
select pg_temp.check((select v->>'reason' = 'device' from r where k = 'h no device') and (select v->>'reason' = 'device' from r where k = 'h bad device'), 'guest needs a valid device token');
select pg_temp.check((select v->>'reason' = 'section' from r where k = 'h bad section'), 'heart: bad section');
select pg_temp.check((select (v->>'count')::int = 1 and (v->>'on')::boolean from r where k = 'h T1 on') and (select (v->>'count')::int = 1 from r where k = 'h T1 on again'), 'guest heart once per device (idempotent)');
select pg_temp.check((select (v->>'mine')::boolean from r where k = 'h T1 get') and (select not (v->>'mine')::boolean from r where k = 'h T2 get') and (select not (v->>'mine')::boolean and (v->>'count')::int = 1 from r where k = 'h none get'), 'mine per device; public count');
select pg_temp.check((select (v->>'count')::int = 2 from r where k = 'h T2 on') and (select (v->>'count')::int = 1 and not (v->>'on')::boolean from r where k = 'h T1 off'), 'second device adds, off removes');
select pg_temp.check((select (v->>'count')::int = 0 from r where k = 'h other article'), 'counts are per (section, slug)');
select pg_temp.check(not exists (select 1 from public.article_hearts where device in (:'T1', :'T2')) and exists (select 1 from public.article_hearts where device = encode(sha256(convert_to(:'T2', 'UTF8')), 'hex')), 'only the token hash is stored');

set role authenticated; select pg_temp.as_user(:'A');
insert into r select 'hA get with T2', public.article_heart_get('devlog', 'x-note', :'T2');
insert into r select 'hA on with T2', public.article_heart_set('devlog', 'x-note', true, :'T2');
insert into r select 'hA get', public.article_heart_get('devlog', 'x-note', null);
insert into r select 'hA on again', public.article_heart_set('devlog', 'x-note', true, null);
select pg_temp.as_user('00000000-0000-4000-8000-00000000000b');
insert into r select 'hB on', public.article_heart_set('devlog', 'x-note', true, null);
select pg_temp.as_user(:'A');
insert into r select 'hA off', public.article_heart_set('devlog', 'x-note', false, :'T2');
reset role;
select pg_temp.check((select (v->>'mine')::boolean from r where k = 'hA get with T2'), 'member sees the heart this device gave as a guest');
select pg_temp.check((select (v->>'count')::int = 1 from r where k = 'hA on with T2') and not exists (select 1 from public.article_hearts where device is not null and slug = 'x-note' and section = 'devlog'), 'guest heart becomes the member heart, no double count');
select pg_temp.check((select (v->>'mine')::boolean from r where k = 'hA get') and (select (v->>'count')::int = 1 from r where k = 'hA on again'), 'member heart once (idempotent)');
select pg_temp.check((select (v->>'count')::int = 2 from r where k = 'hB on') and (select (v->>'count')::int = 1 from r where k = 'hA off'), 'members add and remove their own');

-- rate: 30 presses per 10 minutes per device
set role anon; select pg_temp.as_user('');
do $$ declare i int; x jsonb; begin
  for i in 1..30 loop x := public.article_heart_set('guide', 'masyu', i % 2 = 1, 'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC3'); end loop;
  x := public.article_heart_set('guide', 'masyu', true, 'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC3');
  if x->>'reason' is distinct from 'rate' then raise exception 'FAILED: 31st press should be rate, got %', x; end if;
  raise notice 'ok: 31st press in 10 minutes → rate';
end $$;
-- guest cap per article: 200 new guest hearts an hour
do $$ declare i int; x jsonb; begin
  for i in 1..200 loop x := public.article_heart_set('lab-sudoku', 'x-wing', true, 'dev' || lpad(i::text, 40, '0')); if not (x->>'ok')::boolean then raise exception 'FAILED at %: %', i, x; end if; end loop;
  x := public.article_heart_set('lab-sudoku', 'x-wing', true, 'dev' || lpad('201', 40, '0'));
  if x->>'reason' is distinct from 'busy' then raise exception 'FAILED: 201st guest heart should be busy, got %', x; end if;
  raise notice 'ok: 201st new guest heart on one article in an hour → busy (count %)', (public.article_heart_get('lab-sudoku', 'x-wing', null)->>'count');
end $$;
reset role;
-- member delete cascades
delete from auth.users where id = '00000000-0000-4000-8000-00000000000b';
select pg_temp.check((select count(*) = 0 from public.article_hearts where user_id = '00000000-0000-4000-8000-00000000000b'), 'member hearts go with the account');
-- idempotent re-run of the migration
\echo re-running migration
\i /mig/20271220250000_article_engage.sql
select pg_temp.check((select count(*) from public.devlog_comments) >= 1, 're-run keeps data');
\echo ALL PASSED
