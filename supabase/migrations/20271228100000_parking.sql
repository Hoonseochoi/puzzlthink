-- 주차장 뺏기 (parking, page /parking, PUZZLTHINK ORIGINAL): a 6×6 lot full of vehicles; slide them along their lanes
-- and drive the hypercar out. Many lots, each with an owner: clear one in fewer moves than its owner and it is yours.
--
-- 1. Pool: parking_boards, built off-line by scripts/parking/pool.ts (each board with its fewest moves, found by a
--    breadth-first search) and loaded by hand (the rows themselves stay out of the repository). Board = 36 characters
--    row by row: '.' empty, '#' pillar, 'a'–'z' a vehicle that drives left/right, 'A'–'Z' one that drives up/down; 'a' is
--    the hypercar in row 2, out through the right side. Same format as src/lib/parking.ts. Levels by fewest moves:
--    easy (쉬움), normal (중간), hard (어려움), special (harder than hard, its own pool). parking_pool_status() counts what
--    is left (for the operator, not callable by clients). An empty level never stops the game: the least used board of
--    that level is dealt again (a special falls back to the hardest hard board).
-- 2. Lots (parking_lots): a lot is made when a member asks for a 새로운 맵 of a level (parking_new). Site-wide, 10 new lots
--    per level per KST day; one of the day's 10 hard lots, picked at random when the day starts, is the special lot.
--    The taker holds the new lot for 30 minutes (the claim): only they can play it, and the first clear within the 30
--    minutes makes them its owner. A claim that runs out is released (at the next parking_new / parking_lobby /
--    parking_claim call, or by the finish that came too late): the lot is free again and the day's count of new lots
--    left goes back up; the next 새로운 맵 of that level deals the freed lot before making another. A member holds at most
--    one claim at a time (parking_drop gives it up).
--    Points while held: easy 1, normal 2, hard 3, special 6. The special is only revealed to the one who takes it (and
--    to everyone once it has an owner); clearing it to own it (claim or steal) gives the badge pk-sp for good.
-- 3. Stealing: any member may play a lot someone else owns (parking_start). A clear in fewer moves than the owner's takes
--    the lot and its points (a tie keeps it: the first to reach a count holds it). A clear at the lot's fewest moves locks
--    it ('최소수'): nobody can take it after that. Every run starts on the server and parking_finish replays the whole move
--    log (moves, undos, restarts): the count that stands is the moves left after undos, and the hypercar must be at the
--    exit. A clear whose timing does not fit a person dragging cars (parking_pace) is kept with its flag and counts for
--    nothing. Every take is written to parking_events, so an owner sees the lots they lost (parking_lobby).
-- 4. Ranking: points held, then who reached them first (the latest of their lots' take times, earlier first)
--    (parking_owner_rows; the board 'parking' of challenge_rows, whose #1 holds the crown c-parking).
--    Badges (grant_badge): pk-1 / pk-10 / pk-50 / pk-100 lots won (distinct lots ever taken), pk-lock (a lot locked at
--    its fewest moves), pk-sp (a special lot owned).
-- 5. The owner's moves are shown (리플레이) only once the lot is locked, so nobody copies a lot that can still be taken.
--    A player always sees their own best run.
-- 6. Shared lists, patched from the LIVE definitions (each patch stops the migration if its anchor is missing, and a
--    function or CHECK that already names parking is left alone): game CHECKs, CHECK profile_icons_icon_check /
--    stone_choices_stone_check (+ pk-*), badge_rank (+ pk-*), count_play, challenge_rows, my_game_ranks,
--    rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns, delete_account_data.
--
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR). Running it twice changes nothing.
-- Apply after the frontend that knows the pk-* icon ids is deployed (older pages show an unknown id as a plain stone).
-- Rollback: drop the parking_* functions and tables, delete game_results / game_plays_daily rows with game = 'parking',
-- delete from profile_icons / stone_choices where the id is pk-* or c-parking, then run section 6 reversed.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.parking_boards (
  id serial primary key,
  board text not null unique check (char_length(board) = 36 and board ~ '^[.#a-zA-Z]+$'),
  min_moves smallint not null check (min_moves between 1 and 99),
  level text not null check (level in ('easy', 'normal', 'hard', 'special')),
  used_at timestamptz,             -- first dealt
  uses int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists parking_boards_free on public.parking_boards (level) where used_at is null;
alter table public.parking_boards enable row level security;
revoke all on table public.parking_boards from public, anon, authenticated;

-- A KST day: which of its hard lots (1…10, in the order they are made) is the special one.
create table if not exists public.parking_days (
  day date primary key,
  special_slot smallint not null check (special_slot between 1 and 10)
);
alter table public.parking_days enable row level security;
revoke all on table public.parking_days from public, anon, authenticated;

create table if not exists public.parking_lots (
  id serial primary key,           -- the lot number shown (#12)
  board_id int not null references public.parking_boards(id),
  board text not null,
  min_moves smallint not null,
  level text not null check (level in ('easy', 'normal', 'hard')),
  special boolean not null default false,
  points smallint not null check (points in (1, 2, 3, 6)),
  day date not null,               -- the KST day it was made
  slot smallint not null check (slot between 1 and 10),
  claimer uuid,                    -- a new lot's taker, for 30 minutes from claimed_at, until it has an owner
  claimed_at timestamptz,
  holder uuid,
  holder_moves smallint,
  holder_ms int,
  holder_run uuid,
  holder_at timestamptz,
  locked_at timestamptz,           -- the owner reached the fewest moves: the lot can't be taken any more
  attempts int not null default 0,
  clears int not null default 0,
  takeovers int not null default 0,
  created_at timestamptz not null default now(),
  unique (day, level, slot)
);
create index if not exists parking_lots_holder on public.parking_lots (holder) where holder is not null;
create index if not exists parking_lots_claimer on public.parking_lots (claimer) where claimer is not null;
create index if not exists parking_lots_free on public.parking_lots (level, day) where holder is null and claimer is null;
alter table public.parking_lots enable row level security;
revoke all on table public.parking_lots from public, anon, authenticated;

create table if not exists public.parking_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lot_id int not null references public.parking_lots(id),
  kind text not null check (kind in ('claim', 'steal', 'play')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result text check (result in ('clear', 'fail', 'left')),
  moves smallint,
  ms int,
  steps jsonb,                     -- the move log as sent: [[cell, delta, ms], …] (cell −1 = undo, −2 = restart)
  flag text,                       -- a clear that does not count: 'fast' | 'rate'
  pace jsonb,                      -- the timing summary (for review)
  took boolean not null default false,
  outcome jsonb
);
create index if not exists parking_runs_user on public.parking_runs (user_id, lot_id);
create index if not exists parking_runs_open on public.parking_runs (user_id) where finished_at is null;
alter table public.parking_runs enable row level security;
revoke all on table public.parking_runs from public, anon, authenticated;

-- What happened to lots: 'claim' (first owner), 'steal' (rival = the owner who lost it), 'lock', 'expire' (a claim ran
-- out), 'special' (a special lot owned: the record of special clears).
create table if not exists public.parking_events (
  id bigserial primary key,
  lot_id int not null references public.parking_lots(id),
  kind text not null check (kind in ('claim', 'steal', 'lock', 'expire', 'special')),
  user_id uuid,
  rival uuid,
  moves smallint,
  at timestamptz not null default now()
);
create index if not exists parking_events_rival on public.parking_events (rival, at desc) where rival is not null;
create index if not exists parking_events_user on public.parking_events (user_id, kind);
create index if not exists parking_events_special on public.parking_events (at desc) where kind = 'special';
alter table public.parking_events enable row level security;
revoke all on table public.parking_events from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)

create or replace function public.parking_replay(p_board text, p_steps jsonb, p_took integer)
 returns jsonb language plpgsql immutable
as $$
declare b text[]; stack text[] := '{}'; st jsonb; i int; d int; t int; last_t int := 0; prev_t int; ch text; horiz boolean;
        first int; len int; r int; c int; k int; n int := 0; inputs int := 0; quick int := 0; np int; idx int;
begin
  if p_board is null or char_length(p_board) <> 36 then return jsonb_build_object('ok', false, 'why', 'board'); end if;
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) not between 1 and 3000 then
    return jsonb_build_object('ok', false, 'why', 'steps');
  end if;
  b := regexp_split_to_array(p_board, '');
  for st in select value from jsonb_array_elements(p_steps) loop
    if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3
       or (st ->> 0) !~ '^-?[0-9]{1,2}$' or (st ->> 1) !~ '^-?[0-9]$' or (st ->> 2) !~ '^[0-9]{1,9}$' then
      return jsonb_build_object('ok', false, 'why', 'shape');
    end if;
    i := (st ->> 0)::int; d := (st ->> 1)::int; t := (st ->> 2)::int;
    if t < last_t or t > p_took + 2000 then return jsonb_build_object('ok', false, 'why', 'time'); end if;
    last_t := t;
    if i = -1 then                                        -- undo
      np := coalesce(array_length(stack, 1), 0);
      if np = 0 then return jsonb_build_object('ok', false, 'why', 'undo'); end if;
      b := regexp_split_to_array(stack[np], '');
      stack := stack[1:np - 1];
      n := n - 1;
      continue;
    elsif i = -2 then                                     -- restart
      b := regexp_split_to_array(p_board, ''); stack := '{}'; n := 0;
      continue;
    end if;
    if i < 0 or i > 35 then return jsonb_build_object('ok', false, 'why', 'cell'); end if;
    ch := b[i + 1];
    if ch !~ '^[a-zA-Z]$' or d = 0 or abs(d) > 5 then return jsonb_build_object('ok', false, 'why', 'move'); end if;
    horiz := ch ~ '^[a-z]$';
    first := array_position(b, ch) - 1;
    len := 0;
    for k in 1 .. 36 loop if b[k] = ch then len := len + 1; end if; end loop;
    r := first / 6; c := first % 6;
    -- the new place must be on the lot, and every bay it drives over empty
    if horiz then
      if c + d < 0 or c + d + len > 6 then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
      for k in (case when d > 0 then c + len else c + d end) .. (case when d > 0 then c + len + d - 1 else c - 1 end) loop
        if b[r * 6 + k + 1] <> '.' then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
      end loop;
    else
      if r + d < 0 or r + d + len > 6 then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
      for k in (case when d > 0 then r + len else r + d end) .. (case when d > 0 then r + len + d - 1 else r - 1 end) loop
        if b[k * 6 + c + 1] <> '.' then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
      end loop;
    end if;
    stack := stack || array_to_string(b, '');
    for k in 0 .. len - 1 loop
      idx := case when horiz then r * 6 + c + k else (r + k) * 6 + c end;
      b[idx + 1] := '.';
    end loop;
    for k in 0 .. len - 1 loop
      idx := case when horiz then r * 6 + c + d + k else (r + d + k) * 6 + c end;
      b[idx + 1] := ch;
    end loop;
    n := n + 1;
    inputs := inputs + 1;
    if prev_t is not null and t - prev_t < 60 then quick := quick + 1; end if;
    prev_t := t;
  end loop;
  return jsonb_build_object('ok', true, 'moves', n, 'solved', b[17] = 'a' and b[18] = 'a', 'inputs', inputs, 'quick', quick,
                            'last_t', last_t, 'board', array_to_string(b, ''));
end $$;

-- A clear that does not fit a person dragging cars: null if it looks played by hand.
--   'fast': less than 1 s + 250 ms per standing move from the server's start to the finish;
--   'rate': three or more drags under 60 ms after the one before.
create or replace function public.parking_pace(p_rep jsonb, p_took integer)
 returns text language sql immutable
as $$
  select case when p_took < 1000 + 250 * (p_rep ->> 'moves')::int then 'fast'
              when (p_rep ->> 'quick')::int >= 3 then 'rate' end
$$;

create or replace function public.parking_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- Releases the claims that ran out (30 minutes without a clear): the lot is free again. Returns how many.
create or replace function public.parking_release() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n integer;
begin
  with x as (
    select l.id, l.claimer from public.parking_lots l
     where l.holder is null and l.claimer is not null and l.claimed_at < clock_timestamp() - interval '30 minutes'
       for update skip locked
  ), u as (
    update public.parking_lots l set claimer = null, claimed_at = null from x where l.id = x.id returning l.id
  )
  insert into public.parking_events (lot_id, kind, user_id) select x.id, 'expire', x.claimer from x join u on u.id = x.id;
  get diagnostics n = row_count;
  return n;
end $$;

-- New lots left today, per level: 10 minus the day's lots that have an owner or a running claim.
create or replace function public.parking_left() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_object_agg(lv, 10 - (select count(*)::int from public.parking_lots l
                                     where l.day = public.kst_today() and l.level = lv
                                       and (l.holder is not null or (l.claimer is not null and l.claimed_at >= now() - interval '30 minutes'))))
    from unnest(array['easy', 'normal', 'hard']) lv
$$;

-- Points held, per member (shown in the hall): ranked by points, then by who reached them first.
create or replace function public.parking_owner_rows()
returns table(user_id uuid, points integer, lots integer, locks integer, specials integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with owned as (
    select l.holder as user_id, sum(l.points)::int as points, count(*)::int as lots,
           (count(*) filter (where l.locked_at is not null))::int as locks, (count(*) filter (where l.special))::int as specials,
           max(l.holder_at) as reached
      from public.parking_lots l where l.holder is not null group by l.holder
  )
  select o.user_id, o.points, o.lots, o.locks, o.specials, o.reached, (rank() over (order by o.points desc, o.reached asc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$$;

-- What a member (uid, or null) may see of a lot. A special lot shows as a plain hard one until it has an owner, except
-- to the one holding its claim.
create or replace function public.parking_lot_view(l public.parking_lots, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', l.id, 'board', l.board, 'min', l.min_moves, 'level', l.level, 'day', l.day,
    'special', l.special and (l.holder is not null or l.claimer is not distinct from uid and uid is not null),
    'points', case when l.special and not (l.holder is not null or l.claimer is not distinct from uid and uid is not null) then 3 else l.points end,
    'holder', case when l.holder is not null then public.parking_nick(l.holder) end,
    'stone', case when l.holder is not null then public.effective_stone(l.holder) end,
    'holderMoves', l.holder_moves, 'holderMs', l.holder_ms, 'holderAt', l.holder_at,
    'locked', l.locked_at is not null, 'lockedAt', l.locked_at,
    'attempts', l.attempts, 'clears', l.clears, 'takeovers', l.takeovers,
    'mine', coalesce(uid is not null and l.holder = uid, false),
    'claimed', l.holder is null and l.claimer is not null and l.claimed_at >= now() - interval '30 minutes',
    'myClaim', coalesce(uid is not null and l.holder is null and l.claimer = uid and l.claimed_at >= now() - interval '30 minutes', false),
    'expiresAt', case when uid is not null and l.holder is null and l.claimer = uid then l.claimed_at + interval '30 minutes' end,
    'replay', l.holder_run is not null and l.locked_at is not null,
    'myBest', (select min(r.moves)::int from public.parking_runs r
                where uid is not null and r.user_id = uid and r.lot_id = l.id and r.result = 'clear' and r.flag is null))
$$;

-- Takes a pool board of a level for a new lot: an unused one at random, else the least used one (an empty level never
-- stops the game; a special falls back to the hardest hard board).
create or replace function public.parking_deal(p_level text) returns public.parking_boards
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.parking_boards;
begin
  select * into b from public.parking_boards where used_at is null and level = p_level order by random() limit 1 for update skip locked;
  if b.id is null then
    select * into b from public.parking_boards where level = p_level order by uses, used_at, random() limit 1;
  end if;
  if b.id is null and p_level = 'special' then
    select * into b from public.parking_boards where level = 'hard' order by min_moves desc, uses, random() limit 1;
  end if;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.parking_boards set used_at = coalesce(used_at, now()), uses = uses + 1 where id = b.id;
  return b;
end $$;

-- Starts a run of a member on a lot (their open run, if any, is left: 'left', not recorded).
create or replace function public.parking_begin(l public.parking_lots, uid uuid, p_kind text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare rid uuid;
begin
  update public.parking_runs set finished_at = now(), result = 'left' where user_id = uid and finished_at is null;
  insert into public.parking_runs (user_id, lot_id, kind) values (uid, l.id, p_kind) returning id into rid;
  update public.parking_lots set attempts = attempts + 1 where id = l.id returning * into l;
  return jsonb_build_object('ok', true, 'run', rid, 'kind', p_kind, 'lot', public.parking_lot_view(l, uid), 'left', public.parking_left(),
                            'now', clock_timestamp());
end $$;

create or replace function public.parking_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- ------------------------------------------------------------------ 3. RPCs

-- 새로운 맵: a new lot of a level, held for the caller for 30 minutes. Deals a freed lot of today first, else makes one
-- while the day has fewer than 10 of that level. { ok: false, why: 'sold_out' | 'claim_open' } otherwise.
create or replace function public.parking_new(p_level text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.parking_member(); d date := public.kst_today(); l public.parking_lots; b public.parking_boards;
        sp smallint; n int; want text;
begin
  if p_level is null or p_level not in ('easy', 'normal', 'hard') then raise exception 'level'; end if;
  if not public.rate_ok(public.rate_ip_key('parking'), 240, interval '1 hour') then raise exception 'rate'; end if;
  perform public.parking_release();
  select * into l from public.parking_lots
   where claimer = uid and holder is null and claimed_at >= clock_timestamp() - interval '30 minutes' limit 1;
  if found then
    return jsonb_build_object('ok', false, 'why', 'claim_open', 'lot', public.parking_lot_view(l, uid), 'left', public.parking_left());
  end if;
  perform pg_advisory_xact_lock(hashtext('parking:' || d || ':' || p_level));
  select * into l from public.parking_lots
   where holder is null and claimer is null and day = d and level = p_level order by slot limit 1 for update skip locked;
  if not found then
    select count(*)::int into n from public.parking_lots where day = d and level = p_level;
    if n >= 10 then return jsonb_build_object('ok', false, 'why', 'sold_out', 'left', public.parking_left()); end if;
    insert into public.parking_days (day, special_slot) values (d, 1 + floor(random() * 10)::int) on conflict (day) do nothing;
    select special_slot into sp from public.parking_days where day = d;
    want := case when p_level = 'hard' and n + 1 = sp then 'special' else p_level end;
    b := public.parking_deal(want);
    insert into public.parking_lots (board_id, board, min_moves, level, special, points, day, slot)
    values (b.id, b.board, b.min_moves, p_level, want = 'special',
            case want when 'easy' then 1 when 'normal' then 2 when 'hard' then 3 else 6 end, d, n + 1)
    returning * into l;
  end if;
  update public.parking_lots set claimer = uid, claimed_at = clock_timestamp() where id = l.id returning * into l;
  return public.parking_begin(l, uid, 'claim');
end $$;

-- Claims a free lot from the list (no owner, no running claim), for 30 minutes.
create or replace function public.parking_claim(p_lot integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.parking_member(); l public.parking_lots; mine public.parking_lots;
begin
  if not public.rate_ok(public.rate_ip_key('parking'), 240, interval '1 hour') then raise exception 'rate'; end if;
  perform public.parking_release();
  select * into mine from public.parking_lots
   where claimer = uid and holder is null and claimed_at >= clock_timestamp() - interval '30 minutes' limit 1;
  if found and mine.id <> p_lot then
    return jsonb_build_object('ok', false, 'why', 'claim_open', 'lot', public.parking_lot_view(mine, uid), 'left', public.parking_left());
  end if;
  select * into l from public.parking_lots where id = p_lot for update;
  if not found then raise exception 'not_found'; end if;
  if l.holder is not null then raise exception 'owned'; end if;
  if l.claimer is not null and l.claimer <> uid then raise exception 'held'; end if;
  if l.claimer is null then
    update public.parking_lots set claimer = uid, claimed_at = clock_timestamp() where id = l.id returning * into l;
  end if;
  return public.parking_begin(l, uid, 'claim');
end $$;

-- A run on a lot: stealing one someone else owns, bettering one's own, playing a locked one, or retrying one's claim.
create or replace function public.parking_start(p_lot integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.parking_member(); l public.parking_lots;
begin
  if not public.rate_ok(public.rate_ip_key('parking'), 240, interval '1 hour') then raise exception 'rate'; end if;
  select * into l from public.parking_lots where id = p_lot;
  if not found then raise exception 'not_found'; end if;
  if l.holder is null then
    if l.claimer = uid and l.claimed_at >= clock_timestamp() - interval '30 minutes' then return public.parking_begin(l, uid, 'claim'); end if;
    if l.claimer is not null and l.claimed_at >= clock_timestamp() - interval '30 minutes' then raise exception 'held'; end if;
    raise exception 'free';
  end if;
  return public.parking_begin(l, uid, case when l.holder <> uid and l.locked_at is null then 'steal' else 'play' end);
end $$;

-- Gives up the caller's running claim: the lot is free again (and counts again among today's new lots left).
create or replace function public.parking_drop() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.parking_member(); lid int;
begin
  update public.parking_lots set claimer = null, claimed_at = null where claimer = uid and holder is null returning id into lid;
  if lid is not null then
    insert into public.parking_events (lot_id, kind, user_id) values (lid, 'expire', uid);
    update public.parking_runs set finished_at = now(), result = 'left' where user_id = uid and lot_id = lid and finished_at is null;
  end if;
  return jsonb_build_object('ok', lid is not null, 'left', public.parking_left());
end $$;

-- Finishes a run: replays the move log on the lot's board, settles the lot (claim, steal, lock), records the run and
-- gives the badges it earned.
create or replace function public.parking_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.parking_runs; l public.parking_lots; rep jsonb; v_took int; v_moves int; v_flag text;
        ok boolean; won boolean := false; stolen boolean := false; locked boolean := false; expired boolean := false;
        rival uuid; badges text[] := '{}'; ic text; wins int; before_rank int; place int; v_points int; v_lots int; total int;
        v_out jsonb;
begin
  select * into r from public.parking_runs where id = p_run and user_id = uid and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  v_took := (extract(epoch from clock_timestamp() - r.started_at) * 1000)::int;
  select * into l from public.parking_lots where id = r.lot_id for update;
  rep := public.parking_replay(l.board, p_steps, v_took);
  ok := coalesce((rep ->> 'ok')::boolean, false) and coalesce((rep ->> 'solved')::boolean, false);
  if not ok then
    update public.parking_runs set finished_at = clock_timestamp(), result = 'fail', ms = v_took,
           steps = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 3000 then p_steps end,
           pace = rep, outcome = jsonb_build_object('ok', false, 'why', coalesce(rep ->> 'why', 'unsolved'))
     where id = r.id;
    return jsonb_build_object('ok', false, 'why', coalesce(rep ->> 'why', 'unsolved'));
  end if;
  v_moves := (rep ->> 'moves')::int;
  v_flag := public.parking_pace(rep, v_took);
  select x.rnk into before_rank from public.parking_owner_rows() x where x.user_id = uid;
  if v_flag is null then
    -- a count under the stored fewest means the pool's number was wrong: the clear sets it
    if v_moves < l.min_moves then update public.parking_lots set min_moves = v_moves where id = l.id; l.min_moves := v_moves; end if;
    if r.kind = 'claim' then
      if l.holder is null and l.claimer = uid and clock_timestamp() <= l.claimed_at + interval '30 minutes 5 seconds' then
        won := true;
      else
        expired := true;              -- too late: the claim ran out (and the lot may have gone to someone else)
        if l.holder is null and l.claimer = uid then
          update public.parking_lots set claimer = null, claimed_at = null where id = l.id;
          insert into public.parking_events (lot_id, kind, user_id) values (l.id, 'expire', uid);
        end if;
      end if;
    elsif l.locked_at is null and l.holder is not null and v_moves < l.holder_moves then
      won := true;
      stolen := l.holder <> uid;
      if stolen then rival := l.holder; end if;
    end if;
    if won then
      locked := v_moves <= l.min_moves;
      update public.parking_lots
         set holder_at = case when holder is not distinct from uid then holder_at else clock_timestamp() end,
             holder = uid, holder_moves = v_moves, holder_ms = v_took, holder_run = r.id, claimer = null, claimed_at = null,
             locked_at = case when locked then clock_timestamp() end, takeovers = takeovers + case when stolen then 1 else 0 end
       where id = l.id returning * into l;
      if r.kind = 'claim' then insert into public.parking_events (lot_id, kind, user_id, moves) values (l.id, 'claim', uid, v_moves);
      elsif stolen then insert into public.parking_events (lot_id, kind, user_id, rival, moves) values (l.id, 'steal', uid, rival, v_moves);
      end if;
      if locked then insert into public.parking_events (lot_id, kind, user_id, moves) values (l.id, 'lock', uid, v_moves); end if;
      begin
        if r.kind = 'claim' or stolen then
          if l.special then
            insert into public.parking_events (lot_id, kind, user_id, rival, moves) values (l.id, 'special', uid, rival, v_moves);
            if public.grant_badge(uid, 'pk-sp') then badges := badges || 'pk-sp'::text; end if;
          end if;
          select count(distinct e.lot_id)::int into wins from public.parking_events e where e.user_id = uid and e.kind in ('claim', 'steal');
          foreach ic in array array['pk-1', 'pk-10', 'pk-50', 'pk-100'] loop
            if wins >= substr(ic, 4)::int and public.grant_badge(uid, ic) then badges := badges || ic; end if;
          end loop;
        end if;
        if locked and public.grant_badge(uid, 'pk-lock') then badges := badges || 'pk-lock'::text; end if;
      exception when others then null;   -- a badge never stops the clear
      end;
    end if;
  end if;
  update public.parking_lots set clears = clears + 1 where id = l.id returning * into l;
  select x.rnk, x.points, x.lots into place, v_points, v_lots from public.parking_owner_rows() x where x.user_id = uid;
  select count(*)::int into total from public.parking_owner_rows();
  v_out := jsonb_build_object('ok', true, 'kind', r.kind, 'moves', v_moves, 'min', l.min_moves, 'ms', v_took, 'won', won,
    'stolen', stolen, 'rival', case when rival is not null then public.parking_nick(rival) end, 'locked', locked,
    'atMin', v_moves <= l.min_moves, 'flag', v_flag, 'expired', expired, 'special', l.special and won and (r.kind = 'claim' or stolen),
    'points', l.points, 'badges', to_jsonb(badges), 'rank', place, 'prevRank', before_rank, 'myPoints', coalesce(v_points, 0),
    'lots', coalesce(v_lots, 0), 'total', total, 'lot', public.parking_lot_view(l, uid));
  update public.parking_runs set finished_at = clock_timestamp(), result = 'clear', moves = v_moves, ms = v_took, steps = p_steps,
         flag = v_flag, pace = rep - 'board', took = won, outcome = v_out - 'lot'
   where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'parking', 'solo', 'win',
          jsonb_build_object('mode', 'lot', 'kind', r.kind, 'lot', l.id, 'level', l.level, 'special', l.special, 'moves', v_moves,
                             'min', l.min_moves, 'ms', v_took, 'took', won, 'stolen', stolen, 'locked', locked, 'flag', v_flag))
  on conflict (id) do nothing;
  return v_out;
end $$;

-- The lot list. p_filter: 'all' (owned lots and free ones), 'free' (no owner), 'mine', 'steal' (someone else's, not
-- locked), 'special' (owned special lots). A special lot nobody has owned yet is never listed: it comes back through
-- 새로운 맵 (어려움).
create or replace function public.parking_lots_list(p_filter text default 'all', p_level text default null,
                                                    p_limit integer default 60, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  pick as (
    select l as lot, l.id, case when p_filter = 'steal' then l.points else 0 end as k1,
           case when p_filter = 'steal' then l.holder_moves - l.min_moves else 0 end as k2
      from public.parking_lots l, me
     where (p_level is null or l.level = p_level)
       and case coalesce(p_filter, 'all')
             when 'free' then l.holder is null and not l.special
             when 'mine' then l.holder = me.uid or (l.holder is null and l.claimer = me.uid and l.claimed_at >= now() - interval '30 minutes')
             when 'steal' then l.holder is not null and l.holder is distinct from me.uid and l.locked_at is null
             when 'special' then l.special and l.holder is not null
             else l.holder is not null or not l.special end
  ),
  page as (
    select * from pick order by k1 desc, k2 desc, id desc
     limit least(greatest(coalesce(p_limit, 60), 1), 100) offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object('total', (select count(*) from pick),
    'lots', coalesce((select jsonb_agg(public.parking_lot_view(p.lot, (select uid from me)) order by p.k1 desc, p.k2 desc, p.id desc) from page p), '[]'::jsonb))
$$;

-- The lobby: new lots left today, the caller's claim, standing, lost lots (last 14 days), today's special, list counts
-- and one lot worth stealing. Releases the claims that ran out.
create or replace function public.parking_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v jsonb;
begin
  perform public.parking_release();
  select jsonb_build_object(
    'left', public.parking_left(),
    'now', clock_timestamp(),
    'claim', (select public.parking_lot_view(l, uid) from public.parking_lots l
               where uid is not null and l.claimer = uid and l.holder is null and l.claimed_at >= now() - interval '30 minutes' limit 1),
    'me', (select jsonb_build_object('rank', x.rnk, 'points', x.points, 'lots', x.lots, 'locks', x.locks, 'specials', x.specials)
             from public.parking_owner_rows() x where uid is not null and x.user_id = uid),
    'players', (select count(*)::int from public.parking_owner_rows()),
    'counts', (select jsonb_build_object(
                 'all', count(*) filter (where l.holder is not null or not l.special),
                 'free', count(*) filter (where l.holder is null and not l.special),
                 'mine', count(*) filter (where uid is not null and l.holder = uid),
                 'steal', count(*) filter (where l.holder is not null and l.holder is distinct from uid and l.locked_at is null),
                 'special', count(*) filter (where l.special and l.holder is not null))
                 from public.parking_lots l),
    'special', (select jsonb_build_object('made', true, 'owned', l.holder is not null,
                                          'holder', case when l.holder is not null then public.parking_nick(l.holder) end,
                                          'lot', case when l.holder is not null then l.id end)
                  from public.parking_lots l where l.day = public.kst_today() and l.special limit 1),
    'lost', (select coalesce(jsonb_agg(jsonb_build_object('lot', e.lot_id, 'at', e.at, 'moves', e.moves, 'taker', public.parking_nick(e.user_id),
                                                          'points', l.points, 'level', l.level, 'special', l.special) order by e.at desc), '[]'::jsonb)
               from (select * from public.parking_events e where uid is not null and e.rival = uid and e.kind = 'steal'
                       and e.at > now() - interval '14 days' order by e.at desc limit 20) e
               join public.parking_lots l on l.id = e.lot_id),
    'pick', (select public.parking_lot_view(l, uid) from public.parking_lots l
              where l.holder is not null and l.holder is distinct from uid and l.locked_at is null
              order by l.holder_moves - l.min_moves desc, l.points desc, l.id desc limit 1))
  into v;
  return v;
end $$;

-- One lot with its story (claims, steals, lock), newest first.
create or replace function public.parking_lot(p_lot integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('lot', public.parking_lot_view(l, auth.uid()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'at', e.at, 'moves', e.moves,
                                                            'who', case when e.user_id is not null then public.parking_nick(e.user_id) end,
                                                            'rival', case when e.rival is not null then public.parking_nick(e.rival) end) order by e.at desc), '[]'::jsonb)
                 from (select * from public.parking_events e where e.lot_id = l.id and e.kind in ('claim', 'steal', 'lock', 'special')
                        order by e.at desc limit 30) e))
    from public.parking_lots l where l.id = p_lot and (l.holder is not null or not l.special)
$$;

-- The owner's move log for a lot, once it is locked (or the caller owns it); p_mine = the caller's own best clear.
create or replace function public.parking_steps(p_lot integer, p_mine boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare l public.parking_lots; s jsonb; who uuid; mv int;
begin
  select * into l from public.parking_lots where id = p_lot;
  if not found then raise exception 'not_found'; end if;
  if p_mine then
    if auth.uid() is null then raise exception 'sign_in'; end if;
    select r.steps, r.user_id, r.moves into s, who, mv from public.parking_runs r
     where r.user_id = auth.uid() and r.lot_id = p_lot and r.result = 'clear' order by r.flag is not null, r.moves, r.finished_at limit 1;
  else
    if l.holder_run is null then raise exception 'not_found'; end if;
    if l.locked_at is null and l.holder is distinct from auth.uid() then raise exception 'not_yet'; end if;
    select r.steps, r.user_id, r.moves into s, who, mv from public.parking_runs r where r.id = l.holder_run;
  end if;
  if s is null then raise exception 'not_found'; end if;
  return jsonb_build_object('board', l.board, 'steps', s, 'moves', mv, 'nickname', public.parking_nick(who));
end $$;

-- The ranking by points held.
create or replace function public.parking_ranking(p_limit integer default 20)
returns table(rank integer, nickname text, stone text, points integer, lots integer, locks integer, specials integer, is_me boolean, prev_rank integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, public.parking_nick(x.user_id), public.effective_stone(x.user_id), x.points, x.lots, x.locks, x.specials,
         x.user_id = auth.uid(), public.rank_prev('chal:parking', x.user_id, x.rnk)
    from public.parking_owner_rows() x
   order by x.rnk, public.parking_nick(x.user_id) limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.parking_me()
returns table(rank integer, points integer, lots integer, locks integer, specials integer, total integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, x.points, x.lots, x.locks, x.specials, (select count(*)::int from public.parking_owner_rows())
    from public.parking_owner_rows() x where x.user_id = auth.uid();
$$;

-- Special lots owned, newest first: who, when, in how many moves (the records view).
create or replace function public.parking_specials(p_limit integer default 30)
returns table(lot integer, nickname text, stone text, moves integer, at timestamptz, stolen boolean)
language sql stable security definer set search_path = public as $$
  select e.lot_id, public.parking_nick(e.user_id), public.effective_stone(e.user_id), e.moves::int, e.at, e.rival is not null
    from public.parking_events e where e.kind = 'special' and e.user_id is not null
   order by e.at desc limit least(greatest(p_limit, 1), 100);
$$;

-- For the operator (psql only): what the pool has left. days_left at today's pace: easy / normal 10 a day, hard 9,
-- special 1.
create or replace function public.parking_pool_status()
returns table(level text, unused integer, used integer, min_moves text, days_left integer)
language sql stable security definer set search_path = public as $$
  select b.level, (count(*) filter (where b.used_at is null))::int, (count(*) filter (where b.used_at is not null))::int,
         min(b.min_moves) || '–' || max(b.min_moves),
         ((count(*) filter (where b.used_at is null)) / case b.level when 'hard' then 9 when 'special' then 1 else 10 end)::int
    from public.parking_boards b group by b.level
   order by array_position(array['easy', 'normal', 'hard', 'special'], b.level);
$$;

-- Access: helpers for nobody, RPCs as below.
revoke all on function public.parking_replay(text, jsonb, integer), public.parking_pace(jsonb, integer), public.parking_nick(uuid),
  public.parking_release(), public.parking_left(), public.parking_owner_rows(), public.parking_lot_view(public.parking_lots, uuid),
  public.parking_deal(text), public.parking_begin(public.parking_lots, uuid, text), public.parking_member(), public.parking_pool_status()
  from public, anon, authenticated;
revoke all on function public.parking_new(text), public.parking_claim(integer), public.parking_start(integer), public.parking_drop(),
  public.parking_finish(uuid, jsonb), public.parking_lots_list(text, text, integer, integer), public.parking_lobby(), public.parking_lot(integer),
  public.parking_steps(integer, boolean), public.parking_ranking(integer), public.parking_me(), public.parking_specials(integer) from public, anon;
grant execute on function public.parking_lots_list(text, text, integer, integer), public.parking_lobby(), public.parking_lot(integer),
  public.parking_steps(integer, boolean), public.parking_ranking(integer), public.parking_specials(integer) to anon, authenticated;
grant execute on function public.parking_new(text), public.parking_claim(integer), public.parking_start(integer), public.parking_drop(),
  public.parking_finish(uuid, jsonb), public.parking_me() to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'pk-(1|10|50|100|lock|sp)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'parking: % has no %', t, c; end if;
    if position('''parking''' in def) > 0 then continue; end if;
    if position('''fog_slither''::text' in def) = 0 then raise exception 'parking: % does not list fog_slither', c; end if;
    def := replace(def, '''fog_slither''::text', '''fog_slither''::text, ''parking''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  -- the badges' ids, as 퍼즐의 탑 added tw-*
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'parking: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('pk-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'parking: unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''pk-sp'' then 96' || chr(10) ||
      '    when p_icon = ''pk-100'' then 90' || chr(10) ||
      '    when p_icon = ''pk-50'' then 76' || chr(10) ||
      '    when p_icon = ''pk-lock'' then 72' || chr(10) ||
      '    when p_icon = ''pk-10'' then 62' || chr(10) ||
      '    when p_icon = ''pk-1'' then 50' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

-- Patches a function in place; a function that already names 'parking' or a parking_ object was patched before.
create or replace function pg_temp.pk_patch(p_sig text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  def := pg_get_functiondef(p_sig::regprocedure);
  if position('''parking''' in def) > 0 or position('parking_' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'parking: % has changed (% not found)', p_sig, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.pk_patch('public.count_play(text, text)', array['''fog_slither'', '], array['''fog_slither'', ''parking'', ']);
-- 주차장 뺏기 board: points held; sub (ascending) = when they reached them (the crown's tie-break).
select pg_temp.pk_patch('public.challenge_rows(text)', array[E'\n  union all\n  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither'''],
  array[E'\n  union all\n  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither''\n  union all\n  select k.user_id, k.points, extract(epoch from k.reached)::int, k.rnk from public.parking_owner_rows() k where p_board = ''parking''']);
select pg_temp.pk_patch('public.my_game_ranks()', array['(''fog_slither'', ''fog_slither'')'], array['(''fog_slither'', ''fog_slither''), (''parking'', ''parking'')']);
select pg_temp.pk_patch('public.rank_mission_tick()', array['(''fog_slither'', ''fog_slither'')'], array['(''fog_slither'', ''fog_slither''), (''parking'', ''parking'')']);
select pg_temp.pk_patch('public.rank_snapshot_ensure()', array['''fog_slither''] loop'], array['''fog_slither'', ''parking''] loop']);
select pg_temp.pk_patch('public.refresh_game_crowns()',
  array['games text[] := array[''', 'no_hall text[] := array[''', 'when ''fog_slither'' then ''fog_slither'' end;'],
  array['games text[] := array[''parking'', ''', 'no_hall text[] := array[''parking'', ''', 'when ''fog_slither'' then ''fog_slither'' when ''parking'' then ''parking'' end;']);
select pg_temp.pk_patch('public.delete_account_data(uuid)', array['  delete from public.fog_runs where user_id = p_user;'],
  array[E'  delete from public.fog_runs where user_id = p_user;\n  update public.parking_lots set holder = null, holder_run = null, holder_moves = null, holder_ms = null, holder_at = null, locked_at = null where holder = p_user;\n  update public.parking_lots set claimer = null, claimed_at = null where claimer = p_user;\n  update public.parking_events set user_id = null where user_id = p_user;\n  update public.parking_events set rival = null where rival = p_user;\n  delete from public.parking_runs where user_id = p_user;']);

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare f text; rep jsonb; c text;
begin
  foreach f in array array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_mission_tick()',
                           'public.rank_snapshot_ensure()', 'public.refresh_game_crowns()', 'public.delete_account_data(uuid)'] loop
    if position('parking' in pg_get_functiondef(f::regprocedure)) = 0 then raise exception 'parking: % not patched', f; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if not 'c-parking' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'pk-sp' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or 'pk-2' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') then
      raise exception 'parking: % does not take the parking icons', c;
    end if;
  end loop;
  if public.badge_rank('pk-sp') <> 96 or public.badge_rank('pk-1') <> 50 or public.badge_rank('pk-2') is not null then raise exception 'parking: badge_rank'; end if;
  -- B (2 tall, column 4, rows 1–2) blocks the hypercar; B down 2 frees row 2, then the car drives 4 to the exit.
  --   . . . . . .
  --   . . . . B .
  --   a a . . B .
  rep := public.parking_replay('..........B.aa..B...................', '[[10, 2, 500], [12, 4, 1200]]'::jsonb, 5000);
  if not (rep ->> 'ok')::boolean or not (rep ->> 'solved')::boolean or (rep ->> 'moves')::int <> 2 then raise exception 'parking: replay %', rep; end if;
  -- an undo and a redo: still 2 moves; a blocked move fails; driving off the lot fails
  rep := public.parking_replay('..........B.aa..B...................', '[[10, 2, 500], [-1, 0, 700], [10, 2, 900], [12, 4, 1200]]'::jsonb, 5000);
  if (rep ->> 'moves')::int <> 2 then raise exception 'parking: undo %', rep; end if;
  if (public.parking_replay('..........B.aa..B...................', '[[12, 4, 500]]'::jsonb, 5000) ->> 'ok')::boolean then raise exception 'parking: drove through'; end if;
  if (public.parking_replay('..........B.aa..B...................', '[[10, -2, 500]]'::jsonb, 5000) ->> 'ok')::boolean then raise exception 'parking: off the lot'; end if;
  if public.parking_pace('{"moves": 10, "quick": 0}', 2000) is distinct from 'fast' or public.parking_pace('{"moves": 10, "quick": 0}', 9000) is not null then
    raise exception 'parking: pace';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
