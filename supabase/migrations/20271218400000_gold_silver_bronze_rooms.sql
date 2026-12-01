-- 금은동 rooms with the stones on the server (friend rooms and 오픈 대전). Apply after 20271218300000_gold_silver_bronze_icons.sql.
--
-- The room itself stays host-run over Realtime (bets, turn clocks, the public game), but nobody's pouch or hand ever
-- reaches another browser, the host's included:
--   · gsb_new        the host makes a match: n seats, each with the full pouch (금 3·은 10·동 20), and gets a host key.
--   · gsb_take       each player takes their seat once and gets that seat's key (kept in their browser).
--   · gsb_round      host: opens a round and names its first player (only that seat may place first).
--   · gsb_place      a player puts stones on the scale with their key. The server checks the pouch and the weight
--                    (first player 3–12 g; the others within ±2 g of the first player's weight) and keeps the hand.
--   · gsb_kill_check host: after the first player's weight, which of the given followers cannot make the range; when one
--                    cannot, the round is void and the first player's stones go back to the pouch (kill weight); the
--                    hand row stays with its public weight, so a host that restarts can still read it.
--   · gsb_auto       host: a seat whose clock ran out gets the lightest legal hand (fewest gold), chosen here.
--   · gsb_reveal     at a showdown a player shows their own hand with their key. Only the owner can show a hand, so a
--                    folded or absent player's stones are never shown to anyone.
--   · gsb_public     anyone: this round's weights, who is first, void, and the hands their owners showed.
--   · gsb_mine       a player's own pouch and hands, with their key.
-- Keys are 64 hex characters; only their sha256 is stored. Tables have RLS on and no policies: the functions are the only
-- way in. A match older than two days is deleted when a new one is made. gsb_new is rate-limited per IP.
-- New objects only (no existing object changes). One transaction, idempotent. Rollback at the end.
begin;

create table if not exists public.gsb_matches (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  seats int not null check (seats between 2 and 4),
  host_hash text not null
);
create table if not exists public.gsb_seats (
  match_id uuid not null references public.gsb_matches(id) on delete cascade,
  seat int not null check (seat between 0 and 3),
  key_hash text,
  gold int not null default 3 check (gold >= 0),
  silver int not null default 10 check (silver >= 0),
  bronze int not null default 20 check (bronze >= 0),
  primary key (match_id, seat)
);
create table if not exists public.gsb_rounds (
  match_id uuid not null references public.gsb_matches(id) on delete cascade,
  round int not null check (round >= 1),
  leader int not null,
  stuck int,
  voided boolean not null default false,
  primary key (match_id, round)
);
create table if not exists public.gsb_hands (
  match_id uuid not null references public.gsb_matches(id) on delete cascade,
  round int not null,
  seat int not null,
  gold int not null, silver int not null, bronze int not null,
  weight int not null,
  shown boolean not null default false,
  auto boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (match_id, round, seat)
);
alter table public.gsb_matches enable row level security;
alter table public.gsb_seats enable row level security;
alter table public.gsb_rounds enable row level security;
alter table public.gsb_hands enable row level security;
revoke all on public.gsb_matches, public.gsb_seats, public.gsb_rounds, public.gsb_hands from public, anon, authenticated;

create or replace function public.gsb_hash(p_key text) returns text language sql immutable
as $$ select encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex') $$;

/** Whether a pouch can make some weight in [lo, hi]. */
create or replace function public.gsb_formable(g int, s int, b int, lo int, hi int) returns boolean language plpgsql immutable
as $$
declare w int; gg int; r int; need int;
begin
  for w in greatest(1, lo)..hi loop
    for gg in 0..least(g, w / 3) loop
      r := w - 3 * gg;
      need := case when 2 * s >= r then r % 2 else r - 2 * s end;
      if need <= b then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

/** The lightest hand in [lo, hi] with the fewest gold, as {gold, silver, bronze}; null when there is none. */
create or replace function public.gsb_lightest(g int, s int, b int, lo int, hi int) returns int[] language plpgsql immutable
as $$
declare w int; gg int; r int; ss int;
begin
  for w in greatest(1, lo)..hi loop
    for gg in 0..least(g, w / 3) loop
      r := w - 3 * gg;
      ss := least(s, r / 2);
      if r - 2 * ss <= b then return array[gg, ss, r - 2 * ss]; end if;
    end loop;
  end loop;
  return null;
end $$;

create or replace function public.gsb_new(p_seats int) returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare v_id uuid; v_key text;
begin
  if p_seats is null or p_seats < 2 or p_seats > 4 then raise exception 'seats'; end if;
  if not public.rate_ok(public.rate_ip_key('gsb_new'), 60, interval '1 hour') then raise exception 'rate'; end if;
  delete from public.gsb_matches where created_at < now() - interval '2 days';
  v_key := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.gsb_matches (seats, host_hash) values (p_seats, public.gsb_hash(v_key)) returning id into v_id;
  insert into public.gsb_seats (match_id, seat) select v_id, g from generate_series(0, p_seats - 1) g;
  return jsonb_build_object('match', v_id, 'host', v_key);
end $$;

/** A seat's key, once: whoever takes the seat first holds it (null when it is taken already). */
create or replace function public.gsb_take(p_match uuid, p_seat int) returns text language plpgsql security definer set search_path to 'public'
as $$
declare v_key text;
begin
  v_key := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  update public.gsb_seats set key_hash = public.gsb_hash(v_key) where match_id = p_match and seat = p_seat and key_hash is null;
  if not found then return null; end if;
  return v_key;
end $$;

create or replace function public.gsb_host_ok(p_match uuid, p_host text) returns boolean language sql stable security definer set search_path to 'public'
as $$ select exists (select 1 from public.gsb_matches m where m.id = p_match and m.host_hash = public.gsb_hash(p_host)) $$;

create or replace function public.gsb_round(p_match uuid, p_round int, p_leader int, p_host text) returns boolean language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.gsb_host_ok(p_match, p_host) then raise exception 'host'; end if;
  if not exists (select 1 from public.gsb_seats where match_id = p_match and seat = p_leader) then raise exception 'seat'; end if;
  if exists (select 1 from public.gsb_rounds where match_id = p_match and round > p_round) then raise exception 'round'; end if;
  insert into public.gsb_rounds (match_id, round, leader) values (p_match, p_round, p_leader) on conflict (match_id, round) do nothing;
  return (select leader = p_leader from public.gsb_rounds where match_id = p_match and round = p_round);
end $$;

/** Puts a hand on the scale (checked against the pouch and the round's weight range); returns its weight. */
create or replace function public.gsb_put(p_match uuid, p_round int, p_seat int, g int, s int, b int, p_auto boolean) returns int language plpgsql security definer set search_path to 'public'
as $$
declare r public.gsb_rounds; p public.gsb_seats; lw int; w int := 3 * g + 2 * s + b;
begin
  select * into r from public.gsb_rounds where match_id = p_match and round = p_round;
  if r is null or r.voided then raise exception 'round'; end if;
  select * into p from public.gsb_seats where match_id = p_match and seat = p_seat for update;
  if p is null then raise exception 'seat'; end if;
  if exists (select 1 from public.gsb_hands where match_id = p_match and round = p_round and seat = p_seat) then raise exception 'placed'; end if;
  if g < 0 or s < 0 or b < 0 or g + s + b < 1 or g > p.gold or s > p.silver or b > p.bronze then raise exception 'pouch'; end if;
  select h.weight into lw from public.gsb_hands h where h.match_id = p_match and h.round = p_round and h.seat = r.leader;
  if p_seat = r.leader then
    if w < 3 or w > 12 then raise exception 'weight'; end if;
  else
    if lw is null then raise exception 'leader first'; end if;
    if w < greatest(1, lw - 2) or w > lw + 2 then raise exception 'weight'; end if;
  end if;
  update public.gsb_seats set gold = gold - g, silver = silver - s, bronze = bronze - b where match_id = p_match and seat = p_seat;
  insert into public.gsb_hands (match_id, round, seat, gold, silver, bronze, weight, auto) values (p_match, p_round, p_seat, g, s, b, w, p_auto);
  return w;
end $$;
revoke all on function public.gsb_put(uuid, int, int, int, int, int, boolean) from public, anon, authenticated;

create or replace function public.gsb_place(p_match uuid, p_round int, p_seat int, p_key text, p_gold int, p_silver int, p_bronze int) returns int language plpgsql security definer set search_path to 'public'
as $$
begin
  if not exists (select 1 from public.gsb_seats where match_id = p_match and seat = p_seat and key_hash = public.gsb_hash(p_key)) then raise exception 'key'; end if;
  return public.gsb_put(p_match, p_round, p_seat, p_gold, p_silver, p_bronze, false);
end $$;

/** Host: a seat whose clock ran out gets the lightest legal hand. Returns its weight (null: nothing fits). */
create or replace function public.gsb_auto(p_match uuid, p_round int, p_seat int, p_host text) returns int language plpgsql security definer set search_path to 'public'
as $$
declare r public.gsb_rounds; p public.gsb_seats; lw int; hand int[];
begin
  if not public.gsb_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select h.weight into lw from public.gsb_hands h where h.match_id = p_match and h.round = p_round and h.seat = p_seat;
  if lw is not null then return lw; end if;
  select * into r from public.gsb_rounds where match_id = p_match and round = p_round;
  select * into p from public.gsb_seats where match_id = p_match and seat = p_seat;
  if r is null or p is null then raise exception 'round'; end if;
  if p_seat = r.leader then hand := public.gsb_lightest(p.gold, p.silver, p.bronze, 3, 12);
  else
    select h.weight into lw from public.gsb_hands h where h.match_id = p_match and h.round = p_round and h.seat = r.leader;
    if lw is null then raise exception 'leader first'; end if;
    hand := public.gsb_lightest(p.gold, p.silver, p.bronze, lw - 2, lw + 2);
  end if;
  if hand is null then return null; end if;
  return public.gsb_put(p_match, p_round, p_seat, hand[1], hand[2], hand[3], true);
end $$;

/**
 * Host, after the first player's weight: the first of `p_seats` (the followers, in turn order) who cannot make any
 * weight in the range, or null. When there is one the round is void and the first player's stones go back.
 */
create or replace function public.gsb_kill_check(p_match uuid, p_round int, p_seats int[], p_host text) returns int language plpgsql security definer set search_path to 'public'
as $$
declare r public.gsb_rounds; lh public.gsb_hands; f int; p public.gsb_seats;
begin
  if not public.gsb_host_ok(p_match, p_host) then raise exception 'host'; end if;
  select * into r from public.gsb_rounds where match_id = p_match and round = p_round for update;
  if r is null then raise exception 'round'; end if;
  if r.voided then return r.stuck; end if;
  select * into lh from public.gsb_hands where match_id = p_match and round = p_round and seat = r.leader;
  if lh is null then raise exception 'leader first'; end if;
  foreach f in array coalesce(p_seats, '{}') loop
    if f = r.leader then continue; end if;
    select * into p from public.gsb_seats where match_id = p_match and seat = f;
    if p is null then continue; end if;
    if exists (select 1 from public.gsb_hands where match_id = p_match and round = p_round and seat = f) then continue; end if;
    if not public.gsb_formable(p.gold, p.silver, p.bronze, lh.weight - 2, lh.weight + 2) then
      update public.gsb_seats set gold = gold + lh.gold, silver = silver + lh.silver, bronze = bronze + lh.bronze where match_id = p_match and seat = r.leader;
      -- The hand stays (its weight is public) but the round is void: nothing more is placed or shown in it.
      update public.gsb_rounds set voided = true, stuck = f where match_id = p_match and round = p_round;
      return f;
    end if;
  end loop;
  return null;
end $$;

/** A player shows their own hand (the only way any hand becomes visible). */
create or replace function public.gsb_reveal(p_match uuid, p_round int, p_seat int, p_key text) returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare h public.gsb_hands;
begin
  if not exists (select 1 from public.gsb_seats where match_id = p_match and seat = p_seat and key_hash = public.gsb_hash(p_key)) then raise exception 'key'; end if;
  if exists (select 1 from public.gsb_rounds where match_id = p_match and round = p_round and voided) then return null; end if;
  update public.gsb_hands set shown = true where match_id = p_match and round = p_round and seat = p_seat returning * into h;
  if h is null then return null; end if;
  return jsonb_build_object('gold', h.gold, 'silver', h.silver, 'bronze', h.bronze, 'weight', h.weight);
end $$;

/** Anyone: this round's public facts. A hand's stones are in it only when its owner showed them. */
create or replace function public.gsb_public(p_match uuid, p_round int) returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'leader', (select leader from public.gsb_rounds where match_id = p_match and round = p_round),
    'voided', coalesce((select voided from public.gsb_rounds where match_id = p_match and round = p_round), false),
    'stuck', (select stuck from public.gsb_rounds where match_id = p_match and round = p_round),
    'hands', coalesce((select jsonb_agg(case when h.shown
        then jsonb_build_object('seat', h.seat, 'weight', h.weight, 'auto', h.auto, 'shown', true, 'gold', h.gold, 'silver', h.silver, 'bronze', h.bronze)
        else jsonb_build_object('seat', h.seat, 'weight', h.weight, 'auto', h.auto, 'shown', false) end order by h.seat)
      from public.gsb_hands h where h.match_id = p_match and h.round = p_round), '[]'::jsonb));
$$;

/** A player's own pouch and every hand they put, with their key. */
create or replace function public.gsb_mine(p_match uuid, p_seat int, p_key text) returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare p public.gsb_seats;
begin
  select * into p from public.gsb_seats where match_id = p_match and seat = p_seat and key_hash = public.gsb_hash(p_key);
  if p is null then raise exception 'key'; end if;
  return jsonb_build_object('gold', p.gold, 'silver', p.silver, 'bronze', p.bronze,
    'hands', coalesce((select jsonb_agg(jsonb_build_object('round', h.round, 'gold', h.gold, 'silver', h.silver, 'bronze', h.bronze, 'weight', h.weight, 'auto', h.auto) order by h.round)
      from public.gsb_hands h where h.match_id = p_match and h.seat = p_seat), '[]'::jsonb));
end $$;

revoke all on function public.gsb_hash(text), public.gsb_formable(int, int, int, int, int), public.gsb_lightest(int, int, int, int, int), public.gsb_host_ok(uuid, text) from public, anon, authenticated;
grant execute on function public.gsb_new(int), public.gsb_take(uuid, int), public.gsb_round(uuid, int, int, text), public.gsb_place(uuid, int, int, text, int, int, int),
  public.gsb_auto(uuid, int, int, text), public.gsb_kill_check(uuid, int, int[], text), public.gsb_reveal(uuid, int, int, text), public.gsb_public(uuid, int),
  public.gsb_mine(uuid, int, text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback (nothing else depends on these):
--   begin;
--   drop function if exists public.gsb_new(int), public.gsb_take(uuid, int), public.gsb_round(uuid, int, int, text), public.gsb_place(uuid, int, int, text, int, int, int),
--     public.gsb_auto(uuid, int, int, text), public.gsb_kill_check(uuid, int, int[], text), public.gsb_reveal(uuid, int, int, text), public.gsb_public(uuid, int),
--     public.gsb_mine(uuid, int, text), public.gsb_put(uuid, int, int, int, int, int, boolean), public.gsb_host_ok(uuid, text),
--     public.gsb_lightest(int, int, int, int, int), public.gsb_formable(int, int, int, int, int), public.gsb_hash(text);
--   drop table if exists public.gsb_hands, public.gsb_rounds, public.gsb_seats, public.gsb_matches;
--   commit;
