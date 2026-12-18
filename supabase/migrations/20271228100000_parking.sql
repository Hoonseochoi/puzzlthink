-- 주차장 뺏기 (parking, page /parking): a 6×6 lot full of cars; slide them along their lanes and drive the red car out.
--
-- 1. Pool: parking_boards, built off-line by scripts/parking/pool.ts (each board with its fewest moves, found by a
--    breadth-first search) and loaded by hand. Board = 36 characters row by row: '.' empty, '#' pillar, 'a'–'z' a vehicle
--    that drives left/right, 'A'–'Z' one that drives up/down; 'a' is the red car in row 2, out through the right side.
--    Same format as src/lib/parking.ts.
-- 2. 오늘의 주차장 (one lot a day, KST, the same for everyone): parking_day_ensure gives the day an unused pool board,
--    'hard' on weekdays and 'expert' on Saturday and Sunday. A member's run starts on the server (parking_start), and
--    parking_finish replays the whole move log (moves, undos, restarts) on the day's board: the count that stands is the
--    moves left after undos, and the red car must be at the exit. One drag = one move, however far.
--    Fewer moves than the holder's takes the lot (a tie keeps it: the first to reach a count holds it). A clear at the
--    day's fewest moves locks the lot ('최소수'): nobody can take it after that. Runs are open all day and may be retried.
--    A clear whose timing does not fit a person dragging cars (parking_pace) is kept with its flag and counts for nothing.
--    The ranking is lots held (parking_owner_rows; the board 'parking' of challenge_rows), then lots locked.
-- 3. The holder's moves are shown (리플레이) only once the lot is locked or its day is over, so nobody copies a lot
--    that can still be taken. A player always sees their own best run.
-- 4. Shared lists (patched from the live definitions; each patch stops the migration if its anchor is missing, and a
--    function that already names a parking object is left alone): game CHECKs, count_play, challenge_rows,
--    my_game_ranks, rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns (#1 holds c-parking, allowed by the
--    c-* pattern), delete_account_data.
--
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR). Running it twice changes nothing.
-- Rollback: drop the parking_* functions and tables, delete game_results / game_plays_daily rows with game = 'parking',
-- then run section 4 with the replacements reversed.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.parking_boards (
  id serial primary key,
  board text not null unique check (char_length(board) = 36 and board ~ '^[.#a-zA-Z]+$'),
  min_moves smallint not null check (min_moves between 1 and 99),
  level text not null check (level in ('easy', 'normal', 'hard', 'expert')),
  used_on date unique,             -- the day that took it
  created_at timestamptz not null default now()
);
create index if not exists parking_boards_free on public.parking_boards (level) where used_on is null;
alter table public.parking_boards enable row level security;
revoke all on table public.parking_boards from public, anon, authenticated;

create table if not exists public.parking_days (
  day date primary key,
  board_id int not null unique references public.parking_boards(id),
  board text not null,
  min_moves smallint not null,
  level text not null,
  holder uuid,
  holder_moves smallint,
  holder_ms int,
  holder_run uuid,
  holder_at timestamptz,
  locked_at timestamptz,           -- the holder reached the fewest moves: the lot can't be taken any more
  attempts int not null default 0,
  clears int not null default 0,
  takeovers int not null default 0
);
create index if not exists parking_days_holder on public.parking_days (holder) where holder is not null;
alter table public.parking_days enable row level security;
revoke all on table public.parking_days from public, anon, authenticated;

create table if not exists public.parking_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null references public.parking_days(day),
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
create index if not exists parking_runs_user on public.parking_runs (user_id, day);
create index if not exists parking_runs_open on public.parking_runs (user_id) where finished_at is null;
create index if not exists parking_runs_best on public.parking_runs (day, moves) where result = 'clear' and flag is null;
alter table public.parking_runs enable row level security;
revoke all on table public.parking_runs from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)

-- Replays a move log on a board, the same way as src/lib/parking.ts replay(). ok = every step was legal; moves = the
-- moves that stand after undos and restarts; solved = the red car is at the exit at the end. Timing: inputs = drags
-- sent, quick = drags less than 60 ms after the one before (a person's drag takes longer), last_t = the last step's ms.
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

-- Today's lot, made on the first call of the day: an unused pool board ('expert' on Saturday and Sunday, else 'hard';
-- any level when that level has run out).
create or replace function public.parking_day_ensure() returns public.parking_days
language plpgsql security definer set search_path = public, pg_temp as $$
declare d date := public.kst_today(); row public.parking_days; b public.parking_boards; want text;
begin
  select * into row from public.parking_days where day = d;
  if found then return row; end if;
  want := case when extract(isodow from d) in (6, 7) then 'expert' else 'hard' end;
  select * into b from public.parking_boards where used_on is null and level = want order by random() limit 1 for update skip locked;
  if b.id is null then
    select * into b from public.parking_boards where used_on is null
     order by case level when 'hard' then 0 when 'expert' then 1 when 'normal' then 2 else 3 end, random() limit 1 for update skip locked;
  end if;
  if b.id is null then raise exception 'pool_empty'; end if;
  insert into public.parking_days (day, board_id, board, min_moves, level) values (d, b.id, b.board, b.min_moves, b.level)
  on conflict (day) do nothing;
  if found then update public.parking_boards set used_on = d where id = b.id; end if;
  select * into strict row from public.parking_days where day = d;
  return row;
end $$;

-- Lots held, per member (shown in the hall): ranked by count, then by lots locked at the fewest moves.
create or replace function public.parking_owner_rows()
returns table(user_id uuid, lots integer, locks integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with owned as (
    select d.holder as user_id, count(*)::int as lots, (count(*) filter (where d.locked_at is not null))::int as locks
      from public.parking_days d where d.holder is not null group by d.holder
  )
  select o.user_id, o.lots, o.locks, (rank() over (order by o.lots desc, o.locks desc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$$;

-- What anyone may see of a day.
create or replace function public.parking_day_view(dd public.parking_days) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'day', dd.day, 'today', dd.day = public.kst_today(), 'board', dd.board, 'min', dd.min_moves, 'level', dd.level,
    'holder', case when dd.holder is not null then public.parking_nick(dd.holder) end, 'holderMoves', dd.holder_moves,
    'holderMs', dd.holder_ms, 'holderAt', dd.holder_at, 'locked', dd.locked_at is not null, 'lockedAt', dd.locked_at,
    'attempts', dd.attempts, 'clears', dd.clears, 'takeovers', dd.takeovers,
    'replay', dd.holder_run is not null and (dd.locked_at is not null or dd.day < public.kst_today()),
    'mine', coalesce(auth.uid() is not null and dd.holder = auth.uid(), false),
    'myBest', (select min(r.moves) from public.parking_runs r
                where auth.uid() is not null and r.user_id = auth.uid() and r.day = dd.day and r.result = 'clear' and r.flag is null),
    'myClears', (select count(*)::int from public.parking_runs r
                  where auth.uid() is not null and r.user_id = auth.uid() and r.day = dd.day and r.result = 'clear'))
$$;

-- ------------------------------------------------------------------ 3. RPCs

-- A day's lot (default today; a past day only if it was played). Anyone.
create or replace function public.parking_today(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare dd public.parking_days;
begin
  if p_day is null or p_day = public.kst_today() then dd := public.parking_day_ensure();
  else
    select * into dd from public.parking_days where day = p_day and day < public.kst_today();
    if not found then raise exception 'not_found'; end if;
  end if;
  return public.parking_day_view(dd);
end $$;

-- Starts a run on today's lot (members). An open run of the same member is left ('left', not recorded).
create or replace function public.parking_start() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); dd public.parking_days; rid uuid;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if not public.rate_ok(public.rate_ip_key('parking'), 240, interval '1 hour') then raise exception 'rate'; end if;
  dd := public.parking_day_ensure();
  update public.parking_runs set finished_at = now(), result = 'left' where user_id = uid and finished_at is null;
  insert into public.parking_runs (user_id, day) values (uid, dd.day) returning id into rid;
  update public.parking_days set attempts = attempts + 1 where day = dd.day returning * into dd;
  return jsonb_build_object('run', rid, 'view', public.parking_day_view(dd));
end $$;

-- Finishes a run: replays the move log on the day's board, settles the lot and records the run.
create or replace function public.parking_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.parking_runs; dd public.parking_days; rep jsonb; v_took int; v_moves int; v_flag text;
        ok boolean; won boolean := false; stolen boolean := false; locked boolean := false; rival text; late boolean;
        place int; held int; total int; v_out jsonb;
begin
  select * into r from public.parking_runs where id = p_run and user_id = uid and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  v_took := (extract(epoch from clock_timestamp() - r.started_at) * 1000)::int;
  select * into dd from public.parking_days where day = r.day for update;
  rep := public.parking_replay(dd.board, p_steps, v_took);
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
  late := r.day <> public.kst_today();
  if v_flag is null and not late then
    -- a count under the stored fewest means the pool's number was wrong: the clear sets it
    if v_moves < dd.min_moves then update public.parking_days set min_moves = v_moves where day = dd.day; dd.min_moves := v_moves; end if;
    if dd.locked_at is null and (dd.holder is null or v_moves < dd.holder_moves) then
      won := true;
      stolen := dd.holder is not null and dd.holder <> uid;
      if stolen then rival := public.parking_nick(dd.holder); end if;
      locked := v_moves <= dd.min_moves;
      update public.parking_days set holder = uid, holder_moves = v_moves, holder_ms = v_took, holder_run = r.id, holder_at = clock_timestamp(),
             locked_at = case when locked then clock_timestamp() end, takeovers = takeovers + case when stolen then 1 else 0 end
       where day = dd.day;
    end if;
  end if;
  update public.parking_days set clears = clears + 1 where day = dd.day returning * into dd;
  select x.rnk, x.lots into place, held from public.parking_owner_rows() x where x.user_id = uid;
  select count(*)::int into total from public.parking_owner_rows();
  v_out := jsonb_build_object('ok', true, 'moves', v_moves, 'min', dd.min_moves, 'ms', v_took, 'won', won, 'stolen', stolen, 'rival', rival,
    'locked', locked, 'atMin', v_moves <= dd.min_moves, 'flag', v_flag, 'late', late, 'rank', place, 'lots', coalesce(held, 0), 'total', total,
    'view', public.parking_day_view(dd));
  update public.parking_runs set finished_at = clock_timestamp(), result = 'clear', moves = v_moves, ms = v_took, steps = p_steps,
         flag = v_flag, pace = rep - 'board', took = won, outcome = v_out - 'view'
   where id = r.id;
  if exists (select 1 from public.profiles p where p.id = uid) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, uid, 'parking', 'solo', 'win',
            jsonb_build_object('mode', 'daily', 'day', dd.day, 'moves', v_moves, 'min', dd.min_moves, 'level', dd.level, 'ms', v_took,
                               'took', won, 'stolen', stolen, 'locked', locked, 'flag', v_flag))
    on conflict (id) do nothing;
  end if;
  return v_out;
end $$;

-- The holder's move log for a day, once the lot is locked or the day is over; p_mine = the caller's own best clear.
create or replace function public.parking_steps(p_day date, p_mine boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare dd public.parking_days; s jsonb; who uuid; mv int;
begin
  select * into dd from public.parking_days where day = p_day;
  if not found then raise exception 'not_found'; end if;
  if p_mine then
    if auth.uid() is null then raise exception 'sign_in'; end if;
    select r.steps, r.user_id, r.moves into s, who, mv from public.parking_runs r
     where r.user_id = auth.uid() and r.day = p_day and r.result = 'clear' order by r.flag is not null, r.moves, r.finished_at limit 1;
  else
    if dd.holder_run is null then raise exception 'not_found'; end if;
    if dd.locked_at is null and dd.day >= public.kst_today() and dd.holder is distinct from auth.uid() then raise exception 'not_yet'; end if;
    select r.steps, r.user_id, r.moves into s, who, mv from public.parking_runs r where r.id = dd.holder_run;
  end if;
  if s is null then raise exception 'not_found'; end if;
  return jsonb_build_object('board', dd.board, 'steps', s, 'moves', mv, 'nickname', public.parking_nick(who));
end $$;

-- Past lots, newest first (today's included at the top).
create or replace function public.parking_days_list(p_limit integer default 30)
returns table(day date, level text, min_moves integer, holder text, holder_moves integer, locked boolean, clears integer, takeovers integer, my_best integer, mine boolean)
language sql stable security definer set search_path = public as $$
  select d.day, d.level, d.min_moves::int, case when d.holder is not null then public.parking_nick(d.holder) end, d.holder_moves::int,
         d.locked_at is not null, d.clears, d.takeovers,
         (select min(r.moves)::int from public.parking_runs r where auth.uid() is not null and r.user_id = auth.uid() and r.day = d.day and r.result = 'clear' and r.flag is null),
         coalesce(auth.uid() is not null and d.holder = auth.uid(), false)
    from public.parking_days d
   order by d.day desc limit least(greatest(p_limit, 1), 100);
$$;

-- The ranking by lots held.
create or replace function public.parking_ranking(p_limit integer default 20)
returns table(rank integer, nickname text, lots integer, locks integer, is_me boolean, prev_rank integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, public.parking_nick(x.user_id), x.lots, x.locks, x.user_id = auth.uid(), public.rank_prev('chal:parking', x.user_id, x.rnk)
    from public.parking_owner_rows() x
   order by x.rnk, public.parking_nick(x.user_id) limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.parking_me()
returns table(rank integer, lots integer, locks integer, total integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, x.lots, x.locks, (select count(*)::int from public.parking_owner_rows()) from public.parking_owner_rows() x where x.user_id = auth.uid();
$$;

-- Access: helpers for nobody, RPCs as below.
revoke all on function public.parking_replay(text, jsonb, integer), public.parking_pace(jsonb, integer), public.parking_nick(uuid),
  public.parking_day_ensure(), public.parking_owner_rows(), public.parking_day_view(public.parking_days) from public, anon, authenticated;
revoke all on function public.parking_today(date), public.parking_start(), public.parking_finish(uuid, jsonb), public.parking_steps(date, boolean),
  public.parking_days_list(integer), public.parking_ranking(integer), public.parking_me() from public;
grant execute on function public.parking_today(date), public.parking_steps(date, boolean), public.parking_days_list(integer), public.parking_ranking(integer) to anon, authenticated;
revoke all on function public.parking_start(), public.parking_finish(uuid, jsonb), public.parking_me() from anon;
grant execute on function public.parking_start(), public.parking_finish(uuid, jsonb), public.parking_me() to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text;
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
-- 주차장 뺏기 board: lots held, then (sub, ascending) minus the lots locked at the fewest moves.
select pg_temp.pk_patch('public.challenge_rows(text)', array[E'\n  union all\n  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither'''],
  array[E'\n  union all\n  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither''\n  union all\n  select k.user_id, k.lots, -k.locks, k.rnk from public.parking_owner_rows() k where p_board = ''parking''']);
select pg_temp.pk_patch('public.my_game_ranks()', array['(''fog_slither'', ''fog_slither'')'], array['(''fog_slither'', ''fog_slither''), (''parking'', ''parking'')']);
select pg_temp.pk_patch('public.rank_mission_tick()', array['(''fog_slither'', ''fog_slither'')'], array['(''fog_slither'', ''fog_slither''), (''parking'', ''parking'')']);
select pg_temp.pk_patch('public.rank_snapshot_ensure()', array['''fog_slither''] loop'], array['''fog_slither'', ''parking''] loop']);
select pg_temp.pk_patch('public.refresh_game_crowns()',
  array['games text[] := array[''', 'no_hall text[] := array[''', 'when ''fog_slither'' then ''fog_slither'' end;'],
  array['games text[] := array[''parking'', ''', 'no_hall text[] := array[''parking'', ''', 'when ''fog_slither'' then ''fog_slither'' when ''parking'' then ''parking'' end;']);
select pg_temp.pk_patch('public.delete_account_data(uuid)', array['  delete from public.fog_runs where user_id = p_user;'],
  array[E'  delete from public.fog_runs where user_id = p_user;\n  update public.parking_days set holder = null, holder_run = null, holder_moves = null, holder_ms = null, holder_at = null, locked_at = null where holder = p_user;\n  delete from public.parking_runs where user_id = p_user;']);

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

-- Checks (each raises if a patch did not land, or the replay disagrees with the page's engine).
do $$
declare f text; rep jsonb;
begin
  foreach f in array array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_mission_tick()',
                           'public.rank_snapshot_ensure()', 'public.refresh_game_crowns()', 'public.delete_account_data(uuid)'] loop
    if position('parking' in pg_get_functiondef(f::regprocedure)) = 0 then raise exception 'parking: % not patched', f; end if;
  end loop;
  if not 'c-parking' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = 'profile_icons_icon_check')) from '''(\^.*\$)''') then
    raise exception 'parking: profile_icons_icon_check refuses c-parking';
  end if;
  -- B (2 tall, column 4, rows 1–2) blocks the red car; B down 2 frees row 2, then the car drives 4 to the exit.
  --   . . . . . .
  --   . . . . B .
  --   a a . . B .
  rep := public.parking_replay('..........B.aa..B...................', '[[10, 2, 500], [12, 4, 1200]]'::jsonb, 5000);
  if not (rep ->> 'ok')::boolean or not (rep ->> 'solved')::boolean or (rep ->> 'moves')::int <> 2 then raise exception 'parking: replay %', rep; end if;
  -- an undo and a redo: still 2 moves; a blocked move fails; driving through B fails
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
