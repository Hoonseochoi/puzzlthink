-- 오늘의 큐브 (puzzle_cube): the challenge becomes ONE cube a day, the same for everybody. Patches the live definitions
-- of 20280101000800_puzzle_cube.sql (checked equal to it before writing this).
--
-- 1. The day's cube (cube_daily): one row per KST day, the stickers and the ONE way of holding them (sym) that everybody
--    gets for every try of that day. Loaded by hand from a private file, like the numbered cubes; a day is never readable
--    before it starts (only cube_start / cube_daily_practice read it, for today). A day without a row falls back to one
--    of the numbered cubes picked by the date (cube_day_cube), so the challenge never stops.
-- 2. When: cube_config 'daily_from' (yyyymmdd) is the first day. Before it, or while it is not set, everything works as
--    before (numbered cubes, starts per day, the quit wait): this file can go live before or after the frontend, and an
--    old page still works against it (same RPCs, same keys; new keys only added).
-- 3. Tries: 'daily_tries' a day per member (3 when not set). A try is spent when the cube is handed out, also when the
--    player leaves during the look. A try of today still open (a reload, a dropped line) is handed back as it is, with
--    the look that is left and the server clock still running; any other open run ends as 'left'. No quit wait.
-- 4. Midnight: a run belongs to the day of its cube, whenever it ends. A cube dealt at 23:59 and solved at 00:01 counts
--    for yesterday's ranking (and yesterday's 3-day period), never for today's, and does not use one of today's tries.
--    So that such a solve is not lost at the turn of a period, cube_settle waits while a run of the closed period may
--    still be finished (at most max_run_ms after it was dealt).
-- 5. Rankings: 오늘 순위 = each member's best of the day (cube_day_rows). The 3-day ranking (cube_rows) and its rewards are
--    unchanged; a daily run carries the period of its day, so it reads the best daily time of the three days. Runs on
--    numbered cubes made before daily_from keep counting for their period.
-- 6. cube_daily_practice: today's cube again, without a clock or a record, once the member's tries of today are used up.
--
-- Not applied automatically: run by hand on supabase-db (it needs no frontend first), then load the private file
-- (cubes of the days, daily_from, daily_tries). Running it twice changes nothing.
-- Days left: select count(*) from public.cube_daily where day >= public.kst_today();
-- Rollback: delete from cube_config where key in ('daily_from', 'daily_tries') turns the daily cube off at once (the old
-- behaviour comes back). To remove it all: re-run the section-3 functions of 20280101000800 (cube_rows first, after
-- `drop function public.cube_rows(integer)`), drop cube_day_cube, cube_day_rows, cube_day_json, cube_daily_from,
-- cube_today, cube_tries, cube_left, cube_daily_practice and table cube_daily; daily runs (day is not null, no is null)
-- must be deleted before cube_runs.no / cube_awards.no can be made not null again.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
do $$
begin
  alter table public.cube_config drop constraint if exists cube_config_key_check;
  alter table public.cube_config add constraint cube_config_key_check check (key in ('look_grace_ms', 'slack_ms', 'early_ms', 'max_run_ms', 'max_turns',
    'min_ms', 'min_turns', 'max_tps', 'burst_n', 'burst_ms', 'even_n', 'even_cv', 'day_starts', 'quit_free', 'quit_wait_s', 'daily_from', 'daily_tries'));
end $$;

create table if not exists public.cube_daily (
  day date primary key,                                           -- KST
  state text not null unique check (state ~ '^[URFDLB]{54}$'),    -- as cube_scrambles.state
  sym smallint not null check (sym between 0 and 23),             -- the way everybody gets it held (cube_orient)
  created_at timestamptz not null default now()
);
alter table public.cube_daily enable row level security;
revoke all on table public.cube_daily from public, anon, authenticated;

alter table public.cube_runs alter column no drop not null;       -- a daily run has a day instead of a number
alter table public.cube_runs add column if not exists day date;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cube_runs_cube_check') then
    alter table public.cube_runs add constraint cube_runs_cube_check check (no is not null or day is not null);
  end if;
end $$;
create index if not exists cube_runs_day on public.cube_runs (day, ms) where ended = 'solved' and flag is null and not void;
create index if not exists cube_runs_user_day on public.cube_runs (user_id, day) where day is not null;

alter table public.cube_awards alter column no drop not null;
alter table public.cube_awards add column if not exists day date;   -- the day of the winning run's cube

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
-- The first day of the daily cube, null while 'daily_from' is not set (or not a date).
create or replace function public.cube_daily_from() returns date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v numeric;
begin
  select value into v from public.cube_config where key = 'daily_from';
  if v is null then return null; end if;
  return to_date(v::bigint::text, 'YYYYMMDD');
exception when others then return null;
end $$;

-- Today's day of the daily cube; null before it starts (the numbered cubes are dealt then).
create or replace function public.cube_today() returns date
language sql stable security definer set search_path = public as $$
  select x.d from (select public.kst_today() as d) x where x.d >= public.cube_daily_from()
$$;

create or replace function public.cube_tries() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select greatest(1, value::int) from public.cube_config where key = 'daily_tries'), 3)
$$;

-- Tries of a day a member has left (runs dealt that day, whatever became of them).
create or replace function public.cube_left(p_user uuid, p_day date) returns integer
language sql stable security definer set search_path = public as $$
  select greatest(0, public.cube_tries() - (select count(*)::int from public.cube_runs r where r.user_id = p_user and r.day = p_day))
$$;

-- A day's cube: its row of cube_daily; when the list has run out, a numbered cube picked by the date (no = its number).
-- The same day always gives the same stickers held the same way.
create or replace function public.cube_day_cube(p_day date, out no smallint, out state text, out sym smallint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  select d.state, d.sym into state, sym from public.cube_daily d where d.day = p_day;
  if state is not null then return; end if;
  select s.no, s.state, (abs(hashtext('cube:' || p_day::text)) % 24)::smallint into no, state, sym
    from public.cube_scrambles s order by md5(p_day::text || ':' || s.no), s.no limit 1;
end $$;

-- A day's ranking: each member's best solve of that day's cube (a tie goes to whoever did it first).
create or replace function public.cube_day_rows(p_day date)
returns table(user_id uuid, ms integer, turns smallint, at timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with r as (
    select r.user_id, r.ms, r.turns, r.finished_at, row_number() over (partition by r.user_id order by r.ms, r.finished_at) as k
      from public.cube_runs r where r.day = p_day and r.ended = 'solved' and r.flag is null and not r.void
  )
  select r.user_id, r.ms, r.turns, r.finished_at, (row_number() over (order by r.ms, r.finished_at))::int
    from r join public.profiles p on p.id = r.user_id where r.k = 1 and p.show_in_hall
$$;

create or replace function public.cube_day_json(p_day date, p_limit integer, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', c.rnk, 'name', coalesce(nullif(btrim(p.nickname), ''), 'Player'), 'stone', public.effective_stone(c.user_id),
           'ms', c.ms, 'turns', c.turns, 'me', coalesce(c.user_id = uid, false)) order by c.rnk), '[]'::jsonb)
    from public.cube_day_rows(p_day) c join public.profiles p on p.id = c.user_id where c.rnk <= p_limit
$$;

-- A period's ranking, now with the day of each best run (null for a numbered cube).
drop function if exists public.cube_rows(integer);
create function public.cube_rows(p_period integer)
returns table(user_id uuid, ms integer, no smallint, turns smallint, at timestamptz, solves integer, rnk integer, day date)
language sql stable security definer set search_path = public as $$
  with r as (
    select r.*, count(*) over (partition by r.user_id)::int as c,
           row_number() over (partition by r.user_id order by r.ms, r.finished_at) as k
      from public.cube_runs r where r.period = p_period and r.ended = 'solved' and r.flag is null and not r.void
  )
  select r.user_id, r.ms, r.no, r.turns, r.finished_at, r.c, (row_number() over (order by r.ms, r.finished_at))::int, r.day
    from r join public.profiles p on p.id = r.user_id where r.k = 1 and p.show_in_hall
$$;

create or replace function public.cube_rank_json(p_period integer, p_limit integer, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', c.rnk, 'name', coalesce(nullif(btrim(p.nickname), ''), 'Player'), 'stone', public.effective_stone(c.user_id),
           'ms', c.ms, 'no', c.no, 'day', c.day, 'turns', c.turns, 'solves', c.solves, 'me', coalesce(c.user_id = uid, false)) order by c.rnk), '[]'::jsonb)
    from public.cube_rows(p_period) c join public.profiles p on p.id = c.user_id where c.rnk <= p_limit
$$;

-- Closes every finished period that is still open, oldest first, and hands the 1st-place icon over. Safe to call at any
-- time and by several at once. Waits while a daily cube of a closed period, dealt before its midnight, may still be
-- solved (it counts for that period).
create or replace function public.cube_settle() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare cur int := public.cube_now_period(); p int; champ uuid;
begin
  if exists (select 1 from public.cube_periods where period = cur - 1) then return; end if;
  if exists (select 1 from public.cube_runs r where r.finished_at is null and r.day < public.cube_period_start(cur)
               and r.shown_at > clock_timestamp() - make_interval(secs => coalesce((select c.value from public.cube_config c where c.key = 'max_run_ms'), 0)::float8 / 1000)) then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('cube:settle'));
  if exists (select 1 from public.cube_periods where period = cur - 1) then return; end if;
  for p in select distinct r.period from public.cube_runs r where r.period < cur and not exists (select 1 from public.cube_periods x where x.period = r.period)
           union select cur - 1 order by 1 loop
    insert into public.cube_periods (period, starts, ends, players)
    values (p, public.cube_period_start(p), public.cube_period_start(p) + 2, (select count(*)::int from public.cube_rows(p)));
    insert into public.cube_awards (period, rank, user_id, ms, no, turns, day)
    select p, c.rnk, c.user_id, c.ms, c.no, c.turns, c.day from public.cube_rows(p) c where c.rnk <= 10;
  end loop;
  select a.user_id into champ from public.cube_awards a where a.period = cur - 1 and a.rank = 1;
  update public.profile_icons set revoked_at = now() where icon = 'cb-king' and revoked_at is null and user_id is distinct from champ;
  if champ is not null then perform public.grant_icon(champ, 'cb-king'); end if;
end $$;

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
  values (p_run.id, p_run.user_id, 'puzzle_cube', 'solo', 'loss', jsonb_strip_nulls(jsonb_build_object('mode', 'challenge', 'no', p_run.no, 'day', p_run.day, 'ended', p_ended)))
  on conflict (id) do nothing;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
-- The lobby: as before, plus 'daily' (today's cube: tries, 오늘 순위, yesterday's top three, when the next cube comes).
create or replace function public.cube_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); cur int; d date; v jsonb;
begin
  begin perform public.cube_settle(); exception when others then raise warning 'cube_settle: %', sqlerrm; end;
  cur := public.cube_now_period();
  d := public.cube_today();
  select jsonb_build_object(
    'period', cur, 'starts', public.cube_period_start(cur), 'ends', public.cube_period_start(cur) + 2,
    'closesAt', (extract(epoch from ((public.cube_period_start(cur) + 3)::timestamp at time zone 'Asia/Seoul')) * 1000)::bigint,
    'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'ready', exists (select 1 from public.cube_config) and exists (select 1 from public.cube_scrambles),
    'cubes', (select count(*)::int from public.cube_scrambles),
    'ranking', public.cube_rank_json(cur, 50, uid),
    'players', (select count(*)::int from public.cube_rows(cur)),
    'me', (select jsonb_build_object('rank', c.rnk, 'ms', c.ms, 'no', c.no, 'day', c.day, 'turns', c.turns, 'solves', c.solves) from public.cube_rows(cur) c where uid is not null and c.user_id = uid),
    'last', (select coalesce(jsonb_agg(jsonb_build_object('rank', a.rank, 'ms', a.ms, 'no', a.no, 'day', a.day,
                       'name', case when a.user_id is not null then coalesce(nullif(btrim(p.nickname), ''), 'Player') end,
                       'stone', case when a.user_id is not null then public.effective_stone(a.user_id) end,
                       'me', coalesce(a.user_id = uid, false)) order by a.rank), '[]'::jsonb)
               from public.cube_awards a left join public.profiles p on p.id = a.user_id where a.period = cur - 1),
    'designs', to_jsonb(public.cube_designs(uid)),
    'best', (select jsonb_build_object('ms', r.ms, 'no', r.no, 'day', r.day) from public.cube_runs r
              where uid is not null and r.user_id = uid and r.ended = 'solved' and r.flag is null and not r.void order by r.ms limit 1),
    'solved', (select count(distinct r.no)::int from public.cube_runs r where uid is not null and r.user_id = uid and r.ended = 'solved' and r.flag is null and not r.void),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('no', r.no, 'day', r.day, 'ms', r.ms, 'turns', r.turns, 'at', r.finished_at, 'ended', r.ended, 'flag', r.flag is not null or r.void) order by r.shown_at desc), '[]'::jsonb)
               from (select * from public.cube_runs r where uid is not null and r.user_id = uid and r.finished_at is not null order by r.shown_at desc limit 12) r),
    'daily', case when d is null then jsonb_build_object('on', false, 'from', public.cube_daily_from()) else jsonb_build_object(
      'on', true, 'day', d, 'tries', public.cube_tries(),
      'left', case when uid is not null then public.cube_left(uid, d) end,
      'open', uid is not null and exists (select 1 from public.cube_runs r where r.user_id = uid and r.day = d and r.finished_at is null
                                           and r.shown_at > clock_timestamp() - make_interval(secs => coalesce((select c.value from public.cube_config c where c.key = 'max_run_ms'), 0)::float8 / 1000)),
      'nextAt', (extract(epoch from ((d + 1)::timestamp at time zone 'Asia/Seoul')) * 1000)::bigint,
      'ranking', public.cube_day_json(d, 50, uid),
      'players', (select count(*)::int from public.cube_day_rows(d)),
      'me', (select jsonb_build_object('rank', c.rnk, 'ms', c.ms, 'turns', c.turns) from public.cube_day_rows(d) c where uid is not null and c.user_id = uid),
      -- my best of today even when I am hidden from the boards
      'best', (select jsonb_build_object('ms', r.ms, 'turns', r.turns) from public.cube_runs r
                where uid is not null and r.user_id = uid and r.day = d and r.ended = 'solved' and r.flag is null and not r.void order by r.ms, r.finished_at limit 1),
      'yesterday', public.cube_day_json(d - 1, 3, uid)) end)
  into v;
  return v;
end $$;

-- A cube to solve against the clock. Before the daily cube: a numbered cube, exactly as before. Then: today's cube.
create or replace function public.cube_start() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.cube_member(); r public.cube_runs; o public.cube_runs; c public.cube_scrambles; s int := floor(random() * 24)::int; quits int; last_quit timestamptz; wait int;
        d date := public.cube_today(); dc record; n int;
begin
  if not public.rate_ok(public.rate_ip_key('cube'), 240, interval '1 hour') then raise exception 'rate'; end if;
  perform pg_advisory_xact_lock(hashtext('cube:' || uid));
  if d is not null then
    -- a try of today still open: the same one again, the server's clock still running
    select * into r from public.cube_runs x where x.user_id = uid and x.day = d and x.finished_at is null
       and x.shown_at > clock_timestamp() - make_interval(secs => coalesce((select k.value from public.cube_config k where k.key = 'max_run_ms'), 0)::float8 / 1000)
     order by x.shown_at desc limit 1 for update;
    for o in select * from public.cube_runs x where x.user_id = uid and x.finished_at is null and x.id is distinct from r.id for update loop perform public.cube_end(o, 'left'); end loop;
    n := public.cube_tries();
    if r.id is not null then
      return jsonb_build_object('id', r.id, 'no', null, 'day', d, 'state', r.state, 'lookMs', greatest(0, 15000 - public.cube_ms_since(r.shown_at)),
                                'resume', true, 'tries', n, 'left', public.cube_left(uid, d));
    end if;
    if public.cube_left(uid, d) <= 0 then
      return jsonb_build_object('error', 'day_limit', 'day', d, 'tries', n);   -- return, not raise: a run left just now must stay ended
    end if;
    select * into dc from public.cube_day_cube(d);
    if dc.state is null then raise exception 'not_ready'; end if;
    if dc.no is not null then raise warning 'cube: no daily cube for %, dealt numbered cube instead', d; end if;
    insert into public.cube_runs (user_id, no, day, sym, state) values (uid, dc.no, d, dc.sym, public.cube_orient(dc.state, dc.sym)) returning * into r;
    return jsonb_build_object('id', r.id, 'no', null, 'day', d, 'state', r.state, 'lookMs', 15000, 'tries', n, 'left', public.cube_left(uid, d));
  end if;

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
    left join (select y.no, count(*) as n from public.cube_runs y where y.user_id = uid and y.no is not null group by y.no) seen on seen.no = x.no
   order by coalesce(seen.n, 0), random() limit 1;
  insert into public.cube_runs (user_id, no, sym, state) values (uid, c.no, s, public.cube_orient(c.state, s)) returning * into r;
  return jsonb_build_object('id', r.id, 'no', r.no, 'state', r.state, 'lookMs', 15000);
end $$;

-- The solve. p_steps = [move, ms, …], ms from the start of the clock. A daily run counts for the day (and the period) of
-- its cube, whenever it is sent.
create or replace function public.cube_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.cube_runs; rep jsonb; v_server int; v_ms int; v_flag text; cur int; badges text[] := '{}';
        prev_ms int; prev_rank int; my_rank int; v_players int; rec_ms int; rec_name text; v_out jsonb;
        dprev_ms int; dprev_rank int; d_rank int; d_players int;
begin
  select * into r from public.cube_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return coalesce(r.outcome, jsonb_build_object('ok', false, 'why', 'over')); end if;  -- sent twice: the same answer
  -- no start stamp: the clock ran from the moment the cube was shown
  v_server := public.cube_ms_since(coalesce(r.go_at, r.shown_at));
  if v_server > public.cube_cfg('max_run_ms') then
    perform public.cube_end(r, 'slow', p_steps);
    return jsonb_strip_nulls(jsonb_build_object('ok', false, 'why', 'slow', 'left', case when r.day is not null then public.cube_left(uid, r.day) end));
  end if;
  rep := public.cube_replay(r.state, p_steps, v_server + public.cube_cfg('early_ms')::int, public.cube_cfg('max_turns')::int, public.cube_cfg('burst_n')::int);
  if not (rep ->> 'ok')::boolean then
    perform public.cube_end(r, 'bad', p_steps, rep);
    return jsonb_strip_nulls(jsonb_build_object('ok', false, 'why', rep ->> 'why', 'left', case when r.day is not null then public.cube_left(uid, r.day) end));
  end if;
  if not (rep ->> 'solved')::boolean then return jsonb_build_object('ok', false, 'why', 'unsolved'); end if;  -- the run stays open
  v_ms := (rep ->> 'last')::int;
  if v_server - v_ms > public.cube_cfg('slack_ms') then v_ms := v_server; end if;
  v_flag := public.cube_pace(rep, v_ms);
  cur := case when r.day is not null then public.cube_period(r.day) else public.cube_now_period() end;
  begin perform public.cube_settle(); exception when others then raise warning 'cube_settle: %', sqlerrm; end;
  select c.ms, c.rnk into prev_ms, prev_rank from public.cube_rows(cur) c where c.user_id = uid;
  if r.day is null then
    select x.ms, coalesce(nullif(btrim(p.nickname), ''), 'Player') into rec_ms, rec_name
      from public.cube_runs x join public.profiles p on p.id = x.user_id
     where x.no = r.no and x.day is null and x.ended = 'solved' and x.flag is null and not x.void and p.show_in_hall order by x.ms, x.finished_at limit 1;
  else
    select c.ms, c.rnk into dprev_ms, dprev_rank from public.cube_day_rows(r.day) c where c.user_id = uid;
  end if;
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
    'recordMs', rec_ms, 'recordBy', rec_name, 'record', r.day is null and v_flag is null and (rec_ms is null or v_ms < rec_ms), 'badges', to_jsonb(badges));
  if r.day is not null then
    select c.rnk into d_rank from public.cube_day_rows(r.day) c where c.user_id = uid;
    select count(*)::int into d_players from public.cube_day_rows(r.day);
    v_out := v_out || jsonb_build_object('no', null, 'day', r.day, 'today', r.day = public.kst_today(), 'dayRank', d_rank, 'dayPrevRank', dprev_rank, 'dayPlayers', d_players,
      'dayPrevMs', dprev_ms, 'dayBest', v_flag is null and (dprev_ms is null or v_ms < dprev_ms), 'tries', public.cube_tries(), 'left', public.cube_left(uid, r.day));
  end if;
  update public.cube_runs set outcome = v_out where id = r.id;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (r.id, uid, 'puzzle_cube', 'solo', 'win', jsonb_strip_nulls(jsonb_build_object('mode', 'challenge', 'no', r.no, 'day', r.day, 'durationMs', v_ms, 'turns', (rep ->> 'turns')::int, 'period', cur, 'flag', v_flag)))
  on conflict (id) do nothing;
  return v_out;
end $$;

-- Today's cube once more, held as in the challenge, for practice without a clock or a record: only after the member's
-- tries of today are used up (they have seen it by then), never another day's.
create or replace function public.cube_daily_practice() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := public.cube_member(); d date := public.cube_today(); dc record;
begin
  if d is null then return jsonb_build_object('error', 'off'); end if;
  if public.cube_left(uid, d) > 0 or exists (select 1 from public.cube_runs r where r.user_id = uid and r.day = d and r.finished_at is null
       and r.shown_at > clock_timestamp() - make_interval(secs => coalesce((select k.value from public.cube_config k where k.key = 'max_run_ms'), 0)::float8 / 1000)) then
    return jsonb_build_object('error', 'tries');
  end if;
  select * into dc from public.cube_day_cube(d);
  if dc.state is null then return jsonb_build_object('error', 'off'); end if;
  return jsonb_build_object('day', d, 'state', public.cube_orient(dc.state, dc.sym));
end $$;

-- Access: helpers for nobody, RPCs as below.
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'cube\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.cube_lobby(), public.cube_ranking(integer, integer) to anon, authenticated;
grant execute on function public.cube_start(), public.cube_go(uuid, integer), public.cube_giveup(uuid), public.cube_finish(uuid, jsonb), public.cube_daily_practice() to authenticated;

-- Checks.
do $$
begin
  if position('cube_rows' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'daily_cube: challenge_rows no longer reads cube_rows'; end if;
  if (select count(*) from pg_proc where proname = 'cube_rows') <> 1 then raise exception 'daily_cube: cube_rows'; end if;
  if public.cube_tries() < 1 then raise exception 'daily_cube: tries'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
