-- 히든 워드: 라이어 — a player who leaves mid-game is out, and the table goes on without waiting for them (owner 11/29).
--
-- "Left" =
--   (a) 나가기 (hwl_leave): out at once;
--   (b) no heartbeat for 'awaySecs' (25 s) while their game runs: out. Browsers send hwl_beat every 5 s (from this
--       migration's client on). A phone that closes the app, locks, or loses signal stops beating. 25 s = five missed
--       beats, longer than the 20 s clue turn, so a short drop-out (a reload, a tunnel) keeps the seat: a browser back
--       within 25 s simply carries on. After that the player watches the rest of that game and is back for 한 판 더.
--       Between games (lobby / after a game) the limit is 'lobbyAwaySecs' (45 s): the seat is greyed (gone) and does not
--       count for 한 판 더 / readiness, and comes back with the next beat.
--   Detection is on the server: every hwl_beat (any player's) sweeps its room, and the minute cron (hwl-tick) sweeps every
--   room, so a table where everyone vanished still moves on. A browser that never sent a beat (seen_at null: a page
--   loaded before this client) is never timed out — so this migration can go live before the client.
--
-- When a player is out (hwl_drop):
--   - their clue turn passes at once (the silent row shows as 나감, as today);
--   - talk / vote / decide stop waiting for them: if everyone left has already chosen, the phase resolves now;
--     their vote and the votes cast for them in the running vote are dropped (those voters vote again on the same clock),
--     they cannot be voted for, and a runoff without them goes on with the others (one left = the accused);
--   - their last words (최후의 발언) are skipped; the table decides at once;
--   - the liar leaving ends the game: the citizens win (reason 'left');
--   - fewer than 3 left: the game is void (as before);
--   - no game_results row, 피스, icon or ranking for them (hwl_settle already skips gone seats); their earlier clues stay.
--   Validity (4+ signed-in players, spoken clues from half the seats) still counts the table as it started.
--
-- Redefines (from the LIVE definitions of 2026-11-29, = the repo's latest migrations): hwl_cfg (adds awaySecs,
-- lobbyAwaySecs), hwl_leave, hwl_join (a player who is out stays out until the game ends), hwl_vote (no votes for a
-- player who left), hwl_cron (sweeps). New: hwl_drop, hwl_sweep (internal), hwl_beat (browsers).
-- Order: this migration first, then the client (the client calls hwl_beat; before this migration that call fails
-- quietly and nothing else changes). Rollback: at the end of this file.
-- Test: scripts/hidden-word-liar/test_leavers.sql (throwaway DB).

alter table public.hwl_members add column if not exists seen_at timestamptz;   -- last hwl_beat (null: never beat)

create or replace function public.hwl_cfg()
returns jsonb language sql immutable as $$ select jsonb_build_object(
  'hot', 85,                       -- a clue this close to the answer shows as 85+ (its number hidden)
  'cards', 8, 'turn', 20, 'talk', 45, 'talkBig', 60, 'vote', 20, 'runoff', 15, 'last', 20, 'decide', 15, 'guess', 30,
  'again', 25, 'houseLobby', 25, 'revotes', 1, 'extend', 30,   -- ⏱ seconds a player may add to their own turn, once a game
  'talkExtend', 30, 'talkExtendCap', 90,   -- 토론 ⏱ +30 s: once a game per player, +90 s at most a game
  'readyWait', 10,                 -- 한 판 더: once 4 are ready, the rest get this long before it starts
  'revealBase', 4, 'revealSeat', 0.8, 'revealGuess', 2,   -- seconds of the end-of-game show
  'awaySecs', 25, 'lobbyAwaySecs', 45,   -- no heartbeat this long: out of the running game / greyed between games
  'min', 4, 'max', 10, 'liarWin', 3, 'citizenWin', 1, 'dailyCap', 7   -- 피스 from this game per player per KST day (owner 11/28)
) $$;

-- ── one player is out of the running game (the caller holds the room row lock) ────────────────────────────────────
create or replace function public.hwl_drop(p_code text, p_seat int)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members; nh smallint; left_ smallint[];
begin
  select * into r from public.hwl_rooms where code = p_code;
  select * into m from public.hwl_members where code = p_code and seat = p_seat;
  if r.code is null or m.seat is null or m.gone then return; end if;
  update public.hwl_members set gone = true, ready = false where code = p_code and seat = p_seat;
  if r.kind = 'friend' and r.host_seat = p_seat then
    select min(seat) into nh from public.hwl_members where code = p_code and not gone;
    update public.hwl_rooms set host_seat = nh where code = p_code;
  end if;
  if not m.playing or r.phase not in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess') then return; end if;

  if p_seat = r.liar then   -- the liar ran: the citizens win (the liar gets nothing — hwl_settle skips gone seats)
    perform public.hwl_finish(p_code, 'citizens', 'left'); return;
  end if;
  if coalesce(array_length(public.hwl_alive(p_code), 1), 0) < 3 then
    perform public.hwl_finish(p_code, 'void', 'void'); return;
  end if;

  if r.phase = 'clue' then
    if r.turn_order[r.pos + 1] = p_seat then   -- it was their turn: the next one speaks now
      insert into public.hwl_clues (code, game_no, n, seat, round)
      values (p_code, r.game_no, (select count(*) from public.hwl_clues where code = p_code and game_no = r.game_no), p_seat, r.round);
      update public.hwl_rooms set pos = pos + 1 where code = p_code;
      perform public.hwl_settle_turn(p_code);
    end if;
  elsif r.phase = 'talk' then
    if not exists (select 1 from public.hwl_members where code = p_code and playing and not gone and talk is null) then
      perform public.hwl_after_talk(p_code);
    end if;
  elsif r.phase in ('vote', 'runoff') then
    delete from public.hwl_votes where code = p_code and game_no = r.game_no and stage = r.phase and (seat = p_seat or target = p_seat);
    if r.phase = 'runoff' and p_seat = any (r.runoff) then
      left_ := array_remove(r.runoff, p_seat::smallint);
      if coalesce(array_length(left_, 1), 0) = 1 then   -- one suspect left in the runoff: they are the accused
        update public.hwl_members set decide = null where code = p_code;
        update public.hwl_rooms set accused = left_[1], phase = 'last', deadline = now() + make_interval(secs => (public.hwl_cfg() ->> 'last')::int)
         where code = p_code;
        return;
      end if;
      update public.hwl_rooms set runoff = left_ where code = p_code;
    end if;
    if not exists (select 1 from public.hwl_members x where x.code = p_code and x.playing and not x.gone
                     and not exists (select 1 from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no and v.stage = r.phase and v.seat = x.seat)) then
      perform public.hwl_after_vote(p_code);
    end if;
  elsif r.phase = 'last' then
    if r.accused = p_seat then   -- no last words from someone who left: the table decides now
      update public.hwl_members set decide = null where code = p_code;
      update public.hwl_rooms set phase = 'decide', deadline = now() + make_interval(secs => (public.hwl_cfg() ->> 'decide')::int) where code = p_code;
    end if;
  elsif r.phase = 'decide' then
    if not exists (select 1 from public.hwl_members where code = p_code and playing and not gone and seat <> r.accused and decide is null) then
      perform public.hwl_after_decide(p_code);
    end if;
  end if;
end $$;

-- ── players whose heartbeat stopped (the caller holds the room row lock) ───────────────────────────────────────────
create or replace function public.hwl_sweep(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; cfg jsonb := public.hwl_cfg(); running boolean; x record; nh smallint; changed boolean := false;
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found then return false; end if;
  running := r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess');
  for x in select seat, playing from public.hwl_members
            where code = p_code and not gone and key_hash is not null and seen_at is not null
              and seen_at < now() - make_interval(secs => case when running and playing then (cfg ->> 'awaySecs')::int else (cfg ->> 'lobbyAwaySecs')::int end)
            order by seat loop
    select * into r from public.hwl_rooms where code = p_code;   -- an earlier drop may have ended the game
    if r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess') and x.playing then
      perform public.hwl_drop(p_code, x.seat);
    else
      update public.hwl_members set gone = true, ready = false where code = p_code and seat = x.seat;
      if r.kind = 'friend' and r.host_seat = x.seat then
        select min(seat) into nh from public.hwl_members where code = p_code and not gone;
        if nh is not null then update public.hwl_rooms set host_seat = nh where code = p_code; end if;
      end if;
    end if;
    changed := true;
  end loop;
  return changed;
end $$;

-- ── heartbeat (browsers, every 5 s): I am here; and anyone silent too long in my room is out ──────────────────────
create or replace function public.hwl_beat(p_code text, p_key text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members; back boolean; changed boolean;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null then return jsonb_build_object('error', 'member'); end if;
  -- back after a drop: only between games, or as a watcher (a player who left a running game stays out of it)
  back := m.gone and (r.phase in ('lobby', 'done', 'closed') or not m.playing);
  update public.hwl_members set seen_at = now(), gone = case when back then false else gone end where code = p_code and seat = m.seat;
  changed := public.hwl_sweep(p_code);
  if back and r.kind = 'friend' and not exists (select 1 from public.hwl_members where code = p_code and seat = r.host_seat and not gone) then
    update public.hwl_rooms set host_seat = m.seat where code = p_code;
  end if;
  if back or changed then perform public.hwl_bump(p_code); end if;
  return jsonb_build_object('ok', true, 'out', m.gone and not back);
end $$;

-- ── 나가기: between games the seat is freed; mid-game the player is out at once ─────────────────────────────────────
create or replace function public.hwl_leave(p_code text, p_key text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members; nh smallint;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null then return; end if;
  if r.phase in ('lobby', 'done', 'closed') or not m.playing then
    delete from public.hwl_members where code = p_code and seat = m.seat;
    if r.kind = 'friend' and r.host_seat = m.seat then
      select min(seat) into nh from public.hwl_members where code = p_code and not gone;
      update public.hwl_rooms set host_seat = nh where code = p_code;
    end if;
  else
    perform public.hwl_drop(p_code, m.seat);
  end if;
  if not exists (select 1 from public.hwl_members where code = p_code and not gone) then
    delete from public.hwl_rooms where code = p_code; return;
  end if;
  perform public.hwl_bump(p_code);
end $$;

-- ── join / re-join: as before, but a player who is out of the running game stays out of it ────────────────────────
create or replace function public.hwl_join(p_code text, p_key text, p_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members; s smallint; running boolean;
begin
  if p_key is null or length(p_key) < 16 then return jsonb_build_object('error', 'invalid'); end if;
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found or r.phase = 'closed' then return jsonb_build_object('error', 'missing'); end if;
  running := r.phase in ('cards', 'clue', 'talk', 'vote', 'runoff', 'last', 'decide', 'guess');
  m := public.hwl_member(p_code, p_key);
  if m.seat is not null then   -- coming back (a reload, or after leaving)
    if m.gone and not (running and m.playing) then update public.hwl_members set gone = false where code = p_code and seat = m.seat; perform public.hwl_bump(p_code); end if;
    return jsonb_build_object('seat', m.seat);
  end if;
  if r.kind = 'house' then     -- only the matched players, each with their own account
    if auth.uid() is null then return jsonb_build_object('error', 'login'); end if;
    select * into m from public.hwl_members where code = p_code and uid = auth.uid();
    if not found then
      -- not matched here: only an invited room (초대하기, open_until) with a free seat, between games
      if not coalesce(r.open_until > now() and r.phase in ('lobby', 'done'), false) then return jsonb_build_object('error', 'full'); end if;
      select min(x)::smallint into s from generate_series(0, 9) x where not exists (select 1 from public.hwl_members where code = p_code and seat = x);
      if s is null then return jsonb_build_object('error', 'full'); end if;
      insert into public.hwl_members (code, seat, uid, name, key_hash) values (p_code, s, auth.uid(), public.hwl_nick(p_name), md5(p_key));
      delete from public.hwl_queue where uid = auth.uid();   -- found a table: out of the matchmaking line
      perform public.hwl_bump(p_code);
      return jsonb_build_object('seat', s);
    end if;
    update public.hwl_members set key_hash = md5(p_key), gone = case when running and playing then gone else false end where code = p_code and seat = m.seat;
    perform public.hwl_bump(p_code);
    if not exists (select 1 from public.hwl_members where code = p_code and key_hash is null) and r.phase = 'lobby' then
      update public.hwl_rooms set deadline = now() where code = p_code;   -- everyone is here: start now
      perform public.hwl_step(p_code);
    end if;
    return jsonb_build_object('seat', m.seat);
  end if;
  if auth.uid() is not null and exists (select 1 from public.hwl_members where code = p_code and uid = auth.uid()) then
    -- same account from another browser: take the seat over
    update public.hwl_members set key_hash = md5(p_key), gone = case when running and playing then gone else false end
     where code = p_code and uid = auth.uid() returning seat into s;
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

-- ── votes: never for a player who left ─────────────────────────────────────────────────────────────────────────────
create or replace function public.hwl_vote(p_code text, p_key text, p_target int)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null or not m.playing or m.gone or r.phase not in ('vote', 'runoff') or p_target = m.seat then return false; end if;
  if not exists (select 1 from public.hwl_members where code = p_code and seat = p_target and playing and not gone) then return false; end if;
  if p_target::smallint = any (r.excluded) then return false; end if;   -- already had their last words
  if r.phase = 'runoff' and not (p_target::smallint = any (r.runoff)) then return false; end if;
  insert into public.hwl_votes (code, game_no, stage, seat, target) values (p_code, r.game_no, r.phase, m.seat, p_target)
  on conflict (code, game_no, stage, seat) do update set target = excluded.target;
  if not exists (select 1 from public.hwl_members x where x.code = p_code and x.playing and not x.gone
                   and not exists (select 1 from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no and v.stage = r.phase and v.seat = x.seat)) then
    perform public.hwl_after_vote(p_code);   -- everyone voted
  end if;
  perform public.hwl_bump(p_code);
  return true;
end $$;

-- ── the minute tick: clocks, then silent players, then the queue ───────────────────────────────────────────────────
create or replace function public.hwl_cron()
returns void language plpgsql security definer set search_path = public, pg_temp as $$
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
  for o in select id from public.hwl_offers where state = 'open' and deadline < now() loop perform public.hwl_q_resolve(o); end loop;
  perform public.hwl_q_match();
  delete from public.hwl_rooms where touched_at < now() - interval '6 hours';
  delete from public.hwl_offers where created_at < now() - interval '1 day';
  perform public.hwl_refresh_crown();
end $$;

revoke all on function public.hwl_drop(text, int), public.hwl_sweep(text) from public, anon, authenticated;
revoke all on function public.hwl_beat(text, text) from public;
grant execute on function public.hwl_beat(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- ── rollback (by hand) ─────────────────────────────────────────────────────────────────────────────────────────────
-- Re-apply hwl_cfg from 20271210100000_hwl_talk_extend.sql, hwl_join from 20271209300000_hwl_rematch_invite.sql,
-- hwl_leave and hwl_vote from 20271209000000_hwl_last_words.sql, hwl_cron from 20271205100000_hidden_word_liar.sql, then
--   drop function public.hwl_beat(text, text), public.hwl_sweep(text), public.hwl_drop(text, int);
--   alter table public.hwl_members drop column seen_at;
-- (Results of games that ended with reason 'left' stay; the client shows them as a citizen win.)
