-- Trial for supabase/migrations/20280101001000_game_reviews.sql. Only in ms_test (never the live DB), all in one
-- transaction that is rolled back. ms_test is a schema copy (reports/puzzle-crime-ep3/tools/make-test-db.sh) plus the
-- lounge_words rows. Run:
--   (echo '\set ON_ERROR_STOP 1'; echo 'begin;'; cat supabase/migrations/20280101001000_game_reviews.sql scripts/game-reviews/trial.sql; echo 'rollback;') \
--     | docker exec -i supabase-db psql -U postgres -q -d ms_test
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
-- sign in as test member n (0 = guest)
create function pg_temp.act(n integer) returns void language plpgsql as $$
declare u text := case when n = 0 then '' else pg_temp.u(n)::text end;
begin
  perform set_config('request.jwt.claim.sub', u, true);
  perform set_config('request.jwt.claims', case when n = 0 then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.u(n integer) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000009' || lpad(n::text, 2, '0'))::uuid $$;
create function pg_temp.res(n integer, g text, m text, r text, d jsonb default '{}', i uuid default gen_random_uuid()) returns uuid language sql as $$
  insert into public.game_results (id, user_id, game, mode, result, detail) values (i, pg_temp.u(n), g, m, r, d) returning id $$;
create function pg_temp.item(g text, n integer) returns jsonb language sql as $$
  select x from jsonb_array_elements(public.game_review_list(g, 20) -> 'items') x where x ->> 'nickname' = '리뷰어' || n $$;

insert into auth.users (id, aud, role, email, created_at, updated_at)
  select pg_temp.u(n), 'authenticated', 'authenticated', 'gr' || n || '@test.invalid', now(), now() from generate_series(1, 9) n;
insert into public.profiles (id, nickname, nickname_set) select pg_temp.u(n), '리뷰어' || n, true from generate_series(1, 9) n
  on conflict (id) do update set nickname = excluded.nickname, nickname_set = true;
insert into public.lounge_staff (user_id) values (pg_temp.u(9));

-- A plays wallgo: 2 wins, 1 loss, 1 draw; members 2–9 play once
select count(*) from (select pg_temp.res(1, 'wallgo', 'ai', 'win'), pg_temp.res(1, 'wallgo', 'friend', 'win'), pg_temp.res(1, 'wallgo', 'ai', 'loss'), pg_temp.res(1, 'wallgo', 'ai', 'draw')) x \g /dev/null
select count(pg_temp.res(n, 'wallgo', 'ai', 'loss')) from generate_series(3, 9) n \g /dev/null

-- ── grants and direct access ──
select pg_temp.check(not has_table_privilege('anon', 'public.game_reviews', 'select') and not has_table_privilege('authenticated', 'public.game_reviews', 'select,insert,update,delete')
  and not has_table_privilege('authenticated', 'public.game_review_reports', 'select,insert'), 'no direct table access');
select pg_temp.check(has_function_privilege('anon', 'public.game_review_list(text,integer,bigint)', 'execute')
  and not has_function_privilege('anon', 'public.game_review_save(text,integer,text)', 'execute')
  and not has_function_privilege('anon', 'public.game_review_delete(text)', 'execute')
  and not has_function_privilege('anon', 'public.game_review_report(bigint)', 'execute')
  and not has_function_privilege('anon', 'public.game_review_hide(bigint,boolean)', 'execute')
  and not has_function_privilege('authenticated', 'public.game_review_record(uuid,text)', 'execute')
  and not has_function_privilege('anon', 'public.game_review_record(uuid,text)', 'execute'), 'grants');
select pg_temp.check((select relrowsecurity from pg_class where oid = 'public.game_reviews'::regclass) and (select relrowsecurity from pg_class where oid = 'public.game_review_reports'::regclass), 'RLS on');

-- ── guest ──
select pg_temp.act(0);
select pg_temp.check(public.game_review_list('wallgo') @> '{"count":0,"items":[],"next":null,"me":{"member":false,"can_write":false,"review":null}}', 'guest reads an empty list');
select pg_temp.check(public.game_review_save('wallgo', 5, 'x') ->> 'reason' = 'login', 'guest cannot save');
select pg_temp.check(public.game_review_delete('wallgo') ->> 'reason' = 'login' and public.game_review_report(1) ->> 'reason' = 'login' and public.game_review_hide(1) ->> 'reason' = 'login', 'guest cannot delete, report or hide');

-- ── who may write, and what ──
select pg_temp.act(2);
select pg_temp.check(public.game_review_save('wallgo', 5, '재밌어요') ->> 'reason' = 'play', 'no finished game of it');
select pg_temp.check(not (public.game_review_list('wallgo') -> 'me' ->> 'can_write')::boolean, 'can_write false without a game');
select pg_temp.act(1);
select pg_temp.check((public.game_review_list('wallgo') -> 'me' ->> 'can_write')::boolean, 'can_write true after a game');
select pg_temp.check(public.game_review_save('janggi', 5, '') ->> 'reason' = 'play', 'a game of another kind does not count');
select pg_temp.check(public.game_review_save('no_such_game', 5, '') ->> 'reason' = 'play', 'unknown game id refused');
select pg_temp.check(public.game_review_save('Bad-Id!', 5, '') ->> 'reason' = 'game' and public.game_review_save(null, 5, '') ->> 'reason' = 'game', 'malformed game id refused');
select pg_temp.check(public.game_review_list('no_such_game') @> '{"count":0,"items":[]}', 'unknown game lists nothing');
select pg_temp.check(public.game_review_save('wallgo', 0, '') ->> 'reason' = 'stars' and public.game_review_save('wallgo', 6, '') ->> 'reason' = 'stars' and public.game_review_save('wallgo', null, '') ->> 'reason' = 'stars', 'stars 1–5 required');
select pg_temp.check(public.game_review_save('wallgo', 5, repeat('가나', 151)) ->> 'reason' = 'long' and public.game_review_save('wallgo', 5, repeat(' ', 5000)) ->> 'reason' = 'long', 'too long');
select pg_temp.check(public.game_review_save('wallgo', 5, (select word from public.lounge_words where kind = 'profanity' and char_length(word) >= 2 order by word limit 1)) ->> 'reason' = 'profanity', 'banned word');
select pg_temp.check(public.game_review_save('wallgo', 5, '연락 010-1234-5678') ->> 'reason' = 'phone' and public.game_review_save('wallgo', 5, 'https://example.com 오세요') ->> 'reason' = 'link', 'phone number and link');
select pg_temp.check((select count(*) = 0 from public.game_reviews), 'nothing saved by refusals');

-- ── save, edit ──
select pg_temp.check((public.game_review_save('wallgo', 4, E'  벽 치는 맛이 있어요\n\n추천\u200b해요 ') ->> 'ok')::boolean, 'save');
select pg_temp.check((select body = '벽 치는 맛이 있어요 추천 해요' and stars = 4 from public.game_reviews), 'text tidied');
select pg_temp.check((public.game_review_save('wallgo', 5, repeat('가', 0) || '다시 해도 재밌어요') ->> 'ok')::boolean, 'saving again edits the one review: call');
select pg_temp.check((select count(*) = 1 and max(stars) = 5 from public.game_reviews), 'saving again edits the one review');
select pg_temp.check(public.game_review_list('wallgo') @> '{"count":1,"avg":5,"dist":[1,0,0,0,0]}', 'count, average, distribution');
select pg_temp.check(pg_temp.item('wallgo', 1) @> '{"mine":true,"stars":5,"record":{"kind":"versus","plays":4,"wins":2,"best":null}}', 'my review with my record');
select pg_temp.check((public.game_review_save('wallgo', 5, repeat('가나다라마', 60)) ->> 'ok')::boolean, 'exactly 300 characters');

-- ── others ──
select pg_temp.act(3);
select pg_temp.check((public.game_review_save('wallgo', 2) ->> 'ok')::boolean, 'stars only');
select pg_temp.check((select stars = 5 from public.game_reviews where user_id = pg_temp.u(1)) and (select count(*) = 2 from public.game_reviews), 'another member''s review is untouched by a save');
select pg_temp.check(public.game_review_delete('wallgo') ->> 'ok' = 'true', 'delete removes only my own: call');
select pg_temp.check((select count(*) = 1 from public.game_reviews where user_id = pg_temp.u(1)), 'delete removes only my own');
select pg_temp.check(public.game_review_delete('wallgo') ->> 'reason' = 'gone', 'nothing left to delete');
select pg_temp.check(public.game_review_save('wallgo', 2, '벽이 너무 많아요') ->> 'ok' = 'true', 'write again after deleting');
select pg_temp.check((pg_temp.item('wallgo', 1) ->> 'mine')::boolean = false, 'not marked as mine for others');
select pg_temp.check(public.game_review_list('wallgo')::text !~ '(00000000-0000-4000|test\.invalid)', 'no user id or e-mail in the list');
select pg_temp.check((select jsonb_agg(k order by k) = '["at","body","hidden","id","mine","nickname","record","staff","stars","stone"]' from jsonb_object_keys(public.game_review_list('wallgo') -> 'items' -> 0) k), 'item fields');

-- ── member with 명예의 전당 표시 off keeps the record private ──
update public.profiles set show_in_hall = false where id = pg_temp.u(1);
select pg_temp.check(pg_temp.item('wallgo', 1) -> 'record' = 'null', 'hall off: record hidden from others');
select pg_temp.act(1);
select pg_temp.check((pg_temp.item('wallgo', 1) -> 'record' ->> 'plays')::int = 4, 'hall off: still shown to the author');
update public.profiles set show_in_hall = true where id = pg_temp.u(1);

-- ── a nickname the filter refuses is not shown (set past the filter's trigger) ──
set local session_replication_role = replica;
update public.profiles set nickname = '운영자' where id = pg_temp.u(3);
set local session_replication_role = origin;
select pg_temp.check((select count(*) = 1 from jsonb_array_elements(public.game_review_list('wallgo') -> 'items') x where x -> 'nickname' = 'null'), 'refused nickname blanked');
set local session_replication_role = replica;
update public.profiles set nickname = '리뷰어3' where id = pg_temp.u(3);
set local session_replication_role = origin;

-- ── chat ban ──
insert into public.lounge_bans (user_id, until, reason) values (pg_temp.u(4), now() + interval '10 minutes', 'reports');
select pg_temp.act(4);
select pg_temp.check(public.game_review_save('wallgo', 1, '') ->> 'reason' = 'banned', 'banned member cannot write');
select pg_temp.check(public.game_review_list('wallgo') -> 'me' ->> 'banned_until' is not null, 'ban shown to the member');
update public.lounge_bans set until = now() - interval '1 second' where user_id = pg_temp.u(4);
select pg_temp.check(public.game_review_save('wallgo', 3, '') ->> 'ok' = 'true', 'after the ban ends');

-- ── reports ──
select id as r1 from public.game_reviews where user_id = pg_temp.u(1) \gset
select pg_temp.act(1);
select pg_temp.check(public.game_review_report(:r1) ->> 'reason' = 'self', 'cannot report my own');
select pg_temp.act(5);
select pg_temp.check(public.game_review_report(:r1) = '{"ok":true,"hidden":false}' and public.game_review_report(:r1) = '{"ok":true,"hidden":false}' and public.game_review_report(:r1) = '{"ok":true,"hidden":false}', 'one member reporting three times does not hide');
select pg_temp.act(6);
select pg_temp.check(public.game_review_report(:r1) = '{"ok":true,"hidden":false}', 'second reporter');
select pg_temp.act(7);
select pg_temp.check(public.game_review_report(:r1) = '{"ok":true,"hidden":true}', 'third reporter hides it');
select pg_temp.check(pg_temp.item('wallgo', 1) is null and (public.game_review_list('wallgo') ->> 'count')::int = 2, 'hidden review leaves the list and the count');
select pg_temp.check(public.game_review_report(:r1) ->> 'reason' = 'gone', 'already hidden');
select pg_temp.act(1);
select pg_temp.check((public.game_review_list('wallgo') -> 'me' -> 'review' ->> 'hidden')::boolean, 'the author sees that it is hidden');
select pg_temp.check(public.game_review_save('wallgo', 5, '고쳤어요') ->> 'ok' = 'true', 'editing keeps it hidden: call');
select pg_temp.check((select hidden from public.game_reviews where id = :r1), 'editing keeps it hidden');
select pg_temp.check(public.game_review_delete('wallgo') ->> 'ok' = 'true', 'deleting a hidden review wipes its text: call');
select pg_temp.check((select removed and body = '' from public.game_reviews where id = :r1), 'deleting a hidden review wipes its text');
select pg_temp.check(public.game_review_list('wallgo') -> 'me' -> 'review' = 'null', 'it is gone for the author');
select pg_temp.check(public.game_review_save('wallgo', 5, '또 써요') ->> 'ok' = 'true', 'writing again after that stays hidden: call');
select pg_temp.check((select hidden and not removed from public.game_reviews where id = :r1), 'writing again after that stays hidden');

-- ── operators ──
select pg_temp.act(5);
select pg_temp.check(public.game_review_hide(:r1, false) ->> 'reason' = 'forbidden', 'a member cannot unhide');
select pg_temp.act(9);
select pg_temp.check((pg_temp.item('wallgo', 1) ->> 'hidden')::boolean and (public.game_review_list('wallgo') ->> 'count')::int = 2, 'an operator sees hidden reviews, not counted');
select pg_temp.check(public.game_review_hide(:r1, false) ->> 'ok' = 'true', 'operator shows it again, reports cleared: call');
select pg_temp.check((select count(*) = 0 from public.game_review_reports where review_id = :r1), 'operator shows it again, reports cleared');
select pg_temp.check((public.game_review_list('wallgo') ->> 'count')::int = 3, 'counted again');
select pg_temp.check(public.game_review_hide(:r1) ->> 'ok' = 'true', 'operator hides: call');
select pg_temp.check((select hidden from public.game_reviews where id = :r1), 'operator hides');
select public.game_review_hide(:r1, false) \g /dev/null
select pg_temp.check(public.game_review_save('wallgo', 5, '운영진 리뷰') ->> 'ok' = 'true', 'operator review');
select id as r9 from public.game_reviews where user_id = pg_temp.u(9) \gset
select pg_temp.act(5); select public.game_review_report(:r9) \g /dev/null
select pg_temp.act(6); select public.game_review_report(:r9) \g /dev/null
select pg_temp.act(7); select public.game_review_report(:r9) \g /dev/null
select pg_temp.check((select not hidden from public.game_reviews where id = :r9), 'operator reviews are not hidden by reports');

-- ── 미스터리 사인: stars only ──
select pg_temp.res(1, 'mystery_sign', 'solo', 'loss') \g /dev/null
select pg_temp.act(1);
select pg_temp.check(public.game_review_save('mystery_sign', 5, '규칙은') ->> 'reason' = 'notext', 'mystery sign text refused');
select pg_temp.check(public.game_review_save('mystery_sign', 5, '  ') ->> 'ok' = 'true', 'mystery sign stars saved');
do $$ begin
  begin
    update public.game_reviews set body = 'x' where game = 'mystery_sign';
    raise exception 'FAILED: table accepted mystery sign text';
  exception when check_violation then raise notice 'ok: the table refuses mystery sign text'; end;
end $$;

-- ── records: the best comes from ranked rows, never flagged or voided ones ──
select pg_temp.res(1, 'merge2048', 'solo', 'loss', '{"mode":"endless","score":4000,"moves":300,"max":512,"durationMs":300000}') \g /dev/null
select pg_temp.res(1, 'merge2048', 'solo', 'loss', '{"mode":"endless","score":9000,"moves":600,"max":1024,"durationMs":900000,"voided":true}') \g /dev/null
select pg_temp.res(1, 'merge2048', 'solo', 'loss', '{"mode":"endless","score":900000,"moves":10,"max":8,"durationMs":900000}') \g /dev/null
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'merge2048') = '{"kind":"plays","plays":3,"wins":0,"best":{"t":"score","v":4000}}', '2048: voided and impossible runs are not a best');
select pg_temp.res(1, 'nemo_count', 'solo', 'win', '{"difficulty":"easy","correct":40}'), pg_temp.res(1, 'nemo_count', 'solo', 'win', '{"difficulty":"normal","correct":12}'), pg_temp.res(1, 'nemo_count', 'solo', 'win', '{"difficulty":"hard","correct":7,"voided":true}') \g /dev/null
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'nemo_count') -> 'best' = '{"t":"score","v":12,"level":"normal"}', '네모 세기: hardest level that counts');
select pg_temp.res(1, 'equation_tower', 'solo', 'win', '{"mode":"challenge","level":"normal","score":30}'), pg_temp.res(1, 'equation_tower', 'solo', 'win', '{"mode":"challenge","level":"hard","score":9}'), pg_temp.res(1, 'gyulhap', 'solo', 'win', '{"mode":"challenge10","score":15}'), pg_temp.res(1, 'gyulhap', 'solo', 'win', '{"mode":"challenge5","score":99}') \g /dev/null
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'equation_tower') -> 'best' ->> 'v' = '9' and public.game_review_record(pg_temp.u(1), 'gyulhap') -> 'best' ->> 'v' = '15', 'score boards: the ranked mode only');
insert into public.hw_results (game_id, user_id, points, ai_points, level) values (gen_random_uuid(), pg_temp.u(1), 40, 20, 'basic'), (gen_random_uuid(), pg_temp.u(1), 55, 60, 'plus');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'hidden_word') -> 'best' ->> 'v' = '40' and public.game_review_record(pg_temp.u(1), 'hidden_word_plus') -> 'best' ->> 'v' = '55', '히든 워드 and 확장판 kept apart');

set local session_replication_role = replica; -- run rows without their boards
insert into public.slither_runs (challenge_id, user_id, kind, finished_at, ms, result, flag) values
  ('grt1', pg_temp.u(1), 'new', now(), 61000, 'clear', null), ('grt2', pg_temp.u(1), 'beat', now(), 50000, 'clear', null),
  ('grt3', pg_temp.u(1), 'new', now(), 9000, 'fail', 'flagged'), ('grt4', pg_temp.u(1), 'region', now(), 8000, 'clear', null);
insert into public.logic_runs (board_id, game, user_id, kind, finished_at, ms, result, flag) values
  ('grl1', 'masyu', pg_temp.u(1), 'new', now(), 42000, 'clear', null), ('grl2', 'masyu', pg_temp.u(1), 'new', now(), 3000, 'fail', 'flagged'), ('grl3', 'nonogram', pg_temp.u(1), 'new', now(), 1000, 'clear', null);
insert into public.cube_runs (user_id, no, sym, state, finished_at, ended, period, ms, flag, void) values
  (pg_temp.u(1), 1, 0, 'x', now(), 'solved', 1, 45670, null, false), (pg_temp.u(1), 2, 0, 'x', now(), 'solved', 1, 5000, null, true), (pg_temp.u(1), 3, 0, 'x', now(), 'solved', 1, 6000, 'flagged', false);
insert into public.td_runs (id, user_id, rooms, recorded, finished_at) values (pg_temp.u(51), pg_temp.u(1), 7, true, now()), (pg_temp.u(52), pg_temp.u(1), 20, true, now());
insert into public.parking_solo_boards (no, board_id, board, min_moves) values (90001, 90001, 'grt', 10), (90002, 90002, 'grt2', 12) on conflict do nothing;
insert into public.parking_solo_best (user_id, no, moves, ms, run) values (pg_temp.u(1), 90001, 10, 1000, gen_random_uuid()), (pg_temp.u(1), 90002, 15, 1000, gen_random_uuid());
set local session_replication_role = origin;
select pg_temp.res(1, 'slitherlink', 'solo', 'win'), pg_temp.res(1, 'slitherlink', 'solo', 'loss'), pg_temp.res(1, 'masyu', 'solo', 'win'), pg_temp.res(1, 'three_doors', 'solo', 'win', '{}', pg_temp.u(51)), pg_temp.res(1, 'three_doors', 'solo', 'win', '{"voided":true}', pg_temp.u(52)) \g /dev/null
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'slitherlink') = '{"kind":"clears","plays":2,"wins":1,"best":{"t":"ms","v":50000}}', '슬리더링크: best clear, no flagged or 대항전 run');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'masyu') = '{"kind":"clears","plays":1,"wins":1,"best":{"t":"ms","v":42000}}', 'logic puzzle: this game only, no flagged run');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'puzzle_cube') -> 'best' ->> 'v' = '45670', '큐브: no void or flagged solve');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'three_doors') -> 'best' = '{"t":"rooms","v":7}', '3개의 문: no voided run');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'parking') -> 'best' = '{"t":"mins","v":1}', '주차장: boards at the fewest moves');
select pg_temp.check(public.game_review_record(pg_temp.u(1), 'sudoku') = '{"kind":"clears","plays":0,"wins":0,"best":null}' and public.game_review_record(pg_temp.u(1), 'some_new_game') ->> 'kind' = 'plays', 'no ranked best, and a game added later');
-- every game id the results table accepts runs through its case
select pg_temp.check(count(*) >= 61 and bool_and(public.game_review_record(pg_temp.u(1), g[1]) ? 'kind'), 'record works for all ' || count(*) || ' game ids')
  from regexp_matches((select pg_get_constraintdef(oid) from pg_constraint where conname = 'game_results_game_check'), '''([a-z0-9_]+)''', 'g') g;

-- ── paging ──
insert into auth.users (id, aud, role, email, created_at, updated_at) select ('00000000-0000-4000-8000-0000000100' || lpad(n::text, 2, '0'))::uuid, 'authenticated', 'authenticated', 'grp' || n || '@test.invalid', now(), now() from generate_series(1, 25) n;
insert into public.game_reviews (user_id, game, stars) select ('00000000-0000-4000-8000-0000000100' || lpad(n::text, 2, '0'))::uuid, 'heavy13', 1 + n % 5 from generate_series(1, 25) n;
do $$
declare p jsonb; nxt bigint; seen bigint[] := '{}'; pages int := 0;
begin
  loop
    p := public.game_review_list('heavy13', 10, nxt);
    seen := seen || array(select (x ->> 'id')::bigint from jsonb_array_elements(p -> 'items') with ordinality as t(x, o) order by o);
    pages := pages + 1; nxt := (p ->> 'next')::bigint;
    exit when nxt is null or pages > 5;
  end loop;
  if pages <> 3 or cardinality(seen) <> 25 or seen <> array(select id from public.game_reviews where game = 'heavy13' order by id desc) then raise exception 'FAILED: paging % %', pages, cardinality(seen); end if;
  if (p ->> 'count')::int <> 25 or p -> 'dist' <> '[5,5,5,5,5]' then raise exception 'FAILED: totals %', p; end if;
  raise notice 'ok: 25 reviews in 3 pages, newest first, no repeats';
end $$;

-- ── limits ──
select pg_temp.act(8);
do $$ declare x jsonb; begin
  for i in 1..6 loop x := public.game_review_save('wallgo', 3, ''); if x ->> 'ok' <> 'true' then raise exception 'FAILED at save %: %', i, x; end if; end loop;
  if public.game_review_save('wallgo', 3, '') ->> 'reason' is distinct from 'rate' then raise exception 'FAILED: 7th save the same day'; end if;
  raise notice 'ok: 7th save of one review in a day → rate';
end $$;

-- ── account deletion ──
select count(*) as before from public.game_reviews where user_id = pg_temp.u(1) \gset
select pg_temp.act(1); select public.game_review_report(:r9) \g /dev/null
insert into public.game_review_reports (review_id, reporter) values (:r9, pg_temp.u(1)) on conflict do nothing;
select public.delete_account_data(pg_temp.u(1));
select pg_temp.check(:before >= 2 and (select count(*) = 0 from public.game_reviews where user_id = pg_temp.u(1)) and (select count(*) = 0 from public.game_review_reports where reporter = pg_temp.u(1))
  and (select count(*) = 0 from public.game_review_reports x where not exists (select 1 from public.game_reviews r where r.id = x.review_id)), 'delete_account_data removes reviews and reports');
\echo ALL PASSED
