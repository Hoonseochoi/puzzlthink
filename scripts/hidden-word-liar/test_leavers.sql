-- THROWAWAY DATABASE ONLY: players who leave mid-game (20271211000000_hwl_leavers.sql). Inserts fake auth.users /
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
declare c text; s int; s2 int; r public.hwl_rooms; cit int[]; v jsonb; n int; before_pos int;
begin
  ------------------------------------------------------------------ 1. silent on their own turn → passes, others go on
  c := pg_temp.room(6);
  s := pg_temp.speaker(c); before_pos := (pg_temp.r(c)).pos;
  perform pg_temp.silence(c, s, 24);
  perform pg_temp.me((s + 1) % 6); perform public.hwl_beat(c, pg_temp.k((s + 1) % 6));
  if pg_temp.gone(c, s) then raise exception '1: dropped inside the grace (24 s)'; end if;
  perform pg_temp.silence(c, s, 30);
  perform pg_temp.me((s + 1) % 6); perform public.hwl_beat(c, pg_temp.k((s + 1) % 6));
  r := pg_temp.r(c);
  if s = r.liar then
    if r.phase <> 'done' or r.reason <> 'left' or r.outcome <> 'citizens' then raise exception '1: liar left on turn, %/%', r.phase, r.reason; end if;
  else
    if not pg_temp.gone(c, s) or r.pos <> before_pos + 1 or r.phase <> 'clue' then raise exception '1: turn did not pass (gone % pos %→%)', pg_temp.gone(c, s), before_pos, r.pos; end if;
    if not exists (select 1 from public.hwl_clues where code = c and seat = s and word is null) then raise exception '1: no silent row'; end if;
    -- back within the game: stays out (watches), told so
    perform pg_temp.me(s);
    perform public.hwl_join(c, pg_temp.k(s), 'x');
    v := public.hwl_beat(c, pg_temp.k(s));
    if not pg_temp.gone(c, s) or not (v ->> 'out')::boolean then raise exception '1: came back into the running game %', v; end if;
    -- skipped in later rounds: to_talk never waits for them
    perform pg_temp.to_talk(c);
    if (pg_temp.r(c)).phase <> 'talk' then raise exception '1: no talk'; end if;
    if exists (select 1 from public.hwl_clues where code = c and seat = s and word is not null) then raise exception '1: a clue from someone out'; end if;
  end if;
  raise notice '1 ok: silent 24 s keeps the seat; 30 s → out, turn passed at once, stays out on return';

  ------------------------------------------------------------------ 2. explicit 나가기 during talk: the last undecided one
  c := pg_temp.room(5);
  perform pg_temp.to_talk(c);
  cit := pg_temp.citizens(c);
  s := cit[1];
  for i in 0..4 loop if i <> s then perform pg_temp.me(i); perform public.hwl_talk(c, pg_temp.k(i), 'more'); end if; end loop;
  if (pg_temp.r(c)).phase <> 'talk' or (pg_temp.r(c)).round <> 1 then raise exception '2: talk resolved too early'; end if;
  perform pg_temp.me(s); perform public.hwl_leave(c, pg_temp.k(s));
  r := pg_temp.r(c);
  if not (r.phase = 'clue' and r.round = 2) then raise exception '2: talk still waits for the leaver (% r%)', r.phase, r.round; end if;
  raise notice '2 ok: 나가기 = out at once; talk resolved without them';

  ------------------------------------------------------------------ 3. vote: their votes and votes for them drop; no vote for them
  c := pg_temp.room(6);
  perform pg_temp.to_talk(c);
  update public.hwl_rooms set phase = 'vote', deadline = now() + interval '20 seconds' where code = c;
  cit := pg_temp.citizens(c);
  s := cit[1]; s2 := cit[2];
  perform pg_temp.me(s2); perform public.hwl_vote(c, pg_temp.k(s2), s);        -- s2 votes s
  perform pg_temp.me(s); perform public.hwl_vote(c, pg_temp.k(s), s2);         -- s votes s2
  perform pg_temp.me(s); perform public.hwl_leave(c, pg_temp.k(s));
  r := pg_temp.r(c);
  if exists (select 1 from public.hwl_votes where code = c and game_no = r.game_no and (seat = s or target = s)) then raise exception '3: votes kept'; end if;
  perform pg_temp.me(s2);
  if public.hwl_vote(c, pg_temp.k(s2), s) then raise exception '3: vote for a leaver accepted'; end if;
  -- everyone left votes for the liar → last words for the liar (5 players still in)
  for i in 0..5 loop if i <> s and i <> r.liar then perform pg_temp.me(i); perform public.hwl_vote(c, pg_temp.k(i), r.liar); end if; end loop;
  if (pg_temp.r(c)).phase <> 'vote' then raise exception '3: resolved before the liar voted'; end if;
  perform pg_temp.me(r.liar); perform public.hwl_vote(c, pg_temp.k(r.liar), cit[3]);
  r := pg_temp.r(c);
  if r.phase <> 'last' or r.accused <> r.liar then raise exception '3: vote did not resolve (% %)', r.phase, r.accused; end if;
  -- 4. the accused liar leaves during last words: citizens win 'left'; nothing for the liar
  perform pg_temp.me(r.liar); perform public.hwl_leave(c, pg_temp.k(r.liar));
  r := pg_temp.r(c);
  if r.phase <> 'done' or r.outcome <> 'citizens' or r.reason <> 'left' then raise exception '4: % % %', r.phase, r.outcome, r.reason; end if;
  if exists (select 1 from public.game_results g join public.hwl_members m on m.uid = g.user_id
              where m.code = c and m.gone and g.game = 'hidden_word_liar' and g.played_at >= now()) then raise exception '4: a leaver got a result'; end if;
  select count(*) into n from public.game_results g join public.hwl_members m on m.uid = g.user_id
   where m.code = c and not m.gone and g.game = 'hidden_word_liar' and g.played_at >= now();
  raise notice '3 ok: leaver''s vote and votes for them dropped, no new votes for them; 4 ok: liar left → citizens win (%), % results, valid %', r.reason, n, r.valid;

  ------------------------------------------------------------------ 5. runoff without one of the tied: the other is accused
  c := pg_temp.room(6);
  perform pg_temp.to_talk(c);
  cit := pg_temp.citizens(c);
  update public.hwl_rooms set phase = 'runoff', runoff = array[cit[1], cit[2]]::smallint[], deadline = now() + interval '15 seconds' where code = c;
  perform pg_temp.me(cit[1]); perform public.hwl_leave(c, pg_temp.k(cit[1]));
  r := pg_temp.r(c);
  if r.phase <> 'last' or r.accused <> cit[2] then raise exception '5: runoff % %', r.phase, r.accused; end if;
  -- 6. the accused (a citizen) leaves during last words → decide at once; the last undecided one leaves → resolves
  perform pg_temp.me(cit[2]); perform public.hwl_leave(c, pg_temp.k(cit[2]));
  r := pg_temp.r(c);
  if r.phase <> 'decide' then raise exception '6: last words not skipped (%)', r.phase; end if;
  for i in 0..5 loop if i not in (cit[1], cit[2], cit[3]) then perform pg_temp.me(i); perform public.hwl_decide(c, pg_temp.k(i), 'revote'); end if; end loop;
  if (pg_temp.r(c)).phase <> 'decide' then raise exception '6: decided without cit3'; end if;
  perform pg_temp.silence(c, cit[3], 40);
  perform pg_temp.me(cit[4]); perform public.hwl_beat(c, pg_temp.k(cit[4]));
  r := pg_temp.r(c);
  if r.phase <> 'vote' or r.revotes <> 1 then raise exception '6: decide still waits (% %)', r.phase, r.revotes; end if;
  raise notice '5 ok: runoff → the one left is accused; 6 ok: accused left → decide now; silent last decider → resolved (revote)';

  ------------------------------------------------------------------ 7. fewer than 3 left → void
  c := pg_temp.room(4);
  cit := pg_temp.citizens(c);
  perform pg_temp.me(cit[1]); perform public.hwl_leave(c, pg_temp.k(cit[1]));
  if (pg_temp.r(c)).phase = 'done' then raise exception '7: ended with 3 left'; end if;
  perform pg_temp.silence(c, cit[2], 60);
  perform pg_temp.me(cit[3]); perform public.hwl_beat(c, pg_temp.k(cit[3]));
  r := pg_temp.r(c);
  if r.phase <> 'done' or r.outcome <> 'void' then raise exception '7: % %', r.phase, r.outcome; end if;
  raise notice '7 ok: 2 left → void';

  ------------------------------------------------------------------ 8. a page from before this client (never beat) is never timed out
  c := pg_temp.room(5);
  update public.hwl_members set seen_at = null where code = c;
  perform public.hwl_cron();
  if exists (select 1 from public.hwl_members where code = c and gone) then raise exception '8: legacy page dropped'; end if;
  -- 9. the minute tick drops a silent player with nobody else beating (everyone vanished): the game ends void
  update public.hwl_members set seen_at = now() - interval '2 minutes' where code = c;
  perform public.hwl_cron();
  r := pg_temp.r(c);
  if r.phase <> 'done' then raise exception '9: cron did not move a deserted table (%)', r.phase; end if;
  raise notice '8 ok: never-beat pages kept; 9 ok: cron sweep ends a deserted game (% / %)', r.outcome, r.reason;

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
  -- 4 ready of the 4 here → starts at once (the silent fifth is not waited for)
  if r.phase <> 'cards' then raise exception '10: 한 판 더 waited for the silent seat (% %)', r.phase, r.deadline; end if;
  if (select playing from public.hwl_members where code = c and seat = 4) then raise exception '10: silent seat dealt in'; end if;
  perform pg_temp.me(4); v := public.hwl_beat(c, pg_temp.k(4));
  if pg_temp.gone(c, 4) or (v ->> 'out')::boolean then raise exception '10: watcher not back %', v; end if;
  raise notice '10 ok: silent seat greyed after a game, 한 판 더 starts with the 4 here, the fifth watches on return';

  ------------------------------------------------------------------ 11. the friend-room host leaves mid-game: host moves on
  c := pg_temp.room(5);
  perform pg_temp.me(0); perform public.hwl_leave(c, pg_temp.k(0));
  r := pg_temp.r(c);
  if r.host_seat is null or r.host_seat = 0 then raise exception '11: host stayed %', r.host_seat; end if;
  raise notice '11 ok: host moved to seat % (game %: %)', r.host_seat, r.phase, coalesce(r.reason, '-');
end $$;
rollback;
