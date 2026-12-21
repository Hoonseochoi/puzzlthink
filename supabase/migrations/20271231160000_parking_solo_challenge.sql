-- 오늘의 주차장 (parking): 솔로 챌린지. A personal record, not a competition: members play a fixed, numbered list of
-- pool boards with 19 or fewer fewest moves and count how many they have cleared at the fewest moves. Nothing is owned
-- or stolen. Needs 20271231150000_parking_20plus.sql (lots never deal a board under 20 again, so the list stays apart
-- from the lots).
--
-- 1. The list: parking_solo_boards, numbered 1…N in the order (fewest moves, pool id) from the pool boards of 19 or fewer
--    that were never dealt and were never a lot (a locked lot shows its replay). Made once, when this file runs; running
--    it again only appends boards loaded since (numbers never change). Board text is sent only when a member starts one.
-- 2. Runs: parking_solo_start(no) starts a run on the server (a member's earlier open solo run is left: 'left');
--    parking_solo_finish(run, steps) replays the move log with parking_replay, checks the timing with parking_pace (a
--    flagged clear is kept with its flag and counts for nothing) and keeps the member's best (fewest) moves per board in
--    parking_solo_best. A count under the board's fewest moves (exact, from a breadth-first search) is flagged 'below_min' and counts for nothing.
-- 3. Record: 최소수 클리어 = boards whose best equals the board's fewest moves (worked out on read, so a corrected fewest
--    counts right); also boards cleared at all. parking_solo_me / parking_solo_list (the numbered list with the caller's
--    best per board, the fewest moves of each, never a solution).
-- 4. Ranking (parking_solo_ranking): 최소수 클리어 count desc, ties by who reached that count first (the latest time one
--    of their boards reached its fewest, earlier first). Members hidden from the hall are left out. Separate from the
--    lots' ranking and the c-parking crown; no badges, no game_results rows (the records page counts lots from those).
-- 5. delete_account_data also deletes the member's solo runs and bests (patched from the LIVE definition).
--
-- Run by hand on supabase-db (one transaction). Running it twice changes nothing (except appending new boards, as above).
-- Rollback: drop the parking_solo_* functions and tables; remove the two parking_solo lines from delete_account_data.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.parking_solo_boards (
  no int primary key,              -- the board number shown (#12)
  board_id int not null unique references public.parking_boards(id),
  board text not null unique,
  min_moves smallint not null check (min_moves between 1 and 99),
  created_at timestamptz not null default now()
);
alter table public.parking_solo_boards enable row level security;
revoke all on table public.parking_solo_boards from public, anon, authenticated;

create table if not exists public.parking_solo_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  no int not null references public.parking_solo_boards(no),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result text check (result in ('clear', 'fail', 'left')),
  moves smallint,
  ms int,
  steps jsonb,                     -- the move log as sent: [[cell, delta, ms], …] (cell −1 = undo, −2 = restart)
  flag text,                       -- a clear that does not count: 'fast' | 'rate' | 'below_min'
  pace jsonb
);
create index if not exists parking_solo_runs_open on public.parking_solo_runs (user_id) where finished_at is null;
create index if not exists parking_solo_runs_user on public.parking_solo_runs (user_id, no);
alter table public.parking_solo_runs enable row level security;
revoke all on table public.parking_solo_runs from public, anon, authenticated;

-- A member's best clear of a board (fewest moves; the earlier run keeps a tie).
create table if not exists public.parking_solo_best (
  user_id uuid not null references auth.users(id) on delete cascade,
  no int not null references public.parking_solo_boards(no),
  moves smallint not null,
  ms int not null,
  run uuid not null,
  first_at timestamptz not null default now(),   -- first counted clear
  best_at timestamptz not null default now(),    -- when the best was set
  primary key (user_id, no)
);
alter table public.parking_solo_best enable row level security;
revoke all on table public.parking_solo_best from public, anon, authenticated;

-- The numbered list: pool boards of 19 or fewer never dealt and never a lot, appended after the last number.
insert into public.parking_solo_boards (no, board_id, board, min_moves)
select coalesce((select max(no) from public.parking_solo_boards), 0) + row_number() over (order by b.min_moves, b.id),
       b.id, b.board, b.min_moves
  from public.parking_boards b
 where b.min_moves <= 19 and b.used_at is null
   and not exists (select 1 from public.parking_lots l where l.board_id = b.id or l.board = b.board)
   and not exists (select 1 from public.parking_solo_boards s where s.board_id = b.id)
 order by b.min_moves, b.id;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)

-- Per member: boards cleared at the fewest (mins), boards cleared (clears), when they reached their count, and rank.
create or replace function public.parking_solo_rows()
returns table(user_id uuid, mins integer, clears integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with per as (
    select x.user_id, (count(*) filter (where x.moves <= s.min_moves))::int as mins, count(*)::int as clears,
           max(x.best_at) filter (where x.moves <= s.min_moves) as reached
      from public.parking_solo_best x join public.parking_solo_boards s on s.no = x.no
     group by x.user_id
  )
  select p.user_id, p.mins, p.clears, p.reached, (rank() over (order by p.mins desc, p.reached asc))::int
    from per p join public.profiles pr on pr.id = p.user_id
   where pr.show_in_hall and p.mins > 0;
$$;

-- The caller's record (also for members not ranked: hidden from the hall, or no fewest-moves clear yet).
create or replace function public.parking_solo_stand(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'mins', coalesce((select count(*)::int from public.parking_solo_best x join public.parking_solo_boards s on s.no = x.no
                       where x.user_id = uid and x.moves <= s.min_moves), 0),
    'clears', coalesce((select count(*)::int from public.parking_solo_best x where x.user_id = uid), 0),
    'rank', (select r.rnk from public.parking_solo_rows() r where r.user_id = uid),
    'players', (select count(*)::int from public.parking_solo_rows()),
    'total', (select count(*)::int from public.parking_solo_boards),
    'next', (select s.no from public.parking_solo_boards s
              where not exists (select 1 from public.parking_solo_best x where x.user_id = uid and x.no = s.no and x.moves <= s.min_moves)
              order by s.no limit 1));
$$;

-- ------------------------------------------------------------------ 3. RPCs

-- The numbered list, p_limit boards from p_offset: number, fewest moves, the caller's best (null if not cleared).
create or replace function public.parking_solo_list(p_offset integer default 0, p_limit integer default 100) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('total', (select count(*)::int from public.parking_solo_boards),
    'boards', coalesce((select jsonb_agg(jsonb_build_object('no', s.no, 'min', s.min_moves, 'best', x.moves) order by s.no)
                          from (select * from public.parking_solo_boards order by no
                                offset greatest(coalesce(p_offset, 0), 0) limit least(greatest(coalesce(p_limit, 100), 1), 200)) s
                          left join public.parking_solo_best x on x.no = s.no and x.user_id = auth.uid()), '[]'::jsonb));
$$;

create or replace function public.parking_solo_me() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return null; end if;
  return public.parking_solo_stand(auth.uid());
end $$;

-- Starts a run on board p_no (a member's open solo run is left).
create or replace function public.parking_solo_start(p_no integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.parking_member(); s public.parking_solo_boards; rid uuid; v_best int;
begin
  if not public.rate_ok(public.rate_ip_key('parking_solo'), 300, interval '1 hour') then raise exception 'rate'; end if;
  select * into s from public.parking_solo_boards where no = p_no;
  if not found then raise exception 'not_found'; end if;
  update public.parking_solo_runs set finished_at = now(), result = 'left' where user_id = uid and finished_at is null;
  insert into public.parking_solo_runs (user_id, no) values (uid, s.no) returning id into rid;
  select x.moves into v_best from public.parking_solo_best x where x.user_id = uid and x.no = s.no;
  return jsonb_build_object('ok', true, 'run', rid, 'no', s.no, 'board', s.board, 'min', s.min_moves, 'best', v_best,
                            'total', (select count(*)::int from public.parking_solo_boards), 'now', clock_timestamp());
end $$;

-- Finishes a run: replays the move log, keeps the best, returns the record and rank before and after.
create or replace function public.parking_solo_finish(p_run uuid, p_steps jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.parking_solo_runs; s public.parking_solo_boards; rep jsonb; v_took int; v_moves int;
        v_flag text; prev int; before_mins int; before_rank int; improved boolean := false; st jsonb;
begin
  select * into r from public.parking_solo_runs where id = p_run and user_id = uid and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  v_took := (extract(epoch from clock_timestamp() - r.started_at) * 1000)::int;
  select * into s from public.parking_solo_boards where no = r.no;
  rep := public.parking_replay(s.board, p_steps, v_took);
  if not (coalesce((rep ->> 'ok')::boolean, false) and coalesce((rep ->> 'solved')::boolean, false)) then
    update public.parking_solo_runs set finished_at = clock_timestamp(), result = 'fail', ms = v_took, pace = rep - 'board',
           steps = case when jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) <= 3000 then p_steps end
     where id = r.id;
    return jsonb_build_object('ok', false, 'why', coalesce(rep ->> 'why', 'unsolved'));
  end if;
  v_moves := (rep ->> 'moves')::int;
  v_flag := public.parking_pace(rep, v_took);
  -- The pool's fewest moves come from a breadth-first search, so a count under it means a replay bug or a forged log:
  -- kept with a flag, counts for nothing, and the board's number is left alone.
  if v_flag is null and v_moves < s.min_moves then v_flag := 'below_min'; end if;
  st := public.parking_solo_stand(uid);
  before_mins := (st ->> 'mins')::int; before_rank := (st ->> 'rank')::int;
  select x.moves into prev from public.parking_solo_best x where x.user_id = uid and x.no = s.no for update;
  if v_flag is null then
    if prev is null then
      insert into public.parking_solo_best (user_id, no, moves, ms, run, first_at, best_at)
      values (uid, s.no, v_moves, v_took, r.id, clock_timestamp(), clock_timestamp());
      improved := true;
    elsif v_moves < prev then
      update public.parking_solo_best set moves = v_moves, ms = v_took, run = r.id, best_at = clock_timestamp() where user_id = uid and no = s.no;
      improved := true;
    end if;
  end if;
  update public.parking_solo_runs set finished_at = clock_timestamp(), result = 'clear', moves = v_moves, ms = v_took,
         steps = p_steps, flag = v_flag, pace = rep - 'board'
   where id = r.id;
  st := public.parking_solo_stand(uid);
  return jsonb_build_object('ok', true, 'no', s.no, 'moves', v_moves, 'min', s.min_moves, 'ms', v_took, 'flag', v_flag,
    'atMin', v_moves <= s.min_moves, 'prevBest', prev, 'best', case when improved then v_moves else prev end, 'improved', improved,
    'newMin', v_flag is null and v_moves <= s.min_moves and (prev is null or prev > s.min_moves),
    'prevMins', before_mins, 'prevRank', before_rank) || st;
end $$;

-- The ranking by boards cleared at the fewest moves.
create or replace function public.parking_solo_ranking(p_limit integer default 20)
returns table(rank integer, nickname text, stone text, mins integer, clears integer, is_me boolean)
language sql stable security definer set search_path = public as $$
  select x.rnk, public.parking_nick(x.user_id), public.effective_stone(x.user_id), x.mins, x.clears, x.user_id = auth.uid()
    from public.parking_solo_rows() x
   order by x.rnk, public.parking_nick(x.user_id) limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

-- Access: helpers for nobody; the list, ranking and record for anyone; playing for members.
revoke all on function public.parking_solo_rows(), public.parking_solo_stand(uuid) from public, anon, authenticated;
revoke all on function public.parking_solo_list(integer, integer), public.parking_solo_me(), public.parking_solo_start(integer),
  public.parking_solo_finish(uuid, jsonb), public.parking_solo_ranking(integer) from public, anon;
grant execute on function public.parking_solo_list(integer, integer), public.parking_solo_me(), public.parking_solo_ranking(integer) to anon, authenticated;
grant execute on function public.parking_solo_start(integer), public.parking_solo_finish(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------------ 4. delete_account_data (from the live definition)
do $$
declare def text; anchor constant text := '  delete from public.parking_runs where user_id = p_user;';
begin
  def := pg_get_functiondef('public.delete_account_data(uuid)'::regprocedure);
  if position('parking_solo' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'parking solo: delete_account_data has changed (no parking_runs line)'; end if;
  def := replace(def, anchor, anchor || chr(10) || '  delete from public.parking_solo_runs where user_id = p_user;'
                                     || chr(10) || '  delete from public.parking_solo_best where user_id = p_user;');
  execute def;
end $$;

commit;
