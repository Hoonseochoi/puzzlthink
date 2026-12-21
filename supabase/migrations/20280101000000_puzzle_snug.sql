-- 퍼즐 스너그 (puzzle_snug, page /puzzle-snug, PUZZLTHINK ORIGINAL): fill a board completely with pieces made of balls.
-- The pieces are the 21 free polyominoes of 1–5 cells (src/lib/snug.ts PIECES, letters a–u); each board uses a random
-- set of them, some fixed on the board already, and the rest fill it in exactly ONE way.
--
-- 1. Pool: snug_boards, built off-line by scripts/puzzle-snug/pool.ts (every board proved to have one solution by
--    exact cover, limit 2) and loaded by hand; the rows stay out of the repository. board = n×n characters row by row:
--    '#' not on the board, '.' a cell to fill, 'a'–'u' a cell of a fixed piece. pieces = the loose pieces (the tray).
--    answer = the solution (never sent for a map). purpose 'map' (9×9 only: level 'normal' = 8–10 loose pieces,
--    'hole' = 11+, the hidden 블랙홀 stages) or 'practice' (intro 5×5, easy 6×6, normal 7×7, hard 9×9).
--    snug_pool_status() counts what is left (operator only). An empty level never stops the game: the least used board
--    is dealt again (hole falls back to the normal board with the most loose pieces).
-- 2. Maps (snug_maps): 30 open every KST day (made by the first lobby / start call of the day). 3 of the 30 slots,
--    drawn when the day starts, are 블랙홀 stages (hole boards, 3 points; a plain map is 1). A 블랙홀 shows as a plain
--    map to everyone until someone owns it, except to whoever has started it.
-- 3. Taking maps, by time: every member gets ONE run per map (snug_start; leaving or giving up uses it). The first
--    clear owns the map; a later clear in less time than the owner's steals it (a tie keeps it). The board is sent only
--    when the run starts, turned by one of the 8 symmetries of the square (chosen here), and its answer never leaves the
--    server. snug_finish replays the whole placement log on the run's board ([op, piece, anchor cell, orientation, ms]:
--    op 1 places or moves a piece, op 0 lifts it): every placement must sit on open cells no other piece covers, and the
--    board must end full. The time that counts is the server's, from the start to the finish. A clear whose timing does
--    not fit a person dragging pieces (snug_pace) is kept with its flag and takes nothing. One open run per member:
--    starting another map ends the open one (as 'left'). A run open for 3 hours ends (as 'slow').
-- 4. Ranking: points held (plain 1, 블랙홀 3), then who reached them first (the latest of their maps' take times,
--    earlier first) (snug_owner_rows; the board 'puzzle_snug' of challenge_rows, whose #1 holds the crown
--    c-puzzle_snug). Badges (grant_badge): ps-1 / ps-10 / ps-50 / ps-100 maps won (distinct maps ever taken), ps-hole
--    (a 블랙홀 owned), ps-flash (a counted clear under 60 seconds).
-- 5. 연습 (snug_practice, anyone): a random practice board of a level, answer included (for hints). Nothing recorded.
-- 6. Shared lists, patched from the LIVE definitions (each patch stops the migration if its anchor is missing, and a
--    function or CHECK that already names puzzle_snug is left alone): game CHECKs, profile_icons_icon_check /
--    stone_choices_stone_check (+ ps-*), badge_rank (+ ps-*), count_play, challenge_rows, my_game_ranks,
--    rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns, delete_account_data.
--
-- Not applied automatically: run by hand on supabase-db, then load the pool (reports/puzzle-snug). Running it twice
-- changes nothing. Apply after the frontend that knows the ps-* icon ids is deployed.
-- Rollback: drop the snug_* functions and tables, delete game_results / game_plays_daily rows with game = 'puzzle_snug',
-- delete from profile_icons / stone_choices where the id is ps-* or c-puzzle_snug, then run section 6 reversed.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.snug_boards (
  id serial primary key,
  n smallint not null check (n in (5, 6, 7, 9)),
  shape text not null check (shape ~ '^[a-zA-Z]{1,24}$'),
  level text not null check (level in ('intro', 'easy', 'normal', 'hard', 'hole')),
  purpose text not null check (purpose in ('map', 'practice')),
  board text not null,
  pieces text not null check (pieces ~ '^[a-u]{1,21}$'),
  answer text not null,
  loose smallint not null,
  nodes int,
  used_at timestamptz,
  uses int not null default 0,
  created_at timestamptz not null default now(),
  unique (board, pieces),
  check (char_length(board) = n * n and char_length(answer) = n * n and board ~ '^[#.a-u]+$' and answer ~ '^[#a-u]+$'),
  check (purpose <> 'map' or (n = 9 and level in ('normal', 'hole')))
);
create index if not exists snug_boards_free on public.snug_boards (purpose, level) where used_at is null;
alter table public.snug_boards enable row level security;
revoke all on table public.snug_boards from public, anon, authenticated;

-- A KST day: which 3 of its 30 maps (slots 1…30) are 블랙홀 stages.
create table if not exists public.snug_days (
  day date primary key,
  hole_slots smallint[] not null check (cardinality(hole_slots) = 3 and 1 <= all(hole_slots) and 30 >= all(hole_slots))
);
alter table public.snug_days enable row level security;
revoke all on table public.snug_days from public, anon, authenticated;

create table if not exists public.snug_maps (
  id serial primary key,            -- the map number shown (#123)
  day date not null,
  slot smallint not null check (slot between 1 and 30),
  board_id int not null references public.snug_boards(id),
  n smallint not null,
  shape text not null,
  board text not null,
  pieces text not null,
  level text not null check (level in ('normal', 'hole')),
  points smallint not null check (points in (1, 3)),
  holder uuid,
  holder_ms int,
  holder_run uuid,
  holder_at timestamptz,
  attempts int not null default 0,
  clears int not null default 0,
  takeovers int not null default 0,
  created_at timestamptz not null default now(),
  unique (day, slot)
);
create index if not exists snug_maps_holder on public.snug_maps (holder) where holder is not null;
create index if not exists snug_maps_day on public.snug_maps (day desc, slot);
alter table public.snug_maps enable row level security;
revoke all on table public.snug_maps from public, anon, authenticated;

create table if not exists public.snug_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  map_id int not null references public.snug_maps(id),
  kind text not null check (kind in ('claim', 'steal')),  -- the map had no owner / had one when the run began
  limit_ms int,                     -- the owner's time when the run began (to beat)
  sym smallint not null check (sym between 0 and 7),
  board text not null,              -- this run's board (turned by sym)
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result text check (result in ('clear', 'fail')),
  ended text check (ended in ('clear', 'bad', 'giveup', 'left', 'slow')),
  ms int,
  steps jsonb,                      -- the placement log as sent
  flag text,                        -- a clear that does not count: 'fast' | 'rate'
  pace jsonb,
  took boolean not null default false,
  outcome jsonb
);
create unique index if not exists snug_runs_once on public.snug_runs (map_id, user_id);
create index if not exists snug_runs_open on public.snug_runs (user_id) where finished_at is null;
create index if not exists snug_runs_user on public.snug_runs (user_id, started_at desc);
alter table public.snug_runs enable row level security;
revoke all on table public.snug_runs from public, anon, authenticated;

-- What happened to maps: 'claim' (first owner), 'steal' (rival = the owner who lost it), 'hole' (a 블랙홀 owned).
create table if not exists public.snug_events (
  id bigserial primary key,
  map_id int not null references public.snug_maps(id),
  kind text not null check (kind in ('claim', 'steal', 'hole')),
  user_id uuid,
  rival uuid,
  ms int,
  at timestamptz not null default now()
);
create index if not exists snug_events_rival on public.snug_events (rival, at desc) where rival is not null;
create index if not exists snug_events_user on public.snug_events (user_id, kind);
alter table public.snug_events enable row level security;
revoke all on table public.snug_events from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)

-- The cells of piece pi (0 = 'a' … 20 = 'u') in orientation o with its box's top-left at cell p_at of an n×n grid, or
-- null when a cell falls off the grid. Base cells as "rc" pairs, the same as src/lib/snug.ts PIECES.
create or replace function public.snug_cells(p_n integer, p_pi integer, p_o integer, p_at integer)
 returns integer[] language plpgsql immutable
as $$
declare
  s text := (array['00', '0001', '000102', '001011', '00010203', '00011011', '00010211', '00102021', '01021011',
                   '0102101121', '0001020304', '0010203031', '0111212030', '0001101120', '0001021121', '0002101112',
                   '0010202122', '0010112122', '0110111221', '0110112131', '0001112122'])[p_pi + 1];
  k int; r int; c int; t int; rs int[] := '{}'; cs int[] := '{}'; mr int := 99; mc int := 99; outv int[] := '{}';
begin
  if s is null or p_o not between 0 and 7 or p_at < 0 or p_at >= p_n * p_n then return null; end if;
  for k in 0 .. char_length(s) / 2 - 1 loop
    r := substr(s, 2 * k + 1, 1)::int; c := substr(s, 2 * k + 2, 1)::int;
    if p_o & 4 = 4 then t := r; r := c; c := t; end if;
    if p_o & 1 = 1 then r := -r; end if;
    if p_o & 2 = 2 then c := -c; end if;
    rs := rs || r; cs := cs || c; mr := least(mr, r); mc := least(mc, c);
  end loop;
  for k in 1 .. array_length(rs, 1) loop
    r := p_at / p_n + rs[k] - mr; c := p_at % p_n + cs[k] - mc;
    if r < 0 or c < 0 or r >= p_n or c >= p_n then return null; end if;
    outv := outv || (r * p_n + c);
  end loop;
  return outv;
end $$;

-- A board string turned by symmetry s (bit 4 swaps rows and columns, then bit 1 flips rows, bit 2 columns), the same
-- as src/lib/snug.ts orientBoard.
create or replace function public.snug_orient(p_board text, s integer)
 returns text language plpgsql immutable
as $$
declare n int := round(sqrt(char_length(p_board)))::int; outv text[]; i int; r int; c int; t int;
begin
  outv := array_fill(''::text, array[n * n]);
  for i in 0 .. n * n - 1 loop
    r := i / n; c := i % n;
    if s & 4 = 4 then t := r; r := c; c := t; end if;
    if s & 1 = 1 then r := n - 1 - r; end if;
    if s & 2 = 2 then c := n - 1 - c; end if;
    outv[r * n + c + 1] := substr(p_board, i + 1, 1);
  end loop;
  return array_to_string(outv, '');
end $$;

-- Replays a placement log on a board: { ok, solved, filled, inputs, quick, last_t } or { ok: false, why }.
-- filled = cells covered by loose pieces at the end (a 대결's progress).
create or replace function public.snug_replay(p_board text, p_pieces text, p_steps jsonb, p_took integer)
 returns jsonb language plpgsql immutable
as $$
declare n int := round(sqrt(char_length(p_board)))::int; b text[]; occ text[]; st jsonb; op int; pi int; at int; o int; t int;
        last_t int := 0; prev_t int; letter text; cells int[]; k int; inputs int := 0; quick int := 0; v_full boolean := true;
        v_filled int := 0;
begin
  if n * n <> char_length(p_board) then return jsonb_build_object('ok', false, 'why', 'board'); end if;
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) not between 1 and 2000 then
    return jsonb_build_object('ok', false, 'why', 'steps');
  end if;
  b := regexp_split_to_array(p_board, '');
  occ := array_fill(''::text, array[n * n]);
  for st in select value from jsonb_array_elements(p_steps) loop
    if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 5
       or (st ->> 0) !~ '^[01]$' or (st ->> 1) !~ '^[0-9]{1,2}$' or (st ->> 2) !~ '^[0-9]{1,3}$' or (st ->> 3) !~ '^[0-7]$'
       or (st ->> 4) !~ '^[0-9]{1,9}$' then
      return jsonb_build_object('ok', false, 'why', 'shape');
    end if;
    op := (st ->> 0)::int; pi := (st ->> 1)::int; at := (st ->> 2)::int; o := (st ->> 3)::int; t := (st ->> 4)::int;
    if t < last_t or t > p_took + 2000 then return jsonb_build_object('ok', false, 'why', 'time'); end if;
    last_t := t;
    if pi > 20 then return jsonb_build_object('ok', false, 'why', 'piece'); end if;
    letter := chr(97 + pi);
    if position(letter in p_pieces) = 0 then return jsonb_build_object('ok', false, 'why', 'piece'); end if;
    -- lift it off the board first (a place moves it)
    for k in 1 .. n * n loop if occ[k] = letter then occ[k] := ''; end if; end loop;
    if op = 0 then continue; end if;
    cells := public.snug_cells(n, pi, o, at);
    if cells is null then return jsonb_build_object('ok', false, 'why', 'off'); end if;
    foreach k in array cells loop
      if b[k + 1] <> '.' or occ[k + 1] <> '' then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
    end loop;
    foreach k in array cells loop occ[k + 1] := letter; end loop;
    inputs := inputs + 1;
    if prev_t is not null and t - prev_t < 120 then quick := quick + 1; end if;
    prev_t := t;
  end loop;
  for k in 1 .. n * n loop
    if b[k] = '.' and occ[k] = '' then v_full := false; end if;
    if occ[k] <> '' then v_filled := v_filled + 1; end if;
  end loop;
  return jsonb_build_object('ok', true, 'solved', v_full, 'filled', v_filled, 'inputs', inputs, 'quick', quick, 'last_t', last_t);
end $$;

-- A clear that does not fit a person dragging pieces: null if it looks played by hand.
--   'fast': under 1.5 s + 600 ms per loose piece from the server's start to the finish;
--   'rate': three or more placements under 120 ms after the one before.
create or replace function public.snug_pace(p_rep jsonb, p_took integer, p_loose integer)
 returns text language sql immutable
as $$
  select case when p_took < 1500 + 600 * p_loose then 'fast'
              when (p_rep ->> 'quick')::int >= 3 then 'rate' end
$$;

create or replace function public.snug_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

create or replace function public.snug_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- Points held, per member (shown in the hall): ranked by points, then by who reached them first.
create or replace function public.snug_owner_rows()
returns table(user_id uuid, points integer, maps integer, holes integer, best_ms integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with owned as (
    select m.holder as user_id, sum(m.points)::int as points, count(*)::int as maps,
           (count(*) filter (where m.level = 'hole'))::int as holes, min(m.holder_ms)::int as best_ms, max(m.holder_at) as reached
      from public.snug_maps m where m.holder is not null group by m.holder
  )
  select o.user_id, o.points, o.maps, o.holes, o.best_ms, o.reached, (rank() over (order by o.points desc, o.reached asc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$$;

-- What a member (uid, or null) may see of a map (never its board). A 블랙홀 shows as plain until it has an owner,
-- except to whoever has run it; the outline (cells on the board, no pieces) only to whoever has run it.
create or replace function public.snug_map_view(m public.snug_maps, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (select r.result, r.ms, r.flag, r.finished_at from public.snug_runs r where uid is not null and r.map_id = m.id and r.user_id = uid),
  v as (select m.level = 'hole' and (m.holder is not null or exists (select 1 from mine)) as shown)
  select jsonb_build_object(
    'id', m.id, 'day', m.day, 'slot', m.slot,
    'hole', v.shown, 'points', case when v.shown then 3 else 1 end,
    'holder', case when m.holder is not null then public.snug_nick(m.holder) end,
    'stone', case when m.holder is not null then public.effective_stone(m.holder) end,
    'holderMs', m.holder_ms, 'holderAt', m.holder_at,
    'attempts', m.attempts, 'clears', m.clears, 'takeovers', m.takeovers,
    'mine', coalesce(uid is not null and m.holder = uid, false),
    'tried', exists (select 1 from mine),
    'myResult', (select case when x.finished_at is null then 'open' else x.result end from mine x),
    'myMs', (select x.ms from mine x where x.result = 'clear' and x.flag is null),
    'shape', case when exists (select 1 from mine) then m.shape end,
    'outline', case when exists (select 1 from mine) then translate(m.board, 'abcdefghijklmnopqrstu', '.....................') end,
    'loose', case when exists (select 1 from mine) then char_length(m.pieces) end)
    from v
$$;

-- Takes a pool board of a level for a new map: an unused one at random, else the least used one.
create or replace function public.snug_deal(p_level text) returns public.snug_boards
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_boards;
begin
  select * into b from public.snug_boards where purpose = 'map' and level = p_level and used_at is null order by random() limit 1 for update skip locked;
  if b.id is null then
    select * into b from public.snug_boards where purpose = 'map' and level = p_level order by uses, used_at, random() limit 1;
  end if;
  if b.id is null and p_level = 'hole' then
    select * into b from public.snug_boards where purpose = 'map' and level = 'normal' order by loose desc, uses, random() limit 1;
  end if;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.snug_boards set used_at = coalesce(used_at, now()), uses = uses + 1 where id = b.id;
  return b;
end $$;

-- Opens today's 30 maps (once a day; later calls find them made).
create or replace function public.snug_ensure_day() returns date
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare d date := public.kst_today(); hs smallint[]; s int; b public.snug_boards; lv text;
begin
  if (select count(*) from public.snug_maps where day = d) >= 30 then return d; end if;
  perform pg_advisory_xact_lock(hashtext('snug:' || d));
  insert into public.snug_days (day, hole_slots)
  values (d, (select array_agg(x::smallint) from (select x from generate_series(1, 30) x order by random() limit 3) t))
  on conflict (day) do nothing;
  select hole_slots into hs from public.snug_days where day = d;
  for s in 1 .. 30 loop
    if exists (select 1 from public.snug_maps where day = d and slot = s) then continue; end if;
    lv := case when s::smallint = any(hs) then 'hole' else 'normal' end;
    b := public.snug_deal(lv);
    insert into public.snug_maps (day, slot, board_id, n, shape, board, pieces, level, points)
    values (d, s, b.id, b.n, b.shape, b.board, b.pieces, lv, case lv when 'hole' then 3 else 1 end);
  end loop;
  return d;
end $$;

create or replace function public.snug_elapsed(r public.snug_runs) returns int language sql stable as $$
  select (extract(epoch from coalesce(r.finished_at, clock_timestamp()) - r.started_at) * 1000)::int
$$;

-- What the browser sees of a run (the board only while it is the player's own run).
create or replace function public.snug_run_view(r public.snug_runs) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'map', public.snug_map_view(m, r.user_id), 'kind', r.kind, 'limitMs', r.limit_ms,
    'board', r.board, 'pieces', m.pieces, 'shape', m.shape, 'n', m.n, 'hole', m.level = 'hole',
    'startedAt', (extract(epoch from r.started_at) * 1000)::bigint, 'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'over', r.finished_at is not null, 'result', r.result, 'ended', r.ended, 'ms', coalesce(r.ms, public.snug_elapsed(r)),
    'outcome', r.outcome)
    from public.snug_maps m where m.id = r.map_id
$$;

-- Ends a run that did not clear (idempotent): 'giveup', 'left', 'slow' or 'bad' (an illegal log).
create or replace function public.snug_fail(p_run public.snug_runs, p_ended text, p_steps jsonb default null, p_pace jsonb default null) returns public.snug_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.snug_runs := p_run;
begin
  if r.finished_at is not null then return r; end if;
  update public.snug_runs set finished_at = clock_timestamp(), result = 'fail', ended = p_ended, ms = public.snug_elapsed(r),
         steps = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 2000 then p_steps end, pace = p_pace
   where id = r.id returning * into r;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, r.user_id, 'puzzle_snug', 'solo', 'loss',
          jsonb_build_object('mode', 'map', 'kind', r.kind, 'map', r.map_id, 'durationMs', r.ms, 'ended', p_ended))
  on conflict (id) do nothing;
  return r;
end $$;

-- Ends the member's open runs (as 'left'), and any run of theirs open for 3 hours (as 'slow').
create or replace function public.snug_leave_open(p_uid uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.snug_runs;
begin
  for r in select * from public.snug_runs where user_id = p_uid and finished_at is null for update loop
    perform public.snug_fail(r, case when public.snug_elapsed(r) > 3 * 3600 * 1000 then 'slow' else 'left' end);
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs

-- One run at a map (the member's only one on it). Ends their other open run.
create or replace function public.snug_start(p_map integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.snug_member(); m public.snug_maps; r public.snug_runs; s int := floor(random() * 8)::int;
begin
  if not public.rate_ok(public.rate_ip_key('snug'), 240, interval '1 hour') then raise exception 'rate'; end if;
  perform public.snug_ensure_day();
  select * into m from public.snug_maps where id = p_map for update;
  if not found then raise exception 'not_found'; end if;
  if m.holder = uid then raise exception 'mine'; end if;
  select * into r from public.snug_runs where map_id = m.id and user_id = uid;
  if found then
    if r.finished_at is null and public.snug_elapsed(r) <= 3 * 3600 * 1000 then return public.snug_run_view(r); end if;  -- carry on
    raise exception 'tried';
  end if;
  perform public.snug_leave_open(uid);
  insert into public.snug_runs (user_id, map_id, kind, limit_ms, sym, board)
  values (uid, m.id, case when m.holder is null then 'claim' else 'steal' end, m.holder_ms, s, public.snug_orient(m.board, s))
  returning * into r;
  update public.snug_maps set attempts = attempts + 1 where id = m.id;
  return public.snug_run_view(r) || jsonb_build_object('holder', case when m.holder is not null then public.snug_nick(m.holder) end);
end $$;

-- The member's open run (to carry on after a reload), or null. A run open for 3 hours ends here.
create or replace function public.snug_current() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.snug_runs; holder uuid;
begin
  if auth.uid() is null then return null; end if;
  select * into r from public.snug_runs where user_id = auth.uid() and finished_at is null order by started_at desc limit 1 for update;
  if not found then return null; end if;
  if public.snug_elapsed(r) > 3 * 3600 * 1000 then perform public.snug_fail(r, 'slow'); return null; end if;
  select m.holder into holder from public.snug_maps m where m.id = r.map_id;
  return public.snug_run_view(r) || jsonb_build_object('holder', case when holder is not null then public.snug_nick(holder) end);
end $$;

-- Gives up a run: it ends, and the map cannot be run again by this member.
create or replace function public.snug_giveup(p_run uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.snug_runs;
begin
  select * into r from public.snug_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  r := public.snug_fail(r, 'giveup');
  return public.snug_run_view(r);
end $$;

-- Finishes a run: replays the placement log on the run's board, settles the map (claim or steal), records the run
-- and gives the badges it earned.
create or replace function public.snug_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.snug_runs; m public.snug_maps; rep jsonb; v_took int; v_flag text; won boolean := false;
        stolen boolean := false; rival uuid; prev_ms int; badges text[] := '{}'; ic text; wins int; before_rank int; place int;
        v_points int; v_maps int; total int; v_out jsonb;
begin
  select * into r from public.snug_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'why', 'over', 'outcome', r.outcome); end if;
  v_took := public.snug_elapsed(r);
  select * into m from public.snug_maps where id = r.map_id for update;
  if v_took > 3 * 3600 * 1000 then
    perform public.snug_fail(r, 'slow', p_steps);
    return jsonb_build_object('ok', false, 'why', 'slow');
  end if;
  rep := public.snug_replay(r.board, m.pieces, p_steps, v_took);
  if not coalesce((rep ->> 'ok')::boolean, false) or not coalesce((rep ->> 'solved')::boolean, false) then
    -- a log that does not fill the board is not an answer: the run stays open (the page may send it again)
    if coalesce((rep ->> 'ok')::boolean, false) then return jsonb_build_object('ok', false, 'why', 'unsolved'); end if;
    perform public.snug_fail(r, 'bad', p_steps, rep);
    return jsonb_build_object('ok', false, 'why', coalesce(rep ->> 'why', 'bad'));
  end if;
  v_flag := public.snug_pace(rep, v_took, char_length(m.pieces));
  select x.rnk into before_rank from public.snug_owner_rows() x where x.user_id = uid;
  prev_ms := m.holder_ms;
  if v_flag is null then
    if m.holder is null then
      won := true;
    elsif m.holder <> uid and v_took < m.holder_ms then
      won := true; stolen := true; rival := m.holder;
    end if;
    if won then
      update public.snug_maps set holder = uid, holder_ms = v_took, holder_run = r.id, holder_at = clock_timestamp(),
             takeovers = takeovers + case when stolen then 1 else 0 end
       where id = m.id returning * into m;
      insert into public.snug_events (map_id, kind, user_id, rival, ms) values (m.id, case when stolen then 'steal' else 'claim' end, uid, rival, v_took);
      if m.level = 'hole' then insert into public.snug_events (map_id, kind, user_id, rival, ms) values (m.id, 'hole', uid, rival, v_took); end if;
    end if;
    begin
      if won then
        if m.level = 'hole' and public.grant_badge(uid, 'ps-hole') then badges := badges || 'ps-hole'::text; end if;
        select count(distinct e.map_id)::int into wins from public.snug_events e where e.user_id = uid and e.kind in ('claim', 'steal');
        foreach ic in array array['ps-1', 'ps-10', 'ps-50', 'ps-100'] loop
          if wins >= substr(ic, 4)::int and public.grant_badge(uid, ic) then badges := badges || ic; end if;
        end loop;
      end if;
      if v_took < 60000 and public.grant_badge(uid, 'ps-flash') then badges := badges || 'ps-flash'::text; end if;
    exception when others then null;   -- a badge never stops the clear
    end;
  end if;
  update public.snug_maps set clears = clears + 1 where id = m.id returning * into m;
  select x.rnk, x.points, x.maps into place, v_points, v_maps from public.snug_owner_rows() x where x.user_id = uid;
  select count(*)::int into total from public.snug_owner_rows();
  v_out := jsonb_build_object('ok', true, 'kind', r.kind, 'ms', v_took, 'won', won, 'stolen', stolen,
    'rival', case when rival is not null then public.snug_nick(rival) end, 'prevMs', prev_ms, 'flag', v_flag,
    'hole', m.level = 'hole', 'points', m.points, 'badges', to_jsonb(badges), 'rank', place, 'prevRank', before_rank,
    'myPoints', coalesce(v_points, 0), 'maps', coalesce(v_maps, 0), 'total', total);
  update public.snug_runs set finished_at = clock_timestamp(), result = 'clear', ended = 'clear', ms = v_took, steps = p_steps,
         flag = v_flag, pace = rep, took = won, outcome = v_out
   where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'puzzle_snug', 'solo', 'win',
          jsonb_build_object('mode', 'map', 'kind', r.kind, 'map', m.id, 'level', m.level, 'loose', char_length(m.pieces),
                             'durationMs', v_took, 'took', won, 'stolen', stolen, 'flag', v_flag))
  on conflict (id) do nothing;
  return v_out || jsonb_build_object('map', public.snug_map_view(m, uid));
end $$;

-- The lobby: today's 30 maps, the caller's standing and open run, maps lost lately, today's 블랙홀 owners.
create or replace function public.snug_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); d date := public.snug_ensure_day(); v jsonb;
begin
  select jsonb_build_object(
    'day', d, 'now', clock_timestamp(),
    'maps', (select coalesce(jsonb_agg(public.snug_map_view(m, uid) order by m.slot), '[]'::jsonb) from public.snug_maps m where m.day = d),
    'free', (select count(*)::int from public.snug_maps m where m.day = d and m.holder is null),
    'me', (select jsonb_build_object('rank', x.rnk, 'points', x.points, 'maps', x.maps, 'holes', x.holes)
             from public.snug_owner_rows() x where uid is not null and x.user_id = uid),
    'players', (select count(*)::int from public.snug_owner_rows()),
    'open', (select jsonb_build_object('run', r.id, 'map', r.map_id, 'startedAt', (extract(epoch from r.started_at) * 1000)::bigint)
               from public.snug_runs r where uid is not null and r.user_id = uid and r.finished_at is null
               order by r.started_at desc limit 1),
    'holes', (select coalesce(jsonb_agg(jsonb_build_object('map', m.id, 'slot', m.slot, 'holder', public.snug_nick(m.holder), 'ms', m.holder_ms) order by m.holder_at), '[]'::jsonb)
                from public.snug_maps m where m.day = d and m.level = 'hole' and m.holder is not null),
    'lost', (select coalesce(jsonb_agg(jsonb_build_object('map', e.map_id, 'at', e.at, 'ms', e.ms, 'taker', public.snug_nick(e.user_id),
                                                          'points', m.points, 'day', m.day, 'slot', m.slot) order by e.at desc), '[]'::jsonb)
               from (select * from public.snug_events e where uid is not null and e.rival = uid and e.kind = 'steal'
                       and e.at > now() - interval '14 days' order by e.at desc limit 20) e
               join public.snug_maps m on m.id = e.map_id))
  into v;
  return v;
end $$;

-- Earlier days' maps. p_filter: 'all', 'steal' (someone else's, not yet run by me), 'free' (no owner, not run by me),
-- 'mine' (I own it).
create or replace function public.snug_maps_list(p_filter text default 'steal', p_limit integer default 40, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  pick as (
    select m from public.snug_maps m, me
     where m.day < public.kst_today()
       and case coalesce(p_filter, 'all')
             when 'steal' then m.holder is not null and m.holder is distinct from me.uid
                               and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'free' then m.holder is null and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'mine' then m.holder = me.uid
             else true end
  ),
  page as (select * from pick p order by (p.m).day desc, (p.m).slot limit least(greatest(coalesce(p_limit, 40), 1), 100) offset greatest(coalesce(p_offset, 0), 0))
  select jsonb_build_object('total', (select count(*) from pick),
    'maps', coalesce((select jsonb_agg(public.snug_map_view(p.m, (select uid from me)) order by (p.m).day desc, (p.m).slot) from page p), '[]'::jsonb))
$$;

-- One map with its story (claims and steals), newest first.
create or replace function public.snug_map(p_map integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('map', public.snug_map_view(m, auth.uid()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'at', e.at, 'ms', e.ms,
                                                            'who', case when e.user_id is not null then public.snug_nick(e.user_id) end,
                                                            'rival', case when e.rival is not null then public.snug_nick(e.rival) end) order by e.at desc), '[]'::jsonb)
                 from (select * from public.snug_events e where e.map_id = m.id and e.kind in ('claim', 'steal') order by e.at desc limit 30) e))
    from public.snug_maps m where m.id = p_map
$$;

-- The ranking by points held.
create or replace function public.snug_ranking(p_limit integer default 20)
returns table(rank integer, nickname text, stone text, points integer, maps integer, holes integer, best_ms integer, is_me boolean, prev_rank integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, public.snug_nick(x.user_id), public.effective_stone(x.user_id), x.points, x.maps, x.holes, x.best_ms,
         x.user_id = auth.uid(), public.rank_prev('chal:puzzle_snug', x.user_id, x.rnk)
    from public.snug_owner_rows() x
   order by x.rnk, public.snug_nick(x.user_id) limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.snug_me()
returns table(rank integer, points integer, maps integer, holes integer, total integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, x.points, x.maps, x.holes, (select count(*)::int from public.snug_owner_rows())
    from public.snug_owner_rows() x where x.user_id = auth.uid();
$$;

-- 연습: a random practice board of a level ('intro' 5×5, 'easy' 6×6, 'normal' 7×7, 'hard' 9×9), answer included.
create or replace function public.snug_practice(p_level text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_boards;
begin
  if p_level not in ('intro', 'easy', 'normal', 'hard') then raise exception 'level'; end if;
  if not public.rate_ok(public.rate_ip_key('snug_practice'), 600, interval '1 hour') then raise exception 'rate'; end if;
  select * into b from public.snug_boards where purpose = 'practice' and level = p_level
   offset floor(random() * (select count(*) from public.snug_boards where purpose = 'practice' and level = p_level)) limit 1;
  if b.id is null then raise exception 'pool_empty'; end if;
  return jsonb_build_object('id', b.id, 'n', b.n, 'shape', b.shape, 'level', b.level, 'board', b.board, 'pieces', b.pieces, 'answer', b.answer);
end $$;

-- For the operator (psql only): what the pool has left; days_left at 27 plain + 3 블랙홀 maps a day.
create or replace function public.snug_pool_status()
returns table(purpose text, level text, unused integer, used integer, loose text, days_left integer)
language sql stable security definer set search_path = public as $$
  select b.purpose, b.level, (count(*) filter (where b.used_at is null))::int, (count(*) filter (where b.used_at is not null))::int,
         min(b.loose) || '–' || max(b.loose),
         case when b.purpose = 'map' then ((count(*) filter (where b.used_at is null)) / case b.level when 'hole' then 3 else 27 end)::int end
    from public.snug_boards b group by b.purpose, b.level
   order by b.purpose, array_position(array['intro', 'easy', 'normal', 'hard', 'hole'], b.level);
$$;

-- Access: helpers for nobody, RPCs as below.
revoke all on function public.snug_cells(integer, integer, integer, integer), public.snug_orient(text, integer),
  public.snug_replay(text, text, jsonb, integer), public.snug_pace(jsonb, integer, integer), public.snug_nick(uuid), public.snug_member(),
  public.snug_owner_rows(), public.snug_map_view(public.snug_maps, uuid), public.snug_deal(text), public.snug_ensure_day(),
  public.snug_elapsed(public.snug_runs), public.snug_run_view(public.snug_runs), public.snug_fail(public.snug_runs, text, jsonb, jsonb),
  public.snug_leave_open(uuid), public.snug_pool_status()
  from public, anon, authenticated;
revoke all on function public.snug_start(integer), public.snug_current(), public.snug_giveup(uuid), public.snug_finish(uuid, jsonb),
  public.snug_lobby(), public.snug_maps_list(text, integer, integer), public.snug_map(integer), public.snug_ranking(integer), public.snug_me(),
  public.snug_practice(text) from public, anon;
grant execute on function public.snug_lobby(), public.snug_maps_list(text, integer, integer), public.snug_map(integer),
  public.snug_ranking(integer), public.snug_practice(text) to anon, authenticated;
grant execute on function public.snug_start(integer), public.snug_current(), public.snug_giveup(uuid), public.snug_finish(uuid, jsonb),
  public.snug_me() to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'ps-(1|10|50|100|hole|flash)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'puzzle_snug: % has no %', t, c; end if;
    if position('''puzzle_snug''' in def) > 0 then continue; end if;
    if position('''parking''::text' in def) = 0 then raise exception 'puzzle_snug: % does not list parking', c; end if;
    def := replace(def, '''parking''::text', '''parking''::text, ''puzzle_snug''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'puzzle_snug: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('ps-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'puzzle_snug: unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''ps-hole'' then 96' || chr(10) ||
      '    when p_icon = ''ps-100'' then 90' || chr(10) ||
      '    when p_icon = ''ps-50'' then 76' || chr(10) ||
      '    when p_icon = ''ps-flash'' then 72' || chr(10) ||
      '    when p_icon = ''ps-10'' then 62' || chr(10) ||
      '    when p_icon = ''ps-1'' then 50' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

-- Patches a function in place; a function that already names 'puzzle_snug' or a snug_ object was patched before.
create or replace function pg_temp.ps_patch(p_sig text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  def := pg_get_functiondef(p_sig::regprocedure);
  if position('puzzle_snug' in def) > 0 or position('snug_' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'puzzle_snug: % has changed (% not found)', p_sig, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.ps_patch('public.count_play(text, text)', array['''parking'', '], array['''parking'', ''puzzle_snug'', ']);
-- 퍼즐 스너그 board: points held; sub (ascending) = when they reached them (the crown's tie-break).
select pg_temp.ps_patch('public.challenge_rows(text)',
  array[E'from public.parking_owner_rows() k where p_board = ''parking'''],
  array[E'from public.parking_owner_rows() k where p_board = ''parking''\n  union all\n  select s.user_id, s.points, extract(epoch from s.reached)::int, s.rnk from public.snug_owner_rows() s where p_board = ''puzzle_snug''']);
select pg_temp.ps_patch('public.my_game_ranks()', array['(''parking'', ''parking'')'], array['(''parking'', ''parking''), (''puzzle_snug'', ''puzzle_snug'')']);
select pg_temp.ps_patch('public.rank_mission_tick()', array['(''parking'', ''parking'')'], array['(''parking'', ''parking''), (''puzzle_snug'', ''puzzle_snug'')']);
select pg_temp.ps_patch('public.rank_snapshot_ensure()', array['''parking''] loop'], array['''parking'', ''puzzle_snug''] loop']);
select pg_temp.ps_patch('public.refresh_game_crowns()',
  array['games text[] := array[''', 'no_hall text[] := array[''', 'when ''parking'' then ''parking'' end;'],
  array['games text[] := array[''puzzle_snug'', ''', 'no_hall text[] := array[''puzzle_snug'', ''', 'when ''parking'' then ''parking'' when ''puzzle_snug'' then ''puzzle_snug'' end;']);
select pg_temp.ps_patch('public.delete_account_data(uuid)', array['  delete from public.parking_runs where user_id = p_user;'],
  array[E'  delete from public.parking_runs where user_id = p_user;\n  update public.snug_maps set holder = null, holder_run = null, holder_ms = null, holder_at = null where holder = p_user;\n  update public.snug_events set user_id = null where user_id = p_user;\n  update public.snug_events set rival = null where rival = p_user;\n  delete from public.snug_runs where user_id = p_user;']);

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare f text; rep jsonb; c text;
begin
  foreach f in array array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_mission_tick()',
                           'public.rank_snapshot_ensure()', 'public.refresh_game_crowns()', 'public.delete_account_data(uuid)'] loop
    if position('snug' in pg_get_functiondef(f::regprocedure)) = 0 then raise exception 'puzzle_snug: % not patched', f; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if not 'c-puzzle_snug' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'ps-flash' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or 'ps-2' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') then
      raise exception 'puzzle_snug: % does not take the puzzle snug icons', c;
    end if;
  end loop;
  if public.badge_rank('ps-hole') <> 96 or public.badge_rank('ps-1') <> 50 or public.badge_rank('ps-2') is not null then raise exception 'puzzle_snug: badge_rank'; end if;
  -- shapes: the X pentomino ('s', 18) is the same in every orientation; the L tetromino ('h', 7) turned (o = 4 swaps)
  if (select array_agg(x order by x) from unnest(public.snug_cells(5, 18, 5, 0)) x) <> array[1, 5, 6, 7, 11] then raise exception 'puzzle_snug: snug_cells X'; end if;
  if (select array_agg(x order by x) from unnest(public.snug_cells(5, 7, 4, 6)) x) <> array[6, 7, 8, 13] then raise exception 'puzzle_snug: snug_cells L'; end if;
  if public.snug_cells(5, 10, 0, 1) is not null then raise exception 'puzzle_snug: I5 off the grid'; end if;
  if public.snug_orient(public.snug_orient('012345678', 4), 4) <> '012345678' or public.snug_orient('012345678', 1) <> '678345012' then
    raise exception 'puzzle_snug: snug_orient';
  end if;
  -- a 3×3 board, bottom row off, a fixed monomino 'a' in the corner; loose: the domino 'b' and the I tromino 'c'.
  --   a b b
  --   c c c
  --   # # #
  rep := public.snug_replay('a.....###', 'bc', '[[1, 1, 1, 0, 900], [1, 2, 3, 0, 1800]]'::jsonb, 5000);
  if not (rep ->> 'ok')::boolean or not (rep ->> 'solved')::boolean then raise exception 'puzzle_snug: replay %', rep; end if;
  -- moving a piece, lifting it, then placing it again still ends full; a piece on a fixed cell fails; half a board is not solved
  rep := public.snug_replay('a.....###', 'bc', '[[1, 2, 3, 0, 500], [1, 1, 1, 0, 900], [0, 1, 0, 0, 1000], [1, 1, 1, 0, 1200]]'::jsonb, 5000);
  if not (rep ->> 'solved')::boolean then raise exception 'puzzle_snug: move %', rep; end if;
  if (public.snug_replay('a.....###', 'bc', '[[1, 1, 0, 0, 900]]'::jsonb, 5000) ->> 'ok')::boolean then raise exception 'puzzle_snug: on a fixed cell'; end if;
  if (public.snug_replay('a.....###', 'bc', '[[1, 1, 1, 0, 900]]'::jsonb, 5000) ->> 'solved')::boolean then raise exception 'puzzle_snug: half solved'; end if;
  if (public.snug_replay('a.....###', 'bc', '[[1, 4, 1, 0, 900]]'::jsonb, 5000) ->> 'ok')::boolean then raise exception 'puzzle_snug: a piece not in the tray'; end if;
  if public.snug_pace('{"quick": 0}', 2000, 9) is distinct from 'fast' or public.snug_pace('{"quick": 0}', 60000, 9) is not null
     or public.snug_pace('{"quick": 3}', 60000, 9) is distinct from 'rate' then
    raise exception 'puzzle_snug: pace';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
