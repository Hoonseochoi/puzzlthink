-- 슬리더링크 대항전 on 안개 boards (owner, 12/15): from the season of 2026-12-21 (rw20261221) on, every cell's board is a
-- 안개 슬리더 board. The map, taking and holding cells, retakes, badges and the standings stay as they are; only the
-- board a cell is played on changes. The season running now (rw20261214) and every season before it keep their boards.
--
-- How a season becomes a fog season: rw_create_season (patched) asks rw_fog_fill when the new season's id is at least
-- rw_settings.fog_from (20261221). rw_fog_fill gives every cell its own unused fog_boards row of purpose 'region'
-- (n = dots − 1: 10×10 on the outer rings, 11×11 on rings 1–2, 12×12 for the throne) and marks the season fog. If the
-- pool lacks enough boards of any size, nothing is taken and the season opens on ordinary boards as before (load the
-- region pool before Monday 00:00 KST). A season's kind is fixed when it opens: rw_seasons.fog.
--
-- A fog cell is played as a fog_runs row of mode 'region' (rw_season, rw_idx; rw_retry for a retake's own board):
--   · every move is checked by fog_move, the numbers come out of the fog as edges settle, three lamps, no 새벽바람;
--   · its record is the score = time + 30 s per mistake (the server's clock, which never stops);
--   · one try per member per cell (unique index), a retake on a new board of the same size (rw_retries.fog_board);
--   · leaving the board for 5 s or more ends the run, not counted (fog_away; ended 'away', flag 'left_board'),
--     and a run is over after 3 hours, as on ordinary boards;
--   · the finish goes through rw_on_finish (patched to find a cell by 'fog:<board id>'), so taking and holding cells
--     follow the same rules and the same code as before.
-- Hidden numbers and answers stay on the server (fog_runs.clues / answer, readable by no role); a region run never gets
-- the answer, finished or not.
--
-- Changed: fog_boards.purpose + 'region'; fog_runs + mode 'region', ended 'away', columns rw_season, rw_idx, rw_retry,
-- away_at, away_ms, away_n, flag; rw_settings.fog_from; rw_seasons.fog; rw_cells.fog_board; rw_retries.fog_board.
-- fog_end, fog_timeup, fog_run_view: replaced (region runs). fog_hint: refuses region runs.
-- Patched from LIVE (raises if the expected text is missing; a function already patched is left alone):
-- rw_create_season, rw_start, rw_on_finish, rw_state, rw_rebuild_season.
-- New: rw_fog_board, rw_fog_fill, rw_fog_start (helpers), rw_my_fog_run, fog_away (browser-callable, members).
--
-- Order: after 20271226100000_fog_slither.sql. Then load the region pool (reports/fog-slither/pool-region1.sql, not in
-- this repository) before 2026-12-21 00:00 KST. One transaction, idempotent. Deploy the browser code with it or after it.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
alter table public.fog_boards drop constraint if exists fog_boards_purpose_check;
alter table public.fog_boards add constraint fog_boards_purpose_check check (purpose in ('map', 'practice', 'region'));

alter table public.fog_runs drop constraint if exists fog_runs_mode_check;
alter table public.fog_runs add constraint fog_runs_mode_check check (mode in ('map', 'practice', 'region'));
alter table public.fog_runs drop constraint if exists fog_runs_ended_check;
alter table public.fog_runs add constraint fog_runs_ended_check check (ended in ('clear', 'lamps', 'slow', 'giveup', 'left', 'away'));
alter table public.fog_runs add column if not exists rw_season integer;
alter table public.fog_runs add column if not exists rw_idx smallint;
alter table public.fog_runs add column if not exists rw_retry bigint;      -- rw_retries.id: a retake's own board
alter table public.fog_runs add column if not exists away_at timestamptz;  -- left the board (region runs), not back yet
alter table public.fog_runs add column if not exists away_ms integer not null default 0;
alter table public.fog_runs add column if not exists away_n integer not null default 0;
alter table public.fog_runs add column if not exists flag text;            -- 'left_board': ended by a leave of 5 s or more
-- (rw_season / rw_idx are set by rw_fog_start in the same transaction as the run's insert, fog_new_run)
-- one try per member per cell on the cell's own board (a retake is on a board of its own)
create unique index if not exists fog_runs_rw_once on public.fog_runs (rw_season, rw_idx, user_id) where mode = 'region' and rw_retry is null;
create index if not exists fog_runs_rw_open on public.fog_runs (user_id) where mode = 'region' and finished_at is null;
create index if not exists fog_runs_rw_season on public.fog_runs (rw_season, rw_idx) where mode = 'region';

alter table public.rw_settings add column if not exists fog_from integer not null default 20261221;
alter table public.rw_seasons add column if not exists fog boolean not null default false;
alter table public.rw_cells add column if not exists fog_board int references public.fog_boards(id);
alter table public.rw_retries add column if not exists fog_board int references public.fog_boards(id);
create unique index if not exists rw_cells_fog_board on public.rw_cells (fog_board) where fog_board is not null;
create unique index if not exists rw_retries_fog_board on public.rw_retries (fog_board) where fog_board is not null;

-- ------------------------------------------------------------------ 2. fog side
-- What the browser may see. Region runs: no hint, never the answer; the cell, the record to beat, the time away.
create or replace function public.fog_run_view(r public.fog_runs) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'mode', r.mode, 'kind', r.kind, 'map', r.map_id, 'n', r.n, 'level', r.level,
    'limitMs', r.limit_ms, 'holder', case when r.kind = 'beat' then (select public.fog_nick(m.holder) from public.fog_maps m where m.id = r.map_id) end,
    'shown', r.shown, 'known', r.known, 'lives', r.lives, 'maxLives', 3, 'mistakes', r.mistakes, 'hints', r.hints,
    'maxHints', case when r.mode = 'region' then 0 else 1 end,
    'startedAt', (extract(epoch from r.started_at) * 1000)::bigint, 'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'over', r.finished_at is not null, 'result', r.result, 'ended', r.ended,
    'ms', coalesce(r.ms, public.fog_elapsed(r)), 'scoreMs', r.score_ms, 'outcome', r.outcome,
    'member', r.user_id is not null,
    'region', case when r.mode = 'region' then jsonb_build_object('season', r.rw_season, 'idx', r.rw_idx, 'retry', r.rw_retry is not null,
                'flag', r.flag, 'awayMs', r.away_ms) end,
    -- edges settled by a mistake (drawn as scars)
    'scars', coalesce((select jsonb_agg(m.edge order by m.seq) from public.fog_moves m where m.run_id = r.id and not m.ok and m.mark < 2), '[]'::jsonb),
    'answer', case when r.finished_at is not null and r.mode = 'practice' then r.answer end)
$$;

-- Ends a run (idempotent): settles the map (publish / take over) or the region cell, records a member's run, stores the outcome.
create or replace function public.fog_end(p_run public.fog_runs, p_result text, p_ended text) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs := p_run; took int; score int; m public.fog_maps; won boolean := false; rival text; place int; held int; total int; reg jsonb;
begin
  if r.finished_at is not null then return r; end if;
  took := public.fog_elapsed(r);
  score := took + 30000 * r.mistakes + 20000 * r.hints;
  if r.mode = 'map' then
    select * into m from public.fog_maps where id = r.map_id for update;
    if p_result = 'clear' and r.kind = 'new' and m.published_at is null then
      update public.fog_maps set published_at = now(), first_user = r.user_id, first_ms = score, holder = r.user_id, holder_ms = score where id = m.id;
      won := true;
    elsif p_result = 'clear' and r.kind = 'beat' and m.published_at is not null and m.holder is distinct from r.user_id and score < m.holder_ms then
      rival := public.fog_nick(m.holder);
      update public.fog_maps set holder = r.user_id, holder_ms = score, takeovers = takeovers + 1 where id = m.id;
      won := true;
    end if;
  end if;
  update public.fog_runs set finished_at = clock_timestamp(), result = p_result, ended = p_ended, ms = took,
         score_ms = case when p_result = 'clear' then score end,
         flag = case when p_ended = 'away' then 'left_board' else flag end,
         shown = case when p_result = 'clear' or mode = 'practice' then clues else shown end
   where id = r.id returning * into r;
  if r.mode = 'map' then
    select x.rnk, x.maps into place, held from public.fog_owner_rows() x where x.user_id = r.user_id;
    select count(*)::int into total from public.fog_owner_rows();
    select * into m from public.fog_maps where id = r.map_id;
    update public.fog_runs set outcome = jsonb_build_object('won', won, 'rival', rival, 'rank', place, 'maps', coalesce(held, 0), 'total', total,
             'holder', public.fog_nick(m.holder), 'holderMs', m.holder_ms)
     where id = r.id returning * into r;
  elsif r.mode = 'region' then
    -- 대항전: the cell is decided by the same rules as on ordinary boards (rw_on_finish), with the score as the record
    reg := public.rw_on_finish(r.user_id, 'fog:' || r.board_id, r.id, p_result = 'clear' and r.flag is null and took <= 3 * 3600 * 1000, score, r.hints);
    update public.fog_runs set outcome = reg where id = r.id returning * into r;
    won := coalesce(reg ->> 'result', '') in ('claim', 'capture', 'defend');
  end if;
  if r.user_id is not null and exists (select 1 from public.profiles p where p.id = r.user_id) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, r.user_id, 'fog_slither', 'solo', case when p_result = 'clear' then 'win' else 'loss' end,
            jsonb_build_object('mode', r.mode, 'kind', r.kind, 'map', r.map_id, 'n', r.n, 'level', r.level, 'durationMs', r.ms,
                               'scoreMs', r.score_ms, 'mistakes', r.mistakes, 'hints', r.hints, 'took', won, 'ended', p_ended)
            || case when r.mode = 'region' then jsonb_build_object('season', r.rw_season, 'cell', r.rw_idx, 'retry', r.rw_retry is not null) else '{}'::jsonb end)
    on conflict (id) do nothing;
  end if;
  return r;
end $$;

-- A run whose time is up ends here: 맵 뺏기 once its score reaches the holder's, any map run after 3 hours;
-- a region run after 3 hours, or once it has been away from its board for 5 s or more.
create or replace function public.fog_timeup(p_run public.fog_runs) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs := p_run;
begin
  if r.finished_at is null and r.mode = 'map'
     and ((r.kind = 'beat' and public.fog_score(r) >= r.limit_ms) or public.fog_elapsed(r) > 3 * 3600 * 1000) then
    r := public.fog_end(r, 'fail', 'slow');
  elsif r.finished_at is null and r.mode = 'region' then
    if r.away_at is not null and clock_timestamp() - r.away_at >= interval '5 seconds' then
      r := public.fog_end(r, 'fail', 'away');
    elsif public.fog_elapsed(r) > 3 * 3600 * 1000 then
      r := public.fog_end(r, 'fail', 'slow');
    end if;
  end if;
  return r;
end $$;

-- Leaving a region board (p_back false: the page reports it as it hides or loses focus) and coming back (p_back true).
-- Back within 5 s: the run goes on (the time away is kept for review); 5 s or more: the run is over, not counted.
-- Idempotent: a second leave keeps the first time. Map and practice runs: nothing happens (their clock never stops).
create or replace function public.fog_away(p_run uuid, p_back boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  r := public.fog_own(p_run, null);
  if r.id is null then raise exception 'not_found'; end if;
  if r.mode = 'region' and r.finished_at is null then
    if not p_back then
      if r.away_at is null then
        update public.fog_runs set away_at = clock_timestamp(), away_n = away_n + 1 where id = r.id returning * into r;
      end if;
    else
      r := public.fog_timeup(r);
      if r.finished_at is null and r.away_at is not null then
        update public.fog_runs set away_ms = away_ms + (extract(epoch from clock_timestamp() - away_at) * 1000)::int, away_at = null
         where id = r.id returning * into r;
      end if;
    end if;
  end if;
  return jsonb_build_object('left', r.ended = 'away', 'view', public.fog_run_view(r));
end $$;

-- ------------------------------------------------------------------ 3. region side
/** An unused region board for a cell of p_dots dots (n = dots − 1), taken for good; null when the pool has none. */
create or replace function public.rw_fog_board(p_dots smallint) returns int
language plpgsql security definer set search_path = public as $$
declare b int;
begin
  select x.id into b from public.fog_boards x where x.purpose = 'region' and x.n = p_dots - 1 and not x.used
   order by random() limit 1 for update skip locked;
  if b is not null then update public.fog_boards set used = true where id = b; end if;
  return b;
end $$;

/** Gives a new season's cells their fog boards and marks it a fog season; false (and nothing taken) if the pool is short. */
create or replace function public.rw_fog_fill(p_season integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if exists (
    select 1 from (select x.dots, count(*) as need from public.rw_cells x where x.season = p_season group by x.dots) w
     where w.need > (select count(*) from public.fog_boards b where b.purpose = 'region' and b.n = w.dots - 1 and not b.used)) then
    return false;
  end if;
  for c in select x.idx, x.dots from public.rw_cells x where x.season = p_season order by x.idx loop
    update public.rw_cells set fog_board = public.rw_fog_board(c.dots) where season = p_season and idx = c.idx;
  end loop;
  if exists (select 1 from public.rw_cells x where x.season = p_season and x.fog_board is null) then
    raise exception 'rw_fog_fill: pool ran short';
  end if;
  update public.rw_seasons set fog = true where id = p_season;
  return true;
end $$;

/**
 * rw_start on a fog season (called by rw_start with the cell locked, after the season, block and team checks): the same
 * rules (one try on the cell's own board; a retake earned by losing it, on a new board; another region's cell only next
 * to my region's land), as a fog run.
 */
create or replace function public.rw_fog_start(c public.rw_cells, p_team text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); g public.rw_retries; b int; r public.fog_runs; x public.fog_runs; v_retry boolean := false;
begin
  if c.fog_board is null then raise exception 'not_found'; end if;
  if exists (select 1 from public.fog_runs f where f.mode = 'region' and f.rw_season = c.season and f.rw_idx = c.idx and f.user_id = uid and f.rw_retry is null) then
    -- tried: only a retake earned by losing this cell, on a new board of its own
    select * into g from public.rw_retries y where y.season = c.season and y.idx = c.idx and y.user_id = uid and y.used_at is null
     order by y.granted_at limit 1 for update;
    if not found then raise exception 'tried'; end if;
    b := public.rw_fog_board(c.dots);
    if b is null then raise exception 'pool_empty'; end if;
    update public.rw_retries set used_at = now(), fog_board = b where id = g.id;
    v_retry := true;
  else
    if c.owner is not null and c.owner <> p_team and not exists (
         select 1 from public.rw_cells n
          where n.season = c.season and n.owner = p_team
            and (n.idx = c.idx - 11 or n.idx = c.idx + 11 or (n.idx = c.idx - 1 and c.idx % 11 > 0) or (n.idx = c.idx + 1 and c.idx % 11 < 10))) then
      raise exception 'not_adjacent';
    end if;
    b := c.fog_board;
    perform public.rw_grant(uid, 'rw-join');
  end if;
  -- one region board at a time: an open one is over (not counted)
  for x in select * from public.fog_runs where user_id = uid and mode = 'region' and finished_at is null for update loop
    perform public.fog_end(x, 'fail', 'left');
  end loop;
  perform public.slither_drop_saved(uid);
  update public.rw_members set tries = tries + 1 where season = c.season and user_id = uid;
  r := public.fog_new_run(b, 'region', null, null, c.holder_ms, uid, null);
  update public.fog_runs set rw_season = c.season, rw_idx = c.idx, rw_retry = g.id where id = r.id returning * into r;
  return jsonb_build_object('fog', true, 'run', r.id, 'dots', c.dots, 'idx', c.idx, 'season', c.season, 'team', p_team, 'owner', c.owner,
    'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', v_retry, 'view', public.fog_run_view(r));
end $$;

/** My unfinished region run on a fog board this season (to carry on), or null. Ends it first if its time is up. */
create or replace function public.rw_my_fog_run() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs; c public.rw_cells;
begin
  if auth.uid() is null then return null; end if;
  select * into r from public.fog_runs f
   where f.user_id = auth.uid() and f.mode = 'region' and f.finished_at is null
     and exists (select 1 from public.rw_seasons s where s.id = f.rw_season and s.finalized_at is null and s.ends_at > now())
   order by f.started_at desc limit 1 for update;
  if not found then return null; end if;
  r := public.fog_timeup(r);
  select * into c from public.rw_cells where season = r.rw_season and idx = r.rw_idx;
  return jsonb_build_object('fog', true, 'run', r.id, 'dots', c.dots, 'idx', c.idx, 'season', c.season, 'owner', c.owner,
    'target_ms', c.holder_ms, 'holder', public.rw_name(c.holder), 'retry', r.rw_retry is not null, 'left', r.ended = 'away',
    'over', r.finished_at is not null, 'view', public.fog_run_view(r));
end $$;

-- Patches a function in place from its live text; one that already has the first replacement is left alone.
create or replace function pg_temp.rwfog_patch(p_sig text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  def := pg_get_functiondef(p_sig::regprocedure);
  if position(p_to[1] in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'rw_fog_season: % has changed (% not found)', p_sig, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

-- a fog season from rw_settings.fog_from on (when the pool has the boards)
select pg_temp.rwfog_patch('public.rw_create_season(integer, timestamptz, timestamptz)',
  array[E'  for c in select x.idx, x.dots from public.rw_cells x where x.season = p_id order by x.idx loop\n    v_cid'],
  array[E'  -- 안개 boards from rw_settings.fog_from on, when the pool has enough of them (20271226200000_rw_fog_season.sql)\n  if p_id >= s.fog_from and public.rw_fog_fill(p_id) then return; end if;\n  for c in select x.idx, x.dots from public.rw_cells x where x.season = p_id order by x.idx loop\n    v_cid']);
-- a fog season's cell is started by rw_fog_start
select pg_temp.rwfog_patch('public.rw_start(integer)',
  array[E'  if c.challenge_id is null then raise exception ''not_found''; end if;'],
  array[E'  if s.fog then return public.rw_fog_start(c, v_team); end if;\n  if c.challenge_id is null then raise exception ''not_found''; end if;']);
-- a fog run's finish names its board as 'fog:<id>' (the cell's own, or a retake's)
select pg_temp.rwfog_patch('public.rw_on_finish(uuid, text, uuid, boolean, integer, integer)',
  array['select * into c from public.rw_cells where challenge_id = p_challenge for update;',
        'where g.challenge_id = p_challenge for update of x;'],
  array['select * into c from public.rw_cells where challenge_id = p_challenge or ''fog:'' || fog_board = p_challenge for update;',
        'where g.challenge_id = p_challenge or ''fog:'' || g.fog_board = p_challenge for update of x;']);
-- the map: a fog cell I tried; the season says whether it is a fog season
select pg_temp.rwfog_patch('public.rw_state()',
  array['v_uid is not null and c.challenge_id is not null and exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = v_uid),',
        '''season'', jsonb_build_object(''id'', s.id, ''starts_at'', s.starts_at, ''ends_at'', s.ends_at),'],
  array['v_uid is not null and ((c.challenge_id is not null and exists (select 1 from public.slither_runs r where r.challenge_id = c.challenge_id and r.user_id = v_uid)) or (c.fog_board is not null and exists (select 1 from public.fog_runs f where f.mode = ''region'' and f.rw_season = c.season and f.rw_idx = c.idx and f.user_id = v_uid and f.rw_retry is null))),',
        '''season'', jsonb_build_object(''id'', s.id, ''starts_at'', s.starts_at, ''ends_at'', s.ends_at, ''fog'', s.fog),']);
-- rebuilding a season after voids replays its fog runs too (their score is the record)
select pg_temp.rwfog_patch('public.rw_rebuild_season(integer)',
  array[E'     order by x.finished_at, x.id\n  loop'],
  array[E'    union all\n    select f.id, f.user_id, f.score_ms, f.finished_at, f.rw_idx, f.rw_retry is not null, m.team\n      from public.fog_runs f\n      join public.rw_members m on m.season = p_season and m.user_id = f.user_id\n     where f.mode = ''region'' and f.rw_season = p_season and f.result = ''clear'' and f.flag is null and f.hints = 0\n       and f.score_ms is not null and f.finished_at < s.ends_at\n     order by 4, 1\n  loop']);
-- no 새벽바람 on a region board
select pg_temp.rwfog_patch('public.fog_hint(uuid, integer, uuid)',
  array['  if r.hints >= 1 then raise exception ''no_hints''; end if;'],
  array['  if r.hints >= 1 or r.mode = ''region'' then raise exception ''no_hints''; end if;']);

-- Access
revoke all on function public.rw_fog_board(smallint), public.rw_fog_fill(integer), public.rw_fog_start(public.rw_cells, text)
  from public, anon, authenticated;
revoke all on function public.rw_my_fog_run(), public.fog_away(uuid, boolean) from public, anon;
grant execute on function public.rw_my_fog_run(), public.fog_away(uuid, boolean) to authenticated;
revoke all on function public.fog_end(public.fog_runs, text, text), public.fog_timeup(public.fog_runs), public.fog_run_view(public.fog_runs)
  from public, anon, authenticated;

-- Checks (each raises if a patch did not land).
do $$
begin
  if position('rw_fog_fill' in pg_get_functiondef('public.rw_create_season(integer, timestamptz, timestamptz)'::regprocedure)) = 0 then raise exception 'rw_fog_season: rw_create_season'; end if;
  if position('rw_fog_start' in pg_get_functiondef('public.rw_start(integer)'::regprocedure)) = 0 then raise exception 'rw_fog_season: rw_start'; end if;
  if position('''fog:'' || g.fog_board' in pg_get_functiondef('public.rw_on_finish(uuid, text, uuid, boolean, integer, integer)'::regprocedure)) = 0 then raise exception 'rw_fog_season: rw_on_finish'; end if;
  if position('fog_runs' in pg_get_functiondef('public.rw_state()'::regprocedure)) = 0 then raise exception 'rw_fog_season: rw_state'; end if;
  if position('fog_runs' in pg_get_functiondef('public.rw_rebuild_season(integer)'::regprocedure)) = 0 then raise exception 'rw_fog_season: rw_rebuild_season'; end if;
  if position('''region''' in pg_get_functiondef('public.fog_hint(uuid, integer, uuid)'::regprocedure)) = 0 then raise exception 'rw_fog_season: fog_hint'; end if;
  -- the season running now keeps its boards
  if exists (select 1 from public.rw_seasons s where s.id < (select fog_from from public.rw_settings where id) and s.fog) then raise exception 'rw_fog_season: an earlier season is fog'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
