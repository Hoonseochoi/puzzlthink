-- 산타의 빙판 배달 (ice_delivery, page /ice-delivery): Santa slides on ice and delivers presents to every house.
-- The rules are src/lib/ice/engine.ts; ice_slide / ice_replay below are the same rules in SQL (the trial checks that
-- both agree on hundreds of random boards).
--
-- 1. Pool (ice_boards): made and checked off-line by scripts/ice-delivery (one shortest answer, its length = target) and
--    loaded by hand from a private file; the rows stay out of the repository. cells = w×h characters row by row:
--    '.' ice, 'T' tree, 'H' house, 'X' thin ice; start = Santa's cell. purpose 'map' (levels hard / space) or 'practice'
--    (easy / normal / hard / space). ice_pool_status() counts what is left (operator only).
-- 2. Plan (ice_plan): the private file also says which board each day's 33 maps get (slots 1–30 hard, 31–33 space).
--    ice_ensure_day(d) makes the day's maps (ice_maps; id = the map number shown) from it, once. A day or slot without a
--    usable plan row never stops the game: the least used map board of the level is dealt instead (a warning in the log).
-- 3. When: ice_config 'daily_from' (yyyymmdd) is the first day. Before it, or while it is not set, the lobby says the
--    challenge is not open (and when it opens) and ice_start refuses every map. The pace limits of section 5 are
--    private too (ice_config, no defaults here): while one is missing ice_start raises 'not_ready'.
-- 4. Runs (ice_runs): one per member per map. ice_start stamps the start the first time the map is shown to the member
--    and hands out the board; leaving and coming back carries on with the same clock (several maps may be open at once,
--    nothing expires). ice_finish replays the pushes [[dir, t], …] on the map: every push must be a real one (moves Santa
--    or delivers), none after the last house, the last house delivered. The time is the server's, from the start stamp
--    to the finish; score = ms + 5000 × pushes over the target (lower wins). The member's FIRST finished run is their
--    record on that map for good; after it the board can be fetched again to play for fun, with no record.
-- 5. Fairness: a clear that does not look played by hand (ice_pace: too fast for its pushes, pushes too close together,
--    times beyond the server's clock) is kept with its flag, takes nothing and earns no icon. Steps whose times run
--    backwards, illegal pushes and logs that do not finish the board are refused and the run stays open.
-- 6. Maps by day: a counted, unflagged clear owns a map without a holder, or takes it from the holder with a lower score
--    (a tie keeps it); ice_events keeps claims and steals. Counted = started before the map's day closed (the next KST
--    midnight) and finished before that + 'grace_min' minutes: a map shown at 23:59 and finished at 00:02 still counts
--    for its day. A clear that is not counted (an old day's map) still records the member's own time and clear, never
--    an owner or a rank. Every past day stays open to play forever.
-- 7. Day ranking (ice_day_rows): points held among the day's maps (hard 1, space 3), then who reached them first (the
--    latest take time of their maps, earlier first). ice_settle (from every lobby and from icon_tick) closes each day
--    whose close + grace has passed: its top ten go to ice_day_awards and, for days up to 2026-12-31, 1st place gets
--    the badge sd-first (kept for good). sd-clear = any challenge map finished unflagged, given while today <= 2026-12-31.
-- 8. Shared lists, patched from the LIVE definitions (each patch stops the migration if its anchor is missing; anything
--    that already names the game is left alone): game CHECKs, profile_icons_icon_check / stone_choices_stone_check
--    (+ sd-*), badge_rank (+ sd-*), count_play, challenge_rows (board 'ice_delivery' = TODAY's day ranking),
--    my_game_ranks, rank_snapshot_ensure, icon_tick (ice_settle), delete_account_data, game_review_record (the review
--    card's record: clears and best score). Not refresh_game_crowns and not
--    rank_mission_tick: a board that empties every day would move the crown and that mission's average.
--
-- Not applied automatically: run by hand on supabase-db AFTER the frontend with the sd-* icons is deployed, then load
-- the private seed (ice_boards, ice_plan, ice_config). Running it twice changes nothing.
-- Days left (read only):
--   select count(*) from (select day from public.ice_plan where day >= public.kst_today() group by day having count(*) = 33) d;
--   or: select * from public.ice_pool_status();
-- Rollback: delete from public.ice_config where key = 'daily_from' closes the challenge at once (the lobby says it is not
-- open, ice_start refuses). To remove it all: drop the ice_* functions and tables, delete game_results /
-- game_plays_daily rows with game = 'ice_delivery', delete profile_icons / stone_choices rows with sd-*, then undo
-- section 8 (re-create the patched functions from their definitions before this file; the patches only add lines).

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.ice_config (
  key text primary key check (key in ('daily_from', 'grace_min', 'min_ms', 'min_push_ms', 'min_gap_ms', 'quick_n', 'slack_ms')),
  value text not null
);
alter table public.ice_config enable row level security;
revoke all on table public.ice_config from public, anon, authenticated;

create table if not exists public.ice_boards (
  id serial primary key,
  purpose text not null check (purpose in ('map', 'practice')),
  level text not null check (level in ('easy', 'normal', 'hard', 'space')),
  w smallint not null check (w between 3 and 16),
  h smallint not null check (h between 3 and 16),
  cells text not null,
  start smallint not null,
  target smallint not null check (target between 1 and 500),   -- fewest pushes
  ways int not null default 1 check (ways >= 1),                -- shortest push lists
  houses smallint not null check (houses between 1 and 30),
  thins smallint not null check (thins between 0 and 30),
  plain smallint,                                               -- fewest pushes with the thin ice made plain (null: not known)
  uses int not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (w, cells, start),
  check (cells ~ '^[.THX]+$' and char_length(cells) = w * h),
  check (start between 0 and w * h - 1 and substr(cells, start + 1, 1) in ('.', 'X')),
  check (houses = char_length(cells) - char_length(replace(cells, 'H', '')) and thins = char_length(cells) - char_length(replace(cells, 'X', ''))),
  check (purpose <> 'map' or level in ('hard', 'space'))
);
create index if not exists ice_boards_free on public.ice_boards (purpose, level, uses);
alter table public.ice_boards enable row level security;
revoke all on table public.ice_boards from public, anon, authenticated;

create table if not exists public.ice_plan (
  day date not null,                                            -- KST
  slot smallint not null check (slot between 1 and 33),         -- 1–30 hard, 31–33 space
  board_id int not null references public.ice_boards(id),
  primary key (day, slot)
);
create index if not exists ice_plan_board on public.ice_plan (board_id, day);
alter table public.ice_plan enable row level security;
revoke all on table public.ice_plan from public, anon, authenticated;

create table if not exists public.ice_maps (
  id serial primary key,                                        -- the map number shown
  day date not null,
  slot smallint not null check (slot between 1 and 33),
  board_id int not null references public.ice_boards(id),
  level text not null check (level in ('hard', 'space')),
  points smallint not null check (points in (1, 3)),
  w smallint not null,
  h smallint not null,
  cells text not null,
  start smallint not null,
  target smallint not null,
  holder uuid,
  holder_score int,
  holder_ms int,
  holder_pushes smallint,
  holder_run uuid,
  holder_at timestamptz,
  attempts int not null default 0,
  clears int not null default 0,
  takeovers int not null default 0,
  created_at timestamptz not null default now(),
  unique (day, slot),
  check (points = case level when 'space' then 3 else 1 end)
);
create index if not exists ice_maps_holder on public.ice_maps (holder, day) where holder is not null;
alter table public.ice_maps enable row level security;
revoke all on table public.ice_maps from public, anon, authenticated;

create table if not exists public.ice_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  map_id int not null references public.ice_maps(id),
  started_at timestamptz not null,                              -- the map was first shown to the member
  finished_at timestamptz,
  ms int,                                                       -- the server's time, start to finish
  pushes smallint,
  score int,
  steps jsonb,                                                  -- [[dir, t], …] as sent
  flag text,                                                    -- a clear that takes nothing: 'fast' | 'rate' | 'clock'
  pace jsonb,
  counted boolean not null default false,
  took boolean not null default false,
  outcome jsonb,
  unique (map_id, user_id)
);
create index if not exists ice_runs_user on public.ice_runs (user_id, started_at desc);
alter table public.ice_runs enable row level security;
revoke all on table public.ice_runs from public, anon, authenticated;

-- What happened to maps: 'claim' (first owner), 'steal' (rival = the owner who lost it).
create table if not exists public.ice_events (
  id bigserial primary key,
  map_id int not null references public.ice_maps(id),
  kind text not null check (kind in ('claim', 'steal')),
  user_id uuid,
  rival uuid,
  score int,
  at timestamptz not null default now()
);
create index if not exists ice_events_map on public.ice_events (map_id, at desc);
create index if not exists ice_events_user on public.ice_events (user_id) where user_id is not null;
create index if not exists ice_events_rival on public.ice_events (rival) where rival is not null;
alter table public.ice_events enable row level security;
revoke all on table public.ice_events from public, anon, authenticated;

-- Days closed by ice_settle, and their top ten.
create table if not exists public.ice_settled (
  day date primary key,
  players int not null default 0,
  settled_at timestamptz not null default now()
);
alter table public.ice_settled enable row level security;
revoke all on table public.ice_settled from public, anon, authenticated;

create table if not exists public.ice_day_awards (
  day date not null references public.ice_settled(day),
  rank smallint not null check (rank between 1 and 10),
  user_id uuid not null references auth.users(id) on delete cascade,
  points int not null,
  maps int not null,
  reached timestamptz,
  primary key (day, rank)
);
create index if not exists ice_day_awards_user on public.ice_day_awards (user_id, day desc);
alter table public.ice_day_awards enable row level security;
revoke all on table public.ice_day_awards from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
-- The server's clock (one place, so that a trial can move it).
create or replace function public.ice_now() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;

create or replace function public.ice_ms(p_at timestamptz) returns bigint language sql immutable as $$
  select (extract(epoch from p_at) * 1000)::bigint
$$;

-- A number from ice_config; 'not_ready' when it is missing.
create or replace function public.ice_cfg(p_key text) returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select c.value into v from public.ice_config c where c.key = p_key;
  if v is null or btrim(v) !~ '^[0-9]+(\.[0-9]+)?$' then raise exception 'not_ready'; end if;
  return btrim(v)::numeric;
end $$;

-- Every limit is set (daily_from is checked on its own).
create or replace function public.ice_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) = 6 from public.ice_config c
   where c.key in ('grace_min', 'min_ms', 'min_push_ms', 'min_gap_ms', 'quick_n', 'slack_ms') and btrim(c.value) ~ '^[0-9]+(\.[0-9]+)?$'
$$;

-- The first challenge day, null while 'daily_from' is not set (or not a date).
create or replace function public.ice_from() returns date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.ice_config c where c.key = 'daily_from';
  if v is null or v !~ '^[0-9]{8}$' then return null; end if;
  return to_date(v, 'YYYYMMDD');
exception when others then return null;
end $$;

-- When a day closes for its ranking (the next KST midnight), and the minutes a run started before it may still finish.
create or replace function public.ice_close(p_day date) returns timestamptz language sql stable as $$
  select (p_day + 1)::timestamp at time zone 'Asia/Seoul'
$$;
create or replace function public.ice_grace() returns interval
language sql stable security definer set search_path = public as $$
  select public.ice_cfg('grace_min') * interval '1 minute'
$$;

create or replace function public.ice_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

create or replace function public.ice_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- One push (the same as engine.ts slide). hix / tix: for every cell (1-based), its house / thin ice number, or -1.
-- done = houses delivered (bit k = the k-th 'H' in cell order), broken = thin ice broken (bit k = the k-th 'X').
create or replace function public.ice_slide(p_w integer, p_h integer, p_cells text, p_hix integer[], p_tix integer[],
  p_p integer, p_done integer, p_broken integer, p_dir integer,
  out p integer, out done integer, out broken integer, out moved boolean, out delivered integer)
language plpgsql immutable as $$
declare x int := p_p % p_w; y int := p_p / p_w; nx int; ny int; n int; c text; cur int; k int;
        dx int := (array[0, 1, 0, -1])[p_dir + 1]; dy int := (array[-1, 0, 1, 0])[p_dir + 1];
begin
  done := p_done; broken := p_broken; moved := false; delivered := -1;
  loop
    nx := x + dx; ny := y + dy;
    exit when nx < 0 or ny < 0 or nx >= p_w or ny >= p_h;            -- the edge
    n := ny * p_w + nx; c := substr(p_cells, n + 1, 1);
    exit when c = 'T';                                               -- a tree
    if c = 'H' then                                                  -- a house: delivers when it still waits
      k := p_hix[n + 1];
      if ((done >> k) & 1) = 0 then done := done | (1 << k); delivered := n; end if;
      exit;
    end if;
    exit when c = 'X' and ((broken >> p_tix[n + 1]) & 1) = 1;        -- water
    cur := y * p_w + x;
    if substr(p_cells, cur + 1, 1) = 'X' then broken := broken | (1 << p_tix[cur + 1]); end if;   -- leaving thin ice breaks it
    x := nx; y := ny; moved := true;
  end loop;
  p := y * p_w + x;
end $$;

-- Plays pushes from the start (the same as engine.ts replay): stops at the first push that is not a real one, or at a
-- push after the last house. { p, done, broken, pushes, solved, bad } (bad = index of the refused push, or -1).
create or replace function public.ice_replay(p_w integer, p_h integer, p_cells text, p_start integer, p_dirs integer[]) returns jsonb
language plpgsql immutable as $$
declare hix int[]; tix int[]; i int; nh int := 0; nt int := 0; full_ int; p int := p_start; done int := 0; broken int := 0; s record;
        n int := coalesce(array_length(p_dirs, 1), 0);
begin
  hix := array_fill(-1, array[p_w * p_h]); tix := array_fill(-1, array[p_w * p_h]);
  for i in 1 .. p_w * p_h loop
    case substr(p_cells, i, 1)
      when 'H' then hix[i] := nh; nh := nh + 1;
      when 'X' then tix[i] := nt; nt := nt + 1;
      else null;
    end case;
  end loop;
  full_ := (1 << nh) - 1;
  for i in 1 .. n loop
    if done = full_ then
      return jsonb_build_object('p', p, 'done', done, 'broken', broken, 'pushes', i - 1, 'solved', true, 'bad', i - 1);
    end if;
    if p_dirs[i] is null or p_dirs[i] not between 0 and 3 then
      return jsonb_build_object('p', p, 'done', done, 'broken', broken, 'pushes', i - 1, 'solved', false, 'bad', i - 1);
    end if;
    select * into s from public.ice_slide(p_w, p_h, p_cells, hix, tix, p, done, broken, p_dirs[i]);
    if not (s.moved or s.delivered >= 0) then
      return jsonb_build_object('p', p, 'done', done, 'broken', broken, 'pushes', i - 1, 'solved', false, 'bad', i - 1);
    end if;
    p := s.p; done := s.done; broken := s.broken;
  end loop;
  return jsonb_build_object('p', p, 'done', done, 'broken', broken, 'pushes', n, 'solved', done = full_, 'bad', -1);
end $$;

-- A clear that does not fit a person's hands: null when it does. p_times = each push's t (ms since the start).
--   'fast'  under min_ms, or under min_push_ms per push (the server's time)
--   'rate'  more than quick_n pushes closer than min_gap_ms to the one before
--   'clock' the last push later than the server's time + slack_ms
create or replace function public.ice_pace(p_ms integer, p_times integer[]) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare n int := coalesce(array_length(p_times, 1), 0); quick int := 0; i int; gap numeric := public.ice_cfg('min_gap_ms');
begin
  for i in 2 .. n loop
    if p_times[i] - p_times[i - 1] < gap then quick := quick + 1; end if;
  end loop;
  return case when p_ms < public.ice_cfg('min_ms') or p_ms < n * public.ice_cfg('min_push_ms') then 'fast'
              when quick > public.ice_cfg('quick_n') then 'rate'
              when n > 0 and p_times[n] > p_ms + public.ice_cfg('slack_ms') then 'clock' end;
end $$;

-- A day's ranking: points held among that day's maps, then who reached them first (members shown in the hall).
create or replace function public.ice_day_rows(p_day date)
returns table(user_id uuid, points integer, maps integer, space integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with o as (
    select m.holder as user_id, sum(m.points)::int as points, count(*)::int as maps,
           (count(*) filter (where m.level = 'space'))::int as space, max(m.holder_at) as reached
      from public.ice_maps m where m.day = p_day and m.holder is not null group by m.holder
  )
  select o.user_id, o.points, o.maps, o.space, o.reached, (row_number() over (order by o.points desc, o.reached, o.user_id))::int
    from o join public.profiles p on p.id = o.user_id where p.show_in_hall
$$;

-- What a member (uid, or null) may see of a map: never its board.
create or replace function public.ice_map_view(m public.ice_maps, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', m.id, 'day', m.day, 'slot', m.slot, 'level', m.level, 'points', m.points, 'target', m.target, 'w', m.w, 'h', m.h,
    'holder', case when m.holder is not null then public.ice_nick(m.holder) end,
    'stone', case when m.holder is not null then public.effective_stone(m.holder) end,
    'holderScore', m.holder_score, 'holderMs', m.holder_ms, 'holderPushes', m.holder_pushes, 'holderAt', m.holder_at,
    'attempts', m.attempts, 'clears', m.clears, 'takeovers', m.takeovers,
    'mine', coalesce(uid is not null and m.holder = uid, false),
    'my', (select jsonb_build_object('state', case when r.finished_at is null then 'open' else 'done' end, 'startedAt', public.ice_ms(r.started_at),
                                     'ms', r.ms, 'pushes', r.pushes, 'score', r.score, 'flag', r.flag, 'counted', r.counted, 'took', r.took)
             from public.ice_runs r where uid is not null and r.map_id = m.id and r.user_id = uid))
$$;

-- What the member sees of their own run: the board, the clock.
create or replace function public.ice_run_view(r public.ice_runs, m public.ice_maps) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'map', public.ice_map_view(m, r.user_id),
    'board', jsonb_build_object('w', m.w, 'h', m.h, 'cells', m.cells, 'start', m.start), 'target', m.target,
    'startedAt', public.ice_ms(r.started_at), 'now', public.ice_ms(public.ice_now()),
    'over', r.finished_at is not null, 'outcome', r.outcome)
$$;

-- A map board of a level for a day whose plan has no usable row: the least used one not on that day yet, boards planned
-- for a later day last. Null when the level has no board at all.
create or replace function public.ice_deal(p_level text, p_day date) returns public.ice_boards
language sql stable security definer set search_path = public as $$
  select b.* from public.ice_boards b
   where b.purpose = 'map' and b.level = p_level
     and not exists (select 1 from public.ice_maps x where x.day = p_day and x.board_id = b.id)
   order by exists (select 1 from public.ice_plan pl where pl.board_id = b.id and pl.day > p_day), b.uses, b.used_at nulls first, random()
   limit 1
$$;

-- Makes a day's 33 maps from its plan (once; later calls find them made). Never raises for a missing plan.
create or replace function public.ice_ensure_day(p_day date) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s int; b public.ice_boards; lv text; planned int; missing int := 0; wrong int := 0; empty int := 0;
begin
  if p_day is null or (select count(*) from public.ice_maps where day = p_day) >= 33 then return; end if;
  perform pg_advisory_xact_lock(hashtext('ice:day:' || p_day));
  for s in 1 .. 33 loop
    continue when exists (select 1 from public.ice_maps where day = p_day and slot = s);
    lv := case when s <= 30 then 'hard' else 'space' end;
    b := null; planned := null;
    select pl.board_id into planned from public.ice_plan pl where pl.day = p_day and pl.slot = s;
    if planned is not null then
      select x.* into b from public.ice_boards x where x.id = planned;
      if b.id is null or b.purpose <> 'map' or b.level <> lv or exists (select 1 from public.ice_maps y where y.day = p_day and y.board_id = b.id) then
        b := null; wrong := wrong + 1;
      end if;
    else
      missing := missing + 1;
    end if;
    if b.id is null then b := public.ice_deal(lv, p_day); end if;
    if b.id is null then empty := empty + 1; continue; end if;
    insert into public.ice_maps (day, slot, board_id, level, points, w, h, cells, start, target)
    values (p_day, s, b.id, lv, case lv when 'space' then 3 else 1 end, b.w, b.h, b.cells, b.start, b.target);
    update public.ice_boards set uses = uses + 1, used_at = coalesce(used_at, public.ice_now()) where id = b.id;
  end loop;
  if missing + wrong + empty > 0 then
    raise warning 'ice: day % had % slots without a plan, % with an unusable plan row, % left empty (no board)', p_day, missing, wrong, empty;
  end if;
end $$;

-- Closes every day whose close + grace has passed and that is not closed yet, oldest first: its top ten, and the badge
-- sd-first for 1st place of days up to 2026-12-31. Safe to call at any time and by several at once. A day only closes
-- after every counted finish of it has committed (ice_finish holds the same lock, shared).
create or replace function public.ice_settle() returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare now_ timestamptz; last_day date; since date; d date; champ uuid;
begin
  if not public.ice_ready() then return; end if;
  now_ := public.ice_now();
  last_day := ((now_ - public.ice_grace()) at time zone 'Asia/Seoul')::date - 1;
  since := coalesce((select max(s.day) from public.ice_settled s), '-infinity'::date);
  if not exists (select 1 from public.ice_maps m where m.day > since and m.day <= last_day) then return; end if;
  perform pg_advisory_xact_lock(hashtext('ice:settle'));
  now_ := public.ice_now();
  for d in select distinct m.day from public.ice_maps m
            where m.day <= last_day and not exists (select 1 from public.ice_settled s where s.day = m.day) order by 1 loop
    insert into public.ice_settled (day, players, settled_at) values (d, (select count(*)::int from public.ice_day_rows(d)), now_)
    on conflict (day) do nothing;
    if not found then continue; end if;
    insert into public.ice_day_awards (day, rank, user_id, points, maps, reached)
    select d, r.rnk, r.user_id, r.points, r.maps, r.reached from public.ice_day_rows(d) r where r.rnk <= 10
    on conflict do nothing;
    if d <= date '2026-12-31' then
      champ := (select a.user_id from public.ice_day_awards a where a.day = d and a.rank = 1);
      if champ is not null then
        begin perform public.grant_badge(champ, 'sd-first'); exception when others then raise warning 'ice sd-first: %', sqlerrm; end;
      end if;
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
-- The lobby of a day (today by default): its 33 maps, the day's ranking, my standing, yesterday's winner.
create or replace function public.ice_lobby(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); today date; f date; d date; avail boolean; v jsonb;
begin
  begin perform public.ice_settle(); exception when others then raise warning 'ice_settle: %', sqlerrm; end;
  today := public.kst_today(); f := public.ice_from(); d := coalesce(p_day, today);
  avail := f is not null and d between f and today;
  if avail then
    begin perform public.ice_ensure_day(d); exception when others then raise warning 'ice_ensure_day: %', sqlerrm; end;
  end if;
  select jsonb_build_object(
    'day', d, 'today', today,
    'open', f is not null and today >= f and public.ice_ready(),
    'opensOn', f, 'closed', d < today,
    'closesAt', public.ice_ms(public.ice_close(d)), 'now', public.ice_ms(public.ice_now()),
    'graceMin', (select case when btrim(c.value) ~ '^[0-9]+$' then btrim(c.value)::int end from public.ice_config c where c.key = 'grace_min'),
    'maps', case when avail then (select coalesce(jsonb_agg(public.ice_map_view(m, uid) order by m.slot), '[]'::jsonb) from public.ice_maps m where m.day = d)
                 else '[]'::jsonb end,
    'me', case when uid is not null then (
            select jsonb_build_object('rank', (select r.rnk from public.ice_day_rows(d) r where r.user_id = uid),
                                      'points', coalesce(sum(m.points), 0)::int, 'maps', count(*)::int, 'space', (count(*) filter (where m.level = 'space'))::int)
              from public.ice_maps m where m.day = d and m.holder = uid) end,
    'players', (select count(*)::int from public.ice_day_rows(d)),
    'ranking', (select coalesce(jsonb_agg(jsonb_build_object('rank', r.rnk, 'nickname', public.ice_nick(r.user_id), 'stone', public.effective_stone(r.user_id),
                                                             'points', r.points, 'maps', r.maps, 'space', r.space, 'me', coalesce(r.user_id = uid, false)) order by r.rnk), '[]'::jsonb)
                  from public.ice_day_rows(d) r where r.rnk <= 20),
    'winner', (select jsonb_build_object('day', a.day, 'nickname', public.ice_nick(a.user_id), 'stone', public.effective_stone(a.user_id), 'points', a.points)
                 from public.ice_day_awards a where a.day = d - 1 and a.rank = 1),
    'cleared', (select count(*)::int from public.ice_maps m where m.day = d and m.holder is not null))
  into v;
  return v;
end $$;

-- The challenge days so far, newest first: maps, held (with a holder), mine (held by me), done (finished by me).
create or replace function public.ice_days(p_limit integer default 60) returns jsonb
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  lim as (select public.ice_from() as f, public.kst_today() as t),
  days as (
    select g::date as day from lim, generate_series(lim.t::timestamp, lim.f::timestamp, interval '-1 day') g
     where lim.f is not null and lim.f <= lim.t
     order by 1 desc limit least(greatest(coalesce(p_limit, 60), 1), 400)
  )
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'maps', x.maps, 'held', x.held, 'mine', x.mine, 'done', x.done) order by d.day desc), '[]'::jsonb)
    from days d cross join me cross join lateral (
      select count(*)::int as maps, (count(*) filter (where m.holder is not null))::int as held,
             (count(*) filter (where me.uid is not null and m.holder = me.uid))::int as mine,
             (count(*) filter (where me.uid is not null and exists (select 1 from public.ice_runs r where r.map_id = m.id and r.user_id = me.uid and r.finished_at is not null)))::int as done
        from public.ice_maps m where m.day = d.day) x
$$;

-- A map to play: the first call stamps the start; an open run comes back with its clock running; a finished one comes
-- back with over = true and the board (to play for fun, no record).
create or replace function public.ice_start(p_map integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.ice_member(); m public.ice_maps; r public.ice_runs; f date;
begin
  if not public.rate_ok(public.rate_ip_key('ice'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.ice_ready() then raise exception 'not_ready'; end if;
  f := public.ice_from();
  select * into m from public.ice_maps where id = p_map;
  if not found or f is null or m.day < f or m.day > public.kst_today() then raise exception 'not_found'; end if;
  select * into r from public.ice_runs where map_id = m.id and user_id = uid;
  if not found then
    insert into public.ice_runs (user_id, map_id, started_at) values (uid, m.id, public.ice_now())
    on conflict (map_id, user_id) do nothing returning * into r;
    if r.id is null then
      select * into r from public.ice_runs where map_id = m.id and user_id = uid;
    else
      update public.ice_maps set attempts = attempts + 1 where id = m.id returning * into m;
    end if;
  end if;
  return public.ice_run_view(r, m);
end $$;

-- The finish: p_steps = [[dir, t], …], t = ms since startedAt. Replays it on the run's map, keeps the member's first
-- clear for good, settles the map (claim or steal) when the clear counts, gives the icons it earned.
create or replace function public.ice_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.ice_runs; m public.ice_maps; now_ timestamptz; st jsonb; t int; last_t int := 0;
        dirs int[] := '{}'; times int[] := '{}'; rep jsonb; v_ms int; v_pushes int; v_score int; v_flag text; v_counted boolean;
        won boolean := false; stolen boolean := false; rival uuid; prev_score int; badges text[] := '{}';
        before_rank int; place int; my_points int; total int; v_out jsonb;
begin
  -- a day is settled only after every finish that may count for it (ice_settle takes this lock alone)
  perform pg_advisory_xact_lock_shared(hashtext('ice:settle'));
  select * into r from public.ice_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return r.outcome; end if;   -- sent twice: the same answer
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) not between 1 and 2000 then
    return jsonb_build_object('ok', false, 'why', 'steps');
  end if;
  for st in select e.value from jsonb_array_elements(p_steps) e loop
    if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 2 or jsonb_typeof(st -> 0) <> 'number' or jsonb_typeof(st -> 1) <> 'number'
       or (st ->> 0) !~ '^[0-3]$' or (st ->> 1) !~ '^[0-9]{1,9}$' then
      return jsonb_build_object('ok', false, 'why', 'shape');
    end if;
    t := (st ->> 1)::int;
    if t < last_t then return jsonb_build_object('ok', false, 'why', 'time'); end if;
    last_t := t; dirs := dirs || (st ->> 0)::int; times := times || t;
  end loop;
  select * into m from public.ice_maps where id = r.map_id for update;
  rep := public.ice_replay(m.w, m.h, m.cells, m.start, dirs);
  if (rep ->> 'bad')::int >= 0 then return jsonb_build_object('ok', false, 'why', 'bad'); end if;          -- a push that is not one, or after the end
  if not (rep ->> 'solved')::boolean then return jsonb_build_object('ok', false, 'why', 'unsolved'); end if;  -- the run stays open
  now_ := public.ice_now();
  v_ms := least(2000000000, greatest(0, extract(epoch from now_ - r.started_at) * 1000))::int;
  v_pushes := (rep ->> 'pushes')::int;
  v_score := least(2000000000::bigint, v_ms::bigint + 5000 * greatest(0, v_pushes - m.target))::int;
  v_flag := public.ice_pace(v_ms, times);
  v_counted := r.started_at < public.ice_close(m.day) and now_ < public.ice_close(m.day) + public.ice_grace();
  select x.rnk into before_rank from public.ice_day_rows(m.day) x where x.user_id = uid;
  prev_score := m.holder_score;
  if v_flag is null and v_counted then
    if m.holder is null then
      won := true;
    elsif m.holder <> uid and v_score < m.holder_score then
      won := true; stolen := true; rival := m.holder;
    end if;
    if won then
      update public.ice_maps set holder = uid, holder_score = v_score, holder_ms = v_ms, holder_pushes = v_pushes, holder_run = r.id, holder_at = now_,
             takeovers = takeovers + case when stolen then 1 else 0 end
       where id = m.id;
      insert into public.ice_events (map_id, kind, user_id, rival, score, at) values (m.id, case when stolen then 'steal' else 'claim' end, uid, rival, v_score, now_);
    end if;
  end if;
  if v_flag is null then
    update public.ice_maps set clears = clears + 1 where id = m.id;
    begin
      if public.kst_today() <= date '2026-12-31' and public.grant_badge(uid, 'sd-clear') then badges := badges || 'sd-clear'::text; end if;
    exception when others then null;   -- an icon never stops the clear
    end;
  end if;
  update public.ice_runs set finished_at = now_, ms = v_ms, pushes = v_pushes, score = v_score, steps = p_steps, flag = v_flag,
         pace = jsonb_build_object('last', last_t), counted = v_counted, took = won
   where id = r.id;
  select * into m from public.ice_maps where id = m.id;
  select x.rnk into place from public.ice_day_rows(m.day) x where x.user_id = uid;
  select coalesce(sum(x.points), 0)::int into my_points from public.ice_maps x where x.day = m.day and x.holder = uid;
  select count(*)::int into total from public.ice_day_rows(m.day);
  v_out := jsonb_build_object('ok', true, 'ms', v_ms, 'pushes', v_pushes, 'target', m.target, 'score', v_score, 'counted', v_counted,
    'won', won, 'stolen', stolen, 'rival', case when rival is not null then public.ice_nick(rival) end, 'prevScore', prev_score,
    'flag', v_flag, 'points', m.points, 'badges', to_jsonb(badges), 'rank', place, 'prevRank', before_rank, 'myPoints', my_points,
    'players', total, 'day', m.day, 'map', public.ice_map_view(m, uid));
  update public.ice_runs set outcome = v_out where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'ice_delivery', 'solo', 'win',
          jsonb_build_object('mode', 'map', 'map', m.id, 'day', m.day, 'level', m.level, 'durationMs', v_ms, 'pushes', v_pushes, 'target', m.target,
                             'score', v_score, 'counted', v_counted, 'took', won, 'flag', v_flag))
  on conflict (id) do nothing;
  return v_out;
end $$;

-- 연습: a random practice board of a level. Nothing recorded.
create or replace function public.ice_practice(p_level text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.ice_boards;
begin
  if p_level is null or p_level not in ('easy', 'normal', 'hard', 'space') then raise exception 'level'; end if;
  if not public.rate_ok(public.rate_ip_key('ice_practice'), 600, interval '1 hour') then raise exception 'rate'; end if;
  select * into b from public.ice_boards where purpose = 'practice' and level = p_level
   offset floor(random() * (select count(*) from public.ice_boards where purpose = 'practice' and level = p_level)) limit 1;
  if b.id is null then raise exception 'pool_empty'; end if;
  return jsonb_build_object('id', b.id, 'level', b.level, 'w', b.w, 'h', b.h, 'cells', b.cells, 'start', b.start, 'target', b.target);
end $$;

-- One map with its story (claims and steals), newest first. Null for a map of a day not open yet.
create or replace function public.ice_map(p_map integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('map', public.ice_map_view(m, auth.uid()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'at', e.at, 'score', e.score,
                                                            'who', case when e.user_id is not null then public.ice_nick(e.user_id) end,
                                                            'rival', case when e.rival is not null then public.ice_nick(e.rival) end) order by e.at desc, e.id desc), '[]'::jsonb)
                 from (select * from public.ice_events e where e.map_id = m.id order by e.at desc, e.id desc limit 30) e))
    from public.ice_maps m
   where m.id = p_map and m.day <= public.kst_today() and m.day >= coalesce(public.ice_from(), 'infinity'::date)
$$;

-- For the operator (psql only): what the pool has left. planned = boards of the level planned for today or later;
-- days_left = days from today on with all 33 plan rows.
create or replace function public.ice_pool_status()
returns table(purpose text, level text, unused integer, used integer, planned integer, days_left integer)
language sql stable security definer set search_path = public as $$
  with pd as (select count(*)::int as n from (select pl.day from public.ice_plan pl where pl.day >= public.kst_today() group by pl.day having count(*) = 33) x)
  select b.purpose, b.level, (count(*) filter (where b.used_at is null))::int, (count(*) filter (where b.used_at is not null))::int,
         (count(*) filter (where exists (select 1 from public.ice_plan pl where pl.board_id = b.id and pl.day >= public.kst_today())))::int,
         case when b.purpose = 'map' then (select pd.n from pd) end
    from public.ice_boards b group by b.purpose, b.level
   order by b.purpose, array_position(array['easy', 'normal', 'hard', 'space'], b.level)
$$;

-- Access: helpers (and the pool status) for nobody, RPCs as below.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ice\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.ice_lobby(date), public.ice_days(integer), public.ice_practice(text), public.ice_map(integer) to anon, authenticated;
grant execute on function public.ice_start(integer), public.ice_finish(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'sd-(clear|first)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'ice_delivery: % has no %', t, c; end if;
    if position('''ice_delivery''' in def) > 0 then continue; end if;
    if position('''parking''::text' in def) = 0 then raise exception 'ice_delivery: % does not list parking', c; end if;
    def := replace(def, '''parking''::text', '''parking''::text, ''ice_delivery''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'ice_delivery: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('sd-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'ice_delivery: unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''sd-first'' then 97' || chr(10) ||
      '    when p_icon = ''sd-clear'' then 67' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

-- Patches a function in place; a function that already holds p_mark was patched before.
create or replace function pg_temp.sd_patch(p_sig text, p_mark text, p_from text, p_to text) returns void language plpgsql as $$
declare def text := pg_get_functiondef(p_sig::regprocedure);
begin
  if position(p_mark in def) > 0 then return; end if;
  if position(p_from in def) = 0 then raise exception 'ice_delivery: % has changed (% not found)', p_sig, p_from; end if;
  execute replace(def, p_from, p_to);
end $$;
select pg_temp.sd_patch('public.count_play(text, text)', 'ice_delivery', '''parking'', ', '''parking'', ''ice_delivery'', ');
-- 산타의 빙판 배달 board: TODAY's day ranking; score = points held, sub (ascending) = when they reached them.
select pg_temp.sd_patch('public.challenge_rows(text)', 'ice_day_rows', E'from public.parking_owner_rows() k where p_board = ''parking''',
  E'from public.parking_owner_rows() k where p_board = ''parking''\n  union all\n  select i.user_id, i.points, extract(epoch from i.reached)::int, i.rnk from public.ice_day_rows(public.kst_today()) i where p_board = ''ice_delivery''');
select pg_temp.sd_patch('public.my_game_ranks()', 'ice_delivery', '(''parking'', ''parking'')', '(''parking'', ''parking''), (''ice_delivery'', ''ice_delivery'')');
select pg_temp.sd_patch('public.rank_snapshot_ensure()', 'ice_delivery', '''parking'', ', '''parking'', ''ice_delivery'', ');
select pg_temp.sd_patch('public.icon_tick()', 'ice_settle', '  perform public.refresh_open_tops();',
  E'  perform public.refresh_open_tops();\n  begin perform public.ice_settle(); exception when others then raise warning ''ice_settle: %'', sqlerrm; end;');
select pg_temp.sd_patch('public.delete_account_data(uuid)', 'ice_runs', '  delete from public.snug_runs where user_id = p_user;',
  E'  delete from public.snug_runs where user_id = p_user;\n'
  '  update public.ice_maps set holder = null, holder_score = null, holder_ms = null, holder_pushes = null, holder_run = null, holder_at = null where holder = p_user;\n'
  '  update public.ice_events set user_id = null where user_id = p_user;\n'
  '  update public.ice_events set rival = null where rival = p_user;\n'
  '  delete from public.ice_day_awards where user_id = p_user;\n'
  '  delete from public.ice_runs where user_id = p_user;');

-- 리뷰 카드의 기록: clears, best score (ms incl. penalties) of an unflagged clear.
select pg_temp.sd_patch('public.game_review_record(uuid, text)', 'ice_runs', E'  elsif p_game = ''puzzle_snug'' then',
  E'  elsif p_game = ''ice_delivery'' then\n    v_kind := ''clears''; v_type := ''ms'';\n    select min(r.score) into v from public.ice_runs r\n     where r.user_id = p_user and r.finished_at is not null and r.flag is null;\n\n  elsif p_game = ''puzzle_snug'' then');

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare k int; sigs constant text[] := array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_snapshot_ensure()', 'public.icon_tick()', 'public.delete_account_data(uuid)', 'public.game_review_record(uuid, text)'];
        marks constant text[] := array['ice_delivery', 'ice_day_rows', 'ice_delivery', 'ice_delivery', 'ice_settle', 'ice_runs', 'ice_runs']; c text; rep jsonb;
begin
  for k in 1 .. array_length(sigs, 1) loop
    if position(marks[k] in pg_get_functiondef(sigs[k]::regprocedure)) = 0 then raise exception 'ice_delivery: % not patched', sigs[k]; end if;
  end loop;
  foreach c in array array['game_results_game_check', 'game_plays_daily_game_check'] loop
    if position('''ice_delivery''' in pg_get_constraintdef((select oid from pg_constraint where conname = c))) = 0 then raise exception 'ice_delivery: % not patched', c; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if not 'sd-clear' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'sd-first' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or 'sd-x' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') then
      raise exception 'ice_delivery: % does not take the sd icons', c;
    end if;
  end loop;
  if public.badge_rank('sd-first') <> 97 or public.badge_rank('sd-clear') <> 67 or public.badge_rank('sd-x') is not null then raise exception 'ice_delivery: badge_rank'; end if;
  -- a 3×2 board, Santa on the thin ice at the bottom left:
  --   . . H
  --   X . .
  -- up (the thin ice breaks behind him), right (stops before the house and delivers): done in 2.
  rep := public.ice_replay(3, 2, '..HX..', 3, array[0, 1]);
  if rep <> '{"p": 1, "bad": -1, "done": 1, "broken": 1, "pushes": 2, "solved": true}'::jsonb then raise exception 'ice_delivery: replay %', rep; end if;
  -- down from the top left: the broken ice is water, he cannot move: not a push
  if (public.ice_replay(3, 2, '..HX..', 3, array[0, 2]) ->> 'bad')::int <> 1 then raise exception 'ice_delivery: water'; end if;
  -- a push after the last house is refused; right first slides to the house and delivers it
  if (public.ice_replay(3, 2, '..HX..', 3, array[0, 1, 3]) ->> 'bad')::int <> 2 then raise exception 'ice_delivery: after the end'; end if;
  if public.ice_close('2026-12-25') <> timestamptz '2026-12-26 00:00+09' then raise exception 'ice_delivery: close'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
