-- 퍼즐 지역대전 새해판: eight games on the map (from the season of 2026-12-28, rw_settings.eight_from).
--
--   slither 12×12, fog 10×10, lightup, nonogram, snug, colorlink   the six main games, dealt at random
--   td (3개의 문), hexslither                                       five cells each, on the junction of the map
--   3-point cells (rw_cells.hard)                                   a harder board of a main game
--
-- The deal comes from rw_layouts, made and checked by scripts/region-war/layout.ts (any five cells in a row hold five
-- different games) and loaded privately, like the boards (rw_boards, scripts/region-war/pools.ts). When every deal is used,
-- the last one is dealt again turned / mirrored with the main games swapped round, which keeps what was checked.
-- A 라이트업 / 노노그램 / 스너그 / 컬러 잇기 / 육각 cell is played as a rw_runs run: the browser gets the puzzle only (no seed, no
-- answer), sends its moves, and the server replays them on its own clock (rw_board_finish) before rw_on_finish decides.
-- Slitherlink, 안개 and 3개의 문 cells keep the paths they had.
--
-- The running season is untouched. Without a deal in rw_layouts (or if dealing fails) a new season opens as before.
-- Safe to run twice. One transaction. It stops when a function it changes no longer has the lines it looks for.
begin;

-- 1. tables ------------------------------------------------------------------------------------------------------------

alter table public.rw_settings add column if not exists eight_from integer not null default 20261228;
-- the season(s) that carry an edition's look and icons: 'ny27' = 2027 New Year, icons rw-ny27 (took part) and rw-ny27-1 (first region)
alter table public.rw_settings add column if not exists edition text default 'ny27';
alter table public.rw_settings add column if not exists edition_from integer not null default 20261228;
alter table public.rw_settings add column if not exists edition_to integer not null default 20261228;
alter table public.rw_seasons add column if not exists eight boolean not null default false;
alter table public.rw_seasons add column if not exists edition text;

create table if not exists public.rw_layouts (
  id integer generated always as identity primary key,
  cells jsonb not null,          -- 121 × [idx, game, dots (slither, fog: cells a side + 1; td: 0; others: cells a side), points, hard]
  used_season integer,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(cells) = 'array' and jsonb_array_length(cells) = 121)
);
alter table public.rw_layouts enable row level security;
revoke all on public.rw_layouts from public, anon, authenticated;

create table if not exists public.rw_boards (
  id integer generated always as identity primary key,
  game text not null check (game in ('lightup', 'nonogram', 'snug', 'colorlink', 'hexslither')),
  n smallint not null,
  tier text not null check (tier in ('normal', 'hard')),
  puzzle jsonb not null,         -- what the browser gets: the numbers on the board, nothing else
  answer text not null,          -- private
  used_season integer,
  created_at timestamptz not null default now()
);
create unique index if not exists rw_boards_once on public.rw_boards (game, md5(puzzle::text));
create index if not exists rw_boards_free on public.rw_boards (game, tier) where used_season is null;
alter table public.rw_boards enable row level security;
revoke all on public.rw_boards from public, anon, authenticated;

alter table public.rw_cells add column if not exists board_id integer references public.rw_boards(id);
alter table public.rw_cells add column if not exists hard boolean not null default false;
alter table public.rw_retries add column if not exists board_id integer references public.rw_boards(id);
alter table public.rw_cells drop constraint if exists rw_cells_game_check;
alter table public.rw_cells add constraint rw_cells_game_check
  check (game is null or game in ('fog', 'slither', 'td', 'lightup', 'nonogram', 'snug', 'colorlink', 'hexslither'));

create table if not exists public.rw_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  season integer not null references public.rw_seasons(id) on delete cascade,
  idx smallint not null,
  retry_id bigint,               -- a retake's run (rw_retries.id)
  board_id integer not null references public.rw_boards(id),
  game text not null,
  n smallint not null,
  sym smallint not null default 0,  -- snug: the board as this member saw it (snug_orient)
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  ms integer,                    -- the server's time
  result text check (result in ('clear', 'fail')),
  ended text,                    -- clear | giveup | away | left | slow | bad
  flag text,                     -- set: solved, but not counted (left_board, fast, few, rate, burst, even, end_gap)
  steps jsonb,
  signals jsonb,
  outcome jsonb,
  saved jsonb,
  seen_at timestamptz not null default clock_timestamp(),
  away_at timestamptz,
  away_n integer not null default 0,
  away_ms integer not null default 0,
  bad_tries smallint not null default 0
);
create unique index if not exists rw_runs_one_open on public.rw_runs (user_id) where finished_at is null;
create index if not exists rw_runs_cell on public.rw_runs (season, idx, user_id);
create index if not exists rw_runs_user on public.rw_runs (user_id, started_at desc);
alter table public.rw_runs enable row level security;
revoke all on public.rw_runs from public, anon, authenticated;

-- 2. dealing a season --------------------------------------------------------------------------------------------------

/** An unused board of a game, taken for a season: of the tier asked for, else of the other one; null when there is none. */
create or replace function public.rw_board_pick(p_game text, p_hard boolean, p_season integer)
returns public.rw_boards language plpgsql security definer set search_path = public as $$
declare b public.rw_boards;
begin
  select * into b from public.rw_boards x where x.game = p_game and x.used_season is null
   order by (x.tier = case when p_hard then 'hard' else 'normal' end) desc, random() limit 1 for update skip locked;
  if b.id is not null then update public.rw_boards set used_season = p_season where id = b.id returning * into b; end if;
  return b;
end $$;

/** Deals the eight games of a season from rw_layouts. False (and nothing changed) when the season is not an eight-game one,
 *  there is no deal, or anything goes wrong: the caller then deals the older three-game map. */
create or replace function public.rw_eight_fill(p_season integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare s public.rw_settings; l public.rw_layouts; d record; b public.rw_boards; v_game text; v_dots int; v_hard boolean; v_fog int; v_cid text; v_try int;
        v_turn int := 0; v_from text[] := array['slither', 'fog', 'lightup', 'nonogram', 'snug', 'colorlink']; v_to text[] := v_from; r int; c int; t int;
begin
  select * into s from public.rw_settings where id;
  if p_season < s.eight_from then return false; end if;
  begin
    select * into l from public.rw_layouts x where x.used_season is null order by x.id limit 1 for update skip locked;
    if l.id is null then
      select * into l from public.rw_layouts x order by x.used_season, x.id limit 1;
      if l.id is null then return false; end if;
      v_turn := floor(random() * 8)::int;
      select array_agg(g order by random()) into v_to from unnest(v_from) g;
    end if;
    update public.rw_layouts set used_season = p_season where id = l.id;
    update public.rw_seasons set mode = 'pt', fog = false, eight = true,
           edition = case when p_season between s.edition_from and s.edition_to then s.edition end where id = p_season;
    for d in
      select (e ->> 0)::int as idx, e ->> 1 as game, (e ->> 2)::int as dots, (e ->> 3)::int as score, (e ->> 4)::int = 1 as hard
        from jsonb_array_elements(l.cells) e order by 1
    loop
      r := d.idx / 11; c := d.idx % 11;
      if v_turn & 4 = 4 then t := r; r := c; c := t; end if;
      if v_turn & 1 = 1 then r := 10 - r; end if;
      if v_turn & 2 = 2 then c := 10 - c; end if;
      v_game := coalesce(v_to[array_position(v_from, d.game)], d.game);
      v_dots := d.dots; v_hard := d.hard; v_fog := null; v_cid := null; b := null;
      if v_game <> d.game then
        select (e ->> 2)::int into v_dots from jsonb_array_elements(l.cells) e where e ->> 1 = v_game and ((e ->> 4)::int = 1) = d.hard limit 1;
      end if;
      if v_game = 'slither' then
        v_cid := 'rw' || p_season || '-' || lpad((r * 11 + c)::text, 3, '0');
        insert into public.slither_challenges (id, seed, dots) values (v_cid, public.rw_pt_seed(v_dots, p_season), v_dots) on conflict (id) do nothing;
      elsif v_game = 'fog' then
        foreach v_try in array array[v_dots - 1, 11, 10, 12, 9, 8] loop
          v_fog := public.rw_pt_fog_board(v_try);
          if v_fog is not null then v_dots := v_try + 1; exit; end if;
        end loop;
      elsif v_game <> 'td' then
        b := public.rw_board_pick(v_game, d.hard, p_season);
        if b.id is not null then v_dots := b.n; end if;
      end if;
      -- nothing left of that game: a 3개의 문 cell (needs no pool) rather than an empty one
      if v_game <> 'td' and v_cid is null and v_fog is null and b.id is null then v_game := 'td'; v_dots := 0; v_hard := false; end if;
      update public.rw_cells set game = v_game, dots = v_dots, score = d.score, hard = v_hard, fog_board = v_fog, challenge_id = v_cid, board_id = b.id
       where season = p_season and idx = r * 11 + c;
    end loop;
    if exists (select 1 from public.rw_cells x where x.season = p_season and x.game is null) then raise exception 'cells_left'; end if;
    return true;
  exception when others then
    raise warning 'rw_eight_fill(%): %', p_season, sqlerrm;
    return false;
  end;
end $$;

-- 3. playing a cell ----------------------------------------------------------------------------------------------------

create or replace function public.rw_run_ms(r public.rw_runs)
returns integer language sql stable set search_path = public as $$
  select (extract(epoch from coalesce(r.finished_at, clock_timestamp()) - r.started_at) * 1000)::int
$$;

/** Ends a run (once) and lets rw_on_finish decide the cell. */
create or replace function public.rw_run_end(p_run public.rw_runs, p_result text, p_ended text, p_ms integer, p_flag text, p_steps jsonb, p_signals jsonb)
returns public.rw_runs language plpgsql security definer set search_path = public as $$
declare r public.rw_runs := p_run; reg jsonb;
begin
  if r.finished_at is not null then return r; end if;
  reg := public.rw_on_finish(r.user_id, 'rb:' || r.board_id, r.id, p_result = 'clear' and p_flag is null, p_ms, 0);
  update public.rw_runs set finished_at = clock_timestamp(), result = p_result, ended = p_ended, ms = p_ms, flag = p_flag, away_at = null,
         steps = coalesce(p_steps, saved, steps), saved = null, outcome = reg,
         signals = coalesce(signals, '{}'::jsonb) || coalesce(p_signals, '{}'::jsonb) || jsonb_build_object('away_n', away_n, 'away_ms', away_ms)
   where id = r.id returning * into r;
  if exists (select 1 from public.profiles p where p.id = r.user_id) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, r.user_id, case r.game when 'snug' then 'puzzle_snug' else r.game end, 'solo', case when p_result = 'clear' then 'win' else 'loss' end,
            jsonb_build_object('mode', 'region', 'size', r.n, 'durationMs', r.ms, 'season', r.season, 'cell', r.idx, 'retry', r.retry_id is not null,
                               'took', coalesce(reg ->> 'result', '') in ('claim', 'capture', 'defend'), 'ended', p_ended, 'flag', p_flag))
    on conflict (id) do nothing;
  end if;
  return r;
end $$;

/** Away from the board for 5 s or more, or three hours on it: the run is over. */
create or replace function public.rw_run_timeup(p_run public.rw_runs)
returns public.rw_runs language plpgsql security definer set search_path = public as $$
declare r public.rw_runs := p_run;
begin
  if r.finished_at is null and r.away_at is not null and clock_timestamp() - r.away_at >= interval '5 seconds' then
    return public.rw_run_end(r, 'fail', 'away', public.rw_run_ms(r), 'left_board', null,
                             jsonb_build_object('left_ms', (extract(epoch from clock_timestamp() - r.away_at) * 1000)::bigint));
  elsif r.finished_at is null and public.rw_run_ms(r) > 3 * 3600 * 1000 then
    return public.rw_run_end(r, 'fail', 'slow', public.rw_run_ms(r), null, null, null);
  end if;
  return r;
end $$;

create or replace function public.rw_run_view(r public.rw_runs)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c public.rw_cells; b public.rw_boards; v_puzzle jsonb;
begin
  select * into c from public.rw_cells where season = r.season and idx = r.idx;
  if r.finished_at is null then
    select * into b from public.rw_boards where id = r.board_id;
    v_puzzle := b.puzzle;
    if r.game = 'snug' then v_puzzle := v_puzzle || jsonb_build_object('board', public.snug_orient(v_puzzle ->> 'board', r.sym)); end if;
  end if;
  return jsonb_build_object('rb', true, 'run', r.id, 'game', r.game, 'dots', r.n, 'hard', c.hard, 'idx', r.idx, 'season', r.season, 'score', c.score,
    'owner', c.owner, 'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', r.retry_id is not null,
    'elapsed', coalesce(r.ms, public.rw_run_ms(r)), 'puzzle', v_puzzle, 'steps', case when r.finished_at is null then coalesce(r.saved, '[]'::jsonb) end,
    'over', r.finished_at is not null, 'left', r.ended is not distinct from 'away', 'ended', r.ended, 'result', r.result, 'ms', r.ms, 'flag', r.flag, 'region', r.outcome);
end $$;

/** Any run still open of a member's is over, not counted (they start another cell). */
create or replace function public.rw_run_leave(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r public.rw_runs;
begin
  for r in select * from public.rw_runs where user_id = p_user and finished_at is null for update loop
    perform public.rw_run_end(r, 'fail', 'left', public.rw_run_ms(r), null, null, null);
  end loop;
end $$;

/** rw_start on a cell with a board of rw_boards: one try, then one more for each time a member's record there was taken. */
create or replace function public.rw_board_start(c public.rw_cells, p_team text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); g public.rw_retries; b public.rw_boards; r public.rw_runs; f public.fog_runs;
begin
  if exists (select 1 from public.rw_runs x where x.season = c.season and x.idx = c.idx and x.user_id = uid and x.retry_id is null) then
    select * into g from public.rw_retries y where y.season = c.season and y.idx = c.idx and y.user_id = uid and y.used_at is null
     order by y.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    b := public.rw_board_pick(c.game, c.hard, c.season);
    if b.id is null then raise exception 'pool_empty'; end if;
    update public.rw_retries set used_at = now(), board_id = b.id where id = g.id;
  else
    select * into b from public.rw_boards where id = c.board_id;
    perform public.rw_grant(uid, 'rw-join');
  end if;
  for f in select * from public.fog_runs where user_id = uid and mode = 'region' and finished_at is null for update loop
    perform public.fog_end(f, 'fail', 'left');
  end loop;
  perform public.slither_drop_saved(uid);
  update public.rw_members set tries = tries + 1 where season = c.season and user_id = uid;
  insert into public.rw_runs (user_id, season, idx, retry_id, board_id, game, n, sym)
  values (uid, c.season, c.idx, g.id, b.id, c.game, b.n, case when c.game = 'snug' then floor(random() * 8)::int else 0 end) returning * into r;
  return public.rw_run_view(r) || jsonb_build_object('team', p_team);
end $$;

/** The moves replayed on the server: {ok, solved, why, pace…}. `p_wall` = the server's time so far. */
create or replace function public.rw_run_replay(p_run public.rw_runs, p_steps jsonb, p_wall integer)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare b public.rw_boards; rep jsonb; marks smallint[]; st jsonb; i int; v int; t int; last_t int := 0; cells int; end_ok boolean := false; ones int; v_why text; v_min numeric; pc jsonb; k int; m int;
begin
  select * into b from public.rw_boards where id = p_run.board_id;
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) not between 1 and 8000 then return jsonb_build_object('ok', false, 'why', 'steps'); end if;
  select val into v_min from public.run_guard where key = 'rw_min_ms_' || b.game || '_' || b.n;
  if b.game = 'snug' then
    rep := public.snug_replay(public.snug_orient(b.puzzle ->> 'board', p_run.sym), b.puzzle ->> 'pieces', p_steps, p_wall);
    if not (rep ->> 'ok')::boolean or not (rep ->> 'solved')::boolean then return rep; end if;
    v_why := public.snug_pace(rep, p_wall, char_length(b.puzzle ->> 'pieces'));
    if v_why is null and p_wall < v_min then v_why := 'fast'; end if;
    return rep || jsonb_build_object('flag', v_why);
  end if;
  p_steps := public.logic_norm_steps(p_steps);
  cells := length(b.answer);
  marks := array_fill(0::smallint, array[cells]);
  for st in select * from jsonb_array_elements(p_steps) loop
    if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3 or jsonb_typeof(st -> 0) <> 'number' or jsonb_typeof(st -> 1) <> 'number' or jsonb_typeof(st -> 2) <> 'number' then
      return jsonb_build_object('ok', false, 'why', 'shape');
    end if;
    i := (st ->> 0)::int; v := (st ->> 1)::int; t := (st ->> 2)::int;
    if i < 0 or i >= cells or v < 0 or v > 2 then return jsonb_build_object('ok', false, 'why', 'mark'); end if;
    if t < 0 or t > p_wall + 2000 or last_t - t > 2000 then return jsonb_build_object('ok', false, 'why', 'time'); end if;
    marks[i + 1] := v; last_t := greatest(last_t, t);
  end loop;
  if not public.logic_marks_ok(b.game, b.n, b.answer, marks, null, null) then return jsonb_build_object('ok', true, 'solved', false); end if;
  -- does the last input complete the answer? (the board just before it must not be a solution already)
  marks := array_fill(0::smallint, array[cells]); m := 0;
  for st in select * from jsonb_array_elements(p_steps) loop
    m := greatest(m, (st ->> 2)::int);
    exit when m >= last_t;
    marks[(st ->> 0)::int + 1] := (st ->> 1)::int;
  end loop;
  end_ok := not public.logic_marks_ok(b.game, b.n, b.answer, marks, null, null);
  ones := length(regexp_replace(b.answer, '[^1]', '', 'g'));
  pc := public.logic_pace(p_steps, p_wall, least(20, greatest(1, ones / 2)), end_ok);
  v_why := case when p_wall < coalesce(v_min, public.logic_floor_ms(b.game)) then 'fast' else pc ->> 'why' end;
  return jsonb_build_object('ok', true, 'solved', true, 'pace', pc, 'flag', v_why);
end $$;

/** A finished board. The server's own clock is the record. Moves that do not solve the board leave the run open. */
create or replace function public.rw_board_finish(p_run uuid, p_steps jsonb, p_clock integer default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.rw_runs; rep jsonb; v_wall int;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select * into r from public.rw_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  r := public.rw_run_timeup(r);
  if r.finished_at is not null then return public.rw_run_view(r); end if;
  v_wall := public.rw_run_ms(r);
  rep := public.rw_run_replay(r, p_steps, v_wall);
  if (rep ->> 'ok')::boolean and (rep ->> 'solved')::boolean then
    r := public.rw_run_end(r, 'clear', 'clear', v_wall, rep ->> 'flag', p_steps, rep || jsonb_build_object('clock', p_clock));
  elsif r.bad_tries >= 20 then
    r := public.rw_run_end(r, 'fail', 'bad', v_wall, null, p_steps, rep || jsonb_build_object('clock', p_clock));
  else
    update public.rw_runs set bad_tries = bad_tries + 1, signals = coalesce(signals, '{}'::jsonb) || jsonb_build_object('last_bad', rep) where id = r.id returning * into r;
    return public.rw_run_view(r) || jsonb_build_object('why', coalesce(rep ->> 'why', 'unsolved'));
  end if;
  return public.rw_run_view(r);
end $$;

/** Leaving the board (p_back false) and coming back (true): 5 s or more on the server's clock ends the run, not counted. */
create or replace function public.rw_board_away(p_run uuid, p_back boolean default false, p_steps jsonb default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.rw_runs;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select * into r from public.rw_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is null then
    if not p_back then
      update public.rw_runs set away_n = away_n + case when away_at is null then 1 else 0 end, away_at = coalesce(away_at, clock_timestamp()), seen_at = clock_timestamp(),
             saved = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 8000 then p_steps else saved end
       where id = r.id returning * into r;
    else
      r := public.rw_run_timeup(r);
      if r.finished_at is null then
        update public.rw_runs set away_ms = away_ms + coalesce((extract(epoch from clock_timestamp() - away_at) * 1000)::int, 0), away_at = null, seen_at = clock_timestamp()
         where id = r.id returning * into r;
      end if;
    end if;
  end if;
  return public.rw_run_view(r) - 'puzzle' - 'steps';
end $$;

/** The page saves the moves every few seconds, so a reload within 5 s carries on. Does not count as a return from a leave. */
create or replace function public.rw_board_save(p_run uuid, p_steps jsonb)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update public.rw_runs set seen_at = clock_timestamp(),
         saved = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 8000 then p_steps else saved end
   where id = p_run and user_id = auth.uid() and finished_at is null;
  return found;
end $$;

create or replace function public.rw_board_giveup(p_run uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.rw_runs;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select * into r from public.rw_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  r := public.rw_run_timeup(r);
  if r.finished_at is null then r := public.rw_run_end(r, 'fail', 'giveup', public.rw_run_ms(r), null, null, null); end if;
  return public.rw_run_view(r);
end $$;

/** My open run of this season, for the map's 이어하기: over first if I was away for 5 s or more (or the page died: no save for 25 s). */
create or replace function public.rw_my_board_run()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.rw_runs;
begin
  if auth.uid() is null then return null; end if;
  select x.* into r from public.rw_runs x join public.rw_seasons s on s.id = x.season and s.finalized_at is null and s.ends_at > now()
   where x.user_id = auth.uid() and x.finished_at is null order by x.started_at desc limit 1 for update of x;
  if not found then return null; end if;
  if r.away_at is null and clock_timestamp() - r.seen_at >= interval '25 seconds' then r.away_at := r.seen_at; end if;
  r := public.rw_run_timeup(r);
  if r.finished_at is null and r.away_at is not null then
    update public.rw_runs set away_ms = away_ms + (extract(epoch from clock_timestamp() - away_at) * 1000)::int, away_at = null, seen_at = clock_timestamp()
     where id = r.id returning * into r;
  end if;
  return public.rw_run_view(r);
end $$;

-- 4. the pools: how much is left ----------------------------------------------------------------------------------------

/** One line per game and size: unused boards, what a season takes (cells + retakes; the larger of the last eight-game season and a
 *  plan of 12 retakes a game), and the seasons left. `warn` = under three seasons. */
create or replace function public.rw_pool_status()
returns table (game text, size text, tier text, unused integer, per_season integer, seasons_left numeric, warn boolean)
language sql stable security definer set search_path = public as $$
  with lay as (select x.cells from public.rw_layouts x order by x.used_season desc nulls last, x.id limit 1),
  want as (select e ->> 1 as game, (e ->> 2)::int as dots, (e ->> 4)::int = 1 as hard, count(*)::int as cells from lay, jsonb_array_elements(lay.cells) e group by 1, 2, 3),
  last as (select max(id) as id from public.rw_seasons where eight),
  used as (select c.game, c.hard, count(*)::int as n from public.rw_retries g join public.rw_cells c on c.season = g.season and c.idx = g.idx, last
            where g.season = last.id and g.used_at is not null group by 1, 2),
  have as (
    select b.game, b.tier = 'hard' as hard, count(*) filter (where b.used_season is null)::int as n from public.rw_boards b group by 1, 2
    union all select 'fog', f.n = 11, count(*)::int from public.fog_boards f where f.purpose = 'region' and not f.used and f.n in (10, 11) group by 2
    union all select 'slither', p.dots = 14, count(*)::int from public.rw_seed_pool p where p.private and p.used_season is null and p.dots in (13, 14) group by 2),
  line as (select w.game, w.dots, w.hard, coalesce(h.n, 0) as n, w.cells + greatest(coalesce(u.n, 0), case when w.hard then 4 else 12 end) as need
             from want w left join have h on h.game = w.game and h.hard = w.hard left join used u on u.game = w.game and u.hard = w.hard where w.game <> 'td')
  select l.game, case when l.game in ('slither', 'fog') then (l.dots - 1)::text else l.dots::text end, case when l.hard then 'hard' else 'normal' end,
         l.n, l.need, round(l.n::numeric / l.need, 1), l.n < 3 * l.need from line l
  union all select 'layout', '11', 'normal', count(*) filter (where used_season is null)::int, 1, count(*) filter (where used_season is null), count(*) = 0 from public.rw_layouts
  order by 1, 3 desc
$$;

-- 5. the functions that were there, changed where they must know the new cells -------------------------------------------

create or replace function pg_temp.rw_patch(p_fn regprocedure, p_old text[], p_new text[]) returns void language plpgsql as $$
declare v_def text := pg_get_functiondef(p_fn); k int;
begin
  if position('rw_newyear' in v_def) > 0 then return; end if;
  for k in 1 .. array_length(p_old, 1) loop
    if array_length(string_to_array(v_def, p_old[k]), 1) <> 2 then raise exception 'anchor % of % not found once: %', k, p_fn, p_old[k]; end if;
    v_def := replace(v_def, p_old[k], p_new[k]);
  end loop;
  if position('rw_newyear' in v_def) = 0 then raise exception 'marker missing in %', p_fn; end if;
  execute v_def;
end $$;

select pg_temp.rw_patch('public.rw_pt_fill(integer)',
  array[$a$  update public.rw_seasons set mode = 'pt', fog = false where id = p_season;$a$],
  array[$b$  /* rw_newyear: eight games from rw_settings.eight_from on */
  if public.rw_eight_fill(p_season) then return; end if;
  update public.rw_seasons set mode = 'pt', fog = false where id = p_season;$b$]);

select pg_temp.rw_patch('public.rw_start(integer)',
  array[$a$  if c.game = 'td' then return public.rw_td_start(c, v_team); end if;$a$],
  array[$b$  /* rw_newyear: a board of rw_boards; the edition's icon for taking part */
  perform public.rw_run_leave(auth.uid());
  if s.edition is not null then perform public.rw_grant(auth.uid(), 'rw-' || s.edition); end if;
  if c.board_id is not null then return public.rw_board_start(c, v_team); end if;
  if c.game = 'td' then return public.rw_td_start(c, v_team); end if;$b$]);

select pg_temp.rw_patch('public.rw_on_finish(uuid,text,uuid,boolean,integer,integer)',
  array[$a$'fog:' || fog_board = p_challenge$a$, $a$'fog:' || g.fog_board = p_challenge$a$],
  array[$b$'fog:' || fog_board = p_challenge or 'rb:' || board_id = p_challenge /* rw_newyear */$b$, $b$'fog:' || g.fog_board = p_challenge or 'rb:' || g.board_id = p_challenge$b$]);

select pg_temp.rw_patch('public.rw_state()',
  array[$a$'fog', s.fog, 'mode', s.mode,$a$,
        $a$and f.rw_idx = c.idx and f.user_id = v_uid and f.rw_retry is null))),$a$,
        $a$coalesce(c.game, case when c.fog_board is not null then 'fog' else 'slither' end)) order by c.idx)$a$,
        $a$'throne_team', x.throne_team, 'mode', x.mode,$a$],
  array[$b$'fog', s.fog, 'mode', s.mode, 'eight', s.eight, 'edition', s.edition, /* rw_newyear */$b$,
        $b$and f.rw_idx = c.idx and f.user_id = v_uid and f.rw_retry is null))
                    or (c.board_id is not null and exists (select 1 from public.rw_runs q where q.season = c.season and q.idx = c.idx and q.user_id = v_uid and q.retry_id is null))),$b$,
        $b$coalesce(c.game, case when c.fog_board is not null then 'fog' else 'slither' end), c.hard) order by c.idx)$b$,
        $b$'throne_team', x.throne_team, 'mode', x.mode, 'edition', x.edition,$b$]);

select pg_temp.rw_patch('public.rw_glance()',
  array[$a$'mode', s.mode,$a$],
  array[$b$'mode', s.mode, 'eight', s.eight, 'edition', s.edition, /* rw_newyear */$b$]);

select pg_temp.rw_patch('public.rw_history(integer)',
  array[$a$'throne_team', s.throne_team, 'mode', s.mode,$a$],
  array[$b$'throne_team', s.throne_team, 'mode', s.mode, 'edition', s.edition, /* rw_newyear */$b$]);

select pg_temp.rw_patch('public.rw_finalize(integer)',
  array[$a$case when s.mode = 'pt' then 'rw-pt1' else 'rw-win' end$a$],
  array[$b$case when s.edition is not null then 'rw-' || s.edition || '-1' /* rw_newyear */ when s.mode = 'pt' then 'rw-pt1' else 'rw-win' end$b$]);

select pg_temp.rw_patch('public.rw_rebuild_season(integer)',
  array[$a$    union all
    select d.id, d.user_id, d.rooms, d.reached_at,$a$],
  array[$b$    union all /* rw_newyear */
    select q.id, q.user_id, q.ms, q.finished_at, q.idx, q.retry_id is not null, m.team, false
      from public.rw_runs q
      join public.rw_members m on m.season = p_season and m.user_id = q.user_id
     where q.season = p_season and q.result = 'clear' and q.flag is null and q.ms is not null and q.finished_at < s.ends_at
    union all
    select d.id, d.user_id, d.rooms, d.reached_at,$b$]);

select pg_temp.rw_patch('public.rw_icon_rank(text)',
  array[$a$'rw-join', 'rw-badge',$a$, $a$'rw-pt1',$a$],
  array[$b$'rw-join', 'rw-ny27', 'rw-badge',$b$, $b$'rw-pt1', 'rw-ny27-1' /* rw_newyear */,$b$]);

-- 6. icons: rw-ny27 and rw-ny27-1 allowed where rw-pt1 is ----------------------------------------------------------------
do $$
declare r record; v_n int := 0;
begin
  for r in select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def from pg_constraint where contype = 'c' and pg_get_constraintdef(oid) like '%rw-pt1%' loop
    v_n := v_n + 1;
    continue when r.def like '%rw-ny27%';
    if r.def not like '%|rw-pt1|%' then raise exception 'icon check of % has no |rw-pt1|', r.tbl; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, replace(r.def, '|rw-pt1|', '|rw-pt1|rw-ny27(-1)?|'));
  end loop;
  if v_n < 2 then raise exception 'icon checks with rw-pt1: % (expected profile_icons and stone_choices)', v_n; end if;
end $$;

-- 7. who may call what ---------------------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array['rw_board_pick(text,boolean,integer)', 'rw_eight_fill(integer)', 'rw_run_ms(public.rw_runs)', 'rw_run_end(public.rw_runs,text,text,integer,text,jsonb,jsonb)',
    'rw_run_timeup(public.rw_runs)', 'rw_run_view(public.rw_runs)', 'rw_run_leave(uuid)', 'rw_board_start(public.rw_cells,text)', 'rw_run_replay(public.rw_runs,jsonb,integer)', 'rw_pool_status()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
  foreach f in array array['rw_board_finish(uuid,jsonb,integer)', 'rw_board_away(uuid,boolean,jsonb)', 'rw_board_save(uuid,jsonb)', 'rw_board_giveup(uuid)', 'rw_my_board_run()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated, service_role';
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
