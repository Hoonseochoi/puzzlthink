-- 퍼즐띵크 지역대전 (PUZZLTHINK Region War; owner, 12/20): the 11×11 region map, now with three games mixed on one board.
-- The map, the teams, taking and holding cells (empty: anywhere; another region's: next to my land; my own: a better
-- record), retakes, the season's end (winner, throne, kings, champs) and the icons stay as they were. What changes:
--
--   · every cell has a game (rw_cells.game), dealt at random when the season opens (rw_pt_fill, rw_settings.pt_mix):
--       fog      안개 슬리더   (fog_runs mode 'region', checked move by move by fog_move; one try + retakes, as before)
--                 8×8 ·1 pt (44 cells), 9×9 ·2 pt (11), 10×10 ·3 pt (7), 11×11 ·4 pt (4)
--       slither  슬리더링크    (slither_runs kind 'region', no seed in the page, replayed by slither-finish; one try + retakes)
--                 11×11 ·2 pt (18), 12×12 ·3 pt (8), 13×13 ·4 pt (4)          (N×N cells = N+1 dots)
--       td       3개의 문      (td_runs with rw_season / rw_idx, unranked; unlimited runs, no daily cap)  ·1 pt (24)
--     and the throne (idx 60): 슬리더링크 13×13, rw_settings.pt_throne_score (5).
--     rw_cells.dots: fog / slither = cells per side + 1 (as before); td = 0.
--   · 3개의 문 cells: a run takes the cell the moment it passes the room the cell needs: 5 on an empty cell, and on a held
--     cell one more than its record (never under 5). Later rooms of the same run raise its record. The record is the
--     rooms reached (higher is better): for td cells rw_cells.holder_ms and rw_log.ms / prev_ms hold rooms, not ms.
--     The doors are drawn by the server (td_pick), so there is no answer to leak.
--   · line bonus: for each region, every straight run of its cells (row, column or either diagonal) scores
--     floor(length / 5) × 5 points (rw_settings.line_len 5, line_bonus 5): a run of 5–9 is +5, a run of 10–11 is +10.
--     Each direction counts on its own, so one cell can be in a row run and a column run. A run is counted once
--     (not every window of 5 inside it), so a long line is worth what two separate lines of the same cells would be.
--     Live in rw_state / rw_glance; kept at the end in rw_results.bonus (rw_results.score includes it).
--   · new icon rw-pt1 「퍼즐띵크 지역대전 1위 지역」: in PUZZLTHINK seasons it goes where rw-win went (every member of the
--     winning region who played a cell that season). Prestige: just above rw-win.
--   · the current season is the open one (starts_at <= now < ends_at), no longer "the season whose id is this week's
--     Monday", so a season can start mid-week (the cut-over below). Weekly seasons still open on Monday 00:00 KST.
--   · rw_pt_cutover(at, end): ends the running season early at `at` (finalized as usual: winner, throne, icons) and
--     opens the first PUZZLTHINK season from `at`, id = the KST date of `at` (the first free date from it), ending on
--     the first Monday 00:00 KST at least 3 days after `at` (or `end`). `at` may be in the future: the old season
--     then runs until `at` and the new one opens by itself (rw_tick / any page). Idempotent. Service role only.
--     scripts/region-war/pt-cutover.sh runs it.
--
-- Without the cut-over, the next weekly season (from rw_settings.pt_from = 20261221) opens as a PUZZLTHINK season by itself.
-- rw_settings.fog_from stays; a PUZZLTHINK season wins over it.
--
-- Pools (nothing secret in this file): fog boards come from fog_boards (purpose 'region', then unused 'map' boards of the
-- same size, then the next size up); slither seeds from the private part of rw_seed_pool (rw_pt_seed: never-used seeds
-- loaded from reports/, a fresh random seed when short; the public seeds of 20271217500000 are never used again). Neither is ever empty-fatal: a cell that can't get a board becomes a 3개의 문 cell (1 pt), so opening a
-- season (rw_tick, rw_state) never fails. Fill the pools from reports/ (not in this repository) before the cut-over.
--
-- Replaced from their LIVE definitions of 2026-12-20 (each guarded: the live body must still be the one this file was
-- written against, or already this file's): rw_create_season, rw_ensure_season, rw_finalize, rw_glance, rw_history,
-- rw_icon_rank, rw_start, rw_state, rw_rebuild_season, rw_fog_board, rw_new_seed (skips private seeds).
-- New: rw_pt_seed, rw_pt_fill, rw_pt_fog_board, rw_line_runs, rw_team_bonus, rw_td_start, rw_td_take, rw_td_pick (browser),
-- rw_pt_cutover. Columns: rw_cells.game, rw_seasons.mode, rw_results.bonus, rw_seed_pool.private, td_runs.rw_season / rw_idx,
-- rw_settings.pt_from / pt_mix / pt_throne_score / line_len / line_bonus. CHECKs: profile_icons / stone_choices + rw-pt1.
--
-- Order: after 20271229170000. One transaction, idempotent. Deploy the browser code with it (an old page shows a
-- 3개의 문 cell as a plain cell and can't play it).

begin;
set local lock_timeout = '4s';

-- ─── 0. the live functions must still be the ones this file replaces ─────────────────────────────────────────────
do $$
declare r record; v_def text; v_md5 text;
begin
  for r in select * from (values
      ('public.rw_create_season(integer,timestamp with time zone,timestamp with time zone)', '1886ad759c6a104549169b77908c0d21'),
      ('public.rw_ensure_season()', '8b1fdd5e0633412beb1dd879b66248f7'),
      ('public.rw_finalize(integer)', '8ea059e36801a28b4411c54c408d304d'),
      ('public.rw_glance()', '005ef5c6844d2dc95c232a63d4036afd'),
      ('public.rw_history(integer)', '510d57019e5eaff8ecaa11b698f9d739'),
      ('public.rw_icon_rank(text)', 'c2d7da04fb57a40db23b766b9aff6972'),
      ('public.rw_start(integer)', '2a0d5586a46baf615a993db2e5df45cd'),
      ('public.rw_state()', 'e2cf68853407df7acd90a469e8f2eb14'),
      ('public.rw_rebuild_season(integer)', '0581c50da7aa2ad4fa4be702ea02b7e4'),
      ('public.rw_fog_board(smallint)', 'ccbc131c9690fbb66bbbfa46d2cedf92'),
      ('public.rw_new_seed(smallint,integer)', '9140487ea880fdb455bc03e54cd0d971')) as t(fn, want)
  loop
    v_def := pg_get_functiondef(r.fn::regprocedure);
    v_md5 := md5(v_def);
    if v_md5 <> r.want and position('pt_region_war' in v_def) = 0 then
      raise exception '% changed since this file was written (md5 %); merge the change into this file first', r.fn, v_md5;
    end if;
  end loop;
end $$;

-- ─── 1. columns and settings ─────────────────────────────────────────────────────────────────────────────────────
alter table public.rw_cells add column if not exists game text;
alter table public.rw_cells drop constraint if exists rw_cells_game_check;
alter table public.rw_cells add constraint rw_cells_game_check check (game is null or game in ('fog', 'slither', 'td'));
alter table public.rw_seasons add column if not exists mode text;
alter table public.rw_seasons drop constraint if exists rw_seasons_mode_check;
alter table public.rw_seasons add constraint rw_seasons_mode_check check (mode is null or mode = 'pt');
alter table public.rw_results add column if not exists bonus integer not null default 0;

alter table public.td_runs add column if not exists rw_season integer;
alter table public.td_runs add column if not exists rw_idx smallint;
create index if not exists td_runs_rw on public.td_runs (rw_season, rw_idx) where rw_season is not null;

alter table public.rw_settings add column if not exists pt_from integer not null default 20261221;
-- the deal of a PUZZLTHINK season's 120 non-throne cells: [game, cells per side (0 for td), how many, points]
alter table public.rw_settings add column if not exists pt_mix jsonb not null default
  '[["fog",8,44,1],["fog",9,11,2],["fog",10,7,3],["fog",11,4,4],["slither",11,18,2],["slither",12,8,3],["slither",13,4,4],["td",0,24,1]]';
alter table public.rw_settings add column if not exists pt_throne_score smallint not null default 5;
alter table public.rw_settings add column if not exists line_len smallint not null default 5;
alter table public.rw_settings add column if not exists line_bonus smallint not null default 5;
-- 13×13 slitherlink cells (14 dots) take their seeds from the pool too
-- Seeds loaded from reports/ (never committed) are marked private. The seeds written into 20271217500000 are public
-- (with the generator in this repository they give the answer), so a PUZZLTHINK season never uses them.
alter table public.rw_seed_pool add column if not exists private boolean not null default false;
update public.rw_settings set pool_dots = array(select distinct unnest(pool_dots || '{14}'::smallint[]) order by 1)
 where not (14 = any (pool_dots));

-- ─── 2. icon id rw-pt1 (from the LIVE CHECK definitions, once) ───────────────────────────────────────────────────
do $$
declare r record;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check') and c.connamespace = 'public'::regnamespace
  loop
    if position('|rw-pt1' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'unexpected definition of %: %', r.conname, r.def; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, replace(r.def, ')$''::text', '|rw-pt1)$''::text'));
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and connamespace = 'public'::regnamespace and pg_get_constraintdef(oid) like '%|rw-pt1)$%') <> 2 then
    raise exception 'icon id constraints were not extended';
  end if;
end $$;

create or replace function public.rw_icon_rank(p_icon text)
returns integer language sql immutable set search_path = public as $$
  /* pt_region_war: rw-pt1 just above rw-win */
  select array_position(array['rw-join', 'rw-badge', 'rw-king', 'rw-win', 'rw-pt1', 'rw-champ-3', 'rw-champ-2', 'rw-champ-1', 'rw-throne'], p_icon);
$$;

-- ─── 3. boards for a season ──────────────────────────────────────────────────────────────────────────────────────
/** An unused fog board of n×n for a region cell (or a retake): the region pool first, then the 새로운 맵 pool. */
create or replace function public.rw_pt_fog_board(p_n integer)
returns integer language plpgsql security definer set search_path = public as $$
declare b int;
begin
  select x.id into b from public.fog_boards x where x.purpose in ('region', 'map') and x.n = p_n and not x.used
   order by (x.purpose = 'region') desc, random() limit 1 for update skip locked;
  if b is not null then update public.fog_boards set used = true where id = b; end if;
  return b;
end $$;

/** A fog board for a cell of `p_dots` dots (n = dots − 1). Since 12/20 it falls back to the 새로운 맵 pool. */
create or replace function public.rw_fog_board(p_dots smallint)
returns integer language plpgsql security definer set search_path = public as $$
begin
  /* pt_region_war */
  return public.rw_pt_fog_board(p_dots - 1);
end $$;

/** A seed for an older season's board (rw_settings.pool_dots from the public pool, least recently used), else random. */
create or replace function public.rw_new_seed(p_dots smallint, p_season integer)
returns bigint language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; v_seed bigint;
begin
  /* pt_region_war: private seeds are kept for PUZZLTHINK seasons (rw_pt_seed) */
  select * into s from public.rw_settings where id;
  if p_dots = any (s.pool_dots) then
    select p.seed into v_seed from public.rw_seed_pool p
     where p.dots = p_dots and not p.private and p.used_season is distinct from p_season
     order by p.used_season nulls first, random() limit 1;
    if v_seed is not null then update public.rw_seed_pool set used_season = p_season where dots = p_dots and seed = v_seed; return v_seed; end if;
  end if;
  return floor(random() * 2000000000)::bigint;
end $$;

/**
 * A seed for a PUZZLTHINK slitherlink board: a private pool seed never used before (they build quickly), else a random
 * one made here (it never leaves the server; a big random board may take the Edge Function a few seconds to build).
 */
create or replace function public.rw_pt_seed(p_dots integer, p_season integer)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_seed bigint;
begin
  select p.seed into v_seed from public.rw_seed_pool p where p.private and p.dots = p_dots and p.used_season is null
   order by random() limit 1 for update skip locked;
  if v_seed is not null then
    update public.rw_seed_pool set used_season = p_season where dots = p_dots and seed = v_seed;
    return v_seed;
  end if;
  return floor(random() * 2000000000)::bigint;
end $$;

/**
 * Deals a PUZZLTHINK season's board: the throne a 13×13 슬리더링크, the other 120 cells shuffled from rw_settings.pt_mix.
 * A fog cell whose size has no board left takes the next size up (same points); with none at all it becomes a
 * 3개의 문 cell (1 pt). Never raises for a short pool.
 */
create or replace function public.rw_pt_fill(p_season integer)
returns void language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; d record; v_board int; v_n int; v_cid text; v_game text; v_score int;
begin
  select * into s from public.rw_settings where id;
  update public.rw_seasons set mode = 'pt', fog = false where id = p_season;
  for d in
    with deal as (
      select (e ->> 0) as game, (e ->> 1)::int as n, (e ->> 3)::int as score
        from jsonb_array_elements(s.pt_mix) e cross join lateral generate_series(1, greatest((e ->> 2)::int, 0))
    ), dealt as (select deal.*, row_number() over (order by random()) as k from deal),
    slots as (select c.idx, row_number() over (order by c.idx) as k from public.rw_cells c where c.season = p_season and c.idx <> 60)
    select sl.idx, coalesce(dl.game, 'td') as game, coalesce(dl.n, 0) as n, coalesce(dl.score, 1) as score
      from slots sl left join dealt dl on dl.k = sl.k
    union all select 60, 'slither', 13, s.pt_throne_score
    order by 1
  loop
    v_game := d.game; v_n := d.n; v_score := d.score; v_board := null; v_cid := null;
    if v_game = 'fog' then
      while v_board is null and v_n <= 13 loop
        v_board := public.rw_pt_fog_board(v_n);
        if v_board is null then v_n := v_n + 1; end if;
      end loop;
      if v_board is null then v_game := 'td'; v_n := 0; v_score := 1; end if;
    elsif v_game = 'slither' then
      v_cid := 'rw' || p_season || '-' || lpad(d.idx::text, 3, '0');
      insert into public.slither_challenges (id, seed, dots) values (v_cid, public.rw_pt_seed(v_n + 1, p_season), v_n + 1)
      on conflict (id) do nothing;
    else
      v_game := 'td'; v_n := 0;
    end if;
    update public.rw_cells
       set game = v_game, dots = case when v_game = 'td' then 0 else v_n + 1 end, score = v_score, fog_board = v_board, challenge_id = v_cid
     where season = p_season and idx = d.idx;
  end loop;
end $$;

create or replace function public.rw_create_season(p_id integer, p_start timestamp with time zone, p_end timestamp with time zone)
returns void language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; c record; v_cid text;
begin
  /* pt_region_war: from rw_settings.pt_from on, a PUZZLTHINK season (three games, rw_pt_fill) */
  select * into s from public.rw_settings where id;
  insert into public.rw_seasons (id, starts_at, ends_at, teams)
  values (p_id, p_start, p_end, (select coalesce(array_agg(t.id order by t.sort), '{}') from public.rw_teams t where t.active));
  insert into public.rw_cells (season, idx, ring, dots, score)
  select p_id, g.i, g.ring, s.ring_dots[g.ring + 1], case when g.i = 60 then s.throne_score else 1 end
    from (select i, greatest(abs(i / 11 - 5), abs(i % 11 - 5)) as ring from generate_series(0, 120) i) g;
  if p_id >= s.pt_from then perform public.rw_pt_fill(p_id); return; end if;
  -- 안개 boards from rw_settings.fog_from on, when the pool has enough of them (20271226200000_rw_fog_season.sql)
  if p_id >= s.fog_from and public.rw_fog_fill(p_id) then return; end if;
  for c in select x.idx, x.dots from public.rw_cells x where x.season = p_id order by x.idx loop
    v_cid := 'rw' || p_id || '-' || lpad(c.idx::text, 3, '0');
    insert into public.slither_challenges (id, seed, dots) values (v_cid, public.rw_new_seed(c.dots, p_id), c.dots);
    update public.rw_cells set challenge_id = v_cid where season = p_id and idx = c.idx;
  end loop;
end $$;

/**
 * The season being played now: the open one (started, not ended). Finishes seasons that ended; opens this week's
 * (Monday 00:00 KST) when none is open and it doesn't exist yet. With none open and this week's already played
 * (it was ended early and the next hasn't started), the latest season that has started.
 */
create or replace function public.rw_ensure_season()
returns integer language plpgsql security definer set search_path = public as $$
declare v_start timestamptz; v_id integer; x record;
begin
  /* pt_region_war: the open season, not this week's Monday id */
  select id into v_id from public.rw_seasons where finalized_at is null and starts_at <= now() and ends_at > now() order by starts_at desc limit 1;
  if v_id is not null and not exists (select 1 from public.rw_seasons where finalized_at is null and ends_at <= now()) then
    return v_id;
  end if;
  perform pg_advisory_xact_lock(hashtext('public.rw_season'));
  for x in select id from public.rw_seasons where finalized_at is null and ends_at <= now() order by id loop
    perform public.rw_finalize(x.id);
  end loop;
  select id into v_id from public.rw_seasons where finalized_at is null and starts_at <= now() and ends_at > now() order by starts_at desc limit 1;
  if v_id is not null then return v_id; end if;
  v_start := date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  v_id := to_char(v_start at time zone 'Asia/Seoul', 'YYYYMMDD')::integer;
  if not exists (select 1 from public.rw_seasons where id = v_id) then
    perform public.rw_create_season(v_id, v_start, v_start + interval '7 days');
    return v_id;
  end if;
  return (select x.id from public.rw_seasons x where x.starts_at <= now() order by x.starts_at desc limit 1);
end $$;

-- ─── 4. the line bonus ───────────────────────────────────────────────────────────────────────────────────────────
/**
 * Every maximal straight run of one region's cells at least rw_settings.line_len long: its team, first cell (the
 * end with the smaller row, then column), direction (0 →, 1 ↓, 2 ↘, 3 ↙) and length. PUZZLTHINK seasons only.
 */
create or replace function public.rw_line_runs(p_season integer)
returns table (team text, start_idx integer, dir integer, len integer)
language plpgsql stable security definer set search_path = public as $$
declare o text[]; v_min int; d int; r int; c int; rr int; cc int; k int; t text;
        dr int[] := '{0,1,1,1}'; dc int[] := '{1,0,1,-1}';
begin
  if not exists (select 1 from public.rw_seasons x where x.id = p_season and x.mode = 'pt') then return; end if;
  select greatest(line_len, 2) into v_min from public.rw_settings where id;
  select array_agg(x.owner order by x.idx) into o from public.rw_cells x where x.season = p_season;
  if o is null or array_length(o, 1) <> 121 then return; end if;
  for d in 1..4 loop
    for r in 0..10 loop
      for c in 0..10 loop
        t := o[r * 11 + c + 1];
        if t is null then continue; end if;
        rr := r - dr[d]; cc := c - dc[d];
        if rr between 0 and 10 and cc between 0 and 10 and o[rr * 11 + cc + 1] is not distinct from t then continue; end if;
        k := 0; rr := r; cc := c;
        while rr between 0 and 10 and cc between 0 and 10 and o[rr * 11 + cc + 1] is not distinct from t loop
          k := k + 1; rr := rr + dr[d]; cc := cc + dc[d];
        end loop;
        if k >= v_min then team := t; start_idx := r * 11 + c; dir := d - 1; len := k; return next; end if;
      end loop;
    end loop;
  end loop;
end $$;

/** Each region's line bonus now: floor(len / line_len) × line_bonus over its runs, and the runs ([start, dir, len]). */
create or replace function public.rw_team_bonus(p_season integer)
returns table (team text, bonus integer, lines jsonb)
language sql stable security definer set search_path = public as $$
  select l.team, sum((l.len / s.line_len) * s.line_bonus)::int,
         jsonb_agg(jsonb_build_array(l.start_idx, l.dir, l.len) order by l.start_idx, l.dir)
    from public.rw_line_runs(p_season) l cross join public.rw_settings s
   where s.id
   group by l.team;
$$;

-- ─── 5. 3개의 문 cells ───────────────────────────────────────────────────────────────────────────────────────────
/** What a 3개의 문 cell asks of a run now: 5 rooms on an empty cell, one more than its record otherwise (at least 5). */
create or replace function public.rw_td_need(c public.rw_cells)
returns integer language sql immutable as $$
  select case when c.owner is null or c.holder_ms is null then 5 else greatest(5, c.holder_ms + 1) end;
$$;

/** Starts a run on a 3개의 문 cell (from rw_start): unranked, tied to the cell; any number of runs, no daily cap. */
create or replace function public.rw_td_start(c public.rw_cells, p_team text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.td_runs;
begin
  if c.owner is not null and c.owner <> p_team and not exists (
       select 1 from public.rw_cells n
        where n.season = c.season and n.owner = p_team
          and (n.idx = c.idx - 11 or n.idx = c.idx + 11 or (n.idx = c.idx - 1 and c.idx % 11 > 0) or (n.idx = c.idx + 1 and c.idx % 11 < 10))) then
    raise exception 'not_adjacent';
  end if;
  -- one open 3개의 문 run per member (td_runs_one_open): an open one ends with the rooms it had
  for r in select * from public.td_runs where user_id = uid and finished_at is null for update loop
    perform public.td_end(r, 'left');
  end loop;
  update public.rw_members set tries = tries + 1 where season = c.season and user_id = uid;
  perform public.rw_grant(uid, 'rw-join');
  insert into public.td_runs (user_id, ranked, rw_season, rw_idx) values (uid, false, c.season, c.idx) returning * into r;
  return jsonb_build_object('td', true, 'run', r.id, 'idx', c.idx, 'season', c.season, 'team', p_team, 'owner', c.owner,
    'target', c.holder_ms, 'need', public.rw_td_need(c), 'holder', public.rw_name(c.holder), 'view', public.td_view(r));
end $$;

/**
 * After a room passed on a region run: takes the cell when the run has the rooms it needs (claim / capture / defend,
 * as on the other cells), or raises the record when this run already holds it. The record is the rooms reached.
 */
create or replace function public.rw_td_take(p_run uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.td_runs; c public.rw_cells; s public.rw_seasons; v_team text; v_kind text; v_need int; v_base jsonb;
begin
  select * into r from public.td_runs where id = p_run;
  if not found or r.rw_season is null then return jsonb_build_object('result', 'no_cell'); end if;
  select * into c from public.rw_cells where season = r.rw_season and idx = r.rw_idx for update;
  if not found or c.game is distinct from 'td' then return jsonb_build_object('result', 'no_cell'); end if;
  select * into s from public.rw_seasons where id = c.season;
  select m.team into v_team from public.rw_members m where m.season = c.season and m.user_id = r.user_id;
  v_need := public.rw_td_need(c);
  v_base := jsonb_build_object('idx', c.idx, 'season', c.season, 'team', v_team, 'score', c.score, 'rooms', r.rooms,
    'prev_team', c.owner, 'prev_rooms', c.holder_ms, 'prev_name', public.rw_name(c.holder), 'need', v_need);
  if now() >= s.ends_at or s.finalized_at is not null then return v_base || jsonb_build_object('result', 'season_over'); end if;
  if public.rw_is_blocked(r.user_id) then return v_base || jsonb_build_object('result', 'blocked'); end if;
  if v_team is null then return v_base || jsonb_build_object('result', 'no_team'); end if;
  if c.holder_run = r.id then
    -- this run holds the cell already: each further room raises its record (the take's log line follows it)
    if r.rooms > c.holder_ms then
      update public.rw_cells set holder_ms = r.rooms, record_at = now() where season = c.season and idx = c.idx;
      update public.rw_log set ms = r.rooms where season = c.season and idx = c.idx and run_id = r.id;
    end if;
    return v_base || jsonb_build_object('result', 'raise', 'need', r.rooms + 1);
  end if;
  if r.rooms < v_need then return v_base || jsonb_build_object('result', 'below'); end if;
  v_kind := case when c.owner is null then 'claim' when c.owner = v_team then 'defend' else 'capture' end;
  update public.rw_cells
     set owner = v_team, holder = r.user_id, holder_ms = r.rooms, holder_run = r.id, record_at = now(), holder_retry = false,
         owned_at = case when v_kind = 'defend' then owned_at else now() end
   where season = c.season and idx = c.idx;
  insert into public.rw_log (season, idx, kind, team, prev_team, user_id, run_id, ms, prev_ms, prev_user, retry)
  values (c.season, c.idx, v_kind, v_team, c.owner, r.user_id, r.id, r.rooms, c.holder_ms, c.holder, false);
  if v_kind in ('claim', 'capture') then perform public.rw_grant(r.user_id, 'rw-badge'); end if;
  return v_base || jsonb_build_object('result', v_kind, 'need', r.rooms + 1);
end $$;

/** A door on a region 3개의 문 run (the page calls this, not td_pick): the pick, plus what it did to the cell. */
create or replace function public.rw_td_pick(p_run uuid, p_door integer)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare res jsonb;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if not exists (select 1 from public.td_runs r where r.id = p_run and r.user_id = auth.uid() and r.rw_season is not null) then
    raise exception 'not_found';
  end if;
  res := public.td_pick(p_run, p_door);
  if res ? 'error' then return res; end if;
  if coalesce((res ->> 'pass')::boolean, false) then res := res || jsonb_build_object('region', public.rw_td_take(p_run)); end if;
  return res;
end $$;

-- ─── 6. starting a cell ──────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.rw_start(p_idx integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; v_team text; c public.rw_cells; ch public.slither_challenges; s public.rw_seasons; rid uuid; g public.rw_retries; v_cid text;
begin
  /* pt_region_war: a cell's own game (fog / td) before the season-wide fog flag */
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if public.rw_is_blocked(auth.uid()) then raise exception 'blocked'; end if;
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if now() >= s.ends_at or s.finalized_at is not null then raise exception 'season_over'; end if;
  v_team := public.rw_join(auth.uid(), v_season);
  select * into c from public.rw_cells where season = v_season and idx = p_idx for update;
  if not found then raise exception 'not_found'; end if;
  if c.game = 'td' then return public.rw_td_start(c, v_team); end if;
  if c.game = 'fog' or (c.game is null and s.fog) then return public.rw_fog_start(c, v_team); end if;
  if c.challenge_id is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = auth.uid()) then
    -- tried: only a retake earned by losing this cell, on a new board of its own
    select * into g from public.rw_retries x where x.season = v_season and x.idx = c.idx and x.user_id = auth.uid() and x.used_at is null
     order by x.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    perform public.slither_drop_saved(auth.uid());
    v_cid := 'rw' || v_season || '-' || lpad(c.idx::text, 3, '0') || '-r' || g.id;
    insert into public.slither_challenges (id, seed, dots, attempts)
    values (v_cid, case when s.mode = 'pt' then public.rw_pt_seed(c.dots, v_season) else public.rw_new_seed(c.dots, v_season) end, c.dots, 1) returning * into ch;
    update public.rw_retries set used_at = now(), challenge_id = v_cid where id = g.id;
    update public.rw_members set tries = tries + 1 where season = v_season and user_id = auth.uid();
    insert into public.slither_runs (challenge_id, user_id, kind) values (v_cid, auth.uid(), 'region') returning id into rid;
    return jsonb_build_object('run', rid, 'challenge', ch.id, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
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
  return jsonb_build_object('run', rid, 'challenge', ch.id, 'dots', ch.dots, 'idx', c.idx, 'season', v_season,
    'team', v_team, 'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', false);
end $$;

-- ─── 7. reading the map ──────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.rw_state()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; s public.rw_seasons; v_uid uuid := auth.uid(); v_member text; v_region text; v_prev integer;
begin
  /* pt_region_war: cells carry their game; standings carry the line bonus; the season its mode */
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  if v_uid is not null then
    select m.team into v_member from public.rw_members m where m.season = v_season and m.user_id = v_uid;
    select p.region into v_region from public.profiles p where p.id = v_uid;
  end if;
  select max(x.id) into v_prev from public.rw_seasons x where x.id <> v_season and x.starts_at < s.starts_at and x.finalized_at is not null;
  return jsonb_build_object(
    'season', jsonb_build_object('id', s.id, 'starts_at', s.starts_at, 'ends_at', s.ends_at, 'fog', s.fog, 'mode', s.mode, 'over', s.finalized_at is not null or s.ends_at <= now()),
    'now', now(),
    -- [idx, owner, dots, score, holder_ms (td: rooms), holder name, tried by me, held by me, a retake of mine waiting,
    --  record set on a retake, game]
    'cells', (select jsonb_agg(jsonb_build_array(c.idx, c.owner, c.dots, c.score, c.holder_ms, public.rw_name(c.holder),
                v_uid is not null and c.game is distinct from 'td'
                  and ((c.challenge_id is not null and exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = v_uid))
                    or (c.fog_board is not null and exists (select 1 from public.fog_runs f where f.mode = 'region' and f.rw_season = c.season and f.rw_idx = c.idx and f.user_id = v_uid and f.rw_retry is null))),
                v_uid is not null and c.holder = v_uid,
                v_uid is not null and c.game is distinct from 'td' and exists (select 1 from public.rw_retries g where g.season = c.season and g.idx = c.idx and g.user_id = v_uid and g.used_at is null),
                c.holder_retry,
                coalesce(c.game, case when c.fog_board is not null then 'fog' else 'slither' end)) order by c.idx)
                from public.rw_cells c where c.season = v_season),
    'teams', (select jsonb_agg(jsonb_build_object('team', x.id, 'score', x.score + x.bonus, 'cell_score', x.score, 'bonus', x.bonus, 'lines', x.lines,
                'cells', x.cells, 'captures', x.captures, 'members', x.members)
                order by x.score + x.bonus desc, x.cells desc, x.captures desc, x.sort)
                from (select t.id, t.sort,
                             coalesce((select sum(c.score) from public.rw_cells c where c.season = v_season and c.owner = t.id), 0)::int as score,
                             coalesce(b.bonus, 0) as bonus, coalesce(b.lines, '[]'::jsonb) as lines,
                             (select count(*) from public.rw_cells c where c.season = v_season and c.owner = t.id)::int as cells,
                             (select count(*) from public.rw_log l where l.season = v_season and l.team = t.id and l.kind in ('claim', 'capture'))::int as captures,
                             (select count(*) from public.rw_members m where m.season = v_season and m.team = t.id)::int as members
                        from public.rw_teams t left join public.rw_team_bonus(v_season) b on b.team = t.id
                       where t.id = any (s.teams)) x),
    -- each region's top three takers this season
    'mvp', (select coalesce(jsonb_agg(jsonb_build_object('team', z.team, 'name', public.rw_name(z.user_id), 'n', z.n, 'me', z.user_id = v_uid) order by z.team, z.rn), '[]'::jsonb)
              from (select y.*, row_number() over (partition by y.team order by y.n desc, y.last_at) as rn
                      from (select l.team, l.user_id, count(*)::int as n, max(l.at) as last_at from public.rw_log l
                             where l.season = v_season and l.kind in ('claim', 'capture') and l.user_id is not null group by l.team, l.user_id) y) z
             where z.rn <= 3),
    'news', (select coalesce(jsonb_agg(jsonb_build_object('at', n.at, 'kind', n.kind, 'team', n.team, 'prev_team', n.prev_team, 'name', public.rw_name(n.user_id),
               'idx', n.idx, 'ms', n.ms, 'prev_ms', n.prev_ms, 'retry', n.retry, 'prev_me', v_uid is not null and n.prev_user = v_uid,
               'game', (select c.game from public.rw_cells c where c.season = n.season and c.idx = n.idx)) order by n.id desc), '[]'::jsonb)
               from (select * from public.rw_log l where l.season = v_season order by l.id desc limit 15) n),
    'me', jsonb_build_object('signed_in', v_uid is not null, 'team', v_member, 'region', v_region,
            'captures', (select count(*) from public.rw_log l where l.season = v_season and l.user_id = v_uid and l.kind in ('claim', 'capture'))),
    'last', (select jsonb_build_object('season', x.id, 'winner', x.winner, 'throne', public.rw_name(x.throne_user), 'throne_team', x.throne_team, 'mode', x.mode,
               'kings', (select coalesce(jsonb_agg(jsonb_build_object('team', k.team, 'name', public.rw_name(k.user_id), 'n', k.captures)), '[]'::jsonb)
                           from public.rw_kings k where k.season = x.id),
               'champs', (select coalesce(jsonb_agg(jsonb_build_object('place', ch.place, 'name', public.rw_name(ch.user_id), 'n', ch.takes) order by ch.place), '[]'::jsonb)
                            from public.rw_champs ch where ch.season = x.id))
               from public.rw_seasons x where x.id = v_prev));
end $$;

create or replace function public.rw_glance()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_season integer; s public.rw_seasons;
begin
  /* pt_region_war: the leader counts the line bonus */
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  return jsonb_build_object('season', s.id, 'ends_at', s.ends_at, 'mode', s.mode,
    'owners', (select jsonb_agg(c.owner order by c.idx) from public.rw_cells c where c.season = v_season),
    'leader', (select jsonb_build_object('team', x.owner, 'score', x.score) from (
                 select c.owner, (sum(c.score) + coalesce(max(b.bonus), 0))::int as score, min(c.owned_at) as first_at
                   from public.rw_cells c left join public.rw_team_bonus(v_season) b on b.team = c.owner
                  where c.season = v_season and c.owner is not null group by c.owner order by 2 desc, 3 limit 1) x));
end $$;

create or replace function public.rw_history(p_limit integer default 8)
returns jsonb language sql stable security definer set search_path = public as $$
  /* pt_region_war: + mode, bonus */
  select coalesce(jsonb_agg(jsonb_build_object('season', s.id, 'winner', s.winner, 'throne', public.rw_name(s.throne_user), 'throne_team', s.throne_team, 'mode', s.mode,
           'results', (select jsonb_agg(jsonb_build_object('team', r.team, 'place', r.place, 'score', r.score, 'cells', r.cells, 'bonus', r.bonus) order by r.place)
                         from public.rw_results r where r.season = s.id),
           'kings', (select coalesce(jsonb_agg(jsonb_build_object('team', k.team, 'name', public.rw_name(k.user_id), 'n', k.captures)), '[]'::jsonb)
                       from public.rw_kings k where k.season = s.id),
           'champs', (select coalesce(jsonb_agg(jsonb_build_object('place', ch.place, 'name', public.rw_name(ch.user_id), 'n', ch.takes) order by ch.place), '[]'::jsonb)
                        from public.rw_champs ch where ch.season = s.id)) order by s.id desc), '[]'::jsonb)
    from (select * from public.rw_seasons x where x.finalized_at is not null order by x.id desc limit least(greatest(coalesce(p_limit, 8), 1), 30)) s;
$$;

-- ─── 8. the season's end ─────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.rw_finalize(p_season integer)
returns void language plpgsql security definer set search_path = public as $$
declare s public.rw_seasons; v_winner text; k record; v_throne public.rw_cells;
begin
  /* pt_region_war: the line bonus counts (rw_results.bonus, in score); a PUZZLTHINK season's winners get rw-pt1 */
  select * into s from public.rw_seasons where id = p_season for update;
  if not found or s.finalized_at is not null then return; end if;
  insert into public.rw_results (season, team, place, score, cells, captures, members, bonus)
  select p_season, x.team, (row_number() over (order by x.score + x.bonus desc, x.cells desc, x.captures desc, x.last_gain nulls last, x.sort))::int,
         x.score + x.bonus, x.cells, x.captures, x.members, x.bonus
    from (select t.id as team, t.sort,
                 coalesce((select sum(c.score) from public.rw_cells c where c.season = p_season and c.owner = t.id), 0)::int as score,
                 coalesce((select b.bonus from public.rw_team_bonus(p_season) b where b.team = t.id), 0)::int as bonus,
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

  -- every member of the winning region who played a cell that season (PUZZLTHINK seasons: rw-pt1)
  if v_winner is not null then
    perform public.rw_grant(m.user_id, case when s.mode = 'pt' then 'rw-pt1' else 'rw-win' end)
       from public.rw_members m where m.season = p_season and m.team = v_winner and m.tries > 0;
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

-- ─── 9. rebuilding a season from its runs (the cheat sweep, after voiding runs) ──────────────────────────────────
create or replace function public.rw_rebuild_season(p_season integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.rw_seasons; r record; c public.rw_cells; v_kind text;
  n_claim int := 0; n_capture int := 0; n_defend int := 0; n_skip int := 0;
begin
  /* pt_region_war: 3개의 문 runs count too (rooms, higher is better; taken at the run's last room) */
  lock table public.rw_cells in exclusive mode;
  select * into s from public.rw_seasons where id = p_season for update;
  if not found then raise exception 'no_season'; end if;
  if s.finalized_at is not null then raise exception 'finalized'; end if;

  update public.rw_cells
     set owner = null, holder = null, holder_ms = null, holder_run = null, owned_at = null, record_at = null, holder_retry = false
   where season = p_season;
  delete from public.rw_log where season = p_season;

  for r in
    select x.id, x.user_id, x.ms, x.finished_at, coalesce(cc.idx, g.idx) as idx, (cc.idx is null) as retry, m.team, false as td
      from public.slither_runs x
      join public.rw_members m on m.season = p_season and m.user_id = x.user_id
      left join public.rw_cells cc on cc.season = p_season and cc.challenge_id = x.challenge_id
      left join public.rw_retries g on g.season = p_season and g.challenge_id = x.challenge_id
     where x.kind = 'region' and x.result = 'clear' and x.flag is null and coalesce(x.hints, 0) = 0
       and x.ms is not null and x.finished_at < s.ends_at
       and (cc.idx is not null or g.idx is not null)
    union all
    select f.id, f.user_id, f.score_ms, f.finished_at, f.rw_idx, f.rw_retry is not null, m.team, false
      from public.fog_runs f
      join public.rw_members m on m.season = p_season and m.user_id = f.user_id
     where f.mode = 'region' and f.rw_season = p_season and f.result = 'clear' and f.flag is null and f.hints = 0
       and f.score_ms is not null and f.finished_at < s.ends_at
    union all
    select d.id, d.user_id, d.rooms, d.reached_at, d.rw_idx, false, m.team, true
      from public.td_runs d
      join public.rw_members m on m.season = p_season and m.user_id = d.user_id
      join public.rw_cells tc on tc.season = p_season and tc.idx = d.rw_idx and tc.game = 'td'
     where d.rw_season = p_season and d.rooms >= 5 and d.reached_at < s.ends_at and not public.rw_is_blocked(d.user_id)
     order by 4, 1
  loop
    select * into c from public.rw_cells where season = p_season and idx = r.idx;
    if r.td then
      if r.ms < public.rw_td_need(c) then n_skip := n_skip + 1; continue; end if;
      v_kind := case when c.owner is null then 'claim' when c.owner = r.team then 'defend' else 'capture' end;
    elsif c.owner is null then v_kind := 'claim';
    elsif c.owner = r.team then
      if c.holder_ms is not null and r.ms >= c.holder_ms then n_skip := n_skip + 1; continue; end if;
      v_kind := 'defend';
    elsif c.holder_ms is null or r.ms < c.holder_ms then v_kind := 'capture';
    else n_skip := n_skip + 1; continue;
    end if;
    update public.rw_cells
       set owner = r.team, holder = r.user_id, holder_ms = r.ms, holder_run = r.id, record_at = r.finished_at, holder_retry = r.retry,
           owned_at = case when v_kind = 'defend' then owned_at else r.finished_at end
     where season = p_season and idx = r.idx;
    insert into public.rw_log (season, idx, kind, team, prev_team, user_id, run_id, ms, prev_ms, prev_user, retry, at)
    values (p_season, r.idx, v_kind, r.team, c.owner, r.user_id, r.id, r.ms, c.holder_ms, c.holder, r.retry, r.finished_at);
    if v_kind = 'claim' then n_claim := n_claim + 1; elsif v_kind = 'capture' then n_capture := n_capture + 1; else n_defend := n_defend + 1; end if;
  end loop;

  perform public.rw_grant(z.user_id, 'rw-badge')
     from (select distinct l.user_id from public.rw_log l
            where l.season = p_season and l.kind in ('claim', 'capture') and l.user_id is not null) z;

  return jsonb_build_object('season', p_season, 'claim', n_claim, 'capture', n_capture, 'defend', n_defend, 'not_taken', n_skip,
    'cells_owned', (select count(*) from public.rw_cells where season = p_season and owner is not null));
end $$;

-- ─── 10. the cut-over (service role; scripts/region-war/pt-cutover.sh) ───────────────────────────────────────────
/**
 * Ends the season running at `p_at` early (at `p_at`) and opens the first PUZZLTHINK season from `p_at`. The old season
 * is finalized as usual once `p_at` has passed (now, if it has; otherwise rw_tick does it at `p_at`). The new season's
 * id is the KST date of `p_at` (the next free date if that id is taken); it ends at `p_end`, or else on the first
 * Monday 00:00 KST at least 3 days after `p_at`. Calling it again changes nothing once a PUZZLTHINK season covers `p_at`.
 */
create or replace function public.rw_pt_cutover(p_at timestamptz, p_end timestamptz default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_old public.rw_seasons; v_id integer; v_end timestamptz; v_have public.rw_seasons; v_day date; v_finalized boolean := false;
begin
  if p_at is null then raise exception 'at_missing'; end if;
  if p_at < now() - interval '1 hour' then raise exception 'at_in_past: % (more than an hour ago)', p_at; end if;
  perform pg_advisory_xact_lock(hashtext('public.rw_season'));
  -- already done?
  select * into v_have from public.rw_seasons x where x.mode = 'pt' and x.starts_at <= p_at and x.ends_at > p_at order by x.starts_at desc limit 1;
  if found then
    return jsonb_build_object('done', false, 'already', v_have.id, 'starts_at', v_have.starts_at, 'ends_at', v_have.ends_at);
  end if;
  -- the season running at p_at ends then
  select * into v_old from public.rw_seasons x where x.finalized_at is null and x.starts_at <= p_at and x.ends_at > p_at order by x.starts_at desc limit 1 for update;
  if found then
    update public.rw_seasons set ends_at = p_at where id = v_old.id;
    if p_at <= now() then perform public.rw_finalize(v_old.id); v_finalized := true; end if;
  end if;
  v_end := coalesce(p_end, (date_trunc('week', (p_at + interval '3 days') at time zone 'Asia/Seoul') + interval '7 days') at time zone 'Asia/Seoul');
  if v_end <= p_at + interval '1 day' then raise exception 'end_too_soon: %', v_end; end if;
  v_day := (p_at at time zone 'Asia/Seoul')::date;
  loop
    v_id := to_char(v_day, 'YYYYMMDD')::integer;
    exit when not exists (select 1 from public.rw_seasons where id = v_id);
    v_day := v_day + 1;
  end loop;
  update public.rw_settings set pt_from = least(pt_from, v_id) where id;
  perform public.rw_create_season(v_id, p_at, v_end);
  return jsonb_build_object('done', true, 'old', v_old.id, 'old_finalized', v_finalized, 'new', v_id, 'starts_at', p_at, 'ends_at', v_end,
    'cells', (select jsonb_object_agg(z.k, z.n) from (select coalesce(c.game, '?') || coalesce(':' || nullif(c.dots - 1, -1), '') as k, count(*) as n
                from public.rw_cells c where c.season = v_id group by 1) z));
end $$;

-- ─── 11. who may call what ───────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.rw_pt_seed(integer, integer), public.rw_pt_fog_board(integer), public.rw_pt_fill(integer), public.rw_line_runs(integer), public.rw_team_bonus(integer),
  public.rw_td_need(public.rw_cells), public.rw_td_start(public.rw_cells, text), public.rw_td_take(uuid), public.rw_pt_cutover(timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.rw_pt_seed(integer, integer), public.rw_pt_fog_board(integer), public.rw_pt_fill(integer), public.rw_line_runs(integer), public.rw_team_bonus(integer),
  public.rw_td_need(public.rw_cells), public.rw_td_start(public.rw_cells, text), public.rw_td_take(uuid), public.rw_pt_cutover(timestamptz, timestamptz)
  to service_role;
revoke all on function public.rw_td_pick(uuid, integer) from public, anon;
grant execute on function public.rw_td_pick(uuid, integer) to authenticated;
-- unchanged by create or replace; stated again so this file reads on its own
revoke all on function public.rw_create_season(integer, timestamptz, timestamptz), public.rw_ensure_season(), public.rw_finalize(integer),
  public.rw_icon_rank(text), public.rw_rebuild_season(integer), public.rw_fog_board(smallint), public.rw_new_seed(smallint, integer)
  from public, anon, authenticated;
revoke all on function public.rw_start(integer) from public, anon;
grant execute on function public.rw_start(integer) to authenticated;
grant execute on function public.rw_state(), public.rw_glance(), public.rw_history(integer) to anon, authenticated;

commit;
