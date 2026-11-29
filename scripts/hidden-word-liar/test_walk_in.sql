-- 오픈 테이블 (supabase/migrations/20271215100000_hwl_walk_in.sql): the join / start / reopen flows, by hand.
-- Run it inside begin … rollback on a database that has the migration (it makes made-up accounts p1…p12 and rooms):
--   begin; \i scripts/hidden-word-liar/test_walk_in.sql  rollback;
-- Each block raises on a wrong answer and prints 'ok …' notices. now() is one moment per transaction, so "later" is
-- written as moving the stored timestamps back. realtime.send is the real one on the live DB (rolled back with the rest).

create temp table t_u (n int primary key, id uuid);
insert into t_u select g, gen_random_uuid() from generate_series(1, 12) g;
insert into auth.users (id) select id from t_u;
create temp table t_k (n int primary key, k text);
insert into t_k select g, md5(g::text || 'walk-in-test-key') || md5(g::text) from generate_series(1, 12) g;
create or replace function pg_temp.as_u(n int) returns void language sql as $$ select set_config('request.jwt.claim.sub', (select id::text from t_u where t_u.n = $1), true), set_config('test.uid', (select id::text from t_u where t_u.n = $1), true) $$;
create or replace function pg_temp.key(n int) returns text language sql as $$ select k from t_k where t_k.n = $1 $$;
-- clear the stage: no other open tables or waiters in this transaction
delete from public.hwl_queue;
update public.hwl_rooms set open_until = null, walk_in = false where phase in ('lobby', 'done');

do $$
declare s jsonb; c text; c2 text; r public.hwl_rooms; n int; i int; st jsonb;
begin
  -- 1. nobody waiting, no table: p1 gets a new walk-in table at once
  perform pg_temp.as_u(1);
  s := public.hwl_q_go('p1');
  c := s ->> 'table';
  if c is null or not (s ->> 'made')::boolean or (s ->> 'queued')::boolean then raise exception '1: %', s; end if;
  perform public.hwl_join(c, pg_temp.key(1), 'p1');
  select * into r from public.hwl_rooms where code = c;
  if not r.walk_in or r.phase <> 'lobby' or r.deadline is not null then raise exception '1b: %', row_to_json(r); end if;
  st := public.hwl_lobby_stats();
  if (st -> 'open' -> 0 ->> 'code') <> c or (st -> 'open' -> 0 ->> 'seats')::int <> 9 or (st -> 'open' -> 0 ->> 'players')::int <> 1 then raise exception '1c: %', st; end if;
  if (st ->> 'waiting')::int <> 1 then raise exception '1d waiting: %', st; end if;
  raise notice 'ok 1: new table, listed 9 free, waiting 1';

  -- 2. p2 and p3 wait in the queue (다른 게임 하면서 기다리기); p4 presses 참가 → walks into p1's table, both waiters pinged
  perform pg_temp.as_u(2); perform public.hwl_q_join('p2');
  perform pg_temp.as_u(3); perform public.hwl_q_join('p3');
  perform pg_temp.as_u(4);
  s := public.hwl_q_go('p4');
  if s ->> 'table' <> c or (s ->> 'made')::boolean or (s ->> 'sent')::int <> 2 then raise exception '2: %', s; end if;
  select count(*) into n from realtime.messages m where m.topic like 'hwlq-%' and m.event = 'seat' and m.payload ->> 'room' = c and m.payload ->> 'kind' = 'join';
  if n <> 2 then raise exception '2b: % seat pushes', n; end if;
  perform public.hwl_join(c, pg_temp.key(4), 'p4');
  -- p5 presses within 45 s: same table, the waiters are not pinged again
  perform pg_temp.as_u(5);
  s := public.hwl_q_go('p5');
  if s ->> 'table' <> c or (s ->> 'sent')::int <> 0 then raise exception '2c: %', s; end if;
  perform public.hwl_join(c, pg_temp.key(5), 'p5');
  select * into r from public.hwl_rooms where code = c;
  if r.deadline is not null then raise exception '2d: 3 here, no clock yet'; end if;
  raise notice 'ok 2: walked in, 2 waiters pinged once';

  -- 3. p2 accepts the popup (the browser: hwl_q_leave, then the room page's hwl_join) → 4 here → 20 s countdown
  perform pg_temp.as_u(2); perform public.hwl_q_leave();
  perform public.hwl_join(c, pg_temp.key(2), 'p2');
  select * into r from public.hwl_rooms where code = c;
  if r.deadline is null or abs(extract(epoch from r.deadline - now()) - 20) > 1 then raise exception '3: deadline %', r.deadline; end if;
  if exists (select 1 from public.hwl_queue q join t_u on t_u.id = q.uid where t_u.n = 2) then raise exception '3b: p2 still queued'; end if;
  -- p5 leaves → 3 → the clock stops; p5 back → it runs again
  perform pg_temp.as_u(5); perform public.hwl_leave(c, pg_temp.key(5));
  select * into r from public.hwl_rooms where code = c;
  if r.deadline is not null then raise exception '3c: clock kept with 3'; end if;
  perform public.hwl_join(c, pg_temp.key(5), 'p5');
  select * into r from public.hwl_rooms where code = c;
  if r.deadline is null then raise exception '3d: no clock with 4'; end if;
  raise notice 'ok 3: 4 here = countdown, 3 = stop';

  -- 4. p5 goes quiet 50 s (no heartbeat) → greyed by the sweep → 3 → clock stops; a 4th person's tick does not start it
  update public.hwl_members set seen_at = now() - interval '50 seconds' where code = c and uid = (select id from t_u where t_u.n = 5);
  update public.hwl_members set seen_at = now() where code = c and uid <> (select id from t_u where t_u.n = 5);
  perform public.hwl_sweep(c);
  select * into r from public.hwl_rooms where code = c;
  if r.deadline is not null or not (select gone from public.hwl_members where code = c and uid = (select id from t_u where t_u.n = 5)) then raise exception '4: %', row_to_json(r); end if;
  st := public.hwl_lobby_stats();
  if (st -> 'open' -> 0 ->> 'seats')::int <> 7 then raise exception '4b: greyed seat should count free: %', st; end if;
  raise notice 'ok 4: away 45 s greyed, seat shown free';

  -- 5. p6 sits down → 4 → countdown; the clock runs out (moved back) → the game starts with the 4 on the page, not p5
  perform pg_temp.as_u(6); perform public.hwl_q_go('p6'); perform public.hwl_join(c, pg_temp.key(6), 'p6');
  update public.hwl_rooms set deadline = now() - interval '1 second' where code = c;
  perform public.hwl_tick(c);
  select * into r from public.hwl_rooms where code = c;
  if r.phase <> 'cards' or array_length(r.turn_order, 1) <> 4 then raise exception '5: % %', r.phase, r.turn_order; end if;
  if (select playing from public.hwl_members where code = c and uid = (select id from t_u where t_u.n = 5)) then raise exception '5b: greyed p5 dealt in'; end if;
  st := public.hwl_lobby_stats();
  if exists (select 1 from jsonb_array_elements(st -> 'open') e where e ->> 'code' = c) then raise exception '5c: a running game listed'; end if;
  if (st ->> 'rooms')::int < 1 then raise exception '5d: rooms %', st; end if;
  -- someone pressing 참가 now gets a new table, not the running one
  perform pg_temp.as_u(7); s := public.hwl_q_go('p7'); c2 := s ->> 'table';
  if c2 = c or not (s ->> 'made')::boolean then raise exception '5e: %', s; end if;
  -- p3 (still queued, asked under 45 s ago) is not pinged again
  if (s ->> 'sent')::int <> 0 then raise exception '5f: %', s; end if;
  raise notice 'ok 5: countdown → game with those here; next presser gets a new table';

  -- 6. the game ends (a 공개방): listed again at once for newcomers, the queue pinged ('again'), newcomers sit down
  update public.hwl_queue set asked_at = null;
  perform public.hwl_finish(c, 'citizens', 'missed');
  select * into r from public.hwl_rooms where code = c;
  if r.phase <> 'done' or r.open_until is null or r.open_until < now() + interval '3 minutes' then raise exception '6: %', row_to_json(r); end if;
  st := public.hwl_lobby_stats();
  if not exists (select 1 from jsonb_array_elements(st -> 'open') e where e ->> 'code' = c and e ->> 'phase' = 'done') then raise exception '6b: not listed after the game: %', st; end if;
  select count(*) into n from realtime.messages m where m.event = 'seat' and m.payload ->> 'room' = c and m.payload ->> 'kind' = 'again';
  if n <> 1 then raise exception '6c: % again pushes (p3 only)', n; end if;
  perform pg_temp.as_u(8); s := public.hwl_q_go('p8');
  if s ->> 'table' <> c then raise exception '6d: p8 should join the fuller table %, got %', c, s; end if;
  s := public.hwl_join(c, pg_temp.key(8), 'p8');
  if s ->> 'seat' is null then raise exception '6e: %', s; end if;
  raise notice 'ok 6: game end = listed + popup; newcomer seated between games';

  -- 7. 한 판 더 with the newcomer: 4 ready → the next game (newcomer dealt in)
  update public.hwl_rooms set reveal_until = now() - interval '1 second' where code = c;
  update public.hwl_members set seen_at = now() where code = c;
  perform pg_temp.as_u(1); perform public.hwl_ready(c, pg_temp.key(1), true);
  perform pg_temp.as_u(2); perform public.hwl_ready(c, pg_temp.key(2), true);
  perform pg_temp.as_u(4); perform public.hwl_ready(c, pg_temp.key(4), true);
  perform pg_temp.as_u(8); perform public.hwl_ready(c, pg_temp.key(8), true);
  update public.hwl_rooms set deadline = now() - interval '1 second' where code = c and phase = 'done';
  perform public.hwl_tick(c);
  select * into r from public.hwl_rooms where code = c;
  if r.phase <> 'cards' or not ((select seat from public.hwl_members where code = c and uid = (select id from t_u where t_u.n = 8)) = any (r.turn_order)) then raise exception '7: % %', r.phase, r.turn_order; end if;
  raise notice 'ok 7: 한 판 더 with a newcomer';

  -- 8. after the next game only 2 stay: they keep waiting (listed) for 3 minutes, then it is a walk-in table again
  perform public.hwl_finish(c, 'liar', 'wrong');
  delete from public.hwl_members where code = c and uid in (select id from t_u where t_u.n in (2, 6, 8, 5));
  update public.hwl_rooms set deadline = now() - interval '1 second' where code = c;
  perform public.hwl_tick(c);
  select * into r from public.hwl_rooms where code = c;
  if r.phase <> 'done' or r.deadline is null then raise exception '8: 2 here should wait: %', row_to_json(r); end if;
  update public.hwl_rooms set reveal_until = now() - interval '181 seconds', deadline = now() - interval '1 second' where code = c;
  perform public.hwl_tick(c);
  select * into r from public.hwl_rooms where code = c;
  if r.phase <> 'lobby' or not r.walk_in or r.deadline is not null then raise exception '8b: %', row_to_json(r); end if;
  if exists (select 1 from public.hwl_members where code = c and (playing or ready)) then raise exception '8c: stale flags'; end if;
  st := public.hwl_lobby_stats();
  if not exists (select 1 from jsonb_array_elements(st -> 'open') e where e ->> 'code' = c and e ->> 'phase' = 'lobby') then raise exception '8d: %', st; end if;
  raise notice 'ok 8: 2 left wait 3 min, then walk-in table again';

  -- 9. a matched lobby (old queue match) where only 2 arrived: kept as a walk-in table instead of closing
  insert into public.hwl_rooms (code, kind, phase, deadline) values ('zzzz9', 'house', 'lobby', now() - interval '1 second');
  insert into public.hwl_members (code, seat, uid, name, key_hash) values
    ('zzzz9', 0, (select id from t_u where t_u.n = 9), 'p9', md5(pg_temp.key(9))),
    ('zzzz9', 1, (select id from t_u where t_u.n = 10), 'p10', md5(pg_temp.key(10))),
    ('zzzz9', 2, (select id from t_u where t_u.n = 11), 'p11', null);
  perform public.hwl_tick('zzzz9');
  select * into r from public.hwl_rooms where code = 'zzzz9';
  if r.phase <> 'lobby' or not r.walk_in or (select count(*) from public.hwl_members where code = 'zzzz9') <> 2 then raise exception '9: %', row_to_json(r); end if;
  raise notice 'ok 9: short matched lobby → walk-in table';

  -- 10. a second press while seated: back to the same table, nobody pinged
  perform pg_temp.as_u(1); s := public.hwl_q_go('p1');
  if s ->> 'table' <> c or (s ->> 'sent')::int <> 0 then raise exception '10: %', s; end if;
  raise notice 'ok 10: second press = same table';

  -- 11. a table nobody sat down at goes after 2 minutes (cron); a full table (10) starts at once
  update public.hwl_rooms set created_at = now() - interval '3 minutes' where code = c2;
  perform public.hwl_cron();
  if exists (select 1 from public.hwl_rooms where code = c2) then raise exception '11: empty table kept'; end if;
  insert into public.hwl_rooms (code, kind, phase, walk_in) values ('zzzz8', 'house', 'lobby', true);
  for i in 1..10 loop
    perform pg_temp.as_u(i);
    delete from public.hwl_members m where m.uid = (select u.id from t_u u where u.n = i) and m.code <> 'zzzz8';
    perform public.hwl_join('zzzz8', pg_temp.key(i), 'p' || i);
  end loop;
  if (select phase from public.hwl_rooms where code = 'zzzz8') <> 'cards' then raise exception '11b: 10 should start at once'; end if;
  raise notice 'ok 11: empty table cleaned, 10 = start now';

  -- 12. too many new tables in an hour → the old queue
  perform pg_temp.as_u(12);
  for i in 1..10 loop perform public.rate_ok('hwl_table:u:' || (select id from t_u where t_u.n = 12), 10, interval '1 hour'); end loop;
  delete from public.hwl_rooms where walk_in and phase = 'lobby';
  s := public.hwl_q_go('p12');
  if s ->> 'table' is not null or not (s ->> 'queued')::boolean then raise exception '12: %', s; end if;
  raise notice 'ok 12: rate → queue';
end $$;
