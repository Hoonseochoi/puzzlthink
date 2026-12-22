-- 퍼즐띵크 큐브 (puzzle_cube, page /puzzle-cube): a 3×3 cube against the clock.
--
-- 1. Cubes (cube_scrambles): a fixed set of numbered cubes, #1 … #N. Made and checked off-line by
--    scripts/puzzle-cube/scrambles.ts (all scrambled by the same number of turns, all proven far from solved, all within
--    a narrow band of work for the beginner method) and loaded by hand; the rows stay out of the repository, and so do
--    the limits of section 3 (cube_config). A challenge cannot start before both are loaded ('not_ready').
-- 2. A run (cube_runs): cube_start picks the number (one the member has met the least; the same number for everyone is
--    the same cube) and hands out the STICKERS only, never the turns that made them, with the whole cube held one of 24
--    ways and its colours renamed to match (cube_orient), so a number cannot be learnt by its colours. From then on the
--    player may look for 15 s; cube_go stamps the start of the clock (at the first turn, or when the look is over; the
--    server never lets it start later than that). cube_finish replays every turn on the run's stickers: the cube must end
--    solved, the times must run forwards and fit between the two stamps. The time kept is the player's own clock when it
--    agrees with the server's within a small allowance (the network's share), else the server's.
-- 3. Fairness: one open run at a time, leaving or starting another ends it (as 'left'); starts per day are limited and
--    leaving again and again makes the next start wait ('cooldown n', seconds). A solve that does not look played by
--    hand (cube_pace: too few turns, too fast, too even) is kept with its flag and never ranks. cube_void(run) takes a
--    ranked run out by hand (operator only).
-- 4. Ranking: each member's best time of the period. A period is 3 KST days (cube_period: period 1 began 2026-12-21).
--    Nothing is wiped at the turn of a period: the ranking simply reads the runs of the current one, and past ones stay.
-- 5. Rewards: cube_settle (every five minutes from icon_tick, and whenever a lobby opens) closes finished periods: the top
--    ten go to cube_awards, 1st place holds the icon cb-king while the NEXT period runs, then it is taken back.
--    The two special designs need no expiry of their own: top 10 / top 5 of the period before this one = may use them now
--    (cube_designs). cb-clear (one cube solved) is a badge for good.
-- 6. Shared lists, patched from the LIVE definitions (each patch stops the migration if its anchor is missing; anything
--    that already names puzzle_cube is left alone): game CHECKs, profile_icons_icon_check / stone_choices_stone_check
--    (+ cb-*), badge_rank (+ cb-clear), count_play, challenge_rows, my_game_ranks, rank_snapshot_ensure, icon_tick.
--    Not in refresh_game_crowns (cb-king is this game's crown) nor rank_mission_tick (a board that empties every three
--    days would move that mission's average).
--
-- Not applied automatically: run by hand on supabase-db AFTER the frontend that knows the cb-* icons is deployed, then
-- load the private file (config and cubes). Running it twice changes nothing.
-- Rollback: drop the cube_* functions and tables, delete game_results / game_plays_daily rows with game = 'puzzle_cube',
-- delete profile_icons / stone_choices rows with cb-*, then undo section 6.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.cube_config (
  key text primary key check (key in ('look_grace_ms', 'slack_ms', 'early_ms', 'max_run_ms', 'max_turns', 'min_ms', 'min_turns', 'max_tps',
                                      'burst_n', 'burst_ms', 'even_n', 'even_cv', 'day_starts', 'quit_free', 'quit_wait_s')),
  value numeric not null
);
alter table public.cube_config enable row level security;
revoke all on table public.cube_config from public, anon, authenticated;

create table if not exists public.cube_scrambles (
  no smallint primary key check (no between 1 and 999),
  state text not null unique check (state ~ '^[URFDLB]{54}$'),   -- stickers U1…9 R F D L B, colours named by their face
  turns smallint not null,                                       -- how many turns scrambled it (all the same)
  created_at timestamptz not null default now()
);
alter table public.cube_scrambles enable row level security;
revoke all on table public.cube_scrambles from public, anon, authenticated;

create table if not exists public.cube_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  no smallint not null references public.cube_scrambles(no),
  sym smallint not null check (sym between 0 and 23),
  state text not null,
  shown_at timestamptz not null default now(),   -- the cube was handed out
  go_at timestamptz,                             -- the clock started
  finished_at timestamptz,
  ended text check (ended in ('solved', 'bad', 'giveup', 'left', 'slow')),
  period integer,                                -- of the finish; set when solved
  ms integer,                                    -- the time that counts
  server_ms integer,
  turns smallint,                                -- turns as a person counts them (neighbours on one face joined)
  steps jsonb,                                   -- [move, ms, move, ms, …] from the clock's start
  flag text,                                     -- a solve that does not rank: 'short' | 'fast' | 'rate' | 'even'
  pace jsonb,
  void boolean not null default false,           -- taken out by hand
  outcome jsonb
);
create index if not exists cube_runs_open on public.cube_runs (user_id) where finished_at is null;
create index if not exists cube_runs_user on public.cube_runs (user_id, shown_at desc);
create index if not exists cube_runs_rank on public.cube_runs (period, ms) where ended = 'solved' and flag is null and not void;
create index if not exists cube_runs_no on public.cube_runs (no, ms) where ended = 'solved' and flag is null and not void;
alter table public.cube_runs enable row level security;
revoke all on table public.cube_runs from public, anon, authenticated;

create table if not exists public.cube_periods (
  period integer primary key,
  starts date not null, ends date not null,      -- first and last day (KST)
  players integer not null default 0,
  settled_at timestamptz not null default now()
);
alter table public.cube_periods enable row level security;
revoke all on table public.cube_periods from public, anon, authenticated;

create table if not exists public.cube_awards (
  period integer not null references public.cube_periods(period),
  rank smallint not null check (rank between 1 and 10),
  user_id uuid references auth.users(id) on delete set null,
  ms integer not null, no smallint not null, turns smallint,
  primary key (period, rank)
);
create index if not exists cube_awards_user on public.cube_awards (user_id, period desc);
alter table public.cube_awards enable row level security;
revoke all on table public.cube_awards from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
create or replace function public.cube_cfg(p_key text) returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v numeric;
begin
  select value into v from public.cube_config where key = p_key;
  if v is null then raise exception 'not_ready'; end if;
  return v;
end $$;

-- The 3-day period a KST date is in, and a period's first day.
create or replace function public.cube_period(p_day date) returns integer language sql immutable as $$
  select floor((p_day - date '2026-12-21') / 3.0)::int + 1
$$;
create or replace function public.cube_period_start(p_period integer) returns date language sql immutable as $$
  select date '2026-12-21' + (p_period - 1) * 3
$$;
create or replace function public.cube_now_period() returns integer language sql stable as $$ select public.cube_period(public.kst_today()) $$;

-- Turns a sticker string. p_move = face (U R F D L B) * 3 + 0 (clockwise), 1 (half), 2 (counter-clockwise), the same as
-- src/lib/cube/engine.ts. Each template spells, for all 54 places, which place's sticker arrives there.
create or replace function public.cube_turn(p_state text, p_move integer) returns text language sql immutable as $$
  select translate((array[
    'GDAHEBIFCtuvMNOPQRJKLVWXYZabcdefghijSTUnopqrsklmwxyz01', 'IHGFEDCBAklmMNOPQRtuvVWXYZabcdefghijJKLnopqrsSTUwxyz01',
    'CFIBEHADGSTUMNOPQRklmVWXYZabcdefghijtuvnopqrsJKLwxyz01', 'ABUDEXGHaPMJQNKROLSTdVWgYZjbczefwhitklmnopqrsIuvFxyC01',
    'ABdDEgGHjRQPONMLKJSTzVWwYZtbcCefFhiIklmnopqrsauvXxyU01', 'ABzDEwGHtLORKNQJMPSTCVWFYZIbcUefXhiaklmnopqrsjuvgxyd01',
    'ABCDEFspmGKLHNOIQRYVSZWTaXUPMJefghijklbnocqrdtuvwxyz01', 'ABCDEFdcbsKLpNOmQRaZYXWVUTSIHGefghijklPnoMqrJtuvwxyz01',
    'ABCDEFJMPdKLcNObQRUXaTWZSVYmpsefghijklInoHqrGtuvwxyz01', 'ABCDEFGHIJKLMNOYZaSTUVWXqrshebifcjgdklmnopz01tuvwxyPQR',
    'ABCDEFGHIJKLMNOqrsSTUVWXz01jihgfedcbklmnopPQRtuvwxyYZa', 'ABCDEFGHIJKLMNOz01STUVWXPQRdgjcfibehklmnopYZatuvwxyqrs',
    '1BCyEFvHIJKLMNOPQRATUDWXGZaScdVfgYijqnkrolspmtuhwxez0b', 'bBCeEFhHIJKLMNOPQR1TUyWXvZaAcdDfgGijsrqponmlktuYwxVz0S',
    'SBCVEFYHIJKLMNOPQRbTUeWXhZa1cdyfgvijmpslorknqtuGwxDz0A', 'LORDEFGHIJKjMNiPQhSTUVWXYZabcdefgknqClmBopArszwt0xu1yv',
    'jihDEFGHIJKqMNnPQkSTUVWXYZabcdefgCBARlmOopLrs10zyxwvut', 'qnkDEFGHIJKAMNBPQCSTUVWXYZabcdefgROLhlmiopjrsvy1ux0twz'
  ])[p_move + 1], 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01', p_state)
$$;

-- The same cube held another of the 24 ways, its colours renamed to the faces their centres now sit on.
create or replace function public.cube_orient(p_state text, p_sym integer) returns text language plpgsql immutable as $$
declare s text := p_state; c text; path text := (array['', 'x', 'xx', 'xxx', 'yx', 'yxxx'])[p_sym / 4 + 1] || repeat('y', p_sym % 4);
begin
  foreach c in array regexp_split_to_array(path, '') loop
    if c = 'x' then
      s := translate(translate('STUVWXYZaPMJQNKROLbcdefghij10zyxwvutmpslorknqIHGFEDCBA', 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01', s), 'URFDLB', 'BRUFLD');
    elsif c = 'y' then
      s := translate(translate('GDAHEBIFCtuvwxyz01JKLMNOPQRdgjcfibehSTUVWXYZaklmnopqrs', 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01', s), 'URFDLB', 'UFLDBR');
    end if;
  end loop;
  return s;
end $$;
create or replace function public.cube_solved(p_state text) returns boolean language sql immutable as $$
  select p_state = repeat('U', 9) || repeat('R', 9) || repeat('F', 9) || repeat('D', 9) || repeat('L', 9) || repeat('B', 9)
$$;

-- Replays [move, ms, …] on a sticker string: { ok, solved, n, turns, last, gaps…} or { ok: false, why }.
--   turns = as a person counts them: neighbouring turns of one face joined, also across a turn of the opposite face
--   beats = turns, with two opposite layers turned together (two thumbs) counted once: what a pair of hands does in turn
--   burst = the least time any p_burst_n beats in a row took; cv = how uneven the gaps are (deviation / mean)
create or replace function public.cube_replay(p_state text, p_steps jsonb, p_took integer, p_max integer, p_burst_n integer) returns jsonb
language plpgsql immutable as $$
declare a int[]; n int; i int; m int; t int; last_t int := 0; s text := p_state; f int; k int; q int; tm int[] := '{}';
        sf int[] := '{}'; sq int[] := '{}'; top int := 0; burst int; g numeric; b int := 0; pair boolean := true; sum numeric := 0; sq2 numeric := 0; cv numeric;
begin
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) < 2 or jsonb_array_length(p_steps) % 2 = 1
     or jsonb_array_length(p_steps) > 2 * p_max then return jsonb_build_object('ok', false, 'why', 'steps'); end if;
  begin
    select array_agg(x::int order by o) into a from jsonb_array_elements_text(p_steps) with ordinality e(x, o);
  exception when others then return jsonb_build_object('ok', false, 'why', 'shape');
  end;
  n := array_length(a, 1) / 2;
  for i in 1 .. n loop
    m := a[2 * i - 1]; t := a[2 * i];
    if m is null or t is null or m not between 0 and 17 then return jsonb_build_object('ok', false, 'why', 'move'); end if;
    if t < last_t or t > p_took then return jsonb_build_object('ok', false, 'why', 'time'); end if;
    -- solved already: a finished cube is not turned on
    if i > 1 and public.cube_solved(s) then return jsonb_build_object('ok', false, 'why', 'after'); end if;
    s := public.cube_turn(s, m); f := m / 3;
    if not pair and t - last_t <= 150 and f = (a[2 * i - 3] / 3 + 3) % 6 then pair := true;
    else
      pair := false; b := b + 1; tm := tm || t;
      if b >= p_burst_n and (burst is null or t - tm[b - p_burst_n + 1] < burst) then burst := t - tm[b - p_burst_n + 1]; end if;
    end if;
    if i > 1 then g := t - last_t; sum := sum + g; sq2 := sq2 + g * g; end if;
    last_t := t;
    k := top; q := m % 3 + 1;
    if k > 1 and sf[k] = (f + 3) % 6 and sf[k - 1] = f then k := k - 1; end if;
    if k > 0 and sf[k] = f then
      sq[k] := (sq[k] + q) % 4;
      if sq[k] = 0 then
        if k < top then sf[k] := sf[top]; sq[k] := sq[top]; end if;
        top := top - 1;
      end if;
    else top := top + 1; sf[top] := f; sq[top] := q; end if;
  end loop;
  if n > 2 and sum > 0 then cv := round(sqrt(greatest(0, sq2 / (n - 1) - (sum / (n - 1)) ^ 2)) / (sum / (n - 1)), 4); end if;
  return jsonb_build_object('ok', true, 'solved', public.cube_solved(s), 'n', n, 'turns', top, 'beats', b, 'first', tm[1], 'last', last_t, 'burst', burst, 'cv', cv);
end $$;

-- A solve that does not fit a person's hands: null when it does.
create or replace function public.cube_pace(p_rep jsonb, p_ms integer) returns text
language sql stable security definer set search_path = public as $$
  select case
    when (p_rep ->> 'turns')::int < public.cube_cfg('min_turns') then 'short'
    when p_ms < public.cube_cfg('min_ms') then 'fast'
    when least((p_rep ->> 'turns')::int, (p_rep ->> 'beats')::int)::numeric * 1000 / greatest(p_ms, 1) > public.cube_cfg('max_tps')
      or (p_rep ->> 'burst')::numeric < public.cube_cfg('burst_ms') then 'rate'
    when (p_rep ->> 'n')::int >= public.cube_cfg('even_n') and (p_rep ->> 'cv')::numeric < public.cube_cfg('even_cv') then 'even' end
$$;

create or replace function public.cube_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- A period's ranking: each member's best run (a tie goes to whoever did it first).
create or replace function public.cube_rows(p_period integer)
returns table(user_id uuid, ms integer, no smallint, turns smallint, at timestamptz, solves integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with r as (
    select r.*, count(*) over (partition by r.user_id)::int as c,
           row_number() over (partition by r.user_id order by r.ms, r.finished_at) as k
      from public.cube_runs r where r.period = p_period and r.ended = 'solved' and r.flag is null and not r.void
  )
  select r.user_id, r.ms, r.no, r.turns, r.finished_at, r.c, (row_number() over (order by r.ms, r.finished_at))::int
    from r join public.profiles p on p.id = r.user_id where r.k = 1 and p.show_in_hall
$$;

-- What a member may dress the cube in now: 기본 for everyone; the last period's top 10 and top 5 get one more each.
create or replace function public.cube_designs(p_user uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select array['basic'] || case when a.rank <= 10 then array['starlight'] else '{}'::text[] end || case when a.rank <= 5 then array['celadon'] else '{}'::text[] end
    from (select (select w.rank from public.cube_awards w where p_user is not null and w.user_id = p_user and w.period = public.cube_now_period() - 1) as rank) a
$$;

-- Closes every finished period that is still open, oldest first, and hands the 1st-place icon over. Safe to call at any
-- time and by several at once.
create or replace function public.cube_settle() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare cur int := public.cube_now_period(); p int; champ uuid;
begin
  if exists (select 1 from public.cube_periods where period = cur - 1) then return; end if;
  perform pg_advisory_xact_lock(hashtext('cube:settle'));
  if exists (select 1 from public.cube_periods where period = cur - 1) then return; end if;
  for p in select distinct r.period from public.cube_runs r where r.period < cur and not exists (select 1 from public.cube_periods x where x.period = r.period)
           union select cur - 1 order by 1 loop
    insert into public.cube_periods (period, starts, ends, players)
    values (p, public.cube_period_start(p), public.cube_period_start(p) + 2, (select count(*)::int from public.cube_rows(p)));
    insert into public.cube_awards (period, rank, user_id, ms, no, turns)
    select p, c.rnk, c.user_id, c.ms, c.no, c.turns from public.cube_rows(p) c where c.rnk <= 10;
  end loop;
  select a.user_id into champ from public.cube_awards a where a.period = cur - 1 and a.rank = 1;
  update public.profile_icons set revoked_at = now() where icon = 'cb-king' and revoked_at is null and user_id is distinct from champ;
  if champ is not null then perform public.grant_icon(champ, 'cb-king'); end if;
end $$;

create or replace function public.cube_ms_since(p_at timestamptz) returns integer language sql volatile as $$
  select least(2000000000, extract(epoch from clock_timestamp() - p_at) * 1000)::int
$$;

-- Ends a run that was not solved (idempotent).
create or replace function public.cube_end(p_run public.cube_runs, p_ended text, p_steps jsonb default null, p_pace jsonb default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_run.finished_at is not null then return; end if;
  update public.cube_runs set finished_at = clock_timestamp(), ended = p_ended, pace = p_pace,
         server_ms = case when p_run.go_at is not null then public.cube_ms_since(p_run.go_at) end,
         steps = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 8000 then p_steps end
   where id = p_run.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (p_run.id, p_run.user_id, 'puzzle_cube', 'solo', 'loss', jsonb_build_object('mode', 'challenge', 'no', p_run.no, 'ended', p_ended))
  on conflict (id) do nothing;
end $$;

create or replace function public.cube_rank_json(p_period integer, p_limit integer, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', c.rnk, 'name', coalesce(nullif(btrim(p.nickname), ''), 'Player'), 'stone', public.effective_stone(c.user_id),
           'ms', c.ms, 'no', c.no, 'turns', c.turns, 'solves', c.solves, 'me', coalesce(c.user_id = uid, false)) order by c.rnk), '[]'::jsonb)
    from public.cube_rows(p_period) c join public.profiles p on p.id = c.user_id where c.rnk <= p_limit
$$;

-- ------------------------------------------------------------------ 3. RPCs

-- The lobby: the period and its ranking, the caller's standing, designs and last runs, the last period's top ten.
create or replace function public.cube_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); cur int; v jsonb;
begin
  begin perform public.cube_settle(); exception when others then raise warning 'cube_settle: %', sqlerrm; end;
  cur := public.cube_now_period();
  select jsonb_build_object(
    'period', cur, 'starts', public.cube_period_start(cur), 'ends', public.cube_period_start(cur) + 2,
    'closesAt', (extract(epoch from ((public.cube_period_start(cur) + 3)::timestamp at time zone 'Asia/Seoul')) * 1000)::bigint,
    'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'ready', exists (select 1 from public.cube_config) and exists (select 1 from public.cube_scrambles),
    'cubes', (select count(*)::int from public.cube_scrambles),
    'ranking', public.cube_rank_json(cur, 50, uid),
    'players', (select count(*)::int from public.cube_rows(cur)),
    'me', (select jsonb_build_object('rank', c.rnk, 'ms', c.ms, 'no', c.no, 'turns', c.turns, 'solves', c.solves) from public.cube_rows(cur) c where uid is not null and c.user_id = uid),
    'last', (select coalesce(jsonb_agg(jsonb_build_object('rank', a.rank, 'ms', a.ms, 'no', a.no,
                       'name', case when a.user_id is not null then coalesce(nullif(btrim(p.nickname), ''), 'Player') end,
                       'stone', case when a.user_id is not null then public.effective_stone(a.user_id) end,
                       'me', coalesce(a.user_id = uid, false)) order by a.rank), '[]'::jsonb)
               from public.cube_awards a left join public.profiles p on p.id = a.user_id where a.period = cur - 1),
    'designs', to_jsonb(public.cube_designs(uid)),
    'best', (select jsonb_build_object('ms', r.ms, 'no', r.no) from public.cube_runs r
              where uid is not null and r.user_id = uid and r.ended = 'solved' and r.flag is null and not r.void order by r.ms limit 1),
    'solved', (select count(distinct r.no)::int from public.cube_runs r where uid is not null and r.user_id = uid and r.ended = 'solved' and r.flag is null and not r.void),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('no', r.no, 'ms', r.ms, 'turns', r.turns, 'at', r.finished_at, 'ended', r.ended, 'flag', r.flag is not null or r.void) order by r.shown_at desc), '[]'::jsonb)
               from (select * from public.cube_runs r where uid is not null and r.user_id = uid and r.finished_at is not null order by r.shown_at desc limit 12) r))
  into v;
  return v;
end $$;

-- The ranking of any period, past ones included.
create or replace function public.cube_ranking(p_period integer default null, p_limit integer default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('period', x.p, 'starts', public.cube_period_start(x.p), 'ends', public.cube_period_start(x.p) + 2,
           'players', (select count(*)::int from public.cube_rows(x.p)), 'ranking', public.cube_rank_json(x.p, least(greatest(coalesce(p_limit, 50), 1), 100), auth.uid()))
    from (select coalesce(p_period, public.cube_now_period()) as p) x
$$;

-- A cube to solve against the clock. Ends the member's open run.
create or replace function public.cube_start() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.cube_member(); r public.cube_runs; c public.cube_scrambles; s int := floor(random() * 24)::int; quits int; last_quit timestamptz; wait int;
begin
  if not public.rate_ok(public.rate_ip_key('cube'), 240, interval '1 hour') then raise exception 'rate'; end if;
  perform pg_advisory_xact_lock(hashtext('cube:' || uid));
  if not exists (select 1 from public.cube_scrambles) then raise exception 'not_ready'; end if;
  for r in select * from public.cube_runs where user_id = uid and finished_at is null for update loop perform public.cube_end(r, 'left'); end loop;
  if (select count(*) from public.cube_runs x where x.user_id = uid and x.shown_at >= (public.kst_today()::timestamp at time zone 'Asia/Seoul')) >= public.cube_cfg('day_starts') then
    return jsonb_build_object('error', 'day_limit');   -- return, not raise: the run left just now must stay ended
  end if;
  -- cubes put down unsolved in the last hour: a few are free, then each one makes the next start wait
  select count(*)::int, max(x.finished_at) into quits, last_quit from public.cube_runs x
   where x.user_id = uid and x.ended in ('left', 'giveup', 'slow') and x.finished_at > now() - interval '1 hour'
     and x.finished_at > coalesce((select max(y.finished_at) from public.cube_runs y where y.user_id = uid and y.ended = 'solved'), '-infinity');
  if quits > public.cube_cfg('quit_free') then
    wait := ceil(least(600, public.cube_cfg('quit_wait_s') * (quits - public.cube_cfg('quit_free'))) - extract(epoch from clock_timestamp() - last_quit))::int;
    if wait > 0 then return jsonb_build_object('error', 'cooldown', 'wait', wait); end if;
  end if;
  select x.* into c from public.cube_scrambles x
    left join (select y.no, count(*) as n from public.cube_runs y where y.user_id = uid group by y.no) seen on seen.no = x.no
   order by coalesce(seen.n, 0), random() limit 1;
  insert into public.cube_runs (user_id, no, sym, state) values (uid, c.no, s, public.cube_orient(c.state, s)) returning * into r;
  return jsonb_build_object('id', r.id, 'no', r.no, 'state', r.state, 'lookMs', 15000);
end $$;

-- The clock starts: at the first turn, or when the look is over. p_ago = how long before this call it started (a slow or
-- repeated call must not shorten or refuse the solve): saying less than the truth is the same as calling late, saying
-- more only makes the time longer. A late call counts from where the look had to end.
create or replace function public.cube_go(p_run uuid, p_ago integer default 0) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.cube_runs;
begin
  update public.cube_runs set go_at = greatest(shown_at, least(clock_timestamp() - make_interval(secs => greatest(coalesce(p_ago, 0), 0)::float8 / 1000),
                                                               shown_at + make_interval(secs => (15000 + public.cube_cfg('look_grace_ms'))::float8 / 1000)))
   where id = p_run and user_id = auth.uid() and finished_at is null and go_at is null returning * into r;
  return jsonb_build_object('ok', r.id is not null);
end $$;

create or replace function public.cube_giveup(p_run uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.cube_runs;
begin
  select * into r from public.cube_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  perform public.cube_end(r, 'giveup');
  return jsonb_build_object('ok', true);
end $$;

-- The solve. p_steps = [move, ms, …], ms from the start of the clock.
create or replace function public.cube_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.cube_runs; rep jsonb; v_server int; v_ms int; v_flag text; cur int; badges text[] := '{}';
        prev_ms int; prev_rank int; my_rank int; v_players int; rec_ms int; rec_name text; v_out jsonb;
begin
  select * into r from public.cube_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return coalesce(r.outcome, jsonb_build_object('ok', false, 'why', 'over')); end if;  -- sent twice: the same answer
  -- no start stamp: the clock ran from the moment the cube was shown
  v_server := public.cube_ms_since(coalesce(r.go_at, r.shown_at));
  if v_server > public.cube_cfg('max_run_ms') then
    perform public.cube_end(r, 'slow', p_steps);
    return jsonb_build_object('ok', false, 'why', 'slow');
  end if;
  rep := public.cube_replay(r.state, p_steps, v_server + public.cube_cfg('early_ms')::int, public.cube_cfg('max_turns')::int, public.cube_cfg('burst_n')::int);
  if not (rep ->> 'ok')::boolean then
    perform public.cube_end(r, 'bad', p_steps, rep);
    return jsonb_build_object('ok', false, 'why', rep ->> 'why');
  end if;
  if not (rep ->> 'solved')::boolean then return jsonb_build_object('ok', false, 'why', 'unsolved'); end if;  -- the run stays open
  v_ms := (rep ->> 'last')::int;
  if v_server - v_ms > public.cube_cfg('slack_ms') then v_ms := v_server; end if;
  v_flag := public.cube_pace(rep, v_ms);
  cur := public.cube_now_period();
  begin perform public.cube_settle(); exception when others then raise warning 'cube_settle: %', sqlerrm; end;
  select c.ms, c.rnk into prev_ms, prev_rank from public.cube_rows(cur) c where c.user_id = uid;
  select x.ms, coalesce(nullif(btrim(p.nickname), ''), 'Player') into rec_ms, rec_name
    from public.cube_runs x join public.profiles p on p.id = x.user_id
   where x.no = r.no and x.ended = 'solved' and x.flag is null and not x.void and p.show_in_hall order by x.ms, x.finished_at limit 1;
  update public.cube_runs set finished_at = clock_timestamp(), ended = 'solved', period = cur, ms = v_ms, server_ms = v_server,
         turns = (rep ->> 'turns')::int, steps = p_steps, flag = v_flag, pace = rep where id = r.id;
  if v_flag is null then
    begin
      if public.grant_badge(uid, 'cb-clear') then badges := badges || 'cb-clear'::text; end if;
    exception when others then null;   -- a badge never stops the solve
    end;
  end if;
  select c.rnk into my_rank from public.cube_rows(cur) c where c.user_id = uid;
  select count(*)::int into v_players from public.cube_rows(cur);
  v_out := jsonb_build_object('ok', true, 'no', r.no, 'ms', v_ms, 'turns', (rep ->> 'turns')::int, 'flag', v_flag is not null, 'period', cur,
    'prevMs', prev_ms, 'best', v_flag is null and (prev_ms is null or v_ms < prev_ms), 'rank', my_rank, 'prevRank', prev_rank, 'players', v_players,
    'recordMs', rec_ms, 'recordBy', rec_name, 'record', v_flag is null and (rec_ms is null or v_ms < rec_ms), 'badges', to_jsonb(badges));
  update public.cube_runs set outcome = v_out where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'puzzle_cube', 'solo', 'win', jsonb_build_object('mode', 'challenge', 'no', r.no, 'durationMs', v_ms, 'turns', (rep ->> 'turns')::int, 'period', cur, 'flag', v_flag))
  on conflict (id) do nothing;
  return v_out;
end $$;

-- For the operator (psql only): takes a ranked run out of the rankings (or puts it back).
create or replace function public.cube_void(p_run uuid, p_void boolean default true) returns void
language sql security definer set search_path = public as $$
  update public.cube_runs set void = p_void where id = p_run;
  update public.game_results set detail = case when p_void then detail || '{"voided": true}' else detail - 'voided' end where id = p_run and game = 'puzzle_cube';
$$;

-- Access: helpers for nobody, RPCs as below.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'cube\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.cube_lobby(), public.cube_ranking(integer, integer) to anon, authenticated;
grant execute on function public.cube_start(), public.cube_go(uuid, integer), public.cube_giveup(uuid), public.cube_finish(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'cb-(clear|king)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'puzzle_cube: % has no %', t, c; end if;
    if position('''puzzle_cube''' in def) > 0 then continue; end if;
    if position('''parking''::text' in def) = 0 then raise exception 'puzzle_cube: % does not list parking', c; end if;
    def := replace(def, '''parking''::text', '''parking''::text, ''puzzle_cube''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'puzzle_cube: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  -- cb-king is lent (grant_icon), like the crowns; only cb-clear is a badge
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('cb-clear' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'puzzle_cube: unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;', '    when p_icon = ''cb-clear'' then 68' || chr(10) || '    else null end;');
    execute def;
  end if;
end $$;

-- Patches a function in place; a function that already names the cube was patched before.
create or replace function pg_temp.cb_patch(p_sig text, p_from text, p_to text) returns void language plpgsql as $$
declare def text := pg_get_functiondef(p_sig::regprocedure);
begin
  if position('puzzle_cube' in def) > 0 or position('cube_' in def) > 0 then return; end if;
  if position(p_from in def) = 0 then raise exception 'puzzle_cube: % has changed (% not found)', p_sig, p_from; end if;
  execute replace(def, p_from, p_to);
end $$;
select pg_temp.cb_patch('public.count_play(text, text)', '''parking'', ', '''parking'', ''puzzle_cube'', ');
-- 퍼즐띵크 큐브 board: this period's best times; score = the time in ms (SMALLER is better, rnk already says so), sub = the cube's number.
select pg_temp.cb_patch('public.challenge_rows(text)', E'from public.parking_owner_rows() k where p_board = ''parking''',
  E'from public.parking_owner_rows() k where p_board = ''parking''\n  union all\n  select q.user_id, q.ms, q.no::int, q.rnk from public.cube_rows(public.cube_now_period()) q where p_board = ''puzzle_cube''');
select pg_temp.cb_patch('public.my_game_ranks()', '(''parking'', ''parking'')', '(''parking'', ''parking''), (''puzzle_cube'', ''puzzle_cube'')');
select pg_temp.cb_patch('public.rank_snapshot_ensure()', '''parking'', ', '''parking'', ''puzzle_cube'', ');
select pg_temp.cb_patch('public.icon_tick()', '  perform public.refresh_open_tops();',
  E'  perform public.refresh_open_tops();\n  begin perform public.cube_settle(); exception when others then raise warning ''cube_settle: %'', sqlerrm; end;');

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare f text; c text; s text; rep jsonb; k int; solved constant text := repeat('U', 9) || repeat('R', 9) || repeat('F', 9) || repeat('D', 9) || repeat('L', 9) || repeat('B', 9);
begin
  foreach f in array array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_snapshot_ensure()', 'public.icon_tick()'] loop
    if position('cube' in pg_get_functiondef(f::regprocedure)) = 0 then raise exception 'puzzle_cube: % not patched', f; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if not 'cb-king' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or not 'cb-clear' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''')
       or 'cb-x' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') then
      raise exception 'puzzle_cube: % does not take the cube icons', c;
    end if;
  end loop;
  if public.badge_rank('cb-clear') <> 68 or public.badge_rank('cb-king') is not null then raise exception 'puzzle_cube: badge_rank'; end if;
  -- one R turn as the page draws it; every turn four times and every way of holding is home again; the sexy move six times
  if public.cube_turn(solved, 3) <> 'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB' then raise exception 'puzzle_cube: R'; end if;
  for k in 0 .. 17 loop
    s := public.cube_turn(public.cube_turn(public.cube_turn(public.cube_turn(solved, k), k), k), k);
    if s <> solved then raise exception 'puzzle_cube: turn %', k; end if;
  end loop;
  if (select count(distinct public.cube_orient(public.cube_turn(public.cube_turn(solved, 3), 0), g)) from generate_series(0, 23) g) <> 24 then raise exception 'puzzle_cube: 24 ways'; end if;
  if exists (select 1 from generate_series(0, 23) g where not public.cube_solved(public.cube_orient(solved, g))) then raise exception 'puzzle_cube: orient'; end if;
  rep := public.cube_replay(public.cube_turn(public.cube_turn(solved, 5), 2), '[0, 100, 3, 400]'::jsonb, 5000, 100, 2);  -- R' U' undone by U R
  if not (rep ->> 'solved')::boolean or (rep ->> 'turns')::int <> 2 or (rep ->> 'burst')::int <> 300 then raise exception 'puzzle_cube: replay %', rep; end if;
  if (public.cube_replay(solved, '[0, 100, 3, 50]'::jsonb, 5000, 100, 2) ->> 'ok')::boolean then raise exception 'puzzle_cube: time runs back'; end if;
  if (public.cube_replay(solved, '[3, 1, 12, 2, 5, 3]'::jsonb, 5000, 100, 2) ->> 'turns')::int <> 1 then raise exception 'puzzle_cube: R L R'' is one turn'; end if;
  rep := public.cube_replay(public.cube_turn(public.cube_turn(solved, 5), 12), '[3, 100, 14, 100]'::jsonb, 5000, 100, 2);  -- both sides at the same moment
  if not (rep ->> 'solved')::boolean or (rep ->> 'beats')::int <> 1 or rep -> 'burst' <> 'null'::jsonb then raise exception 'puzzle_cube: two layers at once %', rep; end if;
  if public.cube_period('2026-12-23') <> 1 or public.cube_period('2026-12-24') <> 2 or public.cube_period('2026-12-20') <> 0 or public.cube_period_start(2) <> '2026-12-24' then raise exception 'puzzle_cube: period'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
