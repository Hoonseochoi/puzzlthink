-- 슬리더링크 「대항전」 (Region Clash; ids rw_* = region war): an 11×11 map of 121 cells, each with its own fixed 슬리더링크 board for the season.
-- Members pick a region (one of 9 teams); a member's clear of a cell's board, faster than the record that holds it,
-- takes the cell for their region. A record race, not a head count (87 % of players are in Korea, 82 % in the capital
-- area), so a small region with fast solvers can hold its ground.
--
-- Rules (constants: rw_settings and rw_teams, editable without code; they apply from the next season)
--   · teams      9: 서울, 경기, 인천, 부산·울산·경남, 대구·경북, 대전·세종·충청, 광주·전라, 강원·제주, 해외. Picked by the member
--                (the page suggests one from Cloudflare's request.cf; nothing about where they are is stored). Members
--                only; guests watch. A region is picked once, for good: it can't be changed later, this season or the next.
--   · board      cell idx = r*11 + c. Every season starts with all 121 cells empty (no home cells).
--                The centre (idx 60) is the 왕좌 (throne): the biggest board, worth rw_settings.throne_score (3).
--                Board size by ring (distance from the centre): rw_settings.ring_dots = 13 (throne), 12, 12 (rings 1-2),
--                11, 11, 11 (rings 3-5, the edge: the usual 새로운 맵 size). Seeds for 12 and 13 dots come from
--                rw_seed_pool (seeds that build quickly, scripts/region-war/seed-pool.mjs); 11 dots: random, as today.
--   · attack     an empty cell: anywhere, the first clear takes it. Another region's cell: only next (up, down, left,
--                right) to one my region holds, and a clear strictly faster than its record takes it. My region's own
--                cell: a faster clear becomes its record.
--   · one try    one run per member per cell per season on the cell's own board (the boards are fixed, so a second
--                try would be memory, not solving): the unique index slither_runs (challenge_id, user_id) holds this.
--   · retake     whoever held a cell's record and lost the cell to another region gets one retake of it (rw_retries):
--                a new board of the same size, theirs alone (a new slither_challenges row tied to the cell), so no
--                shared or remembered answer helps. A clear faster than the cell's record takes it back (or, if their
--                region holds it again by then, becomes its record). Each loss gives one more retake. A retake needs no
--                land next to the cell. The record and the take log note a retake (holder_retry, rw_log.retry).
--   · checked    the run is an ordinary slither_runs row (kind 'region') finished through the slither-finish Edge
--                Function: the server replay of every move and its pace checks. Only a clear with no flag, no hint and
--                within 3 hours counts; the capture is decided here, in SQL (rw_on_finish), never in the browser.
--                Region runs can't buy a hint (slither_hint refuses them).
--   · season     a week, Monday 00:00 to Sunday 24:00 KST, id = the Monday as yyyymmdd. Each season starts a new
--                map with new boards; a clear after the season's end takes nothing. The winner: most points (cells
--                held, the throne 3), then more cells, more takes, the earlier last gain. Cells, the take log
--                (rw_log), results (rw_results) and kings (rw_kings) are kept.
--   · pieces     none move between players: the rewards are icons.
-- Icons (go-stone set rw-*, SlitherRegionIcons.tsx):
--   rw-join    대항전 참가: played a cell (cleared or not), any season             (granted at the first attempt)
--   rw-badge   대항전 깃발: took (or first claimed) a cell, any season            (granted at the take)
--   rw-win     우승 지역: a member of the season's winning region who played a cell that season (at the season's end)
--   rw-champ-1/2/3  우승 지역 기여 1·2·3위: the winning region's top contributors (rw_settings.champ_count, 3): most takes
--              for it that season (empty-cell claims, takes, retakes that took a cell back), then the most points of
--              cells whose record they hold at the end (the throne 3), then the earlier last take. Kept in rw_champs.
--   rw-king    지역왕: most cells taken in their region that season               (at the season's end)
--   rw-throne  왕좌의 주인: held the throne when the season ended                (at the season's end)
--   Prestige (low → high): join, badge, king, win, champ-3, champ-2, champ-1, throne.
--   Kept for good. Equipped only over a plain colour / no choice / a lower rw-* icon (as ms_grant does for pc-*).
--
-- Changes to existing objects (patched from their LIVE definitions; each raises if the text it expects is missing):
--   slither_runs kind CHECK              + 'region'
--   slither_finish_checked               a region run is ok like a 'new' one (no time limit) and its result is
--                                        decided by rw_on_finish (returned as 'region')
--   slither_hint                         refuses a region run ('region')
--   profiles                             + region (the member's team; shown as a tag by their nickname)
--   CHECK profile_icons_icon_check / stone_choices_stone_check   + rw-(join|badge|win|king|throne)
-- New: rw_* tables and functions, region_tags_public(), cron job 'rw-tick' (every 5 minutes: finishes a season that
-- ended and opens the next). Browser-callable: rw_state, rw_glance, rw_cell, rw_history, rw_set_team, rw_start, rw_my_run,
-- region_tags_public.
--
-- Order: after 20271217200000_puzzle_crime_explain_true_only.sql. No Edge Function change, no redeploy of it.
-- Deploy the browser code with it or after it. One transaction, idempotent. Rollback at the end.

begin;

-- ─── 1. constants ─────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.rw_teams (
  id text primary key check (id ~ '^[a-z_]{2,16}$'),
  sort smallint not null unique,
  name_ko text not null,
  name_en text not null,
  active boolean not null default true
);
insert into public.rw_teams (id, sort, name_ko, name_en) values
  ('seoul', 1, '서울', 'Seoul'),
  ('gyeonggi', 2, '경기', 'Gyeonggi'),
  ('incheon', 3, '인천', 'Incheon'),
  ('busan', 4, '부산·울산·경남', 'Busan·Ulsan·Gyeongnam'),
  ('daegu', 5, '대구·경북', 'Daegu·Gyeongbuk'),
  ('chungcheong', 6, '대전·세종·충청', 'Daejeon·Sejong·Chungcheong'),
  ('honam', 7, '광주·전라', 'Gwangju·Jeolla'),
  ('gangwon_jeju', 8, '강원·제주', 'Gangwon·Jeju'),
  ('overseas', 9, '해외', 'Overseas')
on conflict (id) do nothing;

create table if not exists public.rw_settings (
  id boolean primary key default true check (id),
  -- points for the throne (the centre cell) at the season's end; every other cell is 1
  throne_score smallint not null default 3 check (throne_score between 1 and 20),
  -- board size (dots per side) by ring, from the centre out: [throne, ring 1, ring 2, ring 3, ring 4, ring 5 = edge]
  ring_dots smallint[] not null default '{13,12,12,11,11,11}',
  -- sizes whose seeds come from rw_seed_pool (the others get a random seed)
  pool_dots smallint[] not null default '{12,13}',
  -- how many of the winning region's top contributors get a rw-champ-N icon (at most 3: there are three designs)
  champ_count smallint not null default 3 check (champ_count between 0 and 3)
);
insert into public.rw_settings (id) values (true) on conflict (id) do nothing;

-- Seeds for the big boards that build quickly (generated by scripts/region-war/seed-pool.mjs; filled in section 8).
create table if not exists public.rw_seed_pool (
  dots smallint not null,
  seed bigint not null,
  used_season integer, -- the last season that used it (least recently used first)
  primary key (dots, seed)
);

-- ─── 2. seasons, cells, members, the log ─────────────────────────────────────────────────────────────────────────
create table if not exists public.rw_seasons (
  id integer primary key,                     -- the Monday (KST) as yyyymmdd
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  teams text[] not null default '{}',          -- the season's teams (active rw_teams when it opened)
  finalized_at timestamptz,
  winner text references public.rw_teams(id),
  throne_user uuid references auth.users(id) on delete set null,
  throne_team text references public.rw_teams(id)
);

create table if not exists public.rw_cells (
  season integer not null references public.rw_seasons(id) on delete cascade,
  idx smallint not null check (idx between 0 and 120),
  ring smallint not null,
  dots smallint not null,
  score smallint not null default 1,
  challenge_id text unique references public.slither_challenges(id) on delete set null,
  owner text references public.rw_teams(id),
  holder uuid references auth.users(id) on delete set null,
  holder_ms integer,
  holder_run uuid,
  owned_at timestamptz,                       -- when the owner last changed
  record_at timestamptz,                      -- when the record last changed
  holder_retry boolean not null default false, -- the record was set on a retake's own board
  primary key (season, idx)
);

create table if not exists public.rw_members (
  season integer not null references public.rw_seasons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  team text not null references public.rw_teams(id),
  joined_at timestamptz not null default now(),
  tries integer not null default 0,           -- runs started this season (the winning region's rw-win needs one)
  primary key (season, user_id)
);
create index if not exists rw_members_team on public.rw_members (season, team);

create table if not exists public.rw_log (
  id bigserial primary key,
  season integer not null references public.rw_seasons(id) on delete cascade,
  idx smallint not null,
  kind text not null check (kind in ('claim', 'capture', 'defend')), -- empty cell / another region's cell / own cell's record
  team text not null references public.rw_teams(id),
  prev_team text references public.rw_teams(id),
  user_id uuid references auth.users(id) on delete set null,
  run_id uuid,
  ms integer not null,
  prev_ms integer,
  prev_user uuid references auth.users(id) on delete set null, -- the record holder who lost it
  retry boolean not null default false,       -- set on a retake's own board
  at timestamptz not null default now()
);
create index if not exists rw_log_season on public.rw_log (season, id desc);
create index if not exists rw_log_cell on public.rw_log (season, idx, id desc);
create index if not exists rw_log_user on public.rw_log (season, user_id);

-- A retake earned by losing a cell (see the header): one row per loss; used when its run starts, on its own board.
create table if not exists public.rw_retries (
  id bigserial primary key,
  season integer not null references public.rw_seasons(id) on delete cascade,
  idx smallint not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  used_at timestamptz,
  challenge_id text unique references public.slither_challenges(id) on delete set null
);
create index if not exists rw_retries_open on public.rw_retries (season, user_id, idx) where used_at is null;

create table if not exists public.rw_results (
  season integer not null references public.rw_seasons(id) on delete cascade,
  team text not null references public.rw_teams(id),
  place integer not null,
  score integer not null,
  cells integer not null,
  captures integer not null,
  members integer not null,
  primary key (season, team)
);

-- The winning region's top contributors of a season (rw-champ-1/2/3), with what ranked them.
create table if not exists public.rw_champs (
  season integer not null references public.rw_seasons(id) on delete cascade,
  place smallint not null check (place between 1 and 3),
  team text not null references public.rw_teams(id),
  user_id uuid references auth.users(id) on delete set null,
  takes integer not null,       -- claims + takes (retakes included) for the region that season
  held integer not null,        -- points of the cells whose record they held at the end (the throne counts its score)
  last_take timestamptz,
  primary key (season, place)
);

create table if not exists public.rw_kings (
  season integer not null references public.rw_seasons(id) on delete cascade,
  team text not null references public.rw_teams(id),
  user_id uuid references auth.users(id) on delete set null,
  captures integer not null,
  primary key (season, team)
);

alter table public.rw_teams enable row level security;
alter table public.rw_settings enable row level security;
alter table public.rw_seed_pool enable row level security;
alter table public.rw_seasons enable row level security;
alter table public.rw_cells enable row level security;
alter table public.rw_members enable row level security;
alter table public.rw_log enable row level security;
alter table public.rw_results enable row level security;
alter table public.rw_kings enable row level security;
alter table public.rw_retries enable row level security;
alter table public.rw_champs enable row level security;
revoke all on public.rw_teams, public.rw_settings, public.rw_seed_pool, public.rw_seasons, public.rw_cells, public.rw_members,
  public.rw_log, public.rw_results, public.rw_kings, public.rw_retries, public.rw_champs from public, anon, authenticated;
revoke all on sequence public.rw_log_id_seq, public.rw_retries_id_seq from public, anon, authenticated;

-- The member's region (their team; the tag by their nickname). Set only through rw_set_team.
alter table public.profiles add column if not exists region text references public.rw_teams(id) on delete set null;

-- ─── 3. slither_runs: a region run is a kind of its own ───────────────────────────────────────────────────────────
do $$
declare r record; n int := 0;
begin
  for r in select c.conname, pg_get_constraintdef(c.oid) as def from pg_constraint c
            where c.conrelid = 'public.slither_runs'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%kind%'
  loop
    n := n + 1;
    if r.def like '%''region''%' then continue; end if;
    if r.def not like '%''new''%' or r.def not like '%''beat''%' then raise exception 'unexpected kind check on slither_runs: %', r.def; end if;
    execute format('alter table public.slither_runs drop constraint %I', r.conname);
  end loop;
  if n <> 1 then raise exception 'expected one kind check on slither_runs, found %', n; end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.slither_runs'::regclass and conname = 'slither_runs_kind_check') then
    alter table public.slither_runs add constraint slither_runs_kind_check check (kind in ('new', 'beat', 'region'));
  end if;
end $$;

-- ─── 4. icon ids (from the LIVE CHECK definitions, only once) ─────────────────────────────────────────────────────
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|rw-(join|badge|win|champ-[123]|king|throne)' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|rw-(join|badge|win|champ-[123]|king|throne))$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and connamespace = 'public'::regnamespace and pg_get_constraintdef(oid) like '%|rw-(join|badge|win|champ-[123]|king|throne))$%') <> 2 then
    raise exception 'icon id constraints were not extended';
  end if;
end $$;

-- ─── 5. helpers ───────────────────────────────────────────────────────────────────────────────────────────────────
/** A player's name as boards show it: null for a member who hides from the hall (shown as 「숨은 플레이어」). */
create or replace function public.rw_name(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select case when p.show_in_hall then coalesce(nullif(btrim(p.nickname), ''), 'Player') end from public.profiles p where p.id = p_user;
$$;

/** rw-* prestige, low to high (a new one is equipped only over a lower one). */
create or replace function public.rw_icon_rank(p_icon text)
returns integer language sql immutable set search_path = public as $$
  select array_position(array['rw-join', 'rw-badge', 'rw-king', 'rw-win', 'rw-champ-3', 'rw-champ-2', 'rw-champ-1', 'rw-throne'], p_icon);
$$;

/**
 * Gives an rw-* icon (or gives it back). Equipped only over a plain colour, no choice or a lower rw-* icon; otherwise
 * the member's current look is pinned, so the new icon doesn't show by being the newest. Returns true when new.
 */
create or replace function public.rw_grant(p_user uuid, p_icon text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_cur text; v_new boolean;
begin
  if p_user is null or public.rw_icon_rank(p_icon) is null then return false; end if;
  v_cur := public.effective_stone(p_user);
  insert into public.profile_icons as i (user_id, icon) values (p_user, p_icon)
  on conflict (user_id, icon) do update set revoked_at = null, granted_at = now(), seen = false
   where i.revoked_at is not null
  returning true into v_new;
  if not coalesce(v_new, false) then return false; end if;
  if v_cur is null or v_cur in ('black', 'white', 'red', 'blue') or coalesce(public.rw_icon_rank(v_cur), 99) < public.rw_icon_rank(p_icon) then
    insert into public.stone_choices (user_id, stone) values (p_user, p_icon)
    on conflict (user_id) do update set stone = excluded.stone, updated_at = now();
  else
    insert into public.stone_choices (user_id, stone) values (p_user, v_cur) on conflict (user_id) do nothing;
  end if;
  return true;
end $$;

/** A seed for a new board of `p_dots`: from rw_seed_pool for the big sizes (least recently used), else random. */
create or replace function public.rw_new_seed(p_dots smallint, p_season integer)
returns bigint language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; v_seed bigint;
begin
  select * into s from public.rw_settings where id;
  if p_dots = any (s.pool_dots) then
    select p.seed into v_seed from public.rw_seed_pool p
     where p.dots = p_dots and p.used_season is distinct from p_season
     order by p.used_season nulls first, random() limit 1;
    if v_seed is not null then update public.rw_seed_pool set used_season = p_season where dots = p_dots and seed = v_seed; return v_seed; end if;
  end if;
  return floor(random() * 2000000000)::bigint;
end $$;

/** Opens a season: 121 empty cells, each with its own board. */
create or replace function public.rw_create_season(p_id integer, p_start timestamptz, p_end timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; c record; v_cid text;
begin
  select * into s from public.rw_settings where id;
  insert into public.rw_seasons (id, starts_at, ends_at, teams)
  values (p_id, p_start, p_end, (select coalesce(array_agg(t.id order by t.sort), '{}') from public.rw_teams t where t.active));
  insert into public.rw_cells (season, idx, ring, dots, score)
  select p_id, g.i, g.ring, s.ring_dots[g.ring + 1], case when g.i = 60 then s.throne_score else 1 end
    from (select i, greatest(abs(i / 11 - 5), abs(i % 11 - 5)) as ring from generate_series(0, 120) i) g;
  for c in select x.idx, x.dots from public.rw_cells x where x.season = p_id order by x.idx loop
    v_cid := 'rw' || p_id || '-' || lpad(c.idx::text, 3, '0');
    insert into public.slither_challenges (id, seed, dots) values (v_cid, public.rw_new_seed(c.dots, p_id), c.dots);
    update public.rw_cells set challenge_id = v_cid where season = p_id and idx = c.idx;
  end loop;
end $$;

/** Ends a season: standings, the winner, each region's king, the throne, and their icons. Runs once per season. */
create or replace function public.rw_finalize(p_season integer)
returns void language plpgsql security definer set search_path = public as $$
declare s public.rw_seasons; v_winner text; k record; v_throne public.rw_cells;
begin
  select * into s from public.rw_seasons where id = p_season for update;
  if not found or s.finalized_at is not null then return; end if;
  insert into public.rw_results (season, team, place, score, cells, captures, members)
  select p_season, x.team, (row_number() over (order by x.score desc, x.cells desc, x.captures desc, x.last_gain nulls last, x.sort))::int,
         x.score, x.cells, x.captures, x.members
    from (select t.id as team, t.sort,
                 coalesce((select sum(c.score) from public.rw_cells c where c.season = p_season and c.owner = t.id), 0)::int as score,
                 (select count(*) from public.rw_cells c where c.season = p_season and c.owner = t.id)::int as cells,
                 (select count(*) from public.rw_log l where l.season = p_season and l.team = t.id and l.kind in ('claim', 'capture'))::int as captures,
                 (select max(l.at) from public.rw_log l where l.season = p_season and l.team = t.id and l.kind in ('claim', 'capture')) as last_gain,
                 (select count(*) from public.rw_members m where m.season = p_season and m.team = t.id)::int as members
            from public.rw_teams t
           where t.id = any (s.teams)) x
  on conflict (season, team) do nothing;
  select r.team into v_winner from public.rw_results r where r.season = p_season and r.place = 1 and r.score > 0;

  -- each region's king: most cells taken that season (claims and takes), the one who got there first on a tie
  for k in select distinct on (y.team) y.team, y.user_id, y.n
             from (select l.team, l.user_id, count(*)::int as n, max(l.at) as last_at
                     from public.rw_log l
                    where l.season = p_season and l.kind in ('claim', 'capture') and l.user_id is not null
                    group by l.team, l.user_id) y
            order by y.team, y.n desc, y.last_at
  loop
    insert into public.rw_kings (season, team, user_id, captures) values (p_season, k.team, k.user_id, k.n) on conflict do nothing;
    perform public.rw_grant(k.user_id, 'rw-king');
  end loop;

  -- every member of the winning region who played a cell that season
  if v_winner is not null then
    perform public.rw_grant(m.user_id, 'rw-win') from public.rw_members m where m.season = p_season and m.team = v_winner and m.tries > 0;
    -- its top contributors: most takes for it, then the most points of records held at the end, then the earlier last take
    insert into public.rw_champs (season, place, team, user_id, takes, held, last_take)
    select p_season, x.place, v_winner, x.user_id, x.takes, x.held, x.last_take
      from (select y.*, (row_number() over (order by y.takes desc, y.held desc, y.last_take, y.user_id))::smallint as place
              from (select l.user_id, count(*)::int as takes, max(l.at) as last_take,
                           coalesce((select sum(c.score) from public.rw_cells c where c.season = p_season and c.owner = v_winner and c.holder = l.user_id), 0)::int as held
                      from public.rw_log l
                     where l.season = p_season and l.team = v_winner and l.kind in ('claim', 'capture') and l.user_id is not null
                     group by l.user_id) y) x
     where x.place <= (select champ_count from public.rw_settings where id)
    on conflict do nothing;
    perform public.rw_grant(ch.user_id, 'rw-champ-' || ch.place) from public.rw_champs ch where ch.season = p_season;
  end if;

  -- whoever held the throne when the season ended
  select * into v_throne from public.rw_cells c where c.season = p_season and c.idx = 60;
  if v_throne.holder is not null then perform public.rw_grant(v_throne.holder, 'rw-throne'); end if;

  update public.rw_seasons set finalized_at = now(), winner = v_winner, throne_user = v_throne.holder, throne_team = v_throne.owner
   where id = p_season;
end $$;

/** The running season's id (opening it, and finishing the ones that ended, if that hasn't happened yet). */
create or replace function public.rw_ensure_season()
returns integer language plpgsql security definer set search_path = public as $$
declare v_start timestamptz; v_id integer; x record;
begin
  v_start := date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  v_id := to_char(v_start at time zone 'Asia/Seoul', 'YYYYMMDD')::integer;
  if exists (select 1 from public.rw_seasons where id = v_id)
     and not exists (select 1 from public.rw_seasons where finalized_at is null and ends_at <= now()) then
    return v_id;
  end if;
  perform pg_advisory_xact_lock(hashtext('public.rw_season'));
  for x in select id from public.rw_seasons where finalized_at is null and ends_at <= now() order by id loop
    perform public.rw_finalize(x.id);
  end loop;
  if not exists (select 1 from public.rw_seasons where id = v_id) then
    perform public.rw_create_season(v_id, v_start, v_start + interval '7 days');
  end if;
  return v_id;
end $$;

/** pg_cron, every 5 minutes: a season that ended is finished and the next opened even if nobody visits. */
create or replace function public.rw_tick()
returns void language sql security definer set search_path = public as $$
  select public.rw_ensure_season();
$$;

/** The member's team this season; joins them with their profile's region on their first move of the season. */
create or replace function public.rw_join(p_user uuid, p_season integer)
returns text language plpgsql security definer set search_path = public as $$
declare v_team text;
begin
  select m.team into v_team from public.rw_members m where m.season = p_season and m.user_id = p_user;
  if found then return v_team; end if;
  select p.region into v_team from public.profiles p join public.rw_teams t on t.id = p.region and t.active where p.id = p_user;
  if v_team is null then raise exception 'no_team'; end if;
  insert into public.rw_members (season, user_id, team) values (p_season, p_user, v_team) on conflict do nothing;
  return v_team;
end $$;

-- ─── 6. what the page calls ───────────────────────────────────────────────────────────────────────────────────────
/** Pick my region, once and for good: a member who has one can't pick another (this season or any later one). */
create or replace function public.rw_set_team(p_team text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; v_cur text;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if not exists (select 1 from public.rw_teams t where t.id = p_team and t.active) then raise exception 'bad_team'; end if;
  v_season := public.rw_ensure_season();
  select m.team into v_cur from public.rw_members m where m.season = v_season and m.user_id = auth.uid();
  if v_cur is not null and v_cur <> p_team then raise exception 'locked'; end if;
  if exists (select 1 from public.profiles p where p.id = auth.uid() and p.region is not null and p.region <> p_team) then raise exception 'locked'; end if;
  update public.profiles set region = p_team where id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
  insert into public.rw_members (season, user_id, team) values (v_season, auth.uid(), p_team) on conflict do nothing;
  return jsonb_build_object('team', p_team, 'season', v_season);
end $$;

/**
 * Start a run on a cell. My one try on its own board (not tried before this season): an empty cell anywhere, my region's
 * own cell, or another region's cell next to my region's land. Or, once I have tried it, a retake I earned by losing it:
 * a new board of the same size, mine alone, anywhere on the map.
 */
create or replace function public.rw_start(p_idx integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; v_team text; c public.rw_cells; ch public.slither_challenges; s public.rw_seasons; rid uuid; g public.rw_retries; v_cid text;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if now() >= s.ends_at then raise exception 'season_over'; end if;
  v_team := public.rw_join(auth.uid(), v_season);
  select * into c from public.rw_cells where season = v_season and idx = p_idx for update;
  if not found then raise exception 'not_found'; end if;
  if c.challenge_id is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = auth.uid()) then
    -- tried: only a retake earned by losing this cell, on a new board of its own
    select * into g from public.rw_retries x where x.season = v_season and x.idx = c.idx and x.user_id = auth.uid() and x.used_at is null
     order by x.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    perform public.slither_drop_saved(auth.uid());
    v_cid := 'rw' || v_season || '-' || lpad(c.idx::text, 3, '0') || '-r' || g.id;
    insert into public.slither_challenges (id, seed, dots, attempts) values (v_cid, public.rw_new_seed(c.dots, v_season), c.dots, 1) returning * into ch;
    update public.rw_retries set used_at = now(), challenge_id = v_cid where id = g.id;
    update public.rw_members set tries = tries + 1 where season = v_season and user_id = auth.uid();
    insert into public.slither_runs (challenge_id, user_id, kind) values (v_cid, auth.uid(), 'region') returning id into rid;
    return jsonb_build_object('run', rid, 'challenge', ch.id, 'seed', ch.seed, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
      'team', v_team, 'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', true);
  end if;
  if c.owner is not null and c.owner <> v_team and not exists (
       select 1 from public.rw_cells n
        where n.season = v_season and n.owner = v_team
          and (n.idx = c.idx - 11 or n.idx = c.idx + 11 or (n.idx = c.idx - 1 and c.idx % 11 > 0) or (n.idx = c.idx + 1 and c.idx % 11 < 10))) then
    raise exception 'not_adjacent';
  end if;
  perform public.slither_drop_saved(auth.uid());
  update public.slither_challenges set attempts = attempts + 1 where id = c.challenge_id returning * into ch;
  update public.rw_members set tries = tries + 1 where season = v_season and user_id = auth.uid();
  perform public.rw_grant(auth.uid(), 'rw-join');
  insert into public.slither_runs (challenge_id, user_id, kind) values (c.challenge_id, auth.uid(), 'region') returning id into rid;
  return jsonb_build_object('run', rid, 'challenge', ch.id, 'seed', ch.seed, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
    'team', v_team, 'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', false);
end $$;

/**
 * A region run's clear, from slither_finish_checked (the Edge Function's replay passed): takes the cell, sets its record,
 * or says why not. `p_ok`: a clear with no flag, within 3 hours.
 */
create or replace function public.rw_on_finish(p_user uuid, p_challenge text, p_run uuid, p_ok boolean, p_took integer, p_hints integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.rw_cells; s public.rw_seasons; v_team text; v_kind text; v_base jsonb; v_retry boolean := false;
begin
  select * into c from public.rw_cells where challenge_id = p_challenge for update;
  if not found then
    -- a retake's own board
    select x.* into c from public.rw_retries g join public.rw_cells x on x.season = g.season and x.idx = g.idx where g.challenge_id = p_challenge for update of x;
    if not found then return jsonb_build_object('result', 'no_cell'); end if;
    v_retry := true;
  end if;
  select * into s from public.rw_seasons where id = c.season;
  select m.team into v_team from public.rw_members m where m.season = c.season and m.user_id = p_user;
  v_base := jsonb_build_object('idx', c.idx, 'season', c.season, 'team', v_team, 'score', c.score, 'ms', p_took,
    'prev_team', c.owner, 'prev_ms', c.holder_ms, 'prev_name', public.rw_name(c.holder), 'retry', v_retry);
  if not p_ok then return v_base || jsonb_build_object('result', 'no_clear'); end if;
  if coalesce(p_hints, 0) > 0 then return v_base || jsonb_build_object('result', 'hint'); end if;
  if v_team is null then return v_base || jsonb_build_object('result', 'no_team'); end if;
  if now() >= s.ends_at or s.finalized_at is not null then return v_base || jsonb_build_object('result', 'season_over'); end if;
  if c.owner is null then v_kind := 'claim';
  elsif c.owner = v_team then
    if c.holder_ms is not null and p_took >= c.holder_ms then return v_base || jsonb_build_object('result', 'slower_own'); end if;
    v_kind := 'defend';
  elsif c.holder_ms is null or p_took < c.holder_ms then v_kind := 'capture';
  else return v_base || jsonb_build_object('result', 'too_slow');
  end if;
  update public.rw_cells
     set owner = v_team, holder = p_user, holder_ms = p_took, holder_run = p_run, record_at = now(), holder_retry = v_retry,
         owned_at = case when v_kind = 'defend' then owned_at else now() end
   where season = c.season and idx = c.idx;
  insert into public.rw_log (season, idx, kind, team, prev_team, user_id, run_id, ms, prev_ms, prev_user, retry)
  values (c.season, c.idx, v_kind, v_team, c.owner, p_user, p_run, p_took, c.holder_ms, c.holder, v_retry);
  if v_kind in ('claim', 'capture') then perform public.rw_grant(p_user, 'rw-badge'); end if;
  -- the holder who lost the cell to another region may retake it once, on a new board
  if v_kind = 'capture' and c.holder is not null and c.holder <> p_user then
    insert into public.rw_retries (season, idx, user_id) values (c.season, c.idx, c.holder);
  end if;
  return v_base || jsonb_build_object('result', v_kind);
end $$;

/** The map as the page draws it (anyone, guests too): cells, standings, each region's MVPs, the news line, me. */
create or replace function public.rw_state()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; s public.rw_seasons; v_uid uuid := auth.uid(); v_member text; v_region text; v_prev integer;
begin
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if v_uid is not null then
    select m.team into v_member from public.rw_members m where m.season = v_season and m.user_id = v_uid;
    select p.region into v_region from public.profiles p where p.id = v_uid;
  end if;
  select max(x.id) into v_prev from public.rw_seasons x where x.id < v_season and x.finalized_at is not null;
  return jsonb_build_object(
    'season', jsonb_build_object('id', s.id, 'starts_at', s.starts_at, 'ends_at', s.ends_at),
    'now', now(),
    -- [idx, owner, dots, score, holder_ms, holder name, tried by me, held by me, a retake of mine waiting, record set on a retake]
    'cells', (select jsonb_agg(jsonb_build_array(c.idx, c.owner, c.dots, c.score, c.holder_ms, public.rw_name(c.holder),
                v_uid is not null and c.challenge_id is not null and exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = v_uid),
                v_uid is not null and c.holder = v_uid,
                v_uid is not null and exists (select 1 from public.rw_retries g where g.season = c.season and g.idx = c.idx and g.user_id = v_uid and g.used_at is null),
                c.holder_retry) order by c.idx)
                from public.rw_cells c where c.season = v_season),
    'teams', (select jsonb_agg(jsonb_build_object('team', x.id, 'score', x.score, 'cells', x.cells, 'captures', x.captures, 'members', x.members)
                order by x.score desc, x.cells desc, x.captures desc, x.sort)
                from (select t.id, t.sort,
                             coalesce((select sum(c.score) from public.rw_cells c where c.season = v_season and c.owner = t.id), 0)::int as score,
                             (select count(*) from public.rw_cells c where c.season = v_season and c.owner = t.id)::int as cells,
                             (select count(*) from public.rw_log l where l.season = v_season and l.team = t.id and l.kind in ('claim', 'capture'))::int as captures,
                             (select count(*) from public.rw_members m where m.season = v_season and m.team = t.id)::int as members
                        from public.rw_teams t where t.id = any (s.teams)) x),
    -- each region's top three takers this season
    'mvp', (select coalesce(jsonb_agg(jsonb_build_object('team', z.team, 'name', public.rw_name(z.user_id), 'n', z.n, 'me', z.user_id = v_uid) order by z.team, z.rn), '[]'::jsonb)
              from (select y.*, row_number() over (partition by y.team order by y.n desc, y.last_at) as rn
                      from (select l.team, l.user_id, count(*)::int as n, max(l.at) as last_at from public.rw_log l
                             where l.season = v_season and l.kind in ('claim', 'capture') and l.user_id is not null group by l.team, l.user_id) y) z
             where z.rn <= 3),
    'news', (select coalesce(jsonb_agg(jsonb_build_object('at', n.at, 'kind', n.kind, 'team', n.team, 'prev_team', n.prev_team, 'name', public.rw_name(n.user_id),
               'idx', n.idx, 'ms', n.ms, 'prev_ms', n.prev_ms, 'retry', n.retry, 'prev_me', v_uid is not null and n.prev_user = v_uid) order by n.id desc), '[]'::jsonb)
               from (select * from public.rw_log l where l.season = v_season order by l.id desc limit 15) n),
    'me', jsonb_build_object('signed_in', v_uid is not null, 'team', v_member, 'region', v_region,
            'captures', (select count(*) from public.rw_log l where l.season = v_season and l.user_id = v_uid and l.kind in ('claim', 'capture'))),
    'last', (select jsonb_build_object('season', x.id, 'winner', x.winner, 'throne', public.rw_name(x.throne_user), 'throne_team', x.throne_team,
               'kings', (select coalesce(jsonb_agg(jsonb_build_object('team', k.team, 'name', public.rw_name(k.user_id), 'n', k.captures)), '[]'::jsonb)
                           from public.rw_kings k where k.season = x.id),
               'champs', (select coalesce(jsonb_agg(jsonb_build_object('place', ch.place, 'name', public.rw_name(ch.user_id), 'n', ch.takes) order by ch.place), '[]'::jsonb)
                            from public.rw_champs ch where ch.season = x.id))
               from public.rw_seasons x where x.id = v_prev));
end $$;

/** The home page's glance at the running season (anyone): when it ends, every cell's owner, and the leading region. */
create or replace function public.rw_glance()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; s public.rw_seasons;
begin
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  return jsonb_build_object('season', s.id, 'ends_at', s.ends_at,
    'owners', (select jsonb_agg(c.owner order by c.idx) from public.rw_cells c where c.season = v_season),
    'leader', (select jsonb_build_object('team', x.owner, 'score', x.score) from (select c.owner, sum(c.score)::int as score from public.rw_cells c
                where c.season = v_season and c.owner is not null group by c.owner order by 2 desc, min(c.owned_at) limit 1) x));
end $$;

/** One cell's story this season: who took it, when, how fast (newest first). */
create or replace function public.rw_cell(p_idx integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer;
begin
  v_season := public.rw_ensure_season();
  return (select coalesce(jsonb_agg(jsonb_build_object('at', l.at, 'kind', l.kind, 'team', l.team, 'prev_team', l.prev_team,
            'name', public.rw_name(l.user_id), 'ms', l.ms, 'prev_ms', l.prev_ms, 'retry', l.retry) order by l.id desc), '[]'::jsonb)
            from (select * from public.rw_log x where x.season = v_season and x.idx = p_idx order by x.id desc limit 10) l);
end $$;

/** Past seasons: standings, winner, kings and the throne (newest first). */
create or replace function public.rw_history(p_limit integer default 8)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('season', s.id, 'winner', s.winner, 'throne', public.rw_name(s.throne_user), 'throne_team', s.throne_team,
           'results', (select jsonb_agg(jsonb_build_object('team', r.team, 'place', r.place, 'score', r.score, 'cells', r.cells) order by r.place)
                         from public.rw_results r where r.season = s.id),
           'kings', (select coalesce(jsonb_agg(jsonb_build_object('team', k.team, 'name', public.rw_name(k.user_id), 'n', k.captures)), '[]'::jsonb)
                       from public.rw_kings k where k.season = s.id),
           'champs', (select coalesce(jsonb_agg(jsonb_build_object('place', ch.place, 'name', public.rw_name(ch.user_id), 'n', ch.takes) order by ch.place), '[]'::jsonb)
                        from public.rw_champs ch where ch.season = s.id)) order by s.id desc), '[]'::jsonb)
    from (select * from public.rw_seasons x where x.finalized_at is not null order by x.id desc limit least(greatest(coalesce(p_limit, 8), 1), 30)) s;
$$;

/** My unfinished region run of this season, to carry on (not resumed by this). */
create or replace function public.rw_my_run()
returns jsonb language sql stable security definer set search_path = public as $$
  select public.slither_run_state(r) - 'steps' || jsonb_build_object('moves', jsonb_array_length(coalesce(r.saved, '[]'::jsonb)), 'idx', c.idx,
           'target_ms', c.holder_ms, 'owner', c.owner, 'retry', k.retry)
    from public.slither_runs r
    -- the cell's own board, or a retake's board tied to the cell
    join lateral (select x.season, x.idx, false as retry from public.rw_cells x where x.challenge_id = r.challenge_id
                  union all select g.season, g.idx, true from public.rw_retries g where g.challenge_id = r.challenge_id limit 1) k on true
    join public.rw_cells c on c.season = k.season and c.idx = k.idx
    join public.rw_seasons s on s.id = c.season and s.finalized_at is null and s.ends_at > now()
   where r.user_id = auth.uid() and r.kind = 'region' and r.finished_at is null
   order by r.started_at desc limit 1;
$$;

/** Everyone's region tag by nickname (members who picked one and show in the hall). */
create or replace function public.region_tags_public()
returns table(nickname text, region text) language sql stable security definer set search_path = public as $$
  select p.nickname, p.region from public.profiles p
   where p.region is not null and p.show_in_hall and p.nickname is not null and btrim(p.nickname) <> '';
$$;

-- ─── 7. the checked finish and the hint: a region run's own rules (patched from LIVE, once) ──────────────────────
do $$
declare d text;
begin
  d := pg_get_functiondef('public.slither_finish_checked(uuid,uuid,boolean,integer,text,integer,integer)'::regprocedure);
  if position('public.rw_on_finish' in d) = 0 then
    if position('(r.kind = ''new'' or took <=' in d) = 0 then raise exception 'unexpected slither_finish_checked (ok): %', d; end if;
    if position('  if ok and r.kind = ''new'' and c.published_at is null then' in d) = 0 then raise exception 'unexpected slither_finish_checked (publish): %', d; end if;
    d := replace(d, '(r.kind = ''new'' or took <=', '(r.kind in (''new'', ''region'') or took <=');
    d := replace(d, '  if ok and r.kind = ''new'' and c.published_at is null then',
      '  -- 대항전: the cell is decided by rw_on_finish (20271217500000_slither_region_war.sql)
  if r.kind = ''region'' then
    return jsonb_build_object(''ok'', ok, ''ms'', took, ''rank'', null, ''total'', null, ''maps'', null,
      ''flagged'', p_cleared and p_flag is not null, ''flag'', case when p_cleared then p_flag end,
      ''region'', public.rw_on_finish(p_user, r.challenge_id, r.id, ok, took, coalesce(p_hints, 0)));
  end if;
  if ok and r.kind = ''new'' and c.published_at is null then');
    execute d;
  end if;

  d := pg_get_functiondef('public.slither_hint(uuid)'::regprocedure);
  if position('''region''' in d) = 0 then
    if position('if not found then raise exception ''not_found''; end if;' in d) = 0 then raise exception 'unexpected slither_hint: %', d; end if;
    d := replace(d, 'if not found then raise exception ''not_found''; end if;',
      'if not found then raise exception ''not_found''; end if;
  if r.kind = ''region'' then return jsonb_build_object(''ok'', false, ''error'', ''region'', ''pieces'', public.piece_balance(r.user_id)); end if;');
    execute d;
  end if;
end $$;
revoke all on function public.slither_finish_checked(uuid, uuid, boolean, integer, text, integer, integer) from public, anon, authenticated;
grant execute on function public.slither_finish_checked(uuid, uuid, boolean, integer, text, integer, integer) to service_role;
revoke all on function public.slither_hint(uuid) from public, anon;
grant execute on function public.slither_hint(uuid) to authenticated;

-- ─── 8. the seed pool (12 and 13 dots: boards that build in ≤ 250 ms on the Mac mini) ────────────────────────────
insert into public.rw_seed_pool (dots, seed) values
  (12, 1969838963), (12, 1909082773), (12, 151659037), (12, 1757253654), (12, 1715513981), (12, 1050071653),
  (12, 842133334), (12, 670528106), (12, 1522653338), (12, 193588390), (12, 1600135586), (12, 65169062),
  (12, 614938387), (12, 1385395757), (12, 1007166027), (12, 1966925332), (12, 1982061511), (12, 1675028756),
  (12, 424109963), (12, 825645813), (12, 1660848509), (12, 274648098), (12, 1499121981), (12, 1572032624),
  (12, 1058679328), (12, 1192925652), (12, 1563312730), (12, 156220928), (12, 946652801), (12, 1072747919),
  (12, 775575145), (12, 1528151666), (12, 1892314749), (12, 1526173579), (12, 193656960), (12, 584734575),
  (12, 315102929), (12, 480416387), (12, 1232113488), (12, 969396796), (12, 1949515603), (12, 1300642285),
  (12, 1897919339), (12, 401547424), (12, 898239009), (12, 1315314510), (12, 749598627), (12, 881476051),
  (12, 968513806), (12, 730221590), (12, 1060804755), (12, 1830536172), (12, 1235052097), (12, 1150066829),
  (12, 1648151129), (12, 1969048438), (12, 923106514), (12, 1721448502), (12, 74875984), (12, 329838275),
  (12, 216799686), (12, 1469902000), (12, 10312712), (12, 1373267429), (12, 915665354), (12, 1592378155),
  (12, 250582843), (12, 866010551), (12, 439779153), (12, 1737294086), (12, 1587297004), (12, 1405173695),
  (12, 227291202), (12, 1693740000), (12, 912638352), (12, 606061668), (12, 776922786), (12, 1922776424),
  (12, 1389265333), (12, 481825942), (12, 838173604), (12, 1495071867), (12, 1435064170), (12, 344822917),
  (12, 1583869771), (12, 814855946), (12, 1810842340), (12, 1424844795), (12, 967766324), (12, 87918705),
  (12, 161160085), (12, 46519542), (12, 1217582831), (12, 510597913), (12, 628375182), (12, 1081167127),
  (12, 1475407219), (12, 603704806), (12, 1135942072), (12, 958213961), (12, 462945893), (12, 1659971853),
  (12, 439547501), (12, 1659609131), (12, 1496248561), (12, 1322889747), (12, 1859530919), (12, 946438609),
  (12, 1109633230), (12, 1664213927), (12, 1437549564), (12, 36477187), (12, 588610403), (12, 1635825066),
  (12, 400278964), (12, 43121076), (12, 120652491), (12, 1992680301), (12, 1541247655), (12, 1691243859),
  (12, 1512357678), (12, 50106554), (12, 1090903114), (12, 284119811), (12, 1311837084), (12, 876338231),
  (12, 1361402291), (12, 1814347158), (12, 444683726), (12, 1034127435), (12, 945944493), (12, 305254901),
  (12, 192436284), (12, 1525522467), (12, 227090782), (12, 1308544748), (12, 1427681458), (12, 776803838),
  (12, 1770446590), (12, 512142837), (12, 1627468216), (12, 916130278), (12, 970192396), (12, 285954279),
  (12, 1769789153), (12, 189472882), (12, 1136031727), (12, 1312828094), (12, 1145956199), (12, 174848359),
  (12, 1862746338), (12, 1876432187), (12, 1435709395), (12, 537257674), (12, 1573763424), (12, 1670285545),
  (12, 360164689), (12, 1930677664), (12, 1680643333), (12, 244605123), (12, 1111865824), (12, 1741449668),
  (12, 1327214950), (12, 1663056049), (12, 1921836026), (12, 1939336263), (12, 413647466), (12, 1150191396),
  (12, 1462638881), (12, 1231128861), (12, 1569505675), (12, 191201520), (12, 1087141599), (12, 1168942219),
  (12, 1862437472), (12, 962778807), (12, 28146168), (12, 1253263198), (12, 76964775), (12, 1337934735),
  (12, 827614735), (12, 1646458163), (12, 93826226), (12, 1242898763), (12, 1250876712), (12, 139461153),
  (12, 524174527), (12, 1704827436), (12, 784861562), (12, 127039117), (12, 139783477), (12, 28469087),
  (12, 1247625244), (12, 543159449), (12, 1452347609), (12, 1036591642), (12, 1868077474), (12, 150456779),
  (12, 1000003930), (12, 1432320389), (12, 283023852), (12, 349312722), (12, 1283114832), (12, 275153320),
  (12, 1930209979), (12, 94103776), (12, 1067926991), (12, 645730456), (12, 1028744304), (12, 361199616),
  (12, 140303787), (12, 1904070567), (12, 27917118), (12, 1981491101), (12, 983986977), (12, 52488452),
  (12, 786677151), (12, 1605729743), (12, 75245529), (12, 913804695), (12, 1538129741), (12, 31040597),
  (12, 774400386), (12, 1646599458), (12, 1464223394), (12, 1929029136), (12, 1078806347), (12, 1759054807),
  (12, 18768408), (12, 115045769), (12, 458311370), (12, 1397479421), (12, 895649428), (12, 718370582),
  (12, 564080805), (12, 1080911540), (12, 789482511), (12, 1083649968), (12, 686868839), (12, 156409083),
  (12, 505074778), (12, 519264004), (12, 873228413), (12, 923531379), (12, 1431946917), (12, 910739591),
  (12, 1903584048), (12, 91282737), (12, 858156480), (12, 1830891941), (12, 1865429261), (12, 340937181),
  (12, 1537357808), (12, 959529300), (12, 456374291), (12, 134829120), (12, 1776374288), (12, 1313461626),
  (12, 1895182792), (12, 1175883049), (12, 852797755), (12, 1318267661), (12, 1779297387), (12, 890397364),
  (12, 241941344), (12, 1781277786), (12, 1060559150), (12, 1059780095), (12, 556467837), (12, 442815296),
  (12, 786453749), (12, 852123544), (12, 1151426221), (12, 901487720), (12, 1188074610), (12, 227086180),
  (12, 595570036), (12, 1748121156), (12, 1591813169), (12, 149043328), (12, 521325493), (12, 1984965964),
  (12, 1648084981), (12, 503604036), (12, 1555715402), (12, 1767565583), (12, 1107094206), (12, 1046497324),
  (12, 682483523), (12, 1015546161), (12, 1805409954), (12, 1063951953), (12, 1237895479), (12, 1936115631),
  (12, 1898571873), (12, 1172228473), (12, 45185894), (12, 1884211870), (12, 934178474), (12, 1258208550),
  (12, 803254291), (12, 1852431813), (12, 1523730345), (12, 1781760642), (12, 1594518165), (12, 1127141885),
  (12, 867544698), (12, 836419720), (12, 28179175), (12, 1468714521), (12, 1572386239), (12, 1520841524),
  (12, 1666294456), (12, 1683440109), (12, 1657199105), (12, 911853186), (12, 989284006), (12, 1577467385),
  (12, 992726512), (12, 1518311132), (12, 804316486), (12, 1972110592), (12, 643314548), (12, 922069274),
  (12, 1265340929), (12, 631740695), (12, 1189153292), (12, 474805582), (12, 869867037), (12, 1021476940),
  (12, 1727483318), (12, 613145844), (12, 536277256), (12, 1483416727), (12, 410534811), (12, 252919593),
  (12, 1127439622), (12, 346260931), (12, 322727104), (12, 1585573356), (12, 1154748699), (12, 1384268976),
  (12, 764312806), (12, 431902147), (12, 771501113), (12, 119821394), (12, 1867224576), (12, 419578274),
  (12, 747992639), (12, 404813850), (12, 207057825), (12, 1146644290), (12, 936561822), (12, 1942307261),
  (12, 834466909), (12, 1266557500), (12, 378580086), (12, 786504736), (12, 187594485), (12, 83041062),
  (12, 1403461606), (12, 1955513778), (12, 1456963050), (12, 1474774119), (12, 940065740), (12, 1068403791),
  (12, 1159984365), (12, 1299403574), (12, 1774625734), (12, 221079011), (12, 1617575511), (12, 940444390),
  (12, 44473337), (12, 1494536581), (12, 1524473303), (12, 1747291240), (12, 1050820255), (12, 71182325),
  (12, 1974314320), (12, 71183916), (12, 486350011), (12, 1568449077), (12, 1227426199), (12, 772765687),
  (12, 178115108), (12, 1549371982), (12, 627622449), (12, 1609487138), (12, 1730743471), (12, 185238126),
  (12, 1043940141), (12, 39191386), (12, 1234672574), (12, 273766927), (12, 759275403), (12, 1657441755),
  (12, 1227382935), (12, 901213223), (12, 1551921405), (12, 152591860), (13, 1195102525), (13, 305559318),
  (13, 1493291617), (13, 32416489), (13, 903155275), (13, 892678504), (13, 1599367651), (13, 945176419),
  (13, 1343033581), (13, 824854307), (13, 740148139), (13, 461183559), (13, 71498018), (13, 1265666619),
  (13, 311338555), (13, 1327279370), (13, 739408210), (13, 903767471), (13, 327115778), (13, 1014237629),
  (13, 1775410718), (13, 1390243164), (13, 1173380319), (13, 226398046), (13, 1187223461), (13, 1812644577),
  (13, 1786774413), (13, 787870742), (13, 549534028), (13, 1774246157), (13, 707406997), (13, 522154326),
  (13, 1094165701), (13, 1912175709), (13, 1107079019), (13, 1193058224), (13, 1242887625), (13, 328107638),
  (13, 1954353404), (13, 1997169193), (13, 202817528), (13, 905274769), (13, 481974921), (13, 483545887),
  (13, 1992398022), (13, 1451517219), (13, 1182085476), (13, 1997589102), (13, 940002703), (13, 1846695180),
  (13, 1715021931), (13, 477646837), (13, 730427678), (13, 1348226300), (13, 1362081187), (13, 600676609),
  (13, 402752117), (13, 1251101463), (13, 270589993), (13, 817174414), (13, 1156471380), (13, 963264847),
  (13, 1514176888), (13, 190375479), (13, 1638686426), (13, 478867997), (13, 440554340), (13, 326815408),
  (13, 1898703786), (13, 1550800111), (13, 656639428), (13, 1773590670), (13, 1920530858), (13, 1954496604),
  (13, 108828546), (13, 1351449812), (13, 549257017), (13, 1097440338), (13, 1788269801), (13, 1997856042)
on conflict do nothing;

-- ─── 9. who may call what ─────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.rw_name(uuid), public.rw_icon_rank(text), public.rw_grant(uuid, text), public.rw_new_seed(smallint, integer),
  public.rw_create_season(integer, timestamptz, timestamptz), public.rw_finalize(integer), public.rw_ensure_season(), public.rw_tick(),
  public.rw_join(uuid, integer), public.rw_on_finish(uuid, text, uuid, boolean, integer, integer) from public, anon, authenticated;
revoke all on function public.rw_state(), public.rw_glance(), public.rw_cell(integer), public.rw_history(integer), public.region_tags_public(),
  public.rw_set_team(text), public.rw_start(integer), public.rw_my_run() from public;
grant execute on function public.rw_state(), public.rw_glance(), public.rw_cell(integer), public.rw_history(integer), public.region_tags_public() to anon, authenticated;
grant execute on function public.rw_set_team(text), public.rw_start(integer), public.rw_my_run() to authenticated;

-- ─── 10. the first season, and the tick ───────────────────────────────────────────────────────────────────────────
select public.rw_ensure_season();
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'rw-tick';
    perform cron.schedule('rw-tick', '*/5 * * * *', 'select public.rw_tick()');
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Rollback (by hand, in one transaction):
--   select cron.unschedule(jobid) from cron.job where jobname = 'rw-tick';
--   slither_finish_checked: re-run it from 20271215000000_slither_pause_resume.sql (then the revoke/grant lines of
--     section 7 above); slither_hint: re-run it from 20271126070000_piece_spends.sql.
--   update public.slither_runs set finished_at = coalesce(finished_at, now()), result = coalesce(result, 'fail') where kind = 'region';
--   (region runs stay as rows; to drop them too: delete from public.slither_runs where kind = 'region';
--    delete from public.slither_challenges where id like 'rw%';)
--   drop function public.rw_glance(), public.rw_state(), public.rw_cell(integer), public.rw_history(integer), public.rw_my_run(), public.region_tags_public(),
--     public.rw_set_team(text), public.rw_start(integer), public.rw_on_finish(uuid, text, uuid, boolean, integer, integer),
--     public.rw_join(uuid, integer), public.rw_tick(), public.rw_ensure_season(), public.rw_finalize(integer),
--     public.rw_create_season(integer, timestamptz, timestamptz), public.rw_new_seed(smallint, integer), public.rw_grant(uuid, text),
--     public.rw_icon_rank(text), public.rw_name(uuid);
--   alter table public.rw_cells drop constraint rw_cells_challenge_id_fkey;
--   drop table public.rw_champs, public.rw_retries, public.rw_kings, public.rw_results, public.rw_log, public.rw_members, public.rw_cells, public.rw_seasons,
--     public.rw_seed_pool, public.rw_settings;
--   alter table public.profiles drop column region; drop table public.rw_teams;
--   (the slither_runs kind check and the rw-(…) icon CHECK alternatives can stay: they allow, never require;
--    rw-* icons already granted stay: delete from public.profile_icons where icon like 'rw-%' and
--    delete from public.stone_choices where stone like 'rw-%' to take them back)
