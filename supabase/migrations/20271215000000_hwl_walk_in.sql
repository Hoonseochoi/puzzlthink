-- 히든 워드: 라이어 — 오픈 테이블 (walk-in tables), so open games fill faster (owner 11/29).
--
-- 1. 「오픈방 참가」 (hwl_q_go) no longer waits in an invisible line for 6–10 people:
--    · an open table with a free seat (a walk-in table waiting for players, a 공개방 between games, or a table that
--      pressed 알리기) → you are sent there at once, the fullest table first;
--    · none → a new walk-in table opens for you at once and is listed on the home card as 「지금 바로 참가 · N자리 남음」.
--    Either way everyone waiting in the queue gets a popup ("○○님이 참가했어요! 같이 시작할까요?" · 승낙): those who
--    accept sit down at that same table, which stays open for more. 나중에 / no answer in 30 s = still in the queue.
--    The queue itself stays for players who would rather play something else while they wait (「다른 게임 하면서
--    기다리기」 on the table = hwl_q_join as before); a waiter gets at most one such popup every 45 s.
-- 2. A walk-in table (rooms.walk_in, phase lobby) starts on its own: 4 people on the page → a 20 s countdown (more may
--    still sit down), 10 → at once; under 4 again → the countdown stops. No host, no limit while someone is there.
--    Away 45 s (no heartbeat) → greyed and not dealt in; gone 3 minutes → the seat is freed. An empty table goes.
--    Over 10 new tables an hour (per account) → the queue as before.
-- 3. Every 공개방 game end (house rooms) lists the table again at once for 3 minutes (open_until), and pings the
--    queue: newcomers sit down and press 다시 하기 with the rest (the 한 판 더 flow as before: 4 ready → next game).
--    The table keeps waiting while 2+ are still there (was 4+); when the 3 minutes run out, or only one is left,
--    it turns back into a walk-in table instead of closing. A matched lobby where under 4 arrived does the same.
-- Unchanged: game rules, leavers (hwl_leave / sweep mid-game), points ranking and results (house games), pieces
-- (daily cap), items and hints stay AI-only. The queue table gains one timestamp (asked_at), nothing personal.

alter table public.hwl_rooms add column if not exists walk_in boolean not null default false;
alter table public.hwl_queue add column if not exists asked_at timestamptz;

create or replace function public.hwl_cfg()
returns jsonb language sql immutable
as $$ select jsonb_build_object(
  'hot', 85,                       -- a clue this close to the answer shows as 85+ (its number hidden)
  'cards', 8, 'turn', 20, 'talk', 45, 'talkBig', 60, 'vote', 20, 'runoff', 15, 'last', 20, 'decide', 15, 'guess', 30,
  'again', 25, 'houseLobby', 25, 'revotes', 1, 'extend', 30,   -- ⏱ seconds a player may add to their own turn, once a game
  'talkExtend', 30, 'talkExtendCap', 90,   -- 토론 ⏱ +30 s: once a game per player, +90 s at most a game
  'readyWait', 10,                 -- 한 판 더: once 4 are ready, the rest get this long before it starts
  'revealBase', 4, 'revealSeat', 0.8, 'revealGuess', 2,   -- seconds of the end-of-game show
  'awaySecs', 25, 'lobbyAwaySecs', 45,   -- no heartbeat this long: not waited for in a game / greyed between games
  'tableStart', 20,                -- 오픈 테이블: 4 on the page → starts this many seconds later (10 → at once)
  'tableAgain', 180,               -- 공개방 after a game: listed and waiting this long for newcomers
  'tableGone', 180,                -- 오픈 테이블: greyed this long → the seat is freed
  'tableEmpty', 30,                -- a new table counts as open this long before its first player sits down
  'askSecs', 30, 'askEvery', 45,   -- the queue popup: open this long; at most one per waiter this often
  'min', 4, 'max', 10, 'liarWin', 3, 'citizenWin', 1, 'dailyCap', 7   -- 피스 from this game per player per KST day (owner 11/28)
) $$;

-- ── a walk-in table's clock: 4+ on the page → countdown, 10 → now, under 4 → stop ──
create or replace function public.hwl_table_sync(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; cfg jsonb := public.hwl_cfg(); n int; d int;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found or not r.walk_in or r.phase <> 'lobby' then return false; end if;
  delete from public.hwl_members where code = p_code and gone
     and coalesce(seen_at, joined_at) < now() - make_interval(secs => (cfg ->> 'tableGone')::int);
  get diagnostics d = row_count;
  select count(*) into n from public.hwl_members where code = p_code and key_hash is not null and not gone;
  if n >= (cfg ->> 'max')::int then
    update public.hwl_rooms set deadline = now() where code = p_code;
    perform public.hwl_step(p_code);
    return true;
  elsif n >= (cfg ->> 'min')::int then
    if r.deadline is null then
      update public.hwl_rooms set deadline = now() + make_interval(secs => (cfg ->> 'tableStart')::int) where code = p_code;
      return true;
    end if;
  elsif r.deadline is not null then
    update public.hwl_rooms set deadline = null where code = p_code;
    return true;
  end if;
  return d > 0;
end $$;

-- ── popups to the queue: a table with free seats (kind 'join' = someone just pressed 참가, 'again' = a game ended) ──
create or replace function public.hwl_q_call(p_code text, p_by text, p_except uuid, p_kind text)
returns int language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; cfg jsonb := public.hwl_cfg(); taken int; free int; q record; sent int := 0;
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found then return 0; end if;
  select count(*) into taken from public.hwl_members m where m.code = p_code and not (r.walk_in and r.phase = 'lobby' and m.gone);
  if p_except is not null and not exists (select 1 from public.hwl_members where code = p_code and uid = p_except) then taken := taken + 1; end if;
  free := (cfg ->> 'max')::int - taken;
  if free <= 0 then return 0; end if;
  for q in select w.uid, w.ticket from public.hwl_queue w
            where w.seen_at > now() - interval '75 seconds'
              and (w.asked_at is null or w.asked_at < now() - make_interval(secs => (cfg ->> 'askEvery')::int))
              and w.uid is distinct from p_except
              and not exists (select 1 from public.hwl_members x where x.code = p_code and x.uid = w.uid)
              and not exists (select 1 from public.hwl_offer_members om join public.hwl_offers o on o.id = om.offer where om.uid = w.uid and o.state = 'open')
            order by w.joined_at limit 30 loop
    perform public.hwl_q_send(q.ticket, 'seat', jsonb_build_object('room', p_code, 'seats', free, 'kind', p_kind, 'by', p_by, 'secs', (cfg ->> 'askSecs')::int));
    update public.hwl_queue set asked_at = now() where uid = q.uid;
    sent := sent + 1;
  end loop;
  return sent;
end $$;

-- ── 「오픈방 참가」: a seat at an open table now (an existing one, else a new walk-in table) ──
create or replace function public.hwl_q_go(p_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare me uuid := auth.uid(); cfg jsonb := public.hwl_cfg(); c text; made boolean := false; sent int := 0;
begin
  if me is null then return jsonb_build_object('error', 'login'); end if;
  if not public.rate_ok('hwl_go:u:' || me, 30, interval '1 hour') then return jsonb_build_object('error', 'rate'); end if;
  -- already sitting at an open table (another tab, a second press): back to it
  select r.code into c from public.hwl_members m join public.hwl_rooms r on r.code = m.code
   where m.uid = me and r.kind = 'house' and r.phase in ('lobby', 'done') and (r.walk_in or r.open_until > now())
   order by r.touched_at desc limit 1;
  if c is not null then
    delete from public.hwl_queue where uid = me;
    return public.hwl_q_state() || jsonb_build_object('table', c, 'made', false, 'sent', 0);
  end if;
  -- the fullest open table with a free seat (공개방 first, then friend tables that pressed 알리기)
  select r.code into c from public.hwl_rooms r
    cross join lateral (select count(*) filter (where not m.gone) as here,
                               count(*) filter (where not (r.walk_in and r.phase = 'lobby' and m.gone)) as taken
                          from public.hwl_members m where m.code = r.code) t
   where r.phase in ('lobby', 'done')
     and ((r.walk_in and r.phase = 'lobby') or r.open_until > now())
     and t.taken < (cfg ->> 'max')::int
     and (t.here > 0 or (r.walk_in and r.created_at > now() - make_interval(secs => (cfg ->> 'tableEmpty')::int)))
     and not exists (select 1 from public.hwl_members x where x.code = r.code and x.uid = me)
   order by (r.kind = 'house') desc, t.here desc, r.created_at
   limit 1;
  if c is null then
    if not public.rate_ok('hwl_table:u:' || me, 10, interval '1 hour') then
      perform public.hwl_q_join(p_name);   -- too many new tables this hour: wait in the queue as before
      return public.hwl_q_state();
    end if;
    c := public.hwl_new_code();
    insert into public.hwl_rooms (code, kind, phase, walk_in) values (c, 'house', 'lobby', true);
    made := true;
  end if;
  delete from public.hwl_queue where uid = me;   -- found a table: out of the line
  sent := public.hwl_q_call(c, public.hwl_nick(p_name), me, 'join');
  return public.hwl_q_state() || jsonb_build_object('table', c, 'made', made, 'sent', sent);
end $$;

-- ── live definitions, changed where marked 「walk-in」 ──

create or replace function public.hwl_sweep(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; nh smallint; n int; n2 int; synced boolean;
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found then return false; end if;
  if r.phase in ('talk', 'vote', 'runoff', 'decide') then return public.hwl_waits(p_code); end if;
  if r.phase not in ('lobby', 'done', 'closed') then return false; end if;
  update public.hwl_members set gone = true, ready = false
   where code = p_code and not gone and key_hash is not null and seen_at is not null
     and seen_at < now() - make_interval(secs => (public.hwl_cfg() ->> 'lobbyAwaySecs')::int);
  get diagnostics n = row_count;
  if r.walk_in and r.phase = 'lobby' then   -- walk-in: also someone who sat down and never beat; then the clock
    update public.hwl_members set gone = true, ready = false
     where code = p_code and not gone and key_hash is not null and seen_at is null
       and joined_at < now() - make_interval(secs => (public.hwl_cfg() ->> 'lobbyAwaySecs')::int);
    get diagnostics n2 = row_count;
    synced := public.hwl_table_sync(p_code);   -- always runs (not left to how an OR is evaluated)
    return synced or n + n2 > 0;
  end if;
  if n > 0 and r.kind = 'friend' and not exists (select 1 from public.hwl_members where code = p_code and seat = r.host_seat and not gone) then
    select min(seat) into nh from public.hwl_members where code = p_code and not gone;
    if nh is not null then update public.hwl_rooms set host_seat = nh where code = p_code; end if;
  end if;
  return n > 0;
end $$;

create or replace function public.hwl_join(p_code text, p_key text, p_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; m public.hwl_members; s smallint;
begin
  if p_key is null or length(p_key) < 16 then return jsonb_build_object('error', 'invalid'); end if;
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found or r.phase = 'closed' then return jsonb_build_object('error', 'missing'); end if;
  m := public.hwl_member(p_code, p_key);
  if m.seat is not null then   -- coming back (a reload, or after leaving mid-game)
    if m.gone then
      update public.hwl_members set gone = false where code = p_code and seat = m.seat;
      perform public.hwl_table_sync(p_code);   -- walk-in: back on the page counts again
      perform public.hwl_bump(p_code);
    end if;
    return jsonb_build_object('seat', m.seat);
  end if;
  if r.kind = 'house' then     -- only the matched players, each with their own account
    if auth.uid() is null then return jsonb_build_object('error', 'login'); end if;
    select * into m from public.hwl_members where code = p_code and uid = auth.uid();
    if not found then
      -- not matched here: a walk-in table, or an open room (after a game, 초대하기: open_until) with a free seat, between games
      if not coalesce((r.walk_in and r.phase = 'lobby') or (r.open_until > now() and r.phase in ('lobby', 'done')), false) then
        return jsonb_build_object('error', 'full');
      end if;
      select min(x)::smallint into s from generate_series(0, 9) x where not exists (select 1 from public.hwl_members where code = p_code and seat = x);
      if s is null and r.walk_in and r.phase = 'lobby' then   -- walk-in: a greyed seat makes room
        delete from public.hwl_members where code = p_code and gone;
        select min(x)::smallint into s from generate_series(0, 9) x where not exists (select 1 from public.hwl_members where code = p_code and seat = x);
      end if;
      if s is null then return jsonb_build_object('error', 'full'); end if;
      insert into public.hwl_members (code, seat, uid, name, key_hash) values (p_code, s, auth.uid(), public.hwl_nick(p_name), md5(p_key));
      delete from public.hwl_queue where uid = auth.uid();   -- found a table: out of the matchmaking line
      perform public.hwl_table_sync(p_code);
      perform public.hwl_bump(p_code);
      return jsonb_build_object('seat', s);
    end if;
    update public.hwl_members set key_hash = md5(p_key), gone = false where code = p_code and seat = m.seat;
    perform public.hwl_bump(p_code);
    if r.walk_in then
      perform public.hwl_table_sync(p_code);
    elsif not exists (select 1 from public.hwl_members where code = p_code and key_hash is null) and r.phase = 'lobby' then
      update public.hwl_rooms set deadline = now() where code = p_code;   -- everyone is here: start now
      perform public.hwl_step(p_code);
    end if;
    return jsonb_build_object('seat', m.seat);
  end if;
  if auth.uid() is not null and exists (select 1 from public.hwl_members where code = p_code and uid = auth.uid()) then
    -- same account from another browser: take the seat over
    update public.hwl_members set key_hash = md5(p_key), gone = false where code = p_code and uid = auth.uid() returning seat into s;
    perform public.hwl_bump(p_code);
    return jsonb_build_object('seat', s);
  end if;
  if r.phase <> 'lobby' and r.phase <> 'done' then return jsonb_build_object('error', 'started'); end if;
  select min(x)::smallint into s from generate_series(0, 9) x where not exists (select 1 from public.hwl_members where code = p_code and seat = x);
  if s is null then return jsonb_build_object('error', 'full'); end if;
  insert into public.hwl_members (code, seat, uid, name, key_hash) values (p_code, s, auth.uid(), public.hwl_nick(p_name), md5(p_key));
  if auth.uid() is not null then delete from public.hwl_queue where uid = auth.uid(); end if;
  perform public.hwl_bump(p_code);
  return jsonb_build_object('seat', s);
end $$;

create or replace function public.hwl_leave(p_code text, p_key text)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; m public.hwl_members; nh smallint;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null then return; end if;
  if r.phase in ('lobby', 'done', 'closed') or not m.playing then
    delete from public.hwl_members where code = p_code and seat = m.seat;
  else
    update public.hwl_members set gone = true where code = p_code and seat = m.seat;
  end if;
  if not exists (select 1 from public.hwl_members where code = p_code and not gone) then
    delete from public.hwl_rooms where code = p_code; return;
  end if;
  if r.kind = 'friend' and r.host_seat = m.seat then
    select min(seat) into nh from public.hwl_members where code = p_code and not gone and seat <> m.seat;
    update public.hwl_rooms set host_seat = nh where code = p_code;
  end if;
  if r.phase = 'clue' and r.turn_order[r.pos + 1] = m.seat then   -- it was their turn
    update public.hwl_rooms set deadline = now() where code = p_code;
    perform public.hwl_step(p_code); return;
  end if;
  if r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess') and coalesce(array_length(public.hwl_alive(p_code), 1), 0) < 3 then
    perform public.hwl_finish(p_code, 'void', 'void');
  else
    perform public.hwl_waits(p_code);   -- they were the last one this step waited for
  end if;
  perform public.hwl_table_sync(p_code);   -- walk-in: under 4 again stops the countdown
  perform public.hwl_bump(p_code);
end $$;

create or replace function public.hwl_finish(p_code text, p_outcome text, p_reason text)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; cfg jsonb := public.hwl_cfg(); show numeric;
begin
  select * into r from public.hwl_rooms where code = p_code;
  update public.hwl_members set gone = true
   where code = p_code and playing and not gone and seen_at < now() - make_interval(secs => (cfg ->> 'awaySecs')::int);
  show := case when p_outcome = 'void' then 0
               else (cfg ->> 'revealBase')::numeric + (cfg ->> 'revealSeat')::numeric * coalesce(array_length(r.turn_order, 1), 0)
                    + case when r.guess is not null then (cfg ->> 'revealGuess')::numeric else 0 end end;
  update public.hwl_rooms set phase = 'done', outcome = p_outcome, reason = p_reason,
         reveal_at = now(), reveal_until = now() + make_interval(secs => show::double precision),
         deadline = case when r.kind = 'house' then now() + make_interval(secs => (show + (cfg ->> 'again')::numeric)::double precision) end,
         -- walk-in: a 공개방 is listed again for newcomers as soon as the game ends (no 알리기 needed)
         open_until = case when r.kind = 'house' then now() + make_interval(secs => (show + (cfg ->> 'tableAgain')::numeric)::double precision) else r.open_until end
   where code = p_code;
  update public.hwl_members set ready = false where code = p_code;
  perform public.hwl_settle(p_code);
  if r.kind = 'house' then perform public.hwl_q_call(p_code, null, null, 'again'); end if;
end $$;

create or replace function public.hwl_step(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; alive smallint[]; rdy smallint[]; here int;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found or r.deadline is null or r.deadline > now() then return false; end if;
  if r.phase = 'lobby' then   -- house rooms only: start with whoever arrived
    select coalesce(array_agg(seat order by seat), '{}') into alive from public.hwl_members where code = p_code and key_hash is not null and not gone;
    delete from public.hwl_members where code = p_code and key_hash is null;
    if coalesce(array_length(alive, 1), 0) >= (public.hwl_cfg() ->> 'min')::int then perform public.hwl_begin(p_code, alive);
    elsif coalesce(array_length(alive, 1), 0) > 0 then
      -- walk-in: too few for a game (a matched lobby where some never came, or a walk-in table someone left) → keep it open
      update public.hwl_rooms set walk_in = true, deadline = null where code = p_code;
      perform public.hwl_table_sync(p_code);
    else update public.hwl_rooms set phase = 'closed', deadline = null where code = p_code; end if;
  elsif r.phase = 'cards' then
    perform public.hwl_settle_turn(p_code);
  elsif r.phase = 'clue' then
    insert into public.hwl_clues (code, game_no, n, seat, round)
    values (p_code, r.game_no, (select count(*) from public.hwl_clues where code = p_code and game_no = r.game_no), r.turn_order[r.pos + 1], r.round);
    update public.hwl_rooms set pos = pos + 1 where code = p_code;
    perform public.hwl_settle_turn(p_code);
  elsif r.phase = 'talk' then
    perform public.hwl_after_talk(p_code);
  elsif r.phase in ('vote', 'runoff') then
    perform public.hwl_after_vote(p_code);
  elsif r.phase = 'last' then
    update public.hwl_members set decide = null where code = p_code;
    update public.hwl_rooms set phase = 'decide', deadline = now() + make_interval(secs => (public.hwl_cfg() ->> 'decide')::int) where code = p_code;
  elsif r.phase = 'decide' then
    perform public.hwl_after_decide(p_code);
  elsif r.phase = 'guess' then
    perform public.hwl_finish(p_code, 'citizens', 'missed');
  elsif r.phase = 'done' and r.kind = 'friend' then
    -- 한 판 더 (hwl_ready) set this clock: 4+ ready play again, host or not; otherwise keep waiting (friend rooms never close)
    select coalesce(array_agg(seat order by seat), '{}') into rdy from public.hwl_members where code = p_code and ready and not gone;
    if coalesce(array_length(rdy, 1), 0) >= (public.hwl_cfg() ->> 'min')::int then perform public.hwl_begin(p_code, rdy);
    else update public.hwl_rooms set deadline = null where code = p_code; end if;
  elsif r.phase = 'done' and r.kind = 'house' then
    select coalesce(array_agg(seat order by seat), '{}') into rdy from public.hwl_members where code = p_code and ready and not gone;
    select count(*) into here from public.hwl_members where code = p_code and not gone;
    -- 4+ pressed 한 판 더 → play again. Otherwise keep waiting (and listed: hwl_finish) while 2+ are still here, up
    -- to 3 minutes after the game, for newcomers to sit down. Walk-in: then, or with one left, a walk-in table
    -- again (it starts on its own once 4 are there) rather than closing; closed only when nobody is left.
    if coalesce(array_length(rdy, 1), 0) >= (public.hwl_cfg() ->> 'min')::int then perform public.hwl_begin(p_code, rdy);
    elsif here >= 2 and now() < coalesce(r.reveal_until, now()) + make_interval(secs => (public.hwl_cfg() ->> 'tableAgain')::int) then
      update public.hwl_rooms set deadline = now() + make_interval(secs => (public.hwl_cfg() ->> 'again')::int) where code = p_code;
    elsif here >= 1 then
      delete from public.hwl_members where code = p_code and gone;
      update public.hwl_members set ready = false, playing = false where code = p_code;
      update public.hwl_rooms set phase = 'lobby', walk_in = true, deadline = null, open_until = null where code = p_code;
      perform public.hwl_table_sync(p_code);
    else update public.hwl_rooms set phase = 'closed', deadline = null where code = p_code; end if;
  else
    return false;
  end if;
  -- too few left to play on: the game does not count
  select * into r from public.hwl_rooms where code = p_code;
  if r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide') and coalesce(array_length(public.hwl_alive(p_code), 1), 0) < 3 then
    perform public.hwl_finish(p_code, 'void', 'void');
  end if;
  perform public.hwl_bump(p_code);
  return true;
end $$;

create or replace function public.hwl_lobby_stats()
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  -- walk-in: waiting = the queue plus people sitting at walk-in tables; rooms = games being played; open = tables
  -- anyone may sit down at now (walk-in tables, 공개방 between games, 알리기), the fullest first
  select jsonb_build_object(
    'waiting', (select count(*) from public.hwl_queue w where w.seen_at > now() - interval '75 seconds')
             + (select count(*) from public.hwl_members m join public.hwl_rooms r on r.code = m.code
                 where r.walk_in and r.phase = 'lobby' and not m.gone and m.key_hash is not null),
    'rooms', (select count(*) from public.hwl_rooms r where r.kind = 'house' and r.phase not in ('lobby', 'done', 'closed')),
    'open', (select coalesce(jsonb_agg(x order by (x ->> 'players')::int desc, x ->> 'at'), '[]'::jsonb) from (
       select jsonb_build_object('code', r.code, 'kind', r.kind, 'phase', r.phase, 'players', t.here,
                                 'seats', (public.hwl_cfg() ->> 'max')::int - t.taken, 'at', r.created_at) x
         from public.hwl_rooms r
         cross join lateral (select count(*) filter (where not m.gone) as here,
                                    count(*) filter (where not (r.walk_in and r.phase = 'lobby' and m.gone)) as taken
                               from public.hwl_members m where m.code = r.code) t
        where r.phase in ('lobby', 'done') and ((r.walk_in and r.phase = 'lobby') or r.open_until > now())
          and t.here > 0 and t.taken < (public.hwl_cfg() ->> 'max')::int
        order by (r.kind = 'house') desc, t.here desc, r.created_at limit 3) s));
$$;

create or replace function public.hwl_cron()
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare c text; o uuid;
begin
  for c in select code from public.hwl_rooms where deadline < now() - interval '3 seconds' limit 200 loop
    perform public.hwl_step(c);
  end loop;
  for c in select distinct m.code from public.hwl_members m
            where not m.gone and m.key_hash is not null and m.seen_at < now() - make_interval(secs => (public.hwl_cfg() ->> 'awaySecs')::int)
            limit 200 loop
    perform 1 from public.hwl_rooms where code = c for update;
    if public.hwl_sweep(c) then perform public.hwl_bump(c); end if;
  end loop;
  -- walk-in: every walk-in table's clock and greyed seats, then tables nobody sits at
  for c in select code from public.hwl_rooms where walk_in and phase = 'lobby' limit 200 loop
    perform 1 from public.hwl_rooms where code = c for update;
    if public.hwl_sweep(c) then perform public.hwl_bump(c); end if;
  end loop;
  delete from public.hwl_rooms r where r.walk_in and r.phase = 'lobby' and r.created_at < now() - interval '2 minutes'
     and not exists (select 1 from public.hwl_members m where m.code = r.code and not m.gone);
  for o in select id from public.hwl_offers where state = 'open' and deadline < now() loop perform public.hwl_q_resolve(o); end loop;
  perform public.hwl_q_match();
  delete from public.hwl_rooms where touched_at < now() - interval '6 hours';
  delete from public.hwl_offers where created_at < now() - interval '1 day';
  perform public.hwl_refresh_crown();
end $$;

-- the room view: walkIn (a walk-in table) and open (listed on the home card right now)
create or replace function public.hwl_view(p_code text, p_key text)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; m public.hwl_members; over boolean; running boolean;
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  m := public.hwl_member(p_code, p_key);
  over := r.phase in ('done', 'closed') and r.game_no > 0;
  running := r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess');
  return jsonb_build_object(
    'code', r.code, 'kind', r.kind, 'v', r.v, 'phase', r.phase, 'now', floor(extract(epoch from now()) * 1000),
    'walkIn', r.walk_in, 'open', coalesce((r.walk_in and r.phase = 'lobby') or (r.open_until > now() and r.phase in ('lobby', 'done')), false),
    'deadline', case when r.deadline is not null then floor(extract(epoch from r.deadline) * 1000) end,
    'game', r.game_no, 'round', r.round, 'roundsMax', r.rounds_max, 'order', to_jsonb(r.turn_order),
    'turn', case when r.phase = 'clue' then r.turn_order[r.pos + 1] end, 'host', r.host_seat, 'runoff', to_jsonb(r.runoff),
    'talkExt', case when r.talk_ext_game = r.game_no then r.talk_ext_secs else 0 end,
    'accused', r.accused, 'excluded', to_jsonb(r.excluded), 'revotes', r.revotes, 'cfg', public.hwl_cfg(),
    'reveal', case when over and r.reveal_at is not null then jsonb_build_object(
      'at', floor(extract(epoch from r.reveal_at) * 1000), 'until', floor(extract(epoch from r.reveal_until) * 1000)) end,
    'me', case when m.seat is null then null else jsonb_build_object(
      'seat', m.seat, 'playing', m.playing, 'talkExtended', m.talk_ext_game is not distinct from r.game_no, 'maskUsed', m.mask_used, 'extended', m.extended, 'talk', m.talk, 'decide', m.decide, 'ready', m.ready,
      'piecesToday', case when m.uid is not null then public.hwl_pieces_today(m.uid) end,
      'liar', m.playing and m.seat = r.liar and (running or over),   -- only ever about the viewer themselves
      'word', case when m.playing and (running or over) and (m.seat <> r.liar or over) then r.answer end,
      'voted', (select v.target from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no and v.stage = r.phase and v.seat = m.seat)) end,
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
        'seat', x.seat, 'name', x.name, 'playing', x.playing, 'gone', x.gone, 'ready', x.ready, 'here', x.key_hash is not null,
        'member', x.uid is not null, 'talked', x.talk is not null, 'decided', x.decide is not null, 'mask', x.mask_used, 'extended', x.extended, 'talkExtended', x.talk_ext_game is not distinct from r.game_no,
        'pieces', case when over then x.pieces end,
        'voted', exists (select 1 from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no and v.stage = r.phase and v.seat = x.seat)
      ) order by x.seat), '[]'::jsonb) from public.hwl_members x where x.code = p_code),
    'talk', (select jsonb_build_object('accuse', count(*) filter (where talk = 'accuse'), 'more', count(*) filter (where talk = 'more'))
               from public.hwl_members where code = p_code and playing and not gone),
    'decide', (select jsonb_build_object('arrest', count(*) filter (where decide = 'arrest'), 'revote', count(*) filter (where decide = 'revote'))
               from public.hwl_members where code = p_code and playing and not gone),
    'clues', (select coalesce(jsonb_agg(jsonb_build_object(
        'n', c.n, 'seat', c.seat, 'round', c.round, 'word', c.word, 'hot', c.hot, 'masked', c.masked,
        'score', case when c.word is null then null when over then c.score when c.masked then null when c.hot then null else c.score end,
        'decoyScore', null
      ) order by c.n), '[]'::jsonb) from public.hwl_clues c where c.code = p_code and c.game_no = r.game_no),
    'votes', case when r.phase not in ('vote', 'runoff') then (select coalesce(jsonb_agg(jsonb_build_object('stage', v.stage, 'seat', v.seat, 'target', v.target)), '[]'::jsonb)
                    from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no) end,
    'result', case when over then jsonb_build_object('outcome', r.outcome, 'reason', r.reason, 'answer', r.answer, 'decoy', r.decoy,
                    'liar', r.liar, 'guess', r.guess, 'valid', r.valid) end,
    'liar', case when r.phase = 'guess' or over then r.liar end
  );
end $$;

-- the browser calls hwl_q_go only; the helpers stay server-side (create or replace keeps the others' grants)
revoke all on function public.hwl_table_sync(text), public.hwl_q_call(text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.hwl_q_go(text) from public, anon;
grant execute on function public.hwl_q_go(text) to authenticated;
