-- Paint it (paint_it, page /paint-it): a little painter slides across a dark board and paints every cell they cross. It takes the
-- place of 산타의 빙판 배달 (ice_delivery), whose tables, records, icons and functions all stay as they are.
-- The rules are src/lib/paint/engine.ts; paint_slide / paint_replay below are the same rules in SQL (the trial checks
-- that both agree on hundreds of random boards).
--
-- 1. Pool (paint_boards): made and proved off-line by scripts/paint-it (target = the fewest pushes, by exhaustive search)
--    and loaded by hand from a private file; the rows stay out of the repository. cells = w×h characters row by row:
--    '#' wall, '.' a cell to paint; 은하 (level galaxy) boards: 'a' 'b' 'c' a cell that wants that colour, 'A' 'B' 'C' a
--    colour star. start = the painter's cell. Practice boards are made in the browser, never here.
-- 2. Plan (paint_plan): which board each day's 33 maps get (slots 1–30 hard, 31–33 galaxy). paint_ensure_day(d) makes the
--    day's maps (paint_maps; id = the map number shown) from it, once. A day or slot without a usable plan row never
--    stops the game: the least used board of the level is dealt instead (a warning in the log).
-- 3. When: paint_config 'daily_from' (yyyymmdd) is the first day. Before it, or while it is not set, the lobby says the
--    challenge is not open (and when it opens) and paint_start refuses every map. The pace limits of section 5 are
--    private too (paint_config, no defaults here): while one is missing paint_start raises 'not_ready'.
-- 4. Runs (paint_runs): one per member per map. paint_start stamps the start the first time the map is shown to the
--    member and hands out the board; leaving and coming back carries on with the same clock. paint_finish replays the
--    pushes [[dir, t], …] on the map: every push must move the painter, none after the picture is done, the last one
--    finishes it. The time is the server's; score = ms + 5000 × pushes over the target (lower wins). The member's FIRST
--    finished run is their record on that map for good; after it the board can be played again for fun.
-- 5. Fairness: a clear that does not look played by hand (paint_pace) is kept with its flag, takes nothing and earns no
--    icon. Steps whose times run backwards, pushes that do not move and logs that do not finish are refused and the run
--    stays open.
-- 6. Maps by day: a counted, unflagged clear owns a map without a holder, or takes it from the holder with a lower score
--    (a tie keeps it); paint_events keeps claims and steals. Counted = started before the map's day closed (the next KST
--    midnight) and finished before that + 'grace_min' minutes. A later clear still records the member's own time.
-- 7. Rankings: paint_day_rows(day) = points held among the day's maps (hard 1, galaxy 3), then who reached them first;
--    paint_settle closes each day and gives its 1st place pa-first. paint_owner_rows() = every day together, the board
--    the 랭킹 and 기록실 pages show. pa-clear = any challenge map finished unflagged.
-- 8. Shared lists and functions, patched from the LIVE definitions (each patch stops the migration if its anchor is
--    missing; anything that already names the game is left alone).
--
-- Not applied automatically: run by hand on supabase-db, then load the private seed (paint_boards, paint_plan, paint_config).
-- Running it twice changes nothing. Days left (read only): select * from public.paint_pool_status();
-- Rollback: delete from public.paint_config where key = 'daily_from' closes the challenge at once. To remove it all: drop
-- the paint_* functions and tables, delete game_results / game_plays_daily / puzzle_pieces rows with game = 'paint_it' and
-- profile_icons / stone_choices rows with pa-*, then undo section 4 (the patches only add lines).

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.paint_config (
  key text primary key check (key in ('daily_from', 'grace_min', 'min_ms', 'min_push_ms', 'min_gap_ms', 'quick_n', 'slack_ms')),
  value text not null
);
alter table public.paint_config enable row level security;
revoke all on table public.paint_config from public, anon, authenticated;

create table if not exists public.paint_boards (
  id serial primary key,
  level text not null check (level in ('hard', 'galaxy')),
  w smallint not null check (w between 3 and 16),
  h smallint not null check (h between 3 and 16),
  cells text not null,
  start smallint not null,
  target smallint not null check (target between 1 and 500),   -- fewest pushes, proved
  floors smallint not null check (floors between 2 and 200),    -- cells to paint
  traps smallint not null default 0,                            -- steps of the answer where a wrong push loses the board
  uses int not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (w, cells, start),
  check (char_length(cells) = w * h),
  check (case level when 'galaxy' then cells ~ '^[#abcABC]+$' and cells ~ '[ABC]' else cells ~ '^[#.]+$' end),
  check (start between 0 and w * h - 1 and substr(cells, start + 1, 1) ~ (case level when 'galaxy' then '[ABC]' else '[.]' end)),
  check (floors = char_length(replace(cells, '#', '')))
);
create index if not exists paint_boards_free on public.paint_boards (level, uses);
alter table public.paint_boards enable row level security;
revoke all on table public.paint_boards from public, anon, authenticated;

create table if not exists public.paint_plan (
  day date not null,                                            -- KST
  slot smallint not null check (slot between 1 and 33),         -- 1–30 hard, 31–33 galaxy
  board_id int not null references public.paint_boards(id),
  primary key (day, slot)
);
create index if not exists paint_plan_board on public.paint_plan (board_id, day);
alter table public.paint_plan enable row level security;
revoke all on table public.paint_plan from public, anon, authenticated;

create table if not exists public.paint_maps (
  id serial primary key,                                        -- the map number shown
  day date not null,
  slot smallint not null check (slot between 1 and 33),
  board_id int not null references public.paint_boards(id),
  level text not null check (level in ('hard', 'galaxy')),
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
  check (points = case level when 'galaxy' then 3 else 1 end)
);
create index if not exists paint_maps_holder on public.paint_maps (holder, day) where holder is not null;
alter table public.paint_maps enable row level security;
revoke all on table public.paint_maps from public, anon, authenticated;

create table if not exists public.paint_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  map_id int not null references public.paint_maps(id),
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
create index if not exists paint_runs_user on public.paint_runs (user_id, started_at desc);
alter table public.paint_runs enable row level security;
revoke all on table public.paint_runs from public, anon, authenticated;

-- What happened to maps: 'claim' (first owner), 'steal' (rival = the owner who lost it).
create table if not exists public.paint_events (
  id bigserial primary key,
  map_id int not null references public.paint_maps(id),
  kind text not null check (kind in ('claim', 'steal')),
  user_id uuid,
  rival uuid,
  score int,
  at timestamptz not null default now()
);
create index if not exists paint_events_map on public.paint_events (map_id, at desc);
create index if not exists paint_events_user on public.paint_events (user_id) where user_id is not null;
create index if not exists paint_events_rival on public.paint_events (rival) where rival is not null;
alter table public.paint_events enable row level security;
revoke all on table public.paint_events from public, anon, authenticated;

-- Days closed by paint_settle, and their top ten.
create table if not exists public.paint_settled (
  day date primary key,
  players int not null default 0,
  settled_at timestamptz not null default now()
);
alter table public.paint_settled enable row level security;
revoke all on table public.paint_settled from public, anon, authenticated;

create table if not exists public.paint_day_awards (
  day date not null references public.paint_settled(day),
  rank smallint not null check (rank between 1 and 10),
  user_id uuid not null references auth.users(id) on delete cascade,
  points int not null,
  maps int not null,
  reached timestamptz,
  primary key (day, rank)
);
create index if not exists paint_day_awards_user on public.paint_day_awards (user_id, day desc);
alter table public.paint_day_awards enable row level security;
revoke all on table public.paint_day_awards from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
-- The server's clock (one place, so that a trial can move it).
create or replace function public.paint_now() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;

create or replace function public.paint_ms(p_at timestamptz) returns bigint language sql immutable as $$
  select (extract(epoch from p_at) * 1000)::bigint
$$;

-- A number from paint_config; 'not_ready' when it is missing.
create or replace function public.paint_cfg(p_key text) returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select c.value into v from public.paint_config c where c.key = p_key;
  if v is null or btrim(v) !~ '^[0-9]+(\.[0-9]+)?$' then raise exception 'not_ready'; end if;
  return btrim(v)::numeric;
end $$;

-- Every limit is set (daily_from is checked on its own).
create or replace function public.paint_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) = 6 from public.paint_config c
   where c.key in ('grace_min', 'min_ms', 'min_push_ms', 'min_gap_ms', 'quick_n', 'slack_ms') and btrim(c.value) ~ '^[0-9]+(\.[0-9]+)?$'
$$;

-- The first challenge day, null while 'daily_from' is not set (or not a date).
create or replace function public.paint_from() returns date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.paint_config c where c.key = 'daily_from';
  if v is null or v !~ '^[0-9]{8}$' then return null; end if;
  return to_date(v, 'YYYYMMDD');
exception when others then return null;
end $$;

-- When a day closes for its ranking (the next KST midnight), and the minutes a run started before it may still finish.
create or replace function public.paint_close(p_day date) returns timestamptz language sql stable as $$
  select (p_day + 1)::timestamp at time zone 'Asia/Seoul'
$$;
create or replace function public.paint_grace() returns interval
language sql stable security definer set search_path = public as $$
  select public.paint_cfg('grace_min') * interval '1 minute'
$$;

create or replace function public.paint_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

create or replace function public.paint_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- One push (the same as engine.ts slide). brush = 0 a, 1 b, 2 c; paint = one character per cell: '#' wall, '.' bare, 'a'-'c'.
create or replace function public.paint_slide(p_w integer, p_h integer, p_cells text, p_p integer, p_brush integer, p_paint text, p_dir integer,
  out p integer, out brush integer, out paint text, out moved boolean)
language plpgsql immutable as $$
declare x int := p_p % p_w; y int := p_p / p_w; nx int; ny int; n int; c text; star int;
        dx int := (array[0, 1, 0, -1])[p_dir + 1]; dy int := (array[-1, 0, 1, 0])[p_dir + 1];
begin
  brush := p_brush; paint := p_paint; moved := false;
  loop
    nx := x + dx; ny := y + dy;
    exit when nx < 0 or ny < 0 or nx >= p_w or ny >= p_h;            -- the edge
    n := ny * p_w + nx; c := substr(p_cells, n + 1, 1);
    exit when c = '#';                                               -- a wall
    star := strpos('ABC', c);
    if star > 0 then brush := star - 1; end if;                      -- a colour star: the brush from this cell on
    paint := overlay(paint placing substr('abc', brush + 1, 1) from n + 1 for 1);
    x := nx; y := ny; moved := true;
  end loop;
  p := y * p_w + x;
end $$;

-- Plays pushes from the start (the same as engine.ts replay): stops at the first push that does not move, or at a push
-- after the picture is done. { p, brush, paint, pushes, solved, bad } (bad = index of the refused push, or -1).
create or replace function public.paint_replay(p_w integer, p_h integer, p_cells text, p_start integer, p_dirs integer[]) returns jsonb
language plpgsql immutable as $$
declare want text := lower(replace(p_cells, '.', 'a')); i int; p int := p_start; s record; n int := coalesce(array_length(p_dirs, 1), 0);
        brush int := greatest(0, strpos('ABC', substr(p_cells, p_start + 1, 1)) - 1); paint text;
begin
  paint := overlay(regexp_replace(p_cells, '[^#]', '.', 'g') placing substr('abc', brush + 1, 1) from p_start + 1 for 1);
  for i in 1 .. n loop
    if paint = want then
      return jsonb_build_object('p', p, 'brush', brush, 'paint', paint, 'pushes', i - 1, 'solved', true, 'bad', i - 1);
    end if;
    if p_dirs[i] is null or p_dirs[i] not between 0 and 3 then
      return jsonb_build_object('p', p, 'brush', brush, 'paint', paint, 'pushes', i - 1, 'solved', false, 'bad', i - 1);
    end if;
    select * into s from public.paint_slide(p_w, p_h, p_cells, p, brush, paint, p_dirs[i]);
    if not s.moved then
      return jsonb_build_object('p', p, 'brush', brush, 'paint', paint, 'pushes', i - 1, 'solved', false, 'bad', i - 1);
    end if;
    p := s.p; brush := s.brush; paint := s.paint;
  end loop;
  return jsonb_build_object('p', p, 'brush', brush, 'paint', paint, 'pushes', n, 'solved', paint = want, 'bad', -1);
end $$;

-- A clear that does not fit a person's hands: null when it does. p_times = each push's t (ms since the start).
--   'fast'  under min_ms, or under min_push_ms per push (the server's time)
--   'rate'  more than quick_n pushes closer than min_gap_ms to the one before
--   'clock' the last push later than the server's time + slack_ms
create or replace function public.paint_pace(p_ms integer, p_times integer[]) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare n int := coalesce(array_length(p_times, 1), 0); quick int := 0; i int; gap numeric := public.paint_cfg('min_gap_ms');
begin
  for i in 2 .. n loop
    if p_times[i] - p_times[i - 1] < gap then quick := quick + 1; end if;
  end loop;
  return case when p_ms < public.paint_cfg('min_ms') or p_ms < n * public.paint_cfg('min_push_ms') then 'fast'
              when quick > public.paint_cfg('quick_n') then 'rate'
              when n > 0 and p_times[n] > p_ms + public.paint_cfg('slack_ms') then 'clock' end;
end $$;

-- A day's ranking: points held among that day's maps, then who reached them first (members shown in the hall).
create or replace function public.paint_day_rows(p_day date)
returns table(user_id uuid, points integer, maps integer, galaxy integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with o as (
    select m.holder as user_id, sum(m.points)::int as points, count(*)::int as maps,
           (count(*) filter (where m.level = 'galaxy'))::int as galaxy, max(m.holder_at) as reached
      from public.paint_maps m where m.day = p_day and m.holder is not null group by m.holder
  )
  select o.user_id, o.points, o.maps, o.galaxy, o.reached, (row_number() over (order by o.points desc, o.reached, o.user_id))::int
    from o join public.profiles p on p.id = o.user_id where p.show_in_hall
$$;

-- Every day's maps together: points held, then who reached them first (members shown in the hall).
create or replace function public.paint_owner_rows()
returns table(user_id uuid, points integer, maps integer, galaxy integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with o as (
    select m.holder as user_id, sum(m.points)::int as points, count(*)::int as maps,
           (count(*) filter (where m.level = 'galaxy'))::int as galaxy, max(m.holder_at) as reached
      from public.paint_maps m where m.holder is not null and m.day <= public.kst_today() group by m.holder
  )
  select o.user_id, o.points, o.maps, o.galaxy, o.reached, (rank() over (order by o.points desc, o.reached asc))::int
    from o join public.profiles p on p.id = o.user_id where p.show_in_hall
$$;

-- What a member (uid, or null) may see of a map: never its board.
create or replace function public.paint_map_view(m public.paint_maps, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', m.id, 'day', m.day, 'slot', m.slot, 'level', m.level, 'points', m.points, 'target', m.target, 'w', m.w, 'h', m.h,
    'holder', case when m.holder is not null then public.paint_nick(m.holder) end,
    'stone', case when m.holder is not null then public.effective_stone(m.holder) end,
    'holderScore', m.holder_score, 'holderMs', m.holder_ms, 'holderPushes', m.holder_pushes, 'holderAt', m.holder_at,
    'attempts', m.attempts, 'clears', m.clears, 'takeovers', m.takeovers,
    'mine', coalesce(uid is not null and m.holder = uid, false),
    'my', (select jsonb_build_object('state', case when r.finished_at is null then 'open' else 'done' end, 'startedAt', public.paint_ms(r.started_at),
                                     'ms', r.ms, 'pushes', r.pushes, 'score', r.score, 'flag', r.flag, 'counted', r.counted, 'took', r.took)
             from public.paint_runs r where uid is not null and r.map_id = m.id and r.user_id = uid))
$$;

-- What the member sees of their own run: the board, the clock.
create or replace function public.paint_run_view(r public.paint_runs, m public.paint_maps) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'map', public.paint_map_view(m, r.user_id),
    'board', jsonb_build_object('w', m.w, 'h', m.h, 'cells', m.cells, 'start', m.start), 'target', m.target,
    'startedAt', public.paint_ms(r.started_at), 'now', public.paint_ms(public.paint_now()),
    'over', r.finished_at is not null, 'outcome', r.outcome)
$$;

-- A map board of a level for a day whose plan has no usable row: the least used one not on that day yet, boards planned
-- for a later day last. Null when the level has no board at all.
create or replace function public.paint_deal(p_level text, p_day date) returns public.paint_boards
language sql stable security definer set search_path = public as $$
  select b.* from public.paint_boards b
   where b.level = p_level
     and not exists (select 1 from public.paint_maps x where x.day = p_day and x.board_id = b.id)
   order by exists (select 1 from public.paint_plan pl where pl.board_id = b.id and pl.day > p_day), b.uses, b.used_at nulls first, random()
   limit 1
$$;

-- Makes a day's 33 maps from its plan (once; later calls find them made). Never raises for a missing plan.
create or replace function public.paint_ensure_day(p_day date) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s int; b public.paint_boards; lv text; planned int; missing int := 0; wrong int := 0; empty int := 0;
begin
  if p_day is null or (select count(*) from public.paint_maps where day = p_day) >= 33 then return; end if;
  perform pg_advisory_xact_lock(hashtext('paint:day:' || p_day));
  for s in 1 .. 33 loop
    continue when exists (select 1 from public.paint_maps where day = p_day and slot = s);
    lv := case when s <= 30 then 'hard' else 'galaxy' end;
    b := null; planned := null;
    select pl.board_id into planned from public.paint_plan pl where pl.day = p_day and pl.slot = s;
    if planned is not null then
      select x.* into b from public.paint_boards x where x.id = planned;
      if b.id is null or b.level <> lv or exists (select 1 from public.paint_maps y where y.day = p_day and y.board_id = b.id) then
        b := null; wrong := wrong + 1;
      end if;
    else
      missing := missing + 1;
    end if;
    if b.id is null then b := public.paint_deal(lv, p_day); end if;
    if b.id is null then empty := empty + 1; continue; end if;
    insert into public.paint_maps (day, slot, board_id, level, points, w, h, cells, start, target)
    values (p_day, s, b.id, lv, case lv when 'galaxy' then 3 else 1 end, b.w, b.h, b.cells, b.start, b.target);
    update public.paint_boards set uses = uses + 1, used_at = coalesce(used_at, public.paint_now()) where id = b.id;
  end loop;
  if missing + wrong + empty > 0 then
    raise warning 'paint: day % had % slots without a plan, % with an unusable plan row, % left empty (no board)', p_day, missing, wrong, empty;
  end if;
end $$;

-- Closes every day whose close + grace has passed and that is not closed yet, oldest first: its top ten, and the badge
-- pa-first for 1st place. Safe to call at any time and by several at once. A day only closes
-- after every counted finish of it has committed (paint_finish holds the same lock, shared).
create or replace function public.paint_settle() returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare now_ timestamptz; last_day date; since date; d date; champ uuid;
begin
  if not public.paint_ready() then return; end if;
  now_ := public.paint_now();
  last_day := ((now_ - public.paint_grace()) at time zone 'Asia/Seoul')::date - 1;
  since := coalesce((select max(s.day) from public.paint_settled s), '-infinity'::date);
  if not exists (select 1 from public.paint_maps m where m.day > since and m.day <= last_day) then return; end if;
  perform pg_advisory_xact_lock(hashtext('paint:settle'));
  now_ := public.paint_now();
  for d in select distinct m.day from public.paint_maps m
            where m.day <= last_day and not exists (select 1 from public.paint_settled s where s.day = m.day) order by 1 loop
    insert into public.paint_settled (day, players, settled_at) values (d, (select count(*)::int from public.paint_day_rows(d)), now_)
    on conflict (day) do nothing;
    if not found then continue; end if;
    insert into public.paint_day_awards (day, rank, user_id, points, maps, reached)
    select d, r.rnk, r.user_id, r.points, r.maps, r.reached from public.paint_day_rows(d) r where r.rnk <= 10
    on conflict do nothing;
    champ := (select a.user_id from public.paint_day_awards a where a.day = d and a.rank = 1);
    if champ is not null then
      begin perform public.grant_badge(champ, 'pa-first'); exception when others then raise warning 'paint pa-first: %', sqlerrm; end;
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
-- The lobby of a day (today by default): its 33 maps, the day's ranking, my standing, yesterday's winner.
create or replace function public.paint_lobby(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); today date; f date; d date; avail boolean; v jsonb;
begin
  begin perform public.paint_settle(); exception when others then raise warning 'paint_settle: %', sqlerrm; end;
  today := public.kst_today(); f := public.paint_from(); d := coalesce(p_day, today);
  avail := f is not null and d between f and today;
  if avail then
    begin perform public.paint_ensure_day(d); exception when others then raise warning 'paint_ensure_day: %', sqlerrm; end;
  end if;
  select jsonb_build_object(
    'day', d, 'today', today,
    'open', f is not null and today >= f and public.paint_ready(),
    'opensOn', f, 'closed', d < today,
    'closesAt', public.paint_ms(public.paint_close(d)), 'now', public.paint_ms(public.paint_now()),
    'graceMin', (select case when btrim(c.value) ~ '^[0-9]+$' then btrim(c.value)::int end from public.paint_config c where c.key = 'grace_min'),
    'maps', case when avail then (select coalesce(jsonb_agg(public.paint_map_view(m, uid) order by m.slot), '[]'::jsonb) from public.paint_maps m where m.day = d)
                 else '[]'::jsonb end,
    'me', case when uid is not null then (
            select jsonb_build_object('rank', (select r.rnk from public.paint_day_rows(d) r where r.user_id = uid),
                                      'points', coalesce(sum(m.points), 0)::int, 'maps', count(*)::int, 'galaxy', (count(*) filter (where m.level = 'galaxy'))::int)
              from public.paint_maps m where m.day = d and m.holder = uid) end,
    'players', (select count(*)::int from public.paint_day_rows(d)),
    'ranking', (select coalesce(jsonb_agg(jsonb_build_object('rank', r.rnk, 'nickname', public.paint_nick(r.user_id), 'stone', public.effective_stone(r.user_id),
                                                             'points', r.points, 'maps', r.maps, 'galaxy', r.galaxy, 'me', coalesce(r.user_id = uid, false)) order by r.rnk), '[]'::jsonb)
                  from public.paint_day_rows(d) r where r.rnk <= 20),
    'winner', (select jsonb_build_object('day', a.day, 'nickname', public.paint_nick(a.user_id), 'stone', public.effective_stone(a.user_id), 'points', a.points)
                 from public.paint_day_awards a where a.day = d - 1 and a.rank = 1),
    'cleared', (select count(*)::int from public.paint_maps m where m.day = d and m.holder is not null))
  into v;
  return v;
end $$;

-- The challenge days so far, newest first: maps, held (with a holder), mine (held by me), done (finished by me).
create or replace function public.paint_days(p_limit integer default 60) returns jsonb
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  lim as (select public.paint_from() as f, public.kst_today() as t),
  days as (
    select g::date as day from lim, generate_series(lim.t::timestamp, lim.f::timestamp, interval '-1 day') g
     where lim.f is not null and lim.f <= lim.t
     order by 1 desc limit least(greatest(coalesce(p_limit, 60), 1), 400)
  )
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'maps', x.maps, 'held', x.held, 'mine', x.mine, 'done', x.done) order by d.day desc), '[]'::jsonb)
    from days d cross join me cross join lateral (
      select count(*)::int as maps, (count(*) filter (where m.holder is not null))::int as held,
             (count(*) filter (where me.uid is not null and m.holder = me.uid))::int as mine,
             (count(*) filter (where me.uid is not null and exists (select 1 from public.paint_runs r where r.map_id = m.id and r.user_id = me.uid and r.finished_at is not null)))::int as done
        from public.paint_maps m where m.day = d.day) x
$$;

-- A map to play: the first call stamps the start; an open run comes back with its clock running; a finished one comes
-- back with over = true and the board (to play for fun, no record).
create or replace function public.paint_start(p_map integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.paint_member(); m public.paint_maps; r public.paint_runs; f date;
begin
  if not public.rate_ok(public.rate_ip_key('paint'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.paint_ready() then raise exception 'not_ready'; end if;
  f := public.paint_from();
  select * into m from public.paint_maps where id = p_map;
  if not found or f is null or m.day < f or m.day > public.kst_today() then raise exception 'not_found'; end if;
  select * into r from public.paint_runs where map_id = m.id and user_id = uid;
  if not found then
    insert into public.paint_runs (user_id, map_id, started_at) values (uid, m.id, public.paint_now())
    on conflict (map_id, user_id) do nothing returning * into r;
    if r.id is null then
      select * into r from public.paint_runs where map_id = m.id and user_id = uid;
    else
      update public.paint_maps set attempts = attempts + 1 where id = m.id returning * into m;
    end if;
  end if;
  return public.paint_run_view(r, m);
end $$;

-- The finish: p_steps = [[dir, t], …], t = ms since startedAt. Replays it on the run's map, keeps the member's first
-- clear for good, settles the map (claim or steal) when the clear counts, gives the icons it earned.
create or replace function public.paint_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.paint_runs; m public.paint_maps; now_ timestamptz; st jsonb; t int; last_t int := 0;
        dirs int[] := '{}'; times int[] := '{}'; rep jsonb; v_ms int; v_pushes int; v_score int; v_flag text; v_counted boolean;
        won boolean := false; stolen boolean := false; rival uuid; prev_score int; badges text[] := '{}';
        before_rank int; place int; my_points int; total int; v_out jsonb;
begin
  -- a day is settled only after every finish that may count for it (paint_settle takes this lock alone)
  perform pg_advisory_xact_lock_shared(hashtext('paint:settle'));
  select * into r from public.paint_runs where id = p_run and user_id = uid for update;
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
  select * into m from public.paint_maps where id = r.map_id for update;
  rep := public.paint_replay(m.w, m.h, m.cells, m.start, dirs);
  if (rep ->> 'bad')::int >= 0 then return jsonb_build_object('ok', false, 'why', 'bad'); end if;          -- a push that is not one, or after the end
  if not (rep ->> 'solved')::boolean then return jsonb_build_object('ok', false, 'why', 'unsolved'); end if;  -- the run stays open
  now_ := public.paint_now();
  v_ms := least(2000000000, greatest(0, extract(epoch from now_ - r.started_at) * 1000))::int;
  v_pushes := (rep ->> 'pushes')::int;
  v_score := least(2000000000::bigint, v_ms::bigint + 5000 * greatest(0, v_pushes - m.target))::int;
  v_flag := public.paint_pace(v_ms, times);
  v_counted := r.started_at < public.paint_close(m.day) and now_ < public.paint_close(m.day) + public.paint_grace();
  select x.rnk into before_rank from public.paint_day_rows(m.day) x where x.user_id = uid;
  prev_score := m.holder_score;
  if v_flag is null and v_counted then
    if m.holder is null then
      won := true;
    elsif m.holder <> uid and v_score < m.holder_score then
      won := true; stolen := true; rival := m.holder;
    end if;
    if won then
      update public.paint_maps set holder = uid, holder_score = v_score, holder_ms = v_ms, holder_pushes = v_pushes, holder_run = r.id, holder_at = now_,
             takeovers = takeovers + case when stolen then 1 else 0 end
       where id = m.id;
      insert into public.paint_events (map_id, kind, user_id, rival, score, at) values (m.id, case when stolen then 'steal' else 'claim' end, uid, rival, v_score, now_);
    end if;
  end if;
  if v_flag is null then
    update public.paint_maps set clears = clears + 1 where id = m.id;
    begin
      if public.grant_badge(uid, 'pa-clear') then badges := badges || 'pa-clear'::text; end if;
    exception when others then null;   -- an icon never stops the clear
    end;
  end if;
  update public.paint_runs set finished_at = now_, ms = v_ms, pushes = v_pushes, score = v_score, steps = p_steps, flag = v_flag,
         pace = jsonb_build_object('last', last_t), counted = v_counted, took = won
   where id = r.id;
  select * into m from public.paint_maps where id = m.id;
  select x.rnk into place from public.paint_day_rows(m.day) x where x.user_id = uid;
  select coalesce(sum(x.points), 0)::int into my_points from public.paint_maps x where x.day = m.day and x.holder = uid;
  select count(*)::int into total from public.paint_day_rows(m.day);
  v_out := jsonb_build_object('ok', true, 'ms', v_ms, 'pushes', v_pushes, 'target', m.target, 'score', v_score, 'counted', v_counted,
    'won', won, 'stolen', stolen, 'rival', case when rival is not null then public.paint_nick(rival) end, 'prevScore', prev_score,
    'flag', v_flag, 'points', m.points, 'badges', to_jsonb(badges), 'rank', place, 'prevRank', before_rank, 'myPoints', my_points,
    'players', total, 'day', m.day, 'map', public.paint_map_view(m, uid));
  update public.paint_runs set outcome = v_out where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'paint_it', 'solo', 'win',
          jsonb_build_object('mode', 'map', 'map', m.id, 'day', m.day, 'level', m.level, 'durationMs', v_ms, 'pushes', v_pushes, 'target', m.target,
                             'score', v_score, 'counted', v_counted, 'took', won, 'flag', v_flag))
  on conflict (id) do nothing;
  return v_out;
end $$;

-- One map with its story (claims and steals), newest first. Null for a map of a day not open yet.
create or replace function public.paint_map(p_map integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('map', public.paint_map_view(m, auth.uid()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'at', e.at, 'score', e.score,
                                                            'who', case when e.user_id is not null then public.paint_nick(e.user_id) end,
                                                            'rival', case when e.rival is not null then public.paint_nick(e.rival) end) order by e.at desc, e.id desc), '[]'::jsonb)
                 from (select * from public.paint_events e where e.map_id = m.id order by e.at desc, e.id desc limit 30) e))
    from public.paint_maps m
   where m.id = p_map and m.day <= public.kst_today() and m.day >= coalesce(public.paint_from(), 'infinity'::date)
$$;

-- For the operator (psql only): what the pool has left. planned = boards of the level planned for today or later;
-- days_left = days from today on with all 33 plan rows.
create or replace function public.paint_pool_status()
returns table(level text, unused integer, used integer, planned integer, days_left integer)
language sql stable security definer set search_path = public as $$
  with pd as (select count(*)::int as n from (select pl.day from public.paint_plan pl where pl.day >= public.kst_today() group by pl.day having count(*) = 33) x)
  select b.level, (count(*) filter (where b.used_at is null))::int, (count(*) filter (where b.used_at is not null))::int,
         (count(*) filter (where exists (select 1 from public.paint_plan pl where pl.board_id = b.id and pl.day >= public.kst_today())))::int,
         (select pd.n from pd)
    from public.paint_boards b group by b.level order by b.level desc
$$;

-- Access: helpers (and the pool status) for nobody, RPCs as below.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'paint\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.paint_lobby(date), public.paint_days(integer), public.paint_map(integer) to anon, authenticated;
grant execute on function public.paint_start(integer), public.paint_finish(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'pa-(clear|first)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'paint_it: % has no %', t, c; end if;
    if position('''paint_it''' in def) > 0 then continue; end if;
    if position('''ice_delivery''::text' in def) = 0 then raise exception 'paint_it: % does not list ice_delivery', c; end if;
    def := replace(def, '''ice_delivery''::text', '''ice_delivery''::text, ''paint_it''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'paint_it: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
end $$;

-- Patches a function in place; a function that already holds p_mark was patched before. p_from must be there exactly once.
create or replace function pg_temp.pa_patch(p_sig text, p_mark text, p_from text, p_to text) returns void language plpgsql as $$
declare def text := pg_get_functiondef(p_sig::regprocedure);
begin
  if position(p_mark in def) > 0 then return; end if;
  if (length(def) - length(replace(def, p_from, ''))) / length(p_from) <> 1 then raise exception 'paint_it: % has changed (% not found once)', p_sig, p_from; end if;
  execute replace(def, p_from, p_to);
  if position(p_mark in pg_get_functiondef(p_sig::regprocedure)) = 0 then raise exception 'paint_it: % not patched', p_sig; end if;
end $$;

select pg_temp.pa_patch('public.badge_rank(text)', 'pa-first', '    when p_icon = ''sd-first'' then 97',
  E'    when p_icon = ''pa-first'' then 97\n    when p_icon = ''pa-clear'' then 67\n    when p_icon = ''sd-first'' then 97');
select pg_temp.pa_patch('public.count_play(text, text)', 'paint_it', '''ice_delivery'', ', '''ice_delivery'', ''paint_it'', ');
select pg_temp.pa_patch('public.challenge_rows(text)', 'paint_it', 'from public.ice_owner_rows() i where p_board = ''ice_delivery''',
  E'from public.ice_owner_rows() i where p_board = ''ice_delivery''\n  union all\n  select i.user_id, i.points, extract(epoch from i.reached)::int, i.rnk from public.paint_owner_rows() i where p_board = ''paint_it''');
select pg_temp.pa_patch('public.my_game_ranks()', 'paint_it', '(''ice_delivery'', ''ice_delivery'')', '(''ice_delivery'', ''ice_delivery''), (''paint_it'', ''paint_it'')');
select pg_temp.pa_patch('public.rank_mission_tick()', 'paint_it', '(''ice_delivery'', ''ice_delivery'')', '(''ice_delivery'', ''ice_delivery''), (''paint_it'', ''paint_it'')');
select pg_temp.pa_patch('public.rank_snapshot_ensure()', 'paint_it', '''ice_delivery'', ', '''ice_delivery'', ''paint_it'', ');
select pg_temp.pa_patch('public.icon_tick()', 'paint_settle', '  begin perform public.ice_settle(); exception when others then raise warning ''ice_settle: %'', sqlerrm; end;',
  E'  begin perform public.ice_settle(); exception when others then raise warning ''ice_settle: %'', sqlerrm; end;\n'
  '  begin perform public.paint_settle(); exception when others then raise warning ''paint_settle: %'', sqlerrm; end;');
select pg_temp.pa_patch('public.delete_account_data(uuid)', 'paint_runs', '  delete from public.ice_runs where user_id = p_user;',
  E'  delete from public.ice_runs where user_id = p_user;\n'
  '  update public.paint_maps set holder = null, holder_score = null, holder_ms = null, holder_pushes = null, holder_run = null, holder_at = null where holder = p_user;\n'
  '  update public.paint_events set user_id = null where user_id = p_user;\n'
  '  update public.paint_events set rival = null where rival = p_user;\n'
  '  delete from public.paint_day_awards where user_id = p_user;\n'
  '  delete from public.paint_runs where user_id = p_user;');
-- 리뷰 카드의 기록: clears, best score (ms incl. penalties) of an unflagged clear.
select pg_temp.pa_patch('public.game_review_record(uuid, text)', 'paint_runs', E'  elsif p_game = ''puzzle_snug'' then',
  E'  elsif p_game = ''paint_it'' then\n    v_kind := ''clears''; v_type := ''ms'';\n    select min(r.score) into v from public.paint_runs r\n     where r.user_id = p_user and r.finished_at is not null and r.flag is null;\n\n  elsif p_game = ''puzzle_snug'' then');
-- 퍼즐피스: one per clear, 5 a day, the same as 산타의 빙판 배달.
select pg_temp.pa_patch('public.piece_win_source(text, text, text, jsonb)', 'paint_it', '''parking'', ''ice_delivery'',', '''parking'', ''ice_delivery'', ''paint_it'',');
-- 평균보다 느리면 조용히: average times by level.
select pg_temp.pa_patch('public.clear_time_averages(text)', 'paint_it', '(''parking'', ''puzzle_snug'', ''ice_delivery'')', '(''parking'', ''puzzle_snug'', ''ice_delivery'', ''paint_it'')');
select pg_temp.pa_patch('public.slower_than_average(text, text, integer)', 'paint_it', '''ice_delivery'', ''sudoku''', '''ice_delivery'', ''paint_it'', ''sudoku''');
select pg_temp.pa_patch('public.year_recap_build(uuid)', 'paint_it', '    select ''puzzle_snug'', x.ms from public.snug_runs x',
  E'    select ''paint_it'', x.score from public.paint_runs x\n     where x.user_id = p_user and x.flag is null\n       and x.finished_at >= w.year_from and x.finished_at < w.year_to\n    union all\n    select ''puzzle_snug'', x.ms from public.snug_runs x');
-- The home's board: is the day's route open, and how many of its maps I finished.
select pg_temp.pa_patch('public.home_board()', 'paintMaps', '      ''iceMaps'', 33,',
  E'      ''iceMaps'', 33,\n'
  '      ''paint'', (select count(*)::int from public.paint_runs r join public.paint_maps m on m.id = r.map_id\n'
  '               where r.user_id = uid and m.day = today and r.score is not null and r.flag is null),\n'
  '      ''paintMaps'', 33,');
select pg_temp.pa_patch('public.home_board()', 'paintOpen', '    ''ice'', v_ice,',
  E'    ''ice'', v_ice,\n    ''paintOpen'', coalesce(today >= public.paint_from(), false) and public.paint_ready(),');
-- Push: a map taken, and the day's reminder (who played 산타 last is reminded of the game in its place).
select pg_temp.pa_patch('public.push_on_takeover()', '''paint_maps'' then ''paint_it''', '''ice_maps'' then ''ice_delivery''', '''ice_maps'' then ''ice_delivery'' when ''paint_maps'' then ''paint_it''');
select pg_temp.pa_patch('public.push_on_takeover()', '''ice_maps'', ''paint_maps''', 'tg_table_name in (''snug_maps'', ''ice_maps'')', 'tg_table_name in (''snug_maps'', ''ice_maps'', ''paint_maps'')');
select pg_temp.pa_patch('public.push_on_takeover()', 'paint_close', '  if tg_table_name = ''ice_maps'' then', E'  if tg_table_name = ''paint_maps'' then v_until := least(v_until, public.paint_close((to_jsonb(new) ->> ''day'')::date)); end if;\n  if tg_table_name = ''ice_maps'' then');
select pg_temp.pa_patch('public.push_still_lost(uuid, text, text)', 'paint_maps', '    when ''ice_delivery'' then', E'    when ''paint_it'' then (select m.holder <> p_user from public.paint_maps m where m.id = p_map::integer)\n    when ''ice_delivery'' then');
select pg_temp.pa_patch('public.push_plan(timestamptz)', 'paint_runs', 'union all select ''ice_delivery'', max(i.started_at) from public.ice_runs i where i.user_id = p.user_id)',
  'union all select ''paint_it'', greatest((select max(i.started_at) from public.ice_runs i where i.user_id = p.user_id), (select max(i.started_at) from public.paint_runs i where i.user_id = p.user_id)))');

drop trigger if exists push_takeover on public.paint_maps;
create trigger push_takeover after update of holder on public.paint_maps for each row
  when (old.holder is not null and new.holder is not null and new.holder is distinct from old.holder and new.takeovers > old.takeovers)
  execute function public.push_on_takeover();
drop trigger if exists live2_map on public.paint_events;
create trigger live2_map after insert on public.paint_events for each row
  when (new.user_id is not null and new.rival is not null and new.kind = 'steal') execute function public.live2_map('paint_it');

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare c text; rep jsonb;
begin
  foreach c in array array['game_results_game_check', 'game_plays_daily_game_check'] loop
    if position('''paint_it''' in pg_get_constraintdef((select oid from pg_constraint where conname = c))) = 0 then raise exception 'paint_it: % not patched', c; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if not 'pa-clear' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'pa-first' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'sd-first' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or 'pa-x' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') then
      raise exception 'paint_it: % does not take the pa icons', c;
    end if;
  end loop;
  if public.badge_rank('pa-first') <> 97 or public.badge_rank('pa-clear') <> 67 or public.badge_rank('sd-first') <> 97 or public.badge_rank('pa-x') is not null then raise exception 'paint_it: badge_rank'; end if;
  if public.piece_win_source('paint_it', 'solo', 'win', '{"mode": "map"}') is distinct from 'puz:paint_it' then raise exception 'paint_it: pieces'; end if;
  -- . . .     right to the corner, down, left, up: the ring is painted (the middle is a wall)
  -- . # .
  -- . . .
  rep := public.paint_replay(3, 3, '....#....', 0, array[1, 2, 3, 0]);
  if rep <> '{"p": 0, "bad": -1, "brush": 0, "paint": "aaaa#aaaa", "pushes": 4, "solved": true}'::jsonb then raise exception 'paint_it: replay %', rep; end if;
  -- up from the top row: he cannot move, not a push
  if (public.paint_replay(3, 3, '....#....', 0, array[0]) ->> 'bad')::int <> 0 then raise exception 'paint_it: no move'; end if;
  -- a push after the picture is done is refused
  if (public.paint_replay(3, 3, '....#....', 0, array[1, 2, 3, 0, 1]) ->> 'bad')::int <> 4 then raise exception 'paint_it: after the end'; end if;
  -- a colour star turns the brush from its own cell on; the last colour stays: A a B -> right paints a a b
  if public.paint_replay(3, 1, 'AbB', 0, array[1, 3]) ->> 'paint' <> 'abb' then raise exception 'paint_it: stars'; end if;
  if public.paint_close('2027-01-02') <> timestamptz '2027-01-03 00:00+09' then raise exception 'paint_it: close'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
