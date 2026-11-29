-- 히든 워드: 라이어 — the table never waits on a player who left (owner 11/29).
--
-- Owner's rule: a player who leaves is treated as a normal 시간 초과. Their clue turn runs out on its usual 20 s clock
-- (the silent "⏰ 시간 초과" row) and the game goes on as it does for any timeout. Nothing removes them from the turn
-- order. Only the steps that wait for EVERYONE are changed, because their clock would otherwise be spent waiting for
-- someone who is gone:
--   - talk (지목하자 / 한 바퀴 더), vote and runoff, decide (검거 / 다시 투표): as soon as every player still here has
--     chosen, the step resolves (before, it waited for the full clock whenever anyone was missing);
--   - 한 판 더 readiness after a game: a silent seat is greyed and does not count as "here", so the 4 ready start at once.
--
-- "Still here" = sent a heartbeat (hwl_beat, every 5 s from the room page) in the last 'awaySecs' (25 s = five missed
-- beats, longer than the 20 s turn, so a reload or a tunnel changes nothing). 나가기 mid-game already set `gone`
-- (unchanged, except that it now also stops talk / vote / decide from waiting). Detection is on the server: every beat
-- checks its own room and the minute cron (hwl-tick) checks every room. A page that never beat (seen_at null: a page
-- loaded before this client) always counts as here, so this migration can go live before the client.
-- A player still silent when the game ends gets no game_results row, 피스 or ranking (hwl_finish marks them gone before
-- hwl_settle, which already skips gone seats); they are back for 한 판 더 with their next beat.
--
-- Redefines from the LIVE definitions of 2026-11-29 (= the repo's latest migrations): hwl_cfg (adds awaySecs,
-- lobbyAwaySecs), hwl_talk, hwl_vote, hwl_decide ("everyone chose" → hwl_waits), hwl_leave (+ hwl_waits),
-- hwl_finish (silent players marked gone first), hwl_cron (+ sweep). New: hwl_waits, hwl_sweep (internal), hwl_beat.
-- Touches nothing that 20271211100000_hwl_points.sql defines; the two apply in either order.
-- Order: this migration first, then the client. Rollback: at the end of this file.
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
  'awaySecs', 25, 'lobbyAwaySecs', 45,   -- no heartbeat this long: not waited for in a game / greyed between games
  'min', 4, 'max', 10, 'liarWin', 3, 'citizenWin', 1, 'dailyCap', 7   -- 피스 from this game per player per KST day (owner 11/28)
) $$;

-- ── a talk / vote / runoff / decide step resolves once every player still here has chosen (caller holds the lock) ──
create or replace function public.hwl_waits(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; here smallint[];
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found or r.phase not in ('talk', 'vote', 'runoff', 'decide') then return false; end if;
  -- the players this step waits for: in the game, not gone, heard from lately (or never beat at all)
  select array_agg(m.seat) into here from public.hwl_members m
   where m.code = p_code and m.playing and not m.gone
     and (m.seen_at is null or m.seen_at >= now() - make_interval(secs => (public.hwl_cfg() ->> 'awaySecs')::int))
     and (r.phase <> 'decide' or m.seat <> r.accused);
  if here is null then return false; end if;   -- nobody here: the clock decides
  if r.phase = 'talk' then
    if exists (select 1 from public.hwl_members m where m.code = p_code and m.seat = any (here) and m.talk is null) then return false; end if;
    perform public.hwl_after_talk(p_code);
  elsif r.phase in ('vote', 'runoff') then
    if exists (select 1 from unnest(here) h(seat) where not exists (
         select 1 from public.hwl_votes v where v.code = p_code and v.game_no = r.game_no and v.stage = r.phase and v.seat = h.seat)) then return false; end if;
    perform public.hwl_after_vote(p_code);
  else
    if exists (select 1 from public.hwl_members m where m.code = p_code and m.seat = any (here) and m.decide is null) then return false; end if;
    perform public.hwl_after_decide(p_code);
  end if;
  return true;
end $$;

-- ── silent players: greyed between games; in a game, the step in hand stops waiting (caller holds the lock) ──────
create or replace function public.hwl_sweep(p_code text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; nh smallint; n int;
begin
  select * into r from public.hwl_rooms where code = p_code;
  if not found then return false; end if;
  if r.phase in ('talk', 'vote', 'runoff', 'decide') then return public.hwl_waits(p_code); end if;
  if r.phase not in ('lobby', 'done', 'closed') then return false; end if;
  update public.hwl_members set gone = true, ready = false
   where code = p_code and not gone and key_hash is not null and seen_at is not null
     and seen_at < now() - make_interval(secs => (public.hwl_cfg() ->> 'lobbyAwaySecs')::int);
  get diagnostics n = row_count;
  if n > 0 and r.kind = 'friend' and not exists (select 1 from public.hwl_members where code = p_code and seat = r.host_seat and not gone) then
    select min(seat) into nh from public.hwl_members where code = p_code and not gone;
    if nh is not null then update public.hwl_rooms set host_seat = nh where code = p_code; end if;
  end if;
  return n > 0;
end $$;

-- ── heartbeat (browsers, every 5 s): I am here; and my room stops waiting for anyone who has gone quiet ──────────
create or replace function public.hwl_beat(p_code text, p_key text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members; back boolean; changed boolean;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null then return jsonb_build_object('error', 'member'); end if;
  -- greyed while silent between games (or as a watcher): back with this beat. A 나가기 mid-game stays as it was.
  back := m.gone and (r.phase in ('lobby', 'done', 'closed') or not m.playing);
  update public.hwl_members set seen_at = now(), gone = case when back then false else gone end where code = p_code and seat = m.seat;
  changed := public.hwl_sweep(p_code);
  if back and r.kind = 'friend' and not exists (select 1 from public.hwl_members where code = p_code and seat = r.host_seat and not gone) then
    update public.hwl_rooms set host_seat = m.seat where code = p_code;
  end if;
  if back or changed then perform public.hwl_bump(p_code); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ── choices: the step resolves when every player still here has chosen ────────────────────────────────────────────
create or replace function public.hwl_talk(p_code text, p_key text, p_choice text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null or not m.playing or m.gone or r.phase <> 'talk' or p_choice not in ('accuse', 'more') then return false; end if;
  update public.hwl_members set talk = p_choice where code = p_code and seat = m.seat;
  perform public.hwl_waits(p_code);   -- everyone still here chose
  perform public.hwl_bump(p_code);
  return true;
end $$;

create or replace function public.hwl_vote(p_code text, p_key text, p_target int)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null or not m.playing or m.gone or r.phase not in ('vote', 'runoff') or p_target = m.seat then return false; end if;
  if not exists (select 1 from public.hwl_members where code = p_code and seat = p_target and playing) then return false; end if;
  if p_target::smallint = any (r.excluded) then return false; end if;   -- already had their last words
  if r.phase = 'runoff' and not (p_target::smallint = any (r.runoff)) then return false; end if;
  insert into public.hwl_votes (code, game_no, stage, seat, target) values (p_code, r.game_no, r.phase, m.seat, p_target)
  on conflict (code, game_no, stage, seat) do update set target = excluded.target;
  perform public.hwl_waits(p_code);   -- everyone still here voted
  perform public.hwl_bump(p_code);
  return true;
end $$;

create or replace function public.hwl_decide(p_code text, p_key text, p_choice text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hwl_rooms; m public.hwl_members;
begin
  select * into r from public.hwl_rooms where code = p_code for update;
  m := public.hwl_member(p_code, p_key);
  if m.seat is null or not m.playing or m.gone or r.phase <> 'decide' or m.seat = r.accused or p_choice not in ('arrest', 'revote') then return false; end if;
  update public.hwl_members set decide = p_choice where code = p_code and seat = m.seat;
  perform public.hwl_waits(p_code);   -- everyone still here chose
  perform public.hwl_bump(p_code);
  return true;
end $$;

-- ── 나가기: as before; and the step in hand stops waiting for them ──────────────────────────────────────────────────
create or replace function public.hwl_leave(p_code text, p_key text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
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
  perform public.hwl_bump(p_code);
end $$;

-- ── the end: a player still silent gets no result or 피스 (marked gone; their next beat brings them back) ─────────
create or replace function public.hwl_finish(p_code text, p_outcome text, p_reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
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
         deadline = case when r.kind = 'house' then now() + make_interval(secs => (show + (cfg ->> 'again')::numeric)::double precision) end
   where code = p_code;
  update public.hwl_members set ready = false where code = p_code;
  perform public.hwl_settle(p_code);
end $$;

-- ── the minute tick: clocks, then rooms with silent players, then the queue ────────────────────────────────────────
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

revoke all on function public.hwl_waits(text), public.hwl_sweep(text) from public, anon, authenticated;
revoke all on function public.hwl_beat(text, text) from public;
grant execute on function public.hwl_beat(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- ── rollback (by hand) ─────────────────────────────────────────────────────────────────────────────────────────────
-- Re-apply hwl_cfg from 20271210100000_hwl_talk_extend.sql; hwl_leave, hwl_vote,
-- hwl_decide and hwl_finish from 20271209000000_hwl_last_words.sql; hwl_talk and hwl_cron from
-- 20271205100000_hidden_word_liar.sql. Then
--   drop function public.hwl_beat(text, text), public.hwl_sweep(text), public.hwl_waits(text);
--   alter table public.hwl_members drop column seen_at;
