-- Tries the server of OX:실력과운 (20280101004300_ox_quiz.sql) on a throwaway database, in one transaction that is rolled back:
-- a run from start to end, what must not leave the server before the lock, the deadline, sending twice, coming back, leaving
-- the screen, midnight, the ranking, the icons, a bad question, solo, who may call what. Every question here is made up.
-- Never point it at the live database.  scripts/ox-quiz/trial.sh makes the database, applies the migration twice and runs this.
\set ON_ERROR_STOP on
\set QUIET on
\pset format unaligned
\pset tuples_only on
do $$ begin if current_database() <> 'ox_test' then raise exception 'only in ox_test'; end if; end $$;
begin;
set local client_min_messages = notice;
create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;
create function pg_temp.no(q text, why text, what text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm not like '%' || why || '%' then raise exception 'FAIL: % (said "%")', what, sqlerrm; end if;
    raise notice 'ok  %', what; return; end;
  raise exception 'FAIL: % (went through)', what;
end $$;
create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role, created_at) select pg_temp.kid(n), 'kid' || n || '@trial.invalid', 'authenticated', 'authenticated', '2026-01-01' from generate_series(1, 20) n;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'kid' || n from generate_series(1, 20) n on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
create or replace function public.ox_now() returns timestamptz language sql volatile as $$ select current_setting('trial.now')::timestamptz $$;
create or replace function public.rate_ok(p_key text, p_max integer, p_window interval) returns boolean language sql volatile as $$ select true $$;
create function pg_temp.at(t text) returns void language sql as $$ select set_config('trial.now', t, true) $$;
create function pg_temp.pass(ms int) returns void language sql as $$ select set_config('trial.now', (current_setting('trial.now')::timestamptz + make_interval(secs => ms / 1000.0))::text, true) $$;
create function pg_temp.has(n int, icon text) returns boolean language sql as $$ select exists (select 1 from public.profile_icons i where i.user_id = pg_temp.kid(n) and i.icon = $2) $$;

-- Three days, a spare of each kind, six solo and three practice questions. The right answer of a daily question is O when its place is odd.
insert into public.ox_questions (id, pool, kind, level, topic, ko, en, choices, answer, note_ko, note_en, sources)
select 'd' || lpad((d * 20 + i)::text, 3, '0'), 'daily', case when i = 20 then 'five' else 'ox' end, public.ox_stage(i), 'animal', 'ko ' || d || '-' || i, 'en ' || d || '-' || i,
       case when i = 20 then '[{"ko":"1","en":"1"},{"ko":"2","en":"2"},{"ko":"3","en":"3"},{"ko":"4","en":"4"},{"ko":"5","en":"5"}]'::jsonb end,
       case when i = 20 then '4' when i % 2 = 1 then 'O' else 'X' end, 'SECRET-NOTE', 'SECRET-NOTE', '[{"url":"SECRET-SOURCE"}]' from generate_series(0, 2) d, generate_series(1, 20) i;
insert into public.ox_questions (id, pool, kind, level, topic, ko, en, choices, answer, note_ko, note_en) values
  ('d901', 'daily', 'ox', 3, 'food', 'spare', 'spare', null, 'O', 'n', 'n'),
  ('d902', 'daily', 'five', 5, 'food', 'spare5', 'spare5', '[1,2,3,4,5]', '1', 'n', 'n');
insert into public.ox_questions (id, pool, kind, level, topic, ko, en, answer, note_ko, note_en)
select 's00' || i, 'solo', 'ox', 1 + i % 5, 'space', 'solo ' || i, 'solo ' || i, 'O', 'SECRET-NOTE', 'SECRET-NOTE' from generate_series(1, 6) i
union all select 'p00' || i, 'practice', 'ox', 1, 'space', 'prac ' || i, 'prac ' || i, 'X', 'n', 'n' from generate_series(1, 3) i;
insert into public.ox_days (seq, idx, question_id) select d, i, 'd' || lpad((d * 20 + i)::text, 3, '0') from generate_series(0, 2) d, generate_series(1, 20) i;
select pg_temp.no($$insert into public.ox_days (seq, idx, question_id) values (5, 1, 's001')$$, 'foreign key', 'a solo question cannot be put into a day');
create function pg_temp.right_(i int) returns text language sql as $$ select case when i = 20 then '4' when i % 2 = 1 then 'O' else 'X' end $$;
create function pg_temp.wrong_(i int) returns text language sql as $$ select case when i = 20 then '1' when i % 2 = 1 then 'X' else 'O' end $$;
-- Kid n plays today up to `good` right answers, taking `took` ms each, then a wrong one (unless good = 20). Answers the last reply.
create function pg_temp.play(n int, good int, took int) returns jsonb language plpgsql as $$
declare id uuid; j jsonb; i int := 0;
begin
  perform pg_temp.be(n); id := (public.ox_start() ->> 'id')::uuid;
  loop
    i := i + 1; exit when i > 20 or i > good + 1;
    perform public.ox_open(id, i); perform pg_temp.pass(600 + took);
    j := public.ox_lock(id, i, case when i <= good then pg_temp.right_(i) else pg_temp.wrong_(i) end); perform pg_temp.pass(1500);
  end loop;
  return j;
end $$;

-- ── closed until it is set up ──
select pg_temp.at('2027-02-01 12:00+09'), pg_temp.be(1);
select pg_temp.ok(not (public.ox_lobby() ->> 'open')::boolean, 'no settings: the lobby says closed');
select pg_temp.no('select public.ox_start()', 'not_ready', 'no settings: start refuses');
insert into public.ox_config values ('daily_from', '20270202'), ('grace_min', '15'), ('net_ms', '1500'), ('away_ms', '1200'), ('min_ms', '400'), ('fast_n', '3'), ('solo_min', '4'), ('solo_badge', '3');
select pg_temp.ok(public.ox_lobby() ->> 'opensOn' = '2027-02-02' and not (public.ox_lobby() ->> 'open')::boolean, 'the day before: closed, and says when it opens');
select pg_temp.ok(public.ox_past('2027-02-02') is null, 'a coming day is not handed out');
select pg_temp.at('2027-02-02 10:00+09');
select pg_temp.ok(public.ox_past('2027-02-02') is null and public.ox_past() is null, 'nor is today');
select pg_temp.be(null);
select pg_temp.no('select public.ox_start()', 'sign_in', 'a guest cannot start the day');
select pg_temp.ok(position('ko 0-' in public.ox_lobby()::text) = 0 and position('ko 0-' in public.ox_practice()::text) = 0, 'a guest gets no question of today from the lobby or practice');

-- ── nothing leaks before the lock ──
do $$ declare s jsonb; o jsonb; p jsonb; l jsonb; id uuid; again jsonb; t text;
begin
  perform pg_temp.be(1); s := public.ox_start(); id := (s ->> 'id')::uuid;
  perform pg_temp.ok(s -> 'open' = 'null'::jsonb and position('ko 0-' in s::text) = 0, 'start hands out no question');
  perform pg_temp.no(format('select public.ox_open(%L, 2)', id), 'order', 'question 2 cannot be opened first');
  o := public.ox_open(id, 1);
  perform pg_temp.ok(o -> 'text' ->> 'ko' = 'ko 0-1' and (o ->> 'deadline')::bigint - (o ->> 'now')::bigint = 10600, 'question 1: ten seconds after 0.6 s');
  t := o::text || public.ox_pick(id, 1, 'O')::text || public.ox_start()::text || public.ox_lobby()::text;
  perform pg_temp.ok(position('SECRET' in t) = 0 and position('d001' in t) = 0 and position('answer' in t) = 0 and position('note' in t) = 0 and position('shares' in t) = 0 and position('counts' in t) = 0,
    'open, pick, coming back and the lobby tell no answer, note, source, id or split');
  perform pg_temp.no(format('select public.ox_open(%L, 2)', id), 'order', 'the next question cannot be opened before the lock');
  perform pg_temp.no(format('select public.ox_pick(%L, 1, %L)', id, '3'), 'closed', 'an answer that is no choice is refused');
  perform pg_temp.pass(4000);
  s := public.ox_start(); perform pg_temp.ok(s -> 'open' ->> 'deadline' = o ->> 'deadline' and s -> 'open' ->> 'pick' = 'O', 'a reload: the same question, deadline and choice');
  again := public.ox_open(id, 1); perform pg_temp.ok(again ->> 'deadline' = o ->> 'deadline', 'opening it again does not turn the clock back');
  l := public.ox_lock(id, 1, 'O');
  perform pg_temp.ok((l ->> 'ok')::boolean and l ->> 'answer' = 'O' and l -> 'note' ->> 'ko' = 'SECRET-NOTE' and position('SOURCE' in l::text) = 0 and (l ->> 'ms')::int = 3400, 'the lock tells answer and note, 3.4 s, never the sources');
  perform pg_temp.ok(l -> 'shares' -> 'counts' = '[1, 0]'::jsonb, 'the split counts this answer');
  perform pg_temp.ok(public.ox_lock(id, 1, 'X') ->> 'pick' = 'O', 'sent twice with another answer: the first stands');
  perform pg_temp.ok((select count(*) from public.ox_answers a where a.run_id = id) = 1, '… and is kept once');
  -- the deadline
  perform public.ox_open(id, 2); perform public.ox_pick(id, 2, 'O'); perform pg_temp.pass(3000); perform public.ox_pick(id, 2, 'X'); perform pg_temp.pass(8800);
  l := public.ox_lock(id, 2, 'X'); perform pg_temp.ok((l ->> 'ok')::boolean and (l ->> 'ms')::int = 10000, 'just past the deadline, on the way over the network: taken, ten seconds');
  perform public.ox_open(id, 3); perform public.ox_pick(id, 3, 'X'); perform pg_temp.pass(12500);
  perform pg_temp.no(format('select public.ox_pick(%L, 3, %L)', id, 'O'), 'closed', 'no change of mind after the deadline');
  l := public.ox_lock(id, 3, 'O'); perform pg_temp.ok(not (l ->> 'ok')::boolean and l ->> 'pick' = 'X', 'a late lock counts the choice as it stood, not the one it brings');
  perform pg_temp.ok((l -> 'outcome' ->> 'score')::int = 2 and l -> 'outcome' ->> 'rank' = '1' and l -> 'reach' -> 0 = '1'::jsonb, 'wrong: the run is over, two passed');
  perform pg_temp.no(format('select public.ox_open(%L, 4)', id), 'closed', 'no question after a wrong answer');
  s := public.ox_start(); perform pg_temp.ok((s ->> 'over')::boolean and jsonb_array_length(s -> 'marks') = 3, 'starting again shows the same finished run');
  perform pg_temp.be(2); perform pg_temp.no(format('select public.ox_open(%L, 1)', id), 'not_found', 'nobody opens another member''s run');
  perform pg_temp.no(format('select public.ox_lock(%L, 1)', id), 'not_found', 'nor reads its answers');
  -- time runs out while the page is gone
  id := (public.ox_start() ->> 'id')::uuid; perform public.ox_open(id, 1); perform pg_temp.pass(60000);
  s := public.ox_start(); perform pg_temp.ok((s ->> 'over')::boolean and s -> 'marks' -> 0 -> 'pick' = 'null'::jsonb and not (s ->> 'void')::boolean, 'a line that dropped for a minute with nothing chosen: out, not void');
end $$;

-- ── leaving the screen ──
do $$ declare id uuid; s jsonb;
begin
  perform pg_temp.be(3); id := (public.ox_start() ->> 'id')::uuid; perform public.ox_open(id, 1);
  perform public.ox_away(id, 1, true, 1); perform pg_temp.pass(900); perform public.ox_away(id, 1, false, 2);
  perform pg_temp.ok((public.ox_lock(id, 1, 'O') ->> 'ok')::boolean, 'a glance away is forgiven');
  perform public.ox_open(id, 2); perform public.ox_away(id, 2, false, 2); perform public.ox_away(id, 2, true, 1); perform pg_temp.pass(9000);
  perform pg_temp.ok((public.ox_lock(id, 2, 'X') ->> 'ok')::boolean, 'an old "away" that comes late is not counted');
  perform public.ox_open(id, 3); perform public.ox_away(id, 3, true, 1); perform pg_temp.pass(5000);
  perform pg_temp.ok((public.ox_lock(id, 3, 'O') ->> 'void')::boolean, 'five seconds away: void');
  s := public.ox_start(); perform pg_temp.ok((s ->> 'void')::boolean and s -> 'outcome' = 'null'::jsonb and position('SECRET' in s::text) = 0, 'and it stays void');
  perform pg_temp.no(format('select public.ox_lock(%L, 3, %L)', id, 'O'), 'void', 'a void run takes no answer');
  perform pg_temp.be(4); id := (public.ox_start() ->> 'id')::uuid; perform public.ox_void(id);
  perform pg_temp.ok(not (public.ox_start() ->> 'void')::boolean, 'leaving between questions voids nothing');
  perform public.ox_open(id, 1); perform public.ox_away(id, 1, true, 1); perform pg_temp.pass(100000);
  perform pg_temp.ok((public.ox_start() ->> 'void')::boolean, 'away and back long after the deadline: void');
  perform pg_temp.ok(jsonb_array_length(public.ox_lobby() -> 'ranking') = 2 and (public.ox_lobby() ->> 'players')::int = 2, 'void runs are not in the ranking or the count');
end $$;

-- ── a whole day, ranking, icons, reach ──
do $$ declare j jsonb; b jsonb;
begin
  j := pg_temp.play(5, 20, 3000);
  perform pg_temp.ok((j ->> 'score')::int = 20 and (j -> 'outcome' ->> 'rank')::int = 1 and j -> 'badges' = '["ox-king"]'::jsonb and j ->> 'answer' = '4', 'all twenty: first, 지식왕');
  perform pg_temp.ok(pg_temp.has(5, 'ox-skill') and pg_temp.has(5, 'ox-fate') and pg_temp.has(5, 'ox-king') and not pg_temp.has(5, 'ox-first'), 'the two icons on the way too; the first of a day only when it is over');
  j := pg_temp.play(6, 12, 2000); perform pg_temp.ok((j -> 'outcome' ->> 'rank')::int = 2 and pg_temp.has(6, 'ox-skill') and not pg_temp.has(6, 'ox-fate'), 'twelve passed: second');
  j := pg_temp.play(7, 12, 1000); perform pg_temp.ok((j -> 'outcome' ->> 'rank')::int = 2 and (j -> 'beat' ->> 'beaten')::int = 3 and (j -> 'beat' ->> 'players')::int = 4, 'twelve, faster: ahead of the other; three behind of four');
  perform pg_temp.ok(j -> 'reach' = '[5, 3, 3, 3, 1, 1, 1]'::jsonb, 'how many got to each stage');
  j := pg_temp.play(8, 5, 100); perform pg_temp.ok(j -> 'outcome' ->> 'flag' = 'fast' and j -> 'outcome' -> 'rank' = 'null'::jsonb, 'too quick to have read: flagged, no rank');
  b := public.ox_lobby(); perform pg_temp.ok((select array_agg(r ->> 'name' order by (r ->> 'rank')::int) from jsonb_array_elements(b -> 'ranking') r) = array['kid5', 'kid7', 'kid6', 'kid1', 'kid2'], 'ranking: passed, then time');
  perform pg_temp.ok((select count(*) from public.game_results g where g.game = 'ox_quiz') = 6, 'one row each in the game log');
  perform pg_temp.ok((select count(*) from public.challenge_rows('ox_quiz')) = 4, 'the board of best days');
end $$;

-- ── a bad question ──
do $$ declare t text; s jsonb; id uuid; j jsonb;
begin
  t := public.ox_drop('d013'); raise notice '    %', t;
  perform pg_temp.ok((select d.question_id from public.ox_days d where d.seq = 0 and d.idx = 13) = 'd901', 'the spare of the nearest level takes its place');
  perform pg_temp.be(6); s := public.ox_start(); id := (s ->> 'id')::uuid;
  perform pg_temp.ok(not (s ->> 'over')::boolean and jsonb_array_length(s -> 'marks') = 13, 'who was out on it may go on');
  perform public.ox_open(id, 14); perform pg_temp.pass(2600); j := public.ox_lock(id, 14, 'X'); perform pg_temp.ok((j ->> 'score')::int = 14, '… with the next question');
  perform pg_temp.ok((select r.score from public.ox_runs r where r.user_id = pg_temp.kid(5)) = 20 and (select r.ms from public.ox_runs r where r.user_id = pg_temp.kid(5)) = 57000, 'who had passed it keeps the score without its time');
  j := pg_temp.play(9, 0, 2000); perform pg_temp.ok((j -> 'outcome' ->> 'score')::int = 0, 'wrong at once: none passed');
  t := public.ox_report('d001', 'wrong')::text; perform public.ox_report('d001', 'unclear'); perform public.ox_report('zz', 'wrong');
  perform pg_temp.ok((select count(*) from public.ox_reports) = 1 and (select x.why from public.ox_reports x) = 'unclear', 'a report: one a member and question, unknown ids ignored');
  perform pg_temp.ok((select count(*) from public.ox_levels(1) l where l.fits is not null) > 0, 'the levels view has something to say');
end $$;

-- ── midnight ──
do $$ declare rid uuid; s jsonb;
begin
  perform pg_temp.at('2027-02-02 23:59:58+09'); perform pg_temp.be(10); rid := (public.ox_start() ->> 'id')::uuid; perform public.ox_open(rid, 1); perform pg_temp.pass(4000);
  perform pg_temp.ok((public.ox_lock(rid, 1, 'O') ->> 'ok')::boolean, 'a run goes on past midnight');
  perform pg_temp.ok((public.ox_lobby() -> 'late' ->> 'n')::int = 1 and public.ox_past('2027-02-02') is null, 'the lobby offers to go on; yesterday is not handed out yet');
  perform pg_temp.ok((public.ox_start('2027-02-02') ->> 'id')::uuid = rid and (public.ox_open(rid, 2) -> 'text' ->> 'ko') = 'ko 0-2', '… with the questions of its own day');
  perform pg_temp.pass(3000); perform public.ox_lock(rid, 2, 'X');
  perform pg_temp.ok((public.ox_start() ->> 'id')::uuid <> rid, 'and the new day is a run of its own');
  perform pg_temp.at('2027-02-03 00:15:01+09');
  perform pg_temp.no(format('select public.ox_open(%L, 3)', rid), 'closed', 'closed a quarter of an hour after midnight');
  s := public.ox_lobby();
  perform pg_temp.ok((select players from public.ox_settled where day = '2027-02-02') = 7 and pg_temp.has(5, 'ox-first'), 'the day is closed, its first gets the icon');
  perform pg_temp.ok((select r.finished_at is not null and r.score = 2 from public.ox_runs r where r.id = rid), 'an unfinished run is closed with what it had');
  perform pg_temp.ok(s -> 'yesterday' -> 0 ->> 'name' = 'kid5' and jsonb_array_length(public.ox_past() -> 'questions') = 20, 'yesterday in the lobby, and open to play again');
  perform pg_temp.ok(position('ko 1-' in public.ox_past()::text) = 0 and public.ox_past('2027-02-03') is null, 'with nothing of today in it');
  perform public.ox_settle(); perform pg_temp.ok((select count(*) from public.ox_awards) = 5, 'the top ten has only those who passed something, and closing twice does nothing');
  perform public.ox_void_run((select r.id from public.ox_runs r where r.user_id = pg_temp.kid(5)));
  perform pg_temp.ok(not exists (select 1 from public.ox_day_rows('2027-02-02') r where r.user_id = pg_temp.kid(5)), 'the operator takes a run out');
end $$;
-- the list has run out: it starts over, and then a past day that is the same as today's is not handed out
select pg_temp.at('2027-02-05 12:00+09'), pg_temp.be(11);
do $$ declare id uuid; begin id := (public.ox_start() ->> 'id')::uuid; perform pg_temp.ok(public.ox_open(id, 1) -> 'text' ->> 'ko' = 'ko 0-1', 'after the last day the list starts over');
  perform pg_temp.ok(public.ox_past('2027-02-02') is null and public.ox_past('2027-02-03') is null, 'and the same questions cannot be looked up in the past days');
  perform pg_temp.ok((select p.days_left from public.ox_pool_status() p) = 0, 'the pool says no day is left'); end $$;

-- ── 솔로 ──
do $$ declare o jsonb; l jsonb; i int; seen text[] := '{}'; b jsonb;
begin
  perform pg_temp.be(12);
  o := public.ox_solo_open(true); perform pg_temp.pass(4000);
  perform pg_temp.ok(o -> 'q' = 'null'::jsonb and (o -> 'me' ->> 'left')::int = 6 and (select s.open_q is null from public.ox_solo s where s.user_id = auth.uid()), 'solo: a look starts no clock');
  o := public.ox_solo_open(); perform pg_temp.ok((o -> 'q' ->> 'deadline')::bigint - (o -> 'q' ->> 'now')::bigint = 10600, 'solo: the first question has its whole time');
  perform pg_temp.ok(public.ox_solo_open(true) -> 'q' = o -> 'q', 'solo: a look finds the one that runs');
  perform pg_temp.ok(position('SECRET' in o::text) = 0 and position('answer' in o::text) = 0 and position('"s00' in o::text) = 0 and o -> 'q' -> 'text' ->> 'ko' like 'solo%', 'solo: a question of its own pool, nothing told');
  perform pg_temp.ok(public.ox_solo_open() -> 'q' = o -> 'q', 'the same one until it is answered');
  seen := seen || (o -> 'q' -> 'text' ->> 'ko');
  perform public.ox_solo_pick(1, 'X'); perform pg_temp.pass(2600); l := public.ox_solo_lock(1, 'O');
  perform pg_temp.ok((l ->> 'ok')::boolean and (l ->> 'ms')::int = 2000 and (l -> 'me' ->> 'need')::int = 3 and l -> 'me' -> 'rank' = 'null'::jsonb, 'right; three more until it is ranked');
  perform pg_temp.ok((public.ox_solo_lock(1, 'X') ->> 'ok')::boolean, 'sent twice: the first stands');
  o := public.ox_solo_open(); seen := seen || (o -> 'q' -> 'text' ->> 'ko'); l := public.ox_solo_lock(2, 'X');
  perform pg_temp.ok(not (l ->> 'ok')::boolean and (public.ox_solo_open() -> 'q' ->> 'idx')::int = 3, 'wrong: it goes on');
  seen := seen || (public.ox_solo_open() -> 'q' -> 'text' ->> 'ko'); perform public.ox_solo_pick(3, 'O'); perform public.ox_solo_leave(3);
  o := public.ox_solo_open(); perform pg_temp.ok((o -> 'me' ->> 'n')::int = 3 and (o -> 'me' ->> 'hits')::int = 1 and (o -> 'q' ->> 'idx')::int = 4, 'leaving: only that question is wrong');
  seen := seen || (o -> 'q' -> 'text' ->> 'ko'); perform public.ox_solo_pick(4, 'O'); perform pg_temp.pass(60000);
  o := public.ox_solo_open(); perform pg_temp.ok((o -> 'missed' ->> 'ok')::boolean and o -> 'q' = 'null'::jsonb and (o -> 'me' ->> 'n')::int = 4 and (o -> 'me' ->> 'rank')::int = 1, 'a dropped line: the choice kept counts, and it is shown before the next question');
  for i in 5 .. 6 loop o := public.ox_solo_open(); seen := seen || (o -> 'q' -> 'text' ->> 'ko'); l := public.ox_solo_lock(i, 'O'); end loop;
  perform pg_temp.ok((select count(distinct x) from unnest(seen) x) = 6, 'every question once');
  perform pg_temp.ok(l -> 'badges' = '[]'::jsonb and pg_temp.has(12, 'ox-solo') and (l -> 'me' ->> 'acc')::int = 6666, '66.6 %, and the solo icon');
  perform pg_temp.ok(public.ox_solo_open() -> 'q' = 'null'::jsonb and (public.ox_solo_open() -> 'me' ->> 'left')::int = 0, 'no question left: it says so');
  perform pg_temp.be(13); for i in 1 .. 4 loop perform public.ox_solo_open(); perform pg_temp.pass(3000); perform public.ox_solo_lock(i, 'O'); end loop;
  b := public.ox_solo_board(); perform pg_temp.ok(b -> 'ranking' -> 0 ->> 'name' = 'kid13' and b -> 'ranking' -> 1 ->> 'name' = 'kid12' and (b ->> 'players')::int = 2, 'ranked by the share of right answers and the bonus');
  insert into public.ox_config values ('solo_off', '1'); perform pg_temp.no('select public.ox_solo_open()', 'not_ready', 'solo can be closed alone'); delete from public.ox_config where key = 'solo_off';
end $$;

-- ── who may call what ──
do $$ declare f record; bad text;
begin
  select string_agg(p.oid::regprocedure::text, ', ') into bad from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ox\_%'
    and has_function_privilege('anon', p.oid, 'execute') and p.proname not in ('ox_lobby', 'ox_points', 'ox_day_board', 'ox_past', 'ox_practice', 'ox_solo_board', 'ox_report');
  perform pg_temp.ok(bad is null, 'a guest may call only the lobby, the points, a past day, practice, the solo board and the report ' || coalesce(bad, ''));
  select string_agg(p.oid::regprocedure::text, ', ') into bad from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ox\_%' and has_function_privilege('authenticated', p.oid, 'execute')
    and p.proname not in ('ox_lobby', 'ox_points', 'ox_day_board', 'ox_past', 'ox_practice', 'ox_solo_board', 'ox_report', 'ox_start', 'ox_open', 'ox_pick', 'ox_lock', 'ox_away', 'ox_void', 'ox_solo_open', 'ox_solo_pick', 'ox_solo_lock', 'ox_solo_away', 'ox_solo_leave');
  perform pg_temp.ok(bad is null, 'nor may a member call anything of the operator ' || coalesce(bad, ''));
  perform pg_temp.ok(not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'ox\_%' and c.relkind = 'r'
    and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select') or not c.relrowsecurity)), 'no table can be read');
  perform public.delete_account_data(pg_temp.kid(12)); perform pg_temp.ok(not exists (select 1 from public.ox_solo s where s.user_id = pg_temp.kid(12)), 'a deleted account leaves nothing');
  perform pg_temp.be(null);
  perform pg_temp.be(7); perform pg_temp.ok(public.home_board() ? 'oxOpen' and public.home_board() -> 'me' ? 'oxMe', 'the home board knows the quiz');
end $$;
rollback;
