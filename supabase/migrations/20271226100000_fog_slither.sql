-- 안개 슬리더 (fog_slither, page /fog-slither): a PUZZLTHINK ORIGINAL slitherlink played under fog.
--
-- Every cell holds a number 0–3 or is blank, and most of them start under fog. Settling an edge (a line, or ✕ = no line)
-- is checked here, move by move: a right move lifts the fog off the one or two cells touching that edge, a wrong one
-- costs one of three lamps and the edge is settled the right way (its cells come out too). Close the loop to clear.
--
-- Nothing secret reaches the browser. fog_boards (the full numbers and the answer) and fog_runs.clues / fog_runs.answer
-- are readable by no role; the RPCs answer with the cells already out of the fog and the edges already settled. Only a
-- finished practice run gets the answer: a map stays open to others, so a map run never does. Each run turns its board
-- by one of the 8 symmetries of the square (chosen here), so one map sits differently for each player.
--
-- 1. Pool: fog_boards (generated off-line by scripts/fog-slither/pool.ts, loaded by hand; not in this repository).
--    clues = per cell '0'–'3' or '.', start = per cell '1' in sight at the start, answer = per edge '1' line / '0' none,
--    edges numbered as src/lib/slitherlink.ts geometry() (horizontals row by row, then verticals).
-- 2. Maps (mode 'map', members only), the way of the other map challenges (logic_boards): 새로운 맵 takes an unused
--    'map' board; clearing it publishes the map with the player as its holder. 맵 뺏기 runs someone else's map once;
--    a clear with a lower score than the holder's takes the map. The ranking is maps held (fog_owner_rows; the board
--    'fog_slither' of challenge_rows). One open map run per member; starting another ends it. The clock is the
--    server's and never stops. Score = time + 30 s per mistake + 20 s per 새벽바람 (hint). A 맵 뺏기 run ends as soon
--    as its score can no longer beat the holder's.
-- 3. 연습 (mode 'practice', anyone): 5×5 easy, 7×7 normal, 10×10 hard, from the practice boards only.
-- 4. Shared lists (patched from the live definitions; each patch stops the migration if its anchor is missing and a
--    function that already names a fog_ object is left alone): game CHECKs, count_play, challenge_rows, my_game_ranks,
--    rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns (#1 holds c-fog_slither, allowed by the c-* pattern),
--    delete_account_data.
--
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR). Running it twice changes nothing.
-- Rollback: drop the fog_* functions and tables, delete game_results / game_plays_daily rows with game = 'fog_slither',
-- then run section 4 with the replacements reversed.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.fog_boards (
  id serial primary key,
  n smallint not null check (n between 4 and 12),
  level text not null check (level in ('easy', 'normal', 'hard')),
  purpose text not null check (purpose in ('map', 'practice')),
  clues text not null,
  start text not null,
  answer text not null,
  rounds int,
  trials int,
  used boolean not null default false, -- a map board once a 새로운 맵 run took it
  created_at timestamptz not null default now(),
  check (char_length(clues) = n * n and char_length(start) = n * n and char_length(answer) = 2 * n * (n + 1)),
  check (clues ~ '^[0-3.]+$' and start ~ '^[01]+$' and answer ~ '^[01]+$')
);
create index if not exists fog_boards_pick on public.fog_boards (purpose, n) where not used;
alter table public.fog_boards enable row level security;
revoke all on table public.fog_boards from public, anon, authenticated;

-- A map: one pool board, published by the first clear; holder = who holds it now, holder_ms = their score.
create table if not exists public.fog_maps (
  id text primary key,
  board_id int not null unique references public.fog_boards(id),
  n smallint not null,
  level text not null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  first_user uuid,
  first_ms int,
  holder uuid,
  holder_ms int,
  attempts int not null default 0,
  takeovers int not null default 0
);
create index if not exists fog_maps_holder on public.fog_maps (holder) where published_at is not null;
create index if not exists fog_maps_published on public.fog_maps (published_at desc) where published_at is not null;
alter table public.fog_maps enable row level security;
revoke all on table public.fog_maps from public, anon, authenticated;

create table if not exists public.fog_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  client_key uuid,
  mode text not null check (mode in ('map', 'practice')),
  kind text check (kind in ('new', 'beat')),
  map_id text references public.fog_maps(id),
  limit_ms int,             -- 맵 뺏기: the holder's score when the run began
  board_id int not null references public.fog_boards(id),
  n smallint not null,
  level text not null,
  sym smallint not null check (sym between 0 and 7),
  clues text not null,      -- this run's numbers (turned by sym): secret
  answer text not null,     -- this run's answer (turned by sym): secret
  shown text not null,      -- per cell: '?' fog, '.' blank, '0'–'3'
  known text not null,      -- per edge: '.' open, '0' none, '1' line
  lives smallint not null default 3,
  mistakes smallint not null default 0,
  hints smallint not null default 0,
  moves int not null default 0,
  blind int not null default 0, -- settled edges whose touching cells were all still under fog at the time
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result text check (result in ('clear', 'fail')),
  ended text check (ended in ('clear', 'lamps', 'slow', 'giveup', 'left')),
  ms int,
  score_ms int,
  outcome jsonb,            -- a finished map run: what it did to the map and the player's place
  check (mode <> 'map' or (user_id is not null and map_id is not null and kind is not null))
);
create unique index if not exists fog_runs_map_once on public.fog_runs (map_id, user_id) where mode = 'map';
create index if not exists fog_runs_open on public.fog_runs (user_id) where mode = 'map' and finished_at is null;
create index if not exists fog_runs_user on public.fog_runs (user_id, started_at desc);
alter table public.fog_runs enable row level security;
revoke all on table public.fog_runs from public, anon, authenticated;

-- Every settled edge and hint, with the server time since the run began (for review).
create table if not exists public.fog_moves (
  run_id uuid not null references public.fog_runs(id) on delete cascade,
  seq int not null,
  at_ms int not null,
  edge smallint not null,   -- the edge, or for a hint (mark 2) the cell
  mark smallint not null check (mark in (0, 1, 2)),
  ok boolean not null,
  blind boolean not null default false,
  primary key (run_id, seq)
);
alter table public.fog_moves enable row level security;
revoke all on table public.fog_moves from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
-- A point (r, c) on a 0..m grid under symmetry s: bit 4 swaps rows and columns, then bit 1 flips rows, bit 2 columns.
create or replace function public.fog_tf(m int, s int, r int, c int) returns int[] language plpgsql immutable as $$
declare t int;
begin
  if s & 4 = 4 then t := r; r := c; c := t; end if;
  if s & 1 = 1 then r := m - r; end if;
  if s & 2 = 2 then c := m - c; end if;
  return array[r, c];
end $$;

-- Turns a per-cell (p_edges false) or per-edge (true) string of an n×n board by symmetry s.
create or replace function public.fog_orient(n int, s int, src text, p_edges boolean) returns text language plpgsql immutable as $$
declare outv text[]; i int; r int; c int; a int[]; b int[]; h int := (n + 1) * n; j int;
begin
  if not p_edges then
    outv := array_fill(''::text, array[n * n]);
    for i in 0 .. n * n - 1 loop
      a := public.fog_tf(n - 1, s, i / n, i % n);
      outv[a[1] * n + a[2] + 1] := substr(src, i + 1, 1);
    end loop;
  else
    outv := array_fill(''::text, array[2 * n * (n + 1)]);
    for i in 0 .. 2 * n * (n + 1) - 1 loop
      if i < h then r := i / n; c := i % n; a := public.fog_tf(n, s, r, c); b := public.fog_tf(n, s, r, c + 1);
      else j := i - h; r := j / (n + 1); c := j % (n + 1); a := public.fog_tf(n, s, r, c); b := public.fog_tf(n, s, r + 1, c);
      end if;
      if a[1] = b[1] then outv[a[1] * n + least(a[2], b[2]) + 1] := substr(src, i + 1, 1);
      else outv[h + least(a[1], b[1]) * (n + 1) + a[2] + 1] := substr(src, i + 1, 1);
      end if;
    end loop;
  end if;
  return array_to_string(outv, '');
end $$;

-- The one or two cells an edge touches.
create or replace function public.fog_edge_cells(n int, e int) returns int[] language plpgsql immutable as $$
declare h int := (n + 1) * n; r int; c int; j int; res int[] := '{}';
begin
  if e < h then
    r := e / n; c := e % n;
    if r > 0 then res := res || ((r - 1) * n + c); end if;
    if r < n then res := res || (r * n + c); end if;
  else
    j := e - h; r := j / (n + 1); c := j % (n + 1);
    if c > 0 then res := res || (r * n + c - 1); end if;
    if c < n then res := res || (r * n + c); end if;
  end if;
  return res;
end $$;

create or replace function public.fog_lines(t text) returns int language sql immutable as $$
  select char_length(t) - char_length(replace(t, '1', ''))
$$;

create or replace function public.fog_elapsed(r public.fog_runs) returns int language sql stable as $$
  select (extract(epoch from coalesce(r.finished_at, clock_timestamp()) - r.started_at) * 1000)::int
$$;

-- The score so far: time + 30 s per mistake + 20 s per hint.
create or replace function public.fog_score(r public.fog_runs) returns int language sql stable as $$
  select public.fog_elapsed(r) + 30000 * r.mistakes + 20000 * r.hints
$$;

create or replace function public.fog_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- Maps held, per member (shown in the hall), ranked by count; best_ms = their best score among the maps they hold.
create or replace function public.fog_owner_rows()
returns table(user_id uuid, maps integer, best_ms integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with owned as (
    select m.holder as user_id, count(*)::int as maps, min(m.holder_ms)::int as best_ms
      from public.fog_maps m where m.published_at is not null and m.holder is not null group by m.holder
  )
  select o.user_id, o.maps, o.best_ms, (rank() over (order by o.maps desc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$$;

-- What the browser may see.
create or replace function public.fog_run_view(r public.fog_runs) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'mode', r.mode, 'kind', r.kind, 'map', r.map_id, 'n', r.n, 'level', r.level,
    'limitMs', r.limit_ms, 'holder', case when r.kind = 'beat' then (select public.fog_nick(m.holder) from public.fog_maps m where m.id = r.map_id) end,
    'shown', r.shown, 'known', r.known, 'lives', r.lives, 'maxLives', 3, 'mistakes', r.mistakes, 'hints', r.hints, 'maxHints', 1,
    'startedAt', (extract(epoch from r.started_at) * 1000)::bigint, 'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'over', r.finished_at is not null, 'result', r.result, 'ended', r.ended,
    'ms', coalesce(r.ms, public.fog_elapsed(r)), 'scoreMs', r.score_ms, 'outcome', r.outcome,
    'member', r.user_id is not null,
    -- edges settled by a mistake (drawn as scars)
    'scars', coalesce((select jsonb_agg(m.edge order by m.seq) from public.fog_moves m where m.run_id = r.id and not m.ok and m.mark < 2), '[]'::jsonb),
    'answer', case when r.finished_at is not null and r.mode = 'practice' then r.answer end)
$$;

-- A run the caller may act on (locked), or null.
create or replace function public.fog_own(p_run uuid, p_key uuid) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  select * into r from public.fog_runs
   where id = p_run and ((user_id is not null and user_id = auth.uid()) or (user_id is null and p_key is not null and client_key = p_key))
   for update;
  return r;
end $$;

create or replace function public.fog_new_run(p_board int, p_mode text, p_kind text, p_map text, p_limit int, p_uid uuid, p_key uuid) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare b public.fog_boards; s int := floor(random() * 8)::int; r public.fog_runs; st text; sh text;
begin
  select * into strict b from public.fog_boards where id = p_board;
  st := public.fog_orient(b.n, s, b.start, false);
  r.clues := public.fog_orient(b.n, s, b.clues, false);
  -- in sight at the start: the start cells' numbers; everything else fog
  select string_agg(case when substr(st, i, 1) = '1' then substr(r.clues, i, 1) else '?' end, '' order by i) into sh
    from generate_series(1, b.n * b.n) i;
  insert into public.fog_runs (user_id, client_key, mode, kind, map_id, limit_ms, board_id, n, level, sym, clues, answer, shown, known)
  values (p_uid, case when p_uid is null then p_key end, p_mode, p_kind, p_map, p_limit, b.id, b.n, b.level, s, r.clues,
          public.fog_orient(b.n, s, b.answer, true), sh, repeat('.', 2 * b.n * (b.n + 1)))
  returning * into r;
  return r;
end $$;

-- Ends a run (idempotent): settles the map (publish / take over), records a member's run, stores the outcome.
create or replace function public.fog_end(p_run public.fog_runs, p_result text, p_ended text) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs := p_run; took int; score int; m public.fog_maps; won boolean := false; rival text; place int; held int; total int;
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
         shown = case when p_result = 'clear' or mode = 'practice' then clues else shown end
   where id = r.id returning * into r;
  if r.mode = 'map' then
    select x.rnk, x.maps into place, held from public.fog_owner_rows() x where x.user_id = r.user_id;
    select count(*)::int into total from public.fog_owner_rows();
    select * into m from public.fog_maps where id = r.map_id;
    update public.fog_runs set outcome = jsonb_build_object('won', won, 'rival', rival, 'rank', place, 'maps', coalesce(held, 0), 'total', total,
             'holder', public.fog_nick(m.holder), 'holderMs', m.holder_ms)
     where id = r.id returning * into r;
  end if;
  if r.user_id is not null and exists (select 1 from public.profiles p where p.id = r.user_id) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, r.user_id, 'fog_slither', 'solo', case when p_result = 'clear' then 'win' else 'loss' end,
            jsonb_build_object('mode', r.mode, 'kind', r.kind, 'map', r.map_id, 'n', r.n, 'level', r.level, 'durationMs', r.ms,
                               'scoreMs', r.score_ms, 'mistakes', r.mistakes, 'hints', r.hints, 'took', won, 'ended', p_ended))
    on conflict (id) do nothing;
  end if;
  return r;
end $$;

-- A map run whose time is up ends here: 맵 뺏기 once its score reaches the holder's, any map run after 3 hours.
create or replace function public.fog_timeup(p_run public.fog_runs) returns public.fog_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs := p_run;
begin
  if r.finished_at is null and r.mode = 'map'
     and ((r.kind = 'beat' and public.fog_score(r) >= r.limit_ms) or public.fog_elapsed(r) > 3 * 3600 * 1000) then
    r := public.fog_end(r, 'fail', 'slow');
  end if;
  return r;
end $$;

-- Ends the member's open map runs (one at a time), as 'left'.
create or replace function public.fog_leave_open(p_uid uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  for r in select * from public.fog_runs where user_id = p_uid and mode = 'map' and finished_at is null for update loop
    perform public.fog_end(r, 'fail', 'left');
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
-- 새로운 맵: a fresh map from the pool (members only).
create or replace function public.fog_map_new() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); b public.fog_boards; mid text; r public.fog_runs;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if not public.rate_ok(public.rate_ip_key('fog_map'), 40, interval '1 hour') then raise exception 'rate'; end if;
  perform public.fog_leave_open(uid);
  select * into b from public.fog_boards where purpose = 'map' and not used order by random() limit 1 for update skip locked;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.fog_boards set used = true where id = b.id;
  mid := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  insert into public.fog_maps (id, board_id, n, level) values (mid, b.id, b.n, b.level);
  r := public.fog_new_run(b.id, 'map', 'new', mid, null, uid, null);
  return public.fog_run_view(r);
end $$;

-- 맵 뺏기: one try at someone else's map. The score to beat is the holder's when the run begins.
create or replace function public.fog_map_beat(p_map text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); m public.fog_maps; r public.fog_runs;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  select * into m from public.fog_maps where id = p_map and published_at is not null for update;
  if not found then raise exception 'not_found'; end if;
  if m.holder = uid then raise exception 'mine'; end if;
  if exists (select 1 from public.fog_runs f where f.map_id = m.id and f.user_id = uid) then raise exception 'tried'; end if;
  perform public.fog_leave_open(uid);
  update public.fog_maps set attempts = attempts + 1 where id = m.id;
  r := public.fog_new_run(m.board_id, 'map', 'beat', m.id, m.holder_ms, uid, null);
  return public.fog_run_view(r);
end $$;

-- The member's open map run (to carry on), or null.
create or replace function public.fog_current() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  if auth.uid() is null then return null; end if;
  select * into r from public.fog_runs where user_id = auth.uid() and mode = 'map' and finished_at is null order by started_at desc limit 1 for update;
  if not found then return null; end if;
  r := public.fog_timeup(r);
  if r.finished_at is not null then return null; end if;
  return public.fog_run_view(r);
end $$;

-- 연습: a new practice run on a 5×5 (easy), 7×7 (normal) or 10×10 (hard) board. p_key: this browser's key.
create or replace function public.fog_practice_start(p_n int, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); b int; r public.fog_runs;
begin
  if p_n not in (5, 7, 10) then raise exception 'bad_size'; end if;
  if uid is null and p_key is null then raise exception 'no_key'; end if;
  if not public.rate_ok(public.rate_ip_key('fog_start'), 120, interval '1 hour') then raise exception 'rate'; end if;
  -- a board this player has not had lately, when there is one
  select x.id into b from public.fog_boards x
   where x.purpose = 'practice' and x.n = p_n
     and not exists (select 1 from public.fog_runs f where f.board_id = x.id and f.started_at > now() - interval '30 days'
                       and ((uid is not null and f.user_id = uid) or (uid is null and f.client_key = p_key)))
   order by random() limit 1;
  if b is null then
    select x.id into b from public.fog_boards x where x.purpose = 'practice' and x.n = p_n order by random() limit 1;
  end if;
  if b is null then raise exception 'pool_empty'; end if;
  r := public.fog_new_run(b, 'practice', null, null, null, uid, p_key);
  return public.fog_run_view(r);
end $$;

create or replace function public.fog_view(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  r := public.fog_own(p_run, p_key);
  if r.id is null then raise exception 'not_found'; end if;
  r := public.fog_timeup(r);
  return public.fog_run_view(r);
end $$;

-- Settles edges in order: p_moves = [[edge, 1 line | 0 none], ...] (1–24 a call). Stops at the first wrong move.
-- Returns {results: [[edge, 1 right | 0 wrong | -1 already settled, the edge's value]], reveal: [[cell, '0'–'3' | '.']], view}.
create or replace function public.fog_move(p_run uuid, p_moves jsonb, p_key uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs; m jsonb; e int; v int; truth int; ok boolean; res jsonb := '[]'; rev jsonb := '[]';
        cells int[]; c int; ch text; blind boolean; edges int; at int;
begin
  r := public.fog_own(p_run, p_key);
  if r.id is null then raise exception 'not_found'; end if;
  r := public.fog_timeup(r);
  if r.finished_at is not null then
    return jsonb_build_object('results', res, 'reveal', rev, 'view', public.fog_run_view(r));
  end if;
  if jsonb_typeof(p_moves) is distinct from 'array' or jsonb_array_length(p_moves) not between 1 and 24 then raise exception 'bad_moves'; end if;
  edges := 2 * r.n * (r.n + 1);
  at := public.fog_elapsed(r);
  for m in select x from jsonb_array_elements(p_moves) x loop
    if jsonb_typeof(m) is distinct from 'array' or jsonb_typeof(m -> 0) is distinct from 'number' or jsonb_typeof(m -> 1) is distinct from 'number' then
      raise exception 'bad_moves';
    end if;
    e := (m ->> 0)::int; v := (m ->> 1)::int;
    if e < 0 or e >= edges or v not in (0, 1) then raise exception 'bad_moves'; end if;
    if substr(r.known, e + 1, 1) <> '.' then
      res := res || jsonb_build_array(jsonb_build_array(e, -1, substr(r.known, e + 1, 1)::int));
      continue;
    end if;
    truth := substr(r.answer, e + 1, 1)::int;
    ok := truth = v;
    cells := public.fog_edge_cells(r.n, e);
    blind := not exists (select 1 from unnest(cells) x where substr(r.shown, x + 1, 1) <> '?');
    r.known := overlay(r.known placing truth::text from e + 1 for 1);
    r.moves := r.moves + 1;
    if blind then r.blind := r.blind + 1; end if;
    insert into public.fog_moves (run_id, seq, at_ms, edge, mark, ok, blind) values (r.id, r.moves, at, e, v, ok, blind);
    foreach c in array cells loop
      if substr(r.shown, c + 1, 1) = '?' then
        ch := substr(r.clues, c + 1, 1);
        r.shown := overlay(r.shown placing ch from c + 1 for 1);
        rev := rev || jsonb_build_array(jsonb_build_array(c, ch));
      end if;
    end loop;
    res := res || jsonb_build_array(jsonb_build_array(e, case when ok then 1 else 0 end, truth));
    if not ok then
      r.mistakes := r.mistakes + 1;
      r.lives := r.lives - 1;
      exit;
    end if;
  end loop;
  update public.fog_runs set known = r.known, shown = r.shown, moves = r.moves, blind = r.blind, mistakes = r.mistakes, lives = r.lives
   where id = r.id returning * into r;
  if public.fog_lines(r.known) = public.fog_lines(r.answer) then
    r := public.fog_end(r, 'clear', 'clear');
  elsif r.lives <= 0 then
    r := public.fog_end(r, 'fail', 'lamps');
  else
    r := public.fog_timeup(r); -- a mistake's 30 s can put a 맵 뺏기 run past the holder's score
  end if;
  return jsonb_build_object('results', res, 'reveal', rev, 'view', public.fog_run_view(r));
end $$;

-- 새벽바람 (one a run): lifts the fog off the 3×3 cells around p_cell (numbers only, no edges).
create or replace function public.fog_hint(p_run uuid, p_cell int, p_key uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs; rev jsonb := '[]'; rr int; cc int; i int; ch text;
begin
  r := public.fog_own(p_run, p_key);
  if r.id is null then raise exception 'not_found'; end if;
  r := public.fog_timeup(r);
  if r.finished_at is not null then raise exception 'over'; end if;
  if r.hints >= 1 then raise exception 'no_hints'; end if;
  if p_cell is null or p_cell < 0 or p_cell >= r.n * r.n then raise exception 'bad_cell'; end if;
  for rr in greatest(0, p_cell / r.n - 1) .. least(r.n - 1, p_cell / r.n + 1) loop
    for cc in greatest(0, p_cell % r.n - 1) .. least(r.n - 1, p_cell % r.n + 1) loop
      i := rr * r.n + cc;
      if substr(r.shown, i + 1, 1) = '?' then
        ch := substr(r.clues, i + 1, 1);
        r.shown := overlay(r.shown placing ch from i + 1 for 1);
        rev := rev || jsonb_build_array(jsonb_build_array(i, ch));
      end if;
    end loop;
  end loop;
  insert into public.fog_moves (run_id, seq, at_ms, edge, mark, ok) values (r.id, r.moves + 1, public.fog_elapsed(r), p_cell, 2, true);
  update public.fog_runs set shown = r.shown, hints = hints + 1, moves = moves + 1 where id = r.id returning * into r;
  r := public.fog_timeup(r);
  return jsonb_build_object('reveal', rev, 'view', public.fog_run_view(r));
end $$;

-- Gives up: a practice run shows the answer; a map run just ends (no answer: the map stays open to others).
create or replace function public.fog_giveup(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.fog_runs;
begin
  r := public.fog_own(p_run, p_key);
  if r.id is null then raise exception 'not_found'; end if;
  r := public.fog_end(r, 'fail', 'giveup');
  return public.fog_run_view(r);
end $$;

-- The ranking by maps held, each row with one of that player's maps to try (one I have not tried, newest first).
create or replace function public.fog_ranking(p_limit integer default 10)
returns table(rank integer, nickname text, maps integer, best_ms integer, is_me boolean, map text, map_ms integer, tried boolean, prev_rank integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, public.fog_nick(x.user_id), x.maps, x.best_ms, x.user_id = auth.uid(), b.id, b.holder_ms, coalesce(b.tried, false),
         public.rank_prev('chal:fog_slither', x.user_id, x.rnk)
    from public.fog_owner_rows() x
    left join lateral (
      select c.id, c.holder_ms,
             auth.uid() is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = auth.uid()) as tried
        from public.fog_maps c
       where c.holder = x.user_id and c.published_at is not null
       order by 3, c.published_at desc limit 1
    ) b on true
   order by x.rnk, x.best_ms limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.fog_me()
returns table(rank integer, maps integer, total integer)
language sql stable security definer set search_path = public as $$
  select x.rnk, x.maps, (select count(*)::int from public.fog_owner_rows()) from public.fog_owner_rows() x where x.user_id = auth.uid();
$$;

-- Published maps, newest first (or the one p_map).
create or replace function public.fog_maps_list(p_limit integer default 40, p_map text default null)
returns table(id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at,
         auth.uid() is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = auth.uid()),
         auth.uid() is not null and c.holder = auth.uid()
    from public.fog_maps c
   where c.published_at is not null and (p_map is null or c.id = p_map)
   order by c.published_at desc limit least(greatest(p_limit, 1), 100);
$$;

-- A map's clears in order (who took it, with what score).
create or replace function public.fog_map_history(p_map text)
returns table(nth integer, kind text, nickname text, ms integer, at timestamptz, is_me boolean, took boolean)
language sql stable security definer set search_path = public as $$
  select (row_number() over (order by r.finished_at))::integer, r.kind, public.fog_nick(r.user_id), r.score_ms, r.finished_at,
         auth.uid() is not null and r.user_id = auth.uid(), coalesce((r.outcome ->> 'won')::boolean, false)
    from public.fog_runs r
    join public.fog_maps m on m.id = r.map_id and m.published_at is not null
   where r.map_id = p_map and r.result = 'clear'
   order by r.finished_at
   limit 50;
$$;

-- Access: helpers for nobody, RPCs as below.
revoke all on function public.fog_tf(int, int, int, int), public.fog_orient(int, int, text, boolean),
  public.fog_edge_cells(int, int), public.fog_lines(text), public.fog_elapsed(public.fog_runs), public.fog_score(public.fog_runs),
  public.fog_nick(uuid), public.fog_owner_rows(), public.fog_run_view(public.fog_runs), public.fog_own(uuid, uuid),
  public.fog_new_run(int, text, text, text, int, uuid, uuid), public.fog_end(public.fog_runs, text, text),
  public.fog_timeup(public.fog_runs), public.fog_leave_open(uuid) from public, anon, authenticated;
revoke all on function public.fog_map_new(), public.fog_map_beat(text), public.fog_current(), public.fog_practice_start(int, uuid),
  public.fog_view(uuid, uuid), public.fog_move(uuid, jsonb, uuid), public.fog_hint(uuid, int, uuid), public.fog_giveup(uuid, uuid),
  public.fog_ranking(integer), public.fog_me(), public.fog_maps_list(integer, text), public.fog_map_history(text) from public;
grant execute on function public.fog_practice_start(int, uuid), public.fog_view(uuid, uuid), public.fog_move(uuid, jsonb, uuid),
  public.fog_hint(uuid, int, uuid), public.fog_giveup(uuid, uuid), public.fog_ranking(integer), public.fog_maps_list(integer, text),
  public.fog_map_history(text) to anon, authenticated;
revoke all on function public.fog_map_new(), public.fog_map_beat(text), public.fog_current(), public.fog_me() from anon;
grant execute on function public.fog_map_new(), public.fog_map_beat(text), public.fog_current(), public.fog_me() to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text;
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'fog_slither: % has no %', t, c; end if;
    if position('''fog_slither''' in def) > 0 then continue; end if;
    if position('''mystery_sign''::text' in def) = 0 then raise exception 'fog_slither: % does not list mystery_sign', c; end if;
    def := replace(def, '''mystery_sign''::text', '''mystery_sign''::text, ''fog_slither''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

-- Patches a function in place; a function that already names any fog_ object (fog_slither, fog_runs, fog_owner_rows)
-- was patched before and is left alone.
create or replace function pg_temp.fog_patch(p_sig text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  def := pg_get_functiondef(p_sig::regprocedure);
  if position('fog_' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'fog_slither: % has changed (% not found)', p_sig, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.fog_patch('public.count_play(text, text)', array['''mystery_sign'', '], array['''mystery_sign'', ''fog_slither'', ']);
-- 안개 슬리더 board: maps held (as the other map challenges), then the best score among them.
select pg_temp.fog_patch('public.challenge_rows(text)', array[E'\n  union all\n  select l.user_id, l.maps, l.best_ms, l.rnk from public.logic_owner_rows(p_board) l'],
  array[E'\n  union all\n  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither''\n  union all\n  select l.user_id, l.maps, l.best_ms, l.rnk from public.logic_owner_rows(p_board) l']);
select pg_temp.fog_patch('public.my_game_ranks()', array['(''mystery_sign'', ''mystery_sign'')'], array['(''mystery_sign'', ''mystery_sign''), (''fog_slither'', ''fog_slither'')']);
select pg_temp.fog_patch('public.rank_mission_tick()', array['(''mystery_sign'', ''mystery_sign'')'], array['(''mystery_sign'', ''mystery_sign''), (''fog_slither'', ''fog_slither'')']);
select pg_temp.fog_patch('public.rank_snapshot_ensure()', array['''mystery_sign''] loop'], array['''mystery_sign'', ''fog_slither''] loop']);
select pg_temp.fog_patch('public.refresh_game_crowns()',
  array['games text[] := array[''', 'no_hall text[] := array[''', 'when ''mystery_sign'' then ''mystery_sign'' end;'],
  array['games text[] := array[''fog_slither'', ''', 'no_hall text[] := array[''fog_slither'', ''', 'when ''mystery_sign'' then ''mystery_sign'' when ''fog_slither'' then ''fog_slither'' end;']);
select pg_temp.fog_patch('public.delete_account_data(uuid)', array['  delete from public.msn_runs where user_id = p_user;'],
  array[E'  delete from public.msn_runs where user_id = p_user;\n  delete from public.fog_runs where user_id = p_user;\n  update public.fog_maps set holder = null where holder = p_user;\n  update public.fog_maps set first_user = null where first_user = p_user;']);

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

-- Checks (each raises if a patch did not land).
do $$
begin
  if position('fog_owner_rows' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'fog_slither: challenge_rows'; end if;
  if position('fog_slither' in pg_get_functiondef('public.count_play(text, text)'::regprocedure)) = 0 then raise exception 'fog_slither: count_play'; end if;
  if position('fog_runs' in pg_get_functiondef('public.delete_account_data(uuid)'::regprocedure)) = 0 then raise exception 'fog_slither: delete_account_data'; end if;
  -- a flip done twice is no change; a quarter turn moves the corner
  if public.fog_orient(3, 4, public.fog_orient(3, 4, '012345678', false), false) <> '012345678'
     or public.fog_orient(3, 1, '012345678', false) <> '678345012' then raise exception 'fog_slither: fog_orient'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
