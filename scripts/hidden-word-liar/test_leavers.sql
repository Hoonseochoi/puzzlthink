-- THROWAWAY DATABASE ONLY: players who leave mid-game (20271211000000_hwl_leavers.sql): their turns time out as
-- usual; talk / vote / decide and 한 판 더 stop waiting for them. Inserts fake auth.users /
-- profiles. Runs in one transaction and rolls back, so time stands still: "silent for 30 s" is set by moving seen_at.
--   docker exec -i <throwaway-pg> psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q < scripts/hidden-word-liar/test_leavers.sql
\set ON_ERROR_STOP 1
begin;
\i /work/supabase/migrations/20271211000000_hwl_leavers.sql
create or replace function pg_temp.as_user(u uuid) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u::text, true) $$;
create or replace function pg_temp.key(i int) returns text language sql as $$ select 'lvkey-' || i || '-xxxxxxxxxxxxxxxxxxxx' $$;
create or replace function pg_temp.uid(i int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-' || lpad((900 + i)::text, 12, '0'))::uuid $$;
do $$ begin
  for i in 1..10 loop
    insert into auth.users (id, email) values (pg_temp.uid(i), 'lvbot' || i || '@x.test') on conflict do nothing;
    insert into public.profiles (id, nickname) values (pg_temp.uid(i), '봇' || i) on conflict (id) do nothing;
  end loop;
end $$;
-- seat i is played by bot i+1 (seat 0 = the host)
create or replace function pg_temp.k(seat int) returns text language sql as $$ select pg_temp.key(seat + 1) $$;
create or replace function pg_temp.me(seat int) returns void language sql as $$ select pg_temp.as_user(pg_temp.uid(seat + 1)) $$;
create or replace function pg_temp.room(n int) returns text language plpgsql as $$
declare c text;
begin
  perform pg_temp.me(0);
  c := public.hwl_create(pg_temp.k(0), '봇1') ->> 'code';
  for s in 1..n - 1 loop perform pg_temp.me(s); perform public.hwl_join(c, pg_temp.k(s), 'x'); end loop;
  for s in 0..n - 1 loop perform pg_temp.me(s); perform public.hwl_beat(c, pg_temp.k(s)); end loop;
  perform pg_temp.me(0);
  if public.hwl_start(c, pg_temp.k(0)) ? 'error' then raise exception 'start'; end if;
  -- past the cards: the first clue turn
  update public.hwl_rooms set deadline = now() - interval '1 second' where code = c;
  perform public.hwl_step(c);
  if (select phase from public.hwl_rooms where code = c) <> 'clue' then raise exception 'not clue'; end if;
  return c;
end $$;
create or replace function pg_temp.r(c text) returns public.hwl_rooms language sql as $$ select * from public.hwl_rooms where code = c $$;
create or replace function pg_temp.speaker(c text) returns int language sql as $$ select turn_order[pos + 1] from public.hwl_rooms where code = c $$;
create or replace function pg_temp.silence(c text, p_seat int, secs int) returns void language sql as $$
  update public.hwl_members set seen_at = now() - make_interval(secs => secs) where code = c and seat = p_seat $$;
create or replace function pg_temp.gone(c text, s int) returns boolean language sql as $$ select gone from public.hwl_members where code = c and seat = s $$;
-- everyone still in says a clue until the talk phase
create or replace function pg_temp.to_talk(c text) returns void language plpgsql as $$
declare g int := 0; s int; w text;
begin
  while (pg_temp.r(c)).phase = 'clue' loop
    g := g + 1; if g > 40 then raise exception 'to_talk stuck'; end if;
    s := pg_temp.speaker(c);
    select word into w from public.hw_vocab v where length(v.word) between 2 and 4 and position((pg_temp.r(c)).answer in v.word) = 0
       and position(v.word in (pg_temp.r(c)).answer) = 0
       and not exists (select 1 from public.hwl_clues x where x.code = c and x.game_no = (pg_temp.r(c)).game_no and x.word = v.word)
     order by random() limit 1;
    perform pg_temp.me(s);
    if public.hwl_clue(c, pg_temp.k(s), w, false) ? 'error' then raise exception 'clue by %', s; end if;
  end loop;
end $$;
create or replace function pg_temp.citizens(c text) returns int[] language sql as $$
  select array_agg(seat order by seat) from public.hwl_members m where m.code = c and m.playing and not m.gone and m.seat <> (select liar from public.hwl_rooms where code = c) $$;

do $$
declare c text; s int; r public.hwl_rooms; cit int[]; v jsonb; n int; dl timestamptz;
begin
  ------------------------------------------------------------------ 1. silent on their clue turn: the turn runs out on its clock, as any timeout
  c := pg_temp.room(6);
  s := pg_temp.speaker(c); dl := (pg_temp.r(c)).deadline;
  perform pg_temp.silence(c, s, 40);
  perform pg_temp.me((s + 1) % 6); perform public.hwl_beat(c, pg_temp.k((s + 1) % 6));
  r := pg_temp.r(c);
  if r.phase <> 'clue' or pg_temp.speaker(c) <> s or r.deadline <> dl or pg_temp.gone(c, s) then raise exception '1: silent turn was cut short'; end if;
  update public.hwl_rooms set deadline = now() - interval '1 second' where code = c;
  perform public.hwl_step(c);
  if pg_temp.speaker(c) = s or not exists (select 1 from public.hwl_clues where code = c and seat = s and word is null) then raise exception '1: timeout did not pass'; end if;
  raise notice '1 ok: a silent speaker keeps the turn until its 20 s clock, then the usual 시간 초과 row; not removed (gone %)', pg_temp.gone(c, s);

  ------------------------------------------------------------------ 2. talk: everyone still here chose → resolves; a short silence (<25 s) is still waited for
  perform pg_temp.to_talk(c);   -- the silent one's later turns are given clues by to_talk (as if back); fine for the talk test
  cit := pg_temp.citizens(c);
  for i in 0..5 loop if i <> cit[1] then perform pg_temp.me(i); perform public.hwl_talk(c, pg_temp.k(i), 'more'); end if; end loop;
  if (pg_temp.r(c)).phase <> 'talk' then raise exception '2: resolved while one was still here'; end if;
  perform pg_temp.silence(c, cit[1], 20);
  perform pg_temp.me(cit[2]); perform public.hwl_beat(c, pg_temp.k(cit[2]));
  if (pg_temp.r(c)).phase <> 'talk' then raise exception '2: 20 s silence not waited for'; end if;
  perform pg_temp.silence(c, cit[1], 30);
  perform pg_temp.me(cit[2]); perform public.hwl_beat(c, pg_temp.k(cit[2]));
  r := pg_temp.r(c);
  if not (r.phase = 'clue' and r.round = 2) then raise exception '2: talk still waits for a silent player (% r%)', r.phase, r.round; end if;
  if pg_temp.speaker(c) is null then raise exception '2: no speaker'; end if;
  raise notice '2 ok: talk resolved once everyone still here chose (silent 30 s not waited for, 20 s still waited for)';

  ------------------------------------------------------------------ 3. vote: everyone here voted → resolves; the silent one may still be voted for
  update public.hwl_members set seen_at = now() where code = c;
  update public.hwl_rooms set phase = 'vote', deadline = now() + interval '20 seconds' where code = c;
  r := pg_temp.r(c); cit := pg_temp.citizens(c);
  for i in 0..5 loop if i <> cit[1] and i <> r.liar then perform pg_temp.me(i); perform public.hwl_vote(c, pg_temp.k(i), r.liar); end if; end loop;
  perform pg_temp.me(r.liar); perform public.hwl_vote(c, pg_temp.k(r.liar), cit[1]);
  if (pg_temp.r(c)).phase <> 'vote' then raise exception '3: resolved early'; end if;
  perform pg_temp.silence(c, cit[1], 30);
  perform pg_temp.me(cit[2]); perform public.hwl_beat(c, pg_temp.k(cit[2]));
  r := pg_temp.r(c);
  if r.phase <> 'last' or r.accused <> r.liar then raise exception '3: vote still waits (% %)', r.phase, r.accused; end if;
  -- 4. decide: everyone here chose → resolves
  update public.hwl_rooms set phase = 'decide', deadline = now() + interval '15 seconds' where code = c;
  for i in 0..5 loop if i <> cit[1] and i <> r.liar then perform pg_temp.me(i); perform public.hwl_decide(c, pg_temp.k(i), 'arrest'); end if; end loop;
  r := pg_temp.r(c);
  if r.phase <> 'guess' then raise exception '4: decide still waits (%)', r.phase; end if;
  -- 5. the game ends: the player still silent gets nothing; their next beat brings them back for 한 판 더
  perform pg_temp.me(r.liar); perform public.hwl_guess(c, pg_temp.k(r.liar), '없는단어');
  r := pg_temp.r(c);
  if r.phase <> 'done' or not pg_temp.gone(c, cit[1]) then raise exception '5: silent player not set aside at the end'; end if;
  if exists (select 1 from public.game_results g where g.user_id = pg_temp.uid(cit[1] + 1) and g.game = 'hidden_word_liar' and g.played_at >= now()) then raise exception '5: silent player got a result'; end if;
  select count(*) into n from public.game_results g join public.hwl_members m on m.uid = g.user_id and m.code = c where g.game = 'hidden_word_liar' and g.played_at >= now();
  perform pg_temp.me(cit[1]); perform public.hwl_beat(c, pg_temp.k(cit[1]));
  if pg_temp.gone(c, cit[1]) then raise exception '5: not back after the game'; end if;
  raise notice '3 ok: vote resolved without the silent one; 4 ok: decide too; 5 ok: % results (valid %), none for the silent player, back for 한 판 더', n, r.valid;

  ------------------------------------------------------------------ 6. 나가기 by the last one a step waited for → resolves; void under 3 (as before)
  c := pg_temp.room(5);
  perform pg_temp.to_talk(c);
  cit := pg_temp.citizens(c);
  for i in 0..4 loop if i <> cit[1] then perform pg_temp.me(i); perform public.hwl_talk(c, pg_temp.k(i), 'accuse'); end if; end loop;
  perform pg_temp.me(cit[1]); perform public.hwl_leave(c, pg_temp.k(cit[1]));
  if (pg_temp.r(c)).phase <> 'vote' then raise exception '6: talk waits for a 나가기 (%)', (pg_temp.r(c)).phase; end if;
  raise notice '6 ok: 나가기 → the talk resolved at once';

  ------------------------------------------------------------------ 7. pages that never beat are always waited for; 8. nobody here → the clock decides
  c := pg_temp.room(5);
  perform pg_temp.to_talk(c);
  update public.hwl_members set seen_at = null where code = c and seat = 1;
  for i in 0..4 loop if i <> 1 then perform pg_temp.me(i); perform public.hwl_talk(c, pg_temp.k(i), 'more'); end if; end loop;
  perform public.hwl_cron();
  if (pg_temp.r(c)).phase <> 'talk' then raise exception '7: a never-beat page was not waited for'; end if;
  update public.hwl_members set talk = null where code = c;
  update public.hwl_members set seen_at = now() - interval '2 minutes' where code = c;
  perform public.hwl_cron();
  if (pg_temp.r(c)).phase <> 'talk' then raise exception '8: resolved with nobody here'; end if;
  raise notice '7 ok: never-beat page waited for; 8 ok: everyone silent → the talk clock decides';

  ------------------------------------------------------------------ 9. the minute cron resolves a vote when no beats come
  update public.hwl_members set seen_at = now() where code = c;
  update public.hwl_rooms set phase = 'vote', deadline = now() + interval '20 seconds' where code = c;
  r := pg_temp.r(c);
  for i in 0..4 loop if i <> 2 then perform pg_temp.me(i); perform public.hwl_vote(c, pg_temp.k(i), case when i = r.liar then 2 else r.liar end); end if; end loop;
  perform pg_temp.silence(c, 2, 60);
  perform public.hwl_cron();
  if (pg_temp.r(c)).phase = 'vote' then raise exception '9: cron did not resolve'; end if;
  raise notice '9 ok: cron → %', (pg_temp.r(c)).phase;

  ------------------------------------------------------------------ 10. between games: silent → greyed, not counted for 한 판 더; back on the next beat
  c := pg_temp.room(5);
  perform pg_temp.me(0);
  perform public.hwl_finish(c, 'citizens', 'missed');
  update public.hwl_rooms set reveal_until = now() - interval '1 second' where code = c;
  perform pg_temp.silence(c, 4, 50);
  perform pg_temp.me(0); perform public.hwl_beat(c, pg_temp.k(0));
  if not pg_temp.gone(c, 4) then raise exception '10: silent seat not greyed after the game'; end if;
  for i in 0..3 loop perform pg_temp.me(i); perform public.hwl_ready(c, pg_temp.k(i), true); end loop;
  r := pg_temp.r(c);
  if r.phase <> 'cards' then raise exception '10: 한 판 더 waited for the silent seat (% %)', r.phase, r.deadline; end if;
  perform pg_temp.me(4); perform public.hwl_beat(c, pg_temp.k(4));
  if pg_temp.gone(c, 4) then raise exception '10: watcher not back'; end if;
  raise notice '10 ok: silent seat greyed after a game, 한 판 더 starts with the 4 here, the fifth watches on return';
end $$;
rollback;
