-- 초이스 홀덤 rooms (friend rooms and 오픈 대전, 2–4 people) with the cards on the server. Apply after
-- 20271218500000_choice_holdem.sql. Needs rate_ok / rate_ip_key (20271212500000_rate_limits_and_names.sql).
--
-- The room itself stays host-run over Realtime (bets, turn clocks, the public game: src/lib/choiceHoldemMulti.ts), but
-- no card that a player may not see ever reaches their browser, the host's included:
--   · ch_new        the host makes a match for n seats and gets a host key (rate-limited per IP).
--   · ch_take       each player takes their seat once and gets that seat's key (kept in their browser).
--   · ch_deal       host: deals a round from a fresh shuffled deck (1–5 × 4): one private card to each seat still in,
--                   three shared. Returns the shared cards (public). Calling it again returns the same cards.
--   · ch_split      host: after the first bet, deals the split — one card per seat still in — to the cutter, with the
--                   order of the takes (clockwise from the cutter's left, the cutter last).
--   · ch_lay        the cutter (with its key) lays the split: which cards face up (at least one up, one down).
--   · ch_pick       a taker (with its key), in order, takes one card by index; the cutter gets the last one.
--   · ch_auto_lay / ch_auto_pick   host: for a seat whose clock ran out (first card up; first face-up card free).
--   · ch_mine       a seat's own cards this round with its key, and the split cards when it is the cutter.
--   · ch_reveal     at a showdown a player shows their own two cards with their key. Only the owner can show, so a
--                   folded or absent player's cards are never shown to anyone.
--   · ch_public     anyone: the round's shared cards, the split's face-up numbers, who took which card, shown hands.
-- Keys are 64 hex characters; only their sha256 is stored. Tables have RLS on and no policies: the functions are the
-- only way in. A match older than two days is deleted when a new one is made.
-- New objects only (no existing object changes). One transaction, idempotent. Rollback at the end.
--
-- Trial: tested in a throwaway postgres:17 container (not the live DB) with stand-ins for rate_ok / rate_ip_key —
-- scripts/choice-holdem/rooms-sql-trial.sql plays a 3-seat round through every function and checks what each caller
-- can see. On the live DB: begin; \i this file without its begin/commit; the trial's checks; rollback;
begin;

create table if not exists public.ch_matches (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  seats int not null check (seats between 2 and 4),
  host_hash text not null
);
create table if not exists public.ch_seats (
  match_id uuid not null references public.ch_matches(id) on delete cascade,
  seat int not null check (seat between 0 and 3),
  key_hash text,
  primary key (match_id, seat)
);
create table if not exists public.ch_rounds (
  match_id uuid not null references public.ch_matches(id) on delete cascade,
  round int not null check (round between 1 and 200),
  first int not null,
  deck int[] not null,          -- what is left to deal (never returned)
  shared int[] not null,
  cutter int,
  takers int[],                 -- the order of the takes, the cutter last
  split int[],                  -- the split cards (returned only to the cutter, and face-up ones to all)
  up boolean[],                 -- laid: which split cards are face up
  took int[],                   -- who took each split card (-1: not yet)
  created_at timestamptz not null default now(),
  primary key (match_id, round)
);
create table if not exists public.ch_cards (
  match_id uuid not null references public.ch_matches(id) on delete cascade,
  round int not null,
  seat int not null,
  first_card int not null check (first_card between 1 and 5),
  second_card int check (second_card between 1 and 5),
  shown boolean not null default false,
  primary key (match_id, round, seat)
);
alter table public.ch_matches enable row level security;
alter table public.ch_seats enable row level security;
alter table public.ch_rounds enable row level security;
alter table public.ch_cards enable row level security;
revoke all on public.ch_matches, public.ch_seats, public.ch_rounds, public.ch_cards from public, anon, authenticated;

create or replace function public.ch_hash(p_key text) returns text language sql immutable
as $$ select encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex') $$;

create or replace function public.ch_host_ok(p_match uuid, p_host text) returns boolean language sql stable security definer set search_path to 'public'
as $$ select exists (select 1 from public.ch_matches m where m.id = p_match and m.host_hash = public.ch_hash(p_host)) $$;

create or replace function public.ch_seat_ok(p_match uuid, p_seat int, p_key text) returns boolean language sql stable security definer set search_path to 'public'
as $$ select exists (select 1 from public.ch_seats s where s.match_id = p_match and s.seat = p_seat and s.key_hash = public.ch_hash(p_key)) $$;

create or replace function public.ch_new(p_seats int) returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare v_id uuid; v_key text;
begin
  if p_seats is null or p_seats < 2 or p_seats > 4 then raise exception 'seats'; end if;
  if not public.rate_ok(public.rate_ip_key('ch_new'), 60, interval '1 hour') then raise exception 'rate'; end if;
  delete from public.ch_matches where created_at < now() - interval '2 days';
  v_key := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.ch_matches (seats, host_hash) values (p_seats, public.ch_hash(v_key)) returning id into v_id;
  insert into public.ch_seats (match_id, seat) select v_id, g from generate_series(0, p_seats - 1) g;
  return jsonb_build_object('match', v_id, 'host', v_key);
end $$;

/** A seat's key, once: whoever takes the seat first holds it (null when it is taken already). */
create or replace function public.ch_take(p_match uuid, p_seat int) returns text language plpgsql security definer set search_path to 'public'
as $$
declare v_key text;
begin
  v_key := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  update public.ch_seats set key_hash = public.ch_hash(v_key) where match_id = p_match and seat = p_seat and key_hash is null;
  if not found then return null; end if;
  return v_key;
end $$;

/** Host: deals round p_round to the seats in p_live (one private card each) and three shared cards. */
create or replace function public.ch_deal(p_match uuid, p_round int, p_first int, p_live int[], p_host text) returns int[] language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds; v_deck int[]; v_seat int; v_n int;
begin
  if not public.ch_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select * into r from public.ch_rounds where match_id = p_match and round = p_round;
  if found then return r.shared; end if;
  if exists (select 1 from public.ch_rounds where match_id = p_match and round > p_round) then raise exception 'round'; end if;
  select seats into v_n from public.ch_matches where id = p_match;
  if p_live is null or cardinality(p_live) < 2 or cardinality(p_live) > v_n
     or exists (select 1 from unnest(p_live) s where s < 0 or s >= v_n)
     or (select count(distinct s) from unnest(p_live) s) <> cardinality(p_live)
     or not (p_first = any (p_live)) then raise exception 'seats'; end if;
  select array_agg(v order by random()) into v_deck from (select (g % 5) + 1 as v from generate_series(0, 19) g) d;
  foreach v_seat in array p_live loop
    insert into public.ch_cards (match_id, round, seat, first_card) values (p_match, p_round, v_seat, v_deck[1]);
    v_deck := v_deck[2:];
  end loop;
  insert into public.ch_rounds (match_id, round, first, deck, shared) values (p_match, p_round, p_first, v_deck[4:], v_deck[1:3]);
  return v_deck[1:3];
end $$;

/** Host: the split for round p_round — one card per seat in p_takers (the cutter last) dealt to the cutter. */
create or replace function public.ch_split(p_match uuid, p_round int, p_takers int[], p_host text) returns int language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds; k int;
begin
  if not public.ch_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select * into r from public.ch_rounds where match_id = p_match and round = p_round for update;
  if r is null then raise exception 'round'; end if;
  if r.split is not null then return cardinality(r.split); end if;
  k := coalesce(cardinality(p_takers), 0);
  if k < 2 or (select count(distinct s) from unnest(p_takers) s) <> k
     or exists (select 1 from unnest(p_takers) s where not exists (select 1 from public.ch_cards c where c.match_id = p_match and c.round = p_round and c.seat = s))
  then raise exception 'takers'; end if;
  update public.ch_rounds set cutter = p_takers[k], takers = p_takers, split = r.deck[1:k], deck = r.deck[k + 1:],
         took = array_fill(-1, array[k]) where match_id = p_match and round = p_round;
  return k;
end $$;

create or replace function public.ch_lay_up(p_match uuid, p_round int, p_up boolean[]) returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds;
begin
  select * into r from public.ch_rounds where match_id = p_match and round = p_round for update;
  if r is null or r.split is null then raise exception 'split'; end if;
  if r.up is not null then return false; end if;
  if p_up is null or cardinality(p_up) <> cardinality(r.split) or not (true = any (p_up)) or not (false = any (p_up)) or array_position(p_up, null) is not null then raise exception 'layout'; end if;
  update public.ch_rounds set up = p_up where match_id = p_match and round = p_round;
  return true;
end $$;

/** The cutter lays the split: p_up[i] = card i face up. */
create or replace function public.ch_lay(p_match uuid, p_round int, p_seat int, p_key text, p_up boolean[]) returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds;
begin
  if not public.ch_seat_ok(p_match, p_seat, p_key) then raise exception 'key'; end if;
  select * into r from public.ch_rounds where match_id = p_match and round = p_round;
  if r is null or r.cutter is distinct from p_seat then raise exception 'cutter'; end if;
  return public.ch_lay_up(p_match, p_round, p_up);
end $$;

/** Host: a cutter whose clock ran out lays the first card face up and the rest face down. */
create or replace function public.ch_auto_lay(p_match uuid, p_round int, p_host text) returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds;
begin
  if not public.ch_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select * into r from public.ch_rounds where match_id = p_match and round = p_round;
  if r is null or r.split is null then raise exception 'split'; end if;
  return public.ch_lay_up(p_match, p_round, array[true] || array_fill(false, array[cardinality(r.split) - 1]));
end $$;

create or replace function public.ch_take_card(p_match uuid, p_round int, p_seat int, p_idx int) returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds; pos int; k int; v_last int; v_took int[];
begin
  select * into r from public.ch_rounds where match_id = p_match and round = p_round for update;
  if r is null or r.up is null then raise exception 'split'; end if;
  k := cardinality(r.split);
  v_took := r.took;
  pos := (select count(*) from unnest(v_took) t where t >= 0)::int;
  if pos >= k - 1 then return false; end if;
  if r.takers[pos + 1] <> p_seat then raise exception 'turn'; end if;
  if p_idx is null or p_idx < 0 or p_idx >= k or v_took[p_idx + 1] <> -1 then raise exception 'card'; end if;
  v_took[p_idx + 1] := p_seat;
  update public.ch_cards set second_card = r.split[p_idx + 1] where match_id = p_match and round = p_round and seat = p_seat;
  if pos + 1 = k - 1 then
    v_last := array_position(v_took, -1);
    v_took[v_last] := r.cutter;
    update public.ch_cards set second_card = r.split[v_last] where match_id = p_match and round = p_round and seat = r.cutter;
  end if;
  update public.ch_rounds set took = v_took where match_id = p_match and round = p_round;
  return true;
end $$;

/** A taker takes split card p_idx (0-based) in their turn. */
create or replace function public.ch_pick(p_match uuid, p_round int, p_seat int, p_key text, p_idx int) returns boolean language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.ch_seat_ok(p_match, p_seat, p_key) then raise exception 'key'; end if;
  return public.ch_take_card(p_match, p_round, p_seat, p_idx);
end $$;

/** Host: the taker whose clock ran out takes the first free face-up card (the first free card if none is up). */
create or replace function public.ch_auto_pick(p_match uuid, p_round int, p_seat int, p_host text) returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds; i int; pick int;
begin
  if not public.ch_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select * into r from public.ch_rounds where match_id = p_match and round = p_round;
  if r is null or r.up is null then raise exception 'split'; end if;
  for i in 1..cardinality(r.split) loop
    if r.took[i] = -1 and r.up[i] and pick is null then pick := i; end if;
  end loop;
  if pick is null then pick := array_position(r.took, -1); end if;
  return public.ch_take_card(p_match, p_round, p_seat, pick - 1);
end $$;

/** My cards in the latest round (and the split cards when I am its cutter). */
create or replace function public.ch_mine(p_match uuid, p_seat int, p_key text) returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ch_rounds; c public.ch_cards;
begin
  if not public.ch_seat_ok(p_match, p_seat, p_key) then raise exception 'key'; end if;
  select * into r from public.ch_rounds where match_id = p_match order by round desc limit 1;
  if r is null then return null; end if;
  select * into c from public.ch_cards where match_id = p_match and round = r.round and seat = p_seat;
  return jsonb_build_object('round', r.round,
    'cards', case when c is null then '[]'::jsonb else to_jsonb(array_remove(array[c.first_card, c.second_card], null)) end,
    'split', case when r.cutter = p_seat then to_jsonb(r.split) else null end);
end $$;

/** At a showdown: I show my own two cards. */
create or replace function public.ch_reveal(p_match uuid, p_round int, p_seat int, p_key text) returns int[] language plpgsql security definer set search_path to 'public'
as $$
declare c public.ch_cards;
begin
  if not public.ch_seat_ok(p_match, p_seat, p_key) then raise exception 'key'; end if;
  update public.ch_cards set shown = true where match_id = p_match and round = p_round and seat = p_seat and second_card is not null returning * into c;
  if c is null then return null; end if;
  return array[c.first_card, c.second_card];
end $$;

/** What everyone may know about a round. Face-down split cards and unshown hands are never in it. */
create or replace function public.ch_public(p_match uuid, p_round int) returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare r public.ch_rounds; v_up jsonb;
begin
  select * into r from public.ch_rounds where match_id = p_match and round = p_round;
  if r is null then return null; end if;
  if r.up is not null then
    select jsonb_agg(case when r.up[i] then to_jsonb(r.split[i]) else 'null'::jsonb end order by i) into v_up from generate_subscripts(r.split, 1) i;
  end if;
  return jsonb_build_object('first', r.first, 'shared', to_jsonb(r.shared), 'cutter', r.cutter, 'takers', to_jsonb(r.takers),
    'k', cardinality(r.split), 'up', v_up, 'took', to_jsonb(r.took),
    'shown', coalesce((select jsonb_agg(jsonb_build_object('seat', c.seat, 'cards', jsonb_build_array(c.first_card, c.second_card)) order by c.seat)
                         from public.ch_cards c where c.match_id = p_match and c.round = p_round and c.shown), '[]'::jsonb));
end $$;

revoke all on function public.ch_hash(text), public.ch_host_ok(uuid, text), public.ch_seat_ok(uuid, int, text), public.ch_lay_up(uuid, int, boolean[]),
  public.ch_take_card(uuid, int, int, int) from public, anon, authenticated;
revoke all on function public.ch_new(int), public.ch_take(uuid, int), public.ch_deal(uuid, int, int, int[], text), public.ch_split(uuid, int, int[], text),
  public.ch_lay(uuid, int, int, text, boolean[]), public.ch_auto_lay(uuid, int, text), public.ch_pick(uuid, int, int, text, int),
  public.ch_auto_pick(uuid, int, int, text), public.ch_mine(uuid, int, text), public.ch_reveal(uuid, int, int, text), public.ch_public(uuid, int) from public;
grant execute on function public.ch_new(int), public.ch_take(uuid, int), public.ch_deal(uuid, int, int, int[], text), public.ch_split(uuid, int, int[], text),
  public.ch_lay(uuid, int, int, text, boolean[]), public.ch_auto_lay(uuid, int, text), public.ch_pick(uuid, int, int, text, int),
  public.ch_auto_pick(uuid, int, int, text), public.ch_mine(uuid, int, text), public.ch_reveal(uuid, int, int, text), public.ch_public(uuid, int) to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback (rooms in progress end; results already saved stay):
--   begin;
--   drop function if exists public.ch_public(uuid, int), public.ch_reveal(uuid, int, int, text), public.ch_mine(uuid, int, text),
--     public.ch_auto_pick(uuid, int, int, text), public.ch_pick(uuid, int, int, text, int), public.ch_take_card(uuid, int, int, int),
--     public.ch_auto_lay(uuid, int, text), public.ch_lay(uuid, int, int, text, boolean[]), public.ch_lay_up(uuid, int, boolean[]),
--     public.ch_split(uuid, int, int[], text), public.ch_deal(uuid, int, int, int[], text), public.ch_take(uuid, int), public.ch_new(int),
--     public.ch_seat_ok(uuid, int, text), public.ch_host_ok(uuid, text), public.ch_hash(text);
--   drop table if exists public.ch_cards, public.ch_rounds, public.ch_seats, public.ch_matches;
--   commit;
