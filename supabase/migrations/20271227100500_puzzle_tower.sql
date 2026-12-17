-- 퍼즐의 탑 (Puzzle Tower, page /puzzle-tower): a 100-floor climb, one game per floor (src/lib/puzzleTower/floors.ts).
--
-- Rules the server keeps:
--   - Only the next floor can be started (best + 1). Starting a floor ends any attempt still open (as 'left'): there
--     is no resume inside a floor, and leaving one means it is not cleared.
--   - Every attempt gets a fresh board or game: logic floors draw a pool seed this player has never had (tower_pool,
--     built off-line by scripts/puzzle-tower/pool.ts and loaded by hand, like logic_pool); 안개 슬리더 floors start a
--     new fog run on the server; 히든 워드 floors start a new hw match on the server.
--   - Progress moves only on a clear. Highest cleared floor + when it was reached = the ranking.
--   - The clock is the server's and never stops: a floor's time runs from tower_start.
--
-- How each kind of floor is judged:
--   pool   (13 logic puzzles): tower_finish_pool replays the moves the page sends against the pool answer, as
--          logic_finish does (logic_marks_ok, logic_pace), counts wrong moves for 실수 없이 floors, and checks the time.
--   fog    (안개 슬리더): tower_finish_ref reads the fog run the attempt started (cleared, no 새벽바람, mistakes, time).
--   hw     (히든 워드 / 확장판): tower_finish_ref reads hw_results of the match the attempt started (points vs MORA).
--   client (AI games played in the browser): tower_finish_client takes the page's outcome. It can only check what the
--          server sees: the time since tower_start (an optional floor per game from run_guard, measure-only when unset),
--          that the floor was won inside its limit, and that the ticketed game_results row for this game was saved as a
--          win after the attempt began. The challenge (margin / first place) is the page's claim.
--
-- Tables: tower_floors (the floor table, readable by all), tower_pool (secret answers), tower_progress, tower_attempts.
-- RPCs: tower_start, tower_finish_pool, tower_finish_ref, tower_finish_client, tower_abandon, tower_me, tower_view,
--       tower_ranking. Rewards (icons tw-*, borders) are in the next migration (20271227100600_puzzle_tower_rewards.sql);
--       tower_reward() here is a stub it replaces.
--
-- Changed outside the tower: fog_boards' size check (4–12 → 4–13) and purpose check (+ 'tower'), for the 11×11 and
-- 13×13 안개 슬리더 boards of the top floors.
--
-- Apply by hand, then load the pools: tower-pool.sql (scripts/puzzle-tower/pool.ts) and the tower's fog boards
-- (node scripts/fog-slither/pool.ts <file> tower). Idempotent.
-- Rollback: drop the tower_* functions and tables, delete fog_boards where purpose = 'tower' (and their fog_runs), and
-- put back the two fog_boards checks (n between 4 and 12; purpose in ('map', 'practice', 'region')).

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.tower_floors (
  floor smallint primary key check (floor between 1 and 100),
  game text not null,
  size smallint,
  level text,
  limit_ms int not null check (limit_ms > 0),
  challenge jsonb,
  updated_at timestamptz not null default now()
);
alter table public.tower_floors enable row level security;
drop policy if exists tower_floors_read on public.tower_floors;
create policy tower_floors_read on public.tower_floors for select using (true);
revoke all on table public.tower_floors from public, anon, authenticated;
grant select on table public.tower_floors to anon, authenticated;

create table if not exists public.tower_pool (
  game text not null,
  size smallint not null,
  seed bigint not null,
  answer text not null,
  primary key (game, size, seed)
);
alter table public.tower_pool enable row level security;
revoke all on table public.tower_pool from public, anon, authenticated;

create table if not exists public.tower_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  best smallint not null default 0 check (best between 0 and 100),
  reached_at timestamptz not null default now(),
  attempts int not null default 0,
  clears int not null default 0,
  border_off boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tower_progress_rank on public.tower_progress (best desc, reached_at);
alter table public.tower_progress enable row level security;
revoke all on table public.tower_progress from public, anon, authenticated;

create table if not exists public.tower_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  floor smallint not null,
  game text not null,
  size smallint,
  level text,
  limit_ms int not null,
  challenge jsonb,
  seed bigint,               -- pool floors: the board
  ref uuid,                  -- fog run / hw match the server started for this attempt
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result text check (result in ('clear', 'fail', 'left')),
  ms int,
  misses int,
  flag text,
  outcome jsonb,             -- what the page said (client floors), or what the run did (fog / hw)
  signals jsonb              -- pace measures, for review
);
create index if not exists tower_attempts_user on public.tower_attempts (user_id, started_at desc);
create index if not exists tower_attempts_open on public.tower_attempts (user_id) where finished_at is null;
create index if not exists tower_attempts_seen on public.tower_attempts (user_id, game, size, seed) where seed is not null;
alter table public.tower_attempts enable row level security;
revoke all on table public.tower_attempts from public, anon, authenticated;

-- 안개 슬리더 boards for the tower's top floors (11×11 and 13×13, purpose 'tower'), loaded from a file made with
-- `node scripts/fog-slither/pool.ts <file outside the repo> tower`: the size check grows to 13 and the purpose check
-- gains 'tower'. Only the tower picks 'tower' boards.
alter table public.fog_boards drop constraint if exists fog_boards_n_check;
alter table public.fog_boards add constraint fog_boards_n_check check (n between 4 and 13);
alter table public.fog_boards drop constraint if exists fog_boards_purpose_check;
alter table public.fog_boards add constraint fog_boards_purpose_check check (purpose in ('map', 'practice', 'region', 'tower'));

-- ------------------------------------------------------------------ 2. the floor table (generated by scripts/puzzle-tower/floors-sql.ts)
insert into public.tower_floors (floor, game, size, level, limit_ms, challenge) values
  (1, 'slitherlink', 5, null, 300000, null),
  (2, 'hidden_word', null, 'basic', 1200000, null),
  (3, 'nonogram', 5, null, 180000, null),
  (4, 'color_link_duel', null, 'normal', 600000, null),
  (5, 'colorlink', 5, null, 180000, null),
  (6, 'wallgo2', null, 'easy', 600000, null),
  (7, 'starbattle', 6, null, 360000, null),
  (8, 'heavy13', null, 'easy', 720000, '{"kind":"first"}'::jsonb),
  (9, 'hexslither', 4, null, 360000, null),
  (10, 'slitherlink', 7, null, 180000, '{"kind":"time"}'::jsonb),
  (11, 'hidden_word', null, 'basic', 1200000, null),
  (12, 'onestroke', 5, null, 180000, null),
  (13, 'hit_stay', null, 'normal', 900000, '{"kind":"first"}'::jsonb),
  (14, 'nonogram', 10, null, 480000, null),
  (15, 'fog_slither', 5, null, 300000, null),
  (16, 'gyulhap', null, 'normal', 360000, null),
  (17, 'slitherlink', 8, null, 480000, null),
  (18, 'equation_signal', null, 'normal', 660000, null),
  (19, 'colorlink', 6, null, 240000, null),
  (20, 'color_link_duel', null, 'hard', 720000, null),
  (21, 'starbattle', 8, null, 600000, null),
  (22, 'nemo_count', null, 'normal', 600000, null),
  (23, 'slitherlink', 8, null, 600000, '{"kind":"nomiss"}'::jsonb),
  (24, 'hidden_word_plus', null, 'plus', 1200000, null),
  (25, 'binairo', 8, null, 360000, null),
  (26, 'wallgo2', null, 'normal', 720000, null),
  (27, 'nonogram', 10, null, 300000, '{"kind":"time"}'::jsonb),
  (28, 'proposition_go', null, 'normal', 720000, null),
  (29, 'masyu', 6, null, 360000, null),
  (30, 'slitherlink', 9, null, 420000, '{"kind":"time"}'::jsonb),
  (31, 'hit_stay', null, 'normal', 900000, '{"kind":"first"}'::jsonb),
  (32, 'hexslither', 5, null, 480000, null),
  (33, 'heavy13', null, 'normal', 720000, '{"kind":"first"}'::jsonb),
  (34, 'fog_slither', 7, null, 480000, null),
  (35, 'janggi', null, 'normal', 1500000, null),
  (36, 'colorlink', 7, null, 300000, null),
  (37, 'hidden_word', null, 'basic', 1200000, '{"kind":"margin","points":5}'::jsonb),
  (38, 'starbattle', 8, null, 600000, '{"kind":"nomiss"}'::jsonb),
  (39, 'equation_tower', null, 'normal', 660000, null),
  (40, 'wallgo2', null, 'hard', 900000, null),
  (41, 'slitherlink', 9, null, 720000, '{"kind":"nomiss"}'::jsonb),
  (42, 'choice_holdem', null, 'normal', 1200000, null),
  (43, 'nurikabe', 8, null, 600000, null),
  (44, 'color_link_duel', null, 'hard', 480000, '{"kind":"time"}'::jsonb),
  (45, 'nonogram', 15, null, 900000, null),
  (46, 'three_story_omok', null, 'normal', 1200000, null),
  (47, 'hidden_word_plus', null, 'plus', 1200000, null),
  (48, 'nonogram', 10, null, 360000, '{"kind":"nomiss"}'::jsonb),
  (49, 'gyulhap', null, 'normal', 360000, null),
  (50, 'slitherlink', 10, null, 720000, null),
  (51, 'point_omok', null, 'normal', 1200000, null),
  (52, 'fog_slither', 7, null, 480000, '{"kind":"nomiss"}'::jsonb),
  (53, 'wallgo', null, 'hard', 900000, null),
  (54, 'hexslither', 6, null, 720000, null),
  (55, 'hit_stay', null, 'normal', 900000, '{"kind":"first"}'::jsonb),
  (56, 'hitori', 8, null, 480000, null),
  (57, 'equation_signal', null, 'normal', 660000, null),
  (58, 'starbattle', 10, null, 900000, null),
  (59, 'nemo_count', null, 'hard', 600000, null),
  (60, 'fog_slither', 10, null, 900000, null),
  (61, 'slitherlink', 10, null, 480000, '{"kind":"time"}'::jsonb),
  (62, 'heavy13', null, 'hard', 720000, '{"kind":"first"}'::jsonb),
  (63, 'onestroke', 7, null, 300000, null),
  (64, 'wallgo2', null, 'hard', 900000, '{"kind":"second"}'::jsonb),
  (65, 'lightup', 10, null, 600000, null),
  (66, 'proposition_go', null, 'hard', 900000, null),
  (67, 'nonogram', 15, null, 600000, '{"kind":"time"}'::jsonb),
  (68, 'janggi', null, 'hard', 1500000, null),
  (69, 'colorlink', 7, null, 150000, '{"kind":"time"}'::jsonb),
  (70, 'color_link_duel', null, 'hell', 900000, null),
  (71, 'kakuro', 8, null, 720000, null),
  (72, 'hidden_word_plus', null, 'plus', 1200000, '{"kind":"margin","points":5}'::jsonb),
  (73, 'slitherlink', 12, null, 900000, '{"kind":"nomiss"}'::jsonb),
  (74, 'three_story_omok', null, 'hard', 1200000, null),
  (75, 'masyu', 10, null, 720000, null),
  (76, 'choice_holdem', null, 'hard', 1200000, null),
  (77, 'starbattle', 10, null, 480000, '{"kind":"time"}'::jsonb),
  (78, 'binairo', 10, null, 300000, '{"kind":"time"}'::jsonb),
  (79, 'equation_tower', null, 'hard', 660000, null),
  (80, 'slitherlink', 13, null, 1200000, null),
  (81, 'wallgo2', null, 'hell', 1200000, null),
  (82, 'nonogram', 15, null, 900000, '{"kind":"nomiss"}'::jsonb),
  (83, 'hexslither', 6, null, 360000, '{"kind":"time"}'::jsonb),
  (84, 'color_link_duel', null, 'hell', 900000, null),
  (85, 'fog_slither', 10, null, 900000, '{"kind":"nomiss"}'::jsonb),
  (86, 'heavy13', null, 'hard', 720000, '{"kind":"first"}'::jsonb),
  (87, 'slitherlink', 14, null, 960000, '{"kind":"time"}'::jsonb),
  (88, 'janggi', null, 'hell', 1800000, null),
  (89, 'starbattle', 10, null, 720000, '{"kind":"nomiss"}'::jsonb),
  (90, 'fog_slither', 11, null, 1200000, null),
  (91, 'wallgo', null, 'hell', 1200000, null),
  (92, 'kenken', 9, null, 1080000, null),
  (93, 'slitherlink', 14, null, 1320000, '{"kind":"nomiss"}'::jsonb),
  (94, 'three_story_omok', null, 'hell', 1500000, null),
  (95, 'colorlink', 7, null, 120000, '{"kind":"time"}'::jsonb),
  (96, 'wallgo2', null, 'hell', 1200000, '{"kind":"second"}'::jsonb),
  (97, 'nonogram', 15, null, 420000, '{"kind":"time"}'::jsonb),
  (98, 'color_link_duel', null, 'hell', 600000, '{"kind":"time"}'::jsonb),
  (99, 'fog_slither', 13, null, 1500000, '{"kind":"nomiss"}'::jsonb),
  (100, 'slitherlink', 15, null, 1080000, '{"kind":"time"}'::jsonb)
on conflict (floor) do update set game = excluded.game, size = excluded.size, level = excluded.level, limit_ms = excluded.limit_ms,
  challenge = excluded.challenge, updated_at = now()
where (tower_floors.game, tower_floors.size, tower_floors.level, tower_floors.limit_ms, tower_floors.challenge)
  is distinct from (excluded.game, excluded.size, excluded.level, excluded.limit_ms, excluded.challenge);

-- ------------------------------------------------------------------ 3. helpers (not callable by clients)
create or replace function public.tower_kind(p_game text) returns text language sql immutable as $$
  select case
    when p_game in ('slitherlink', 'nonogram', 'starbattle', 'hexslither', 'colorlink', 'onestroke', 'binairo', 'masyu',
                    'nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro') then 'pool'
    when p_game = 'fog_slither' then 'fog'
    when p_game in ('hidden_word', 'hidden_word_plus') then 'hw'
    else 'client' end
$$;

create or replace function public.tower_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- My place: everyone higher, or as high and there first, is ahead of me.
create or replace function public.tower_rank_of(p_user uuid) returns int language sql stable security definer set search_path = public as $$
  select case when me.best = 0 then null else
    (select count(*)::int + 1 from public.tower_progress o where o.best > me.best or (o.best = me.best and o.reached_at < me.reached_at)) end
  from public.tower_progress me where me.user_id = p_user
$$;

-- Rewards for a cleared floor: a stub, replaced by 20271227100600_puzzle_tower_rewards.sql (icons every 10 floors).
-- Made only when missing, so applying this file again after the rewards file keeps the real one.
do $do$ begin
  if to_regprocedure('public.tower_reward(uuid,integer)') is null then
    create function public.tower_reward(p_user uuid, p_floor int) returns text
    language plpgsql security definer set search_path = public as $$
    begin
      return null;
    end $$;
  end if;
end $do$;

-- A cleared floor moves the player up (only from the floor below: a late clear of an older attempt never moves anyone).
create or replace function public.tower_clear(a public.tower_attempts) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p public.tower_progress; icon text; nxt public.tower_floors;
begin
  update public.tower_progress set best = a.floor, reached_at = now(), clears = clears + 1
   where user_id = a.user_id and best = a.floor - 1
  returning * into p;
  if p.user_id is not null then icon := public.tower_reward(a.user_id, a.floor); end if;
  select * into p from public.tower_progress where user_id = a.user_id;
  select * into nxt from public.tower_floors where floor = p.best + 1;
  return jsonb_build_object('ok', true, 'floor', a.floor, 'best', p.best, 'rank', public.tower_rank_of(a.user_id),
    'icon', icon, 'border', case when a.floor % 5 = 0 then a.floor / 5 end,
    'passed', (select count(*)::int from public.tower_progress o where o.best >= a.floor),
    'next', case when nxt.floor is null then null else to_jsonb(nxt) - 'updated_at' end);
end $$;

-- Ends an attempt that did not clear.
create or replace function public.tower_fail(a public.tower_attempts, p_took int, p_misses int, p_flag text, p_why text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return jsonb_build_object('ok', false, 'floor', a.floor, 'why', p_why, 'ms', p_took, 'misses', p_misses, 'flagged', p_flag is not null,
    'best', (select best from public.tower_progress where user_id = a.user_id));
end $$;

revoke all on function public.tower_kind(text), public.tower_nick(uuid), public.tower_rank_of(uuid), public.tower_reward(uuid, int),
  public.tower_clear(public.tower_attempts), public.tower_fail(public.tower_attempts, int, int, text, text) from public, anon, authenticated;

-- ------------------------------------------------------------------ 4. start / leave
create or replace function public.tower_start(p_floor int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); p public.tower_progress; f public.tower_floors; kind text; v_seed bigint; v_ref uuid; v_size int;
        b int; fr public.fog_runs; hv jsonb; a public.tower_attempts;
begin
  if uid is null then raise exception 'sign_in'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'sign_in'; end if;
  insert into public.tower_progress (user_id) values (uid) on conflict do nothing;
  select * into p from public.tower_progress where user_id = uid for update;
  if p.best >= 100 then raise exception 'top'; end if;
  if p_floor is distinct from p.best + 1 then raise exception 'not_next'; end if;
  select * into f from public.tower_floors where floor = p_floor;
  if not found then raise exception 'no_floor'; end if;
  -- Starting again ends what was left open: no resume inside a floor.
  update public.tower_attempts set finished_at = now(), result = 'left' where user_id = uid and finished_at is null;
  kind := public.tower_kind(f.game);
  v_size := f.size;
  if kind = 'pool' then
    -- A board this player has never had on the tower; once every seed of the size has been seen, the one seen longest ago.
    select tp.seed into v_seed from public.tower_pool tp
     where tp.game = f.game and tp.size = f.size
       and not exists (select 1 from public.tower_attempts x where x.user_id = uid and x.game = tp.game and x.size = tp.size and x.seed = tp.seed)
     order by random() limit 1;
    if v_seed is null then
      select x.seed into v_seed from public.tower_attempts x
       where x.user_id = uid and x.game = f.game and x.size = f.size and x.seed is not null
         and exists (select 1 from public.tower_pool tp where tp.game = x.game and tp.size = x.size and tp.seed = x.seed)
       group by x.seed order by max(x.started_at) limit 1;
    end if;
    if v_seed is null then raise exception 'pool_empty'; end if;
  elsif kind = 'fog' then
    -- A fog board of the floor's size this player has never had: a tower board first, else a practice board (never a
    -- 대항전 cell or a map board). Once all are seen, any of that size; while none of that size is loaded, the biggest
    -- size below it.
    select x.id into b from public.fog_boards x
     where x.n = f.size and x.purpose in ('tower', 'practice')
       and not exists (select 1 from public.fog_runs r where r.board_id = x.id and r.user_id = uid)
     order by x.purpose = 'tower' desc, random() limit 1;
    if b is null then
      select x.id into b from public.fog_boards x where x.n = f.size and x.purpose in ('tower', 'practice') order by random() limit 1;
    end if;
    if b is null then
      select x.id into b from public.fog_boards x
       where x.purpose in ('tower', 'practice')
         and x.n = (select max(y.n) from public.fog_boards y where y.purpose in ('tower', 'practice') and y.n <= f.size)
       order by random() limit 1;
    end if;
    if b is null then raise exception 'pool_empty'; end if;
    -- A practice run with a limit marks a tower run (normal practice runs have none); the limit is the floor's.
    fr := public.fog_new_run(b, 'practice', null, null, f.limit_ms, uid, null);
    v_ref := fr.id; v_size := fr.n;
  elsif kind = 'hw' then
    hv := public.hw_start(case when f.game = 'hidden_word_plus' then 'plus' else 'basic' end, null);
    if hv ? 'error' or hv ->> 'id' is null then raise exception 'hw_%', coalesce(hv ->> 'error', 'start'); end if;
    v_ref := (hv ->> 'id')::uuid;
  end if;
  insert into public.tower_attempts (user_id, floor, game, size, level, limit_ms, challenge, seed, ref)
  values (uid, f.floor, f.game, v_size, f.level, f.limit_ms, f.challenge, v_seed, v_ref)
  returning * into a;
  update public.tower_progress set attempts = attempts + 1 where user_id = uid;
  return jsonb_build_object('attempt', a.id, 'floor', a.floor, 'game', a.game, 'size', a.size, 'level', a.level, 'limit_ms', a.limit_ms,
    'challenge', a.challenge, 'seed', a.seed, 'ref', a.ref, 'kind', kind,
    'started_at', (extract(epoch from a.started_at) * 1000)::bigint, 'now', (extract(epoch from clock_timestamp()) * 1000)::bigint);
end $$;

-- Leaving the floor (the page closed, back to the tower, give up): the attempt ends, not cleared.
create or replace function public.tower_abandon(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.tower_attempts;
begin
  update public.tower_attempts set finished_at = now(), result = 'left', ms = (extract(epoch from now() - started_at) * 1000)::int
   where id = p_attempt and user_id = auth.uid() and finished_at is null
  returning * into a;
  return jsonb_build_object('ok', a.id is not null);
end $$;

-- ------------------------------------------------------------------ 5. finish: logic floors (pool)
-- `p_steps`: every move as [index, value, ms on the page's clock since the floor began], as logic_finish takes them.
-- `p_clock`: the page's clock at the clear. The time is the page's when it is at most 3 s below the server's measure.
create or replace function public.tower_finish_pool(p_attempt uuid, p_steps jsonb, p_clock int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.tower_attempts; want text; wall int; took int; cells int; marks smallint[]; init_marks smallint[]; st jsonb;
        i int; v int; t int; last_t int := 0; good boolean := false; end_ok boolean := false; v_misses int := 0; digits boolean;
        v_pace jsonb; v_flag text; ones int; fast numeric; ok boolean; why text; v_clock int;
        clock_lag constant int := 3000; back_ok constant int := 2000; grace constant int := 3000;
begin
  select * into a from public.tower_attempts where id = p_attempt and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if public.tower_kind(a.game) <> 'pool' then raise exception 'bad_kind'; end if;
  wall := (extract(epoch from now() - a.started_at) * 1000)::int;
  v_clock := case when p_clock is null then null
    else greatest(p_clock, coalesce((select max((e ->> 2)::int) from jsonb_array_elements(case when jsonb_typeof(p_steps) = 'array' then p_steps else '[]'::jsonb end) e where jsonb_typeof(e) = 'array'), 0)) end;
  took := case when v_clock is null then wall else greatest(least(wall, v_clock), wall - clock_lag) end;
  select tp.answer into want from public.tower_pool tp where tp.game = a.game and tp.size = a.size and tp.seed = a.seed;
  digits := a.game in ('kenken', 'kakuro');
  if want is not null and p_steps is not null and jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) between 1 and 8000 then
    cells := length(want);
    init_marks := array_fill(0::smallint, array[cells]);
    marks := init_marks;
    good := true;
    for st in select * from jsonb_array_elements(p_steps) loop
      if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3 then good := false; exit; end if;
      i := (st ->> 0)::int; v := (st ->> 1)::int; t := (st ->> 2)::int;
      if i < 0 or i >= cells or v < 0 or v > (case when digits then 9 else 2 end) or t > wall + 2000 then good := false; exit; end if;
      if t < last_t then
        if last_t - t > back_ok then good := false; exit; end if;
        t := last_t;
      end if;
      -- 실수 없이: a move that contradicts the answer (src/lib/puzzleTower/boards.ts towerMiss, the same rule).
      if v > 0 and t > 0 and (case when digits then v::text <> substr(want, i + 1, 1)
                                   when position('2' in want) > 0 then v::text <> substr(want, i + 1, 1)
                                   else v = 1 and substr(want, i + 1, 1) <> '1' end) then
        v_misses := v_misses + 1;
      end if;
      marks[i + 1] := v; last_t := t;
    end loop;
    if good then
      good := case when digits then array_to_string(marks, '') = want
                   else public.logic_marks_ok(a.game, a.size, want, marks, null, null) end;
    end if;
    if good then
      -- Does the last input complete the answer? (The board just before it must not be a solution already.)
      if last_t > 0 then
        marks := init_marks;
        for st in select * from jsonb_array_elements(p_steps) loop
          exit when (st ->> 2)::int >= last_t;
          marks[(st ->> 0)::int + 1] := (st ->> 1)::int;
        end loop;
        end_ok := not (case when digits then array_to_string(marks, '') = want else public.logic_marks_ok(a.game, a.size, want, marks, null, null) end);
      end if;
      ones := length(regexp_replace(want, '[^1-9]', '', 'g'));
      v_pace := public.logic_pace(p_steps, took, least(20, greatest(1, ones / 2)), end_ok);
      select val into fast from public.run_guard where key = 'tower_fast_ms_per_mark';
      if fast is not null and took < fast * ones then v_flag := 'fast';
      elsif v_pace ->> 'why' is not null then v_flag := 'pace'; end if;
    end if;
  end if;
  why := case when not good then 'board'
              when v_flag is not null then 'flag'
              when took > a.limit_ms + grace then 'slow'
              when a.challenge ->> 'kind' = 'nomiss' and v_misses > 0 then 'miss' end;
  ok := why is null;
  update public.tower_attempts set finished_at = now(), result = case when ok then 'clear' else 'fail' end, ms = took, misses = v_misses,
         flag = v_flag, signals = jsonb_build_object('pace', v_pace, 'wall', wall, 'clock', p_clock, 'steps', jsonb_array_length(coalesce(p_steps, '[]'::jsonb)))
   where id = a.id returning * into a;
  if ok then return public.tower_clear(a) || jsonb_build_object('ms', took, 'misses', v_misses); end if;
  return public.tower_fail(a, took, v_misses, v_flag, why);
end $$;

-- ------------------------------------------------------------------ 6. finish: server-run floors (fog / hw)
create or replace function public.tower_finish_ref(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.tower_attempts; kind text; fr public.fog_runs; hr record; took int; ok boolean; why text; grace constant int := 3000;
        margin int;
begin
  select * into a from public.tower_attempts where id = p_attempt and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  kind := public.tower_kind(a.game);
  if kind = 'fog' then
    select * into fr from public.fog_runs where id = a.ref and user_id = a.user_id;
    if fr.id is null then raise exception 'not_found'; end if;
    if fr.finished_at is null then
      -- Lost a lamp on a 실수 없이 floor, or the time ran out: the floor is over, the run is given up.
      if (a.challenge ->> 'kind' = 'nomiss' and fr.mistakes > 0) or public.fog_elapsed(fr) > a.limit_ms + grace then
        fr := public.fog_end(fr, 'fail', 'giveup');
      else
        raise exception 'not_over';
      end if;
    end if;
    took := coalesce(fr.ms, public.fog_elapsed(fr));
    why := case when fr.result is distinct from 'clear' then 'lost'
                when fr.hints > 0 then 'hint'
                when took > a.limit_ms + grace then 'slow'
                when a.challenge ->> 'kind' = 'nomiss' and fr.mistakes > 0 then 'miss' end;
    ok := why is null;
    update public.tower_attempts set finished_at = now(), result = case when ok then 'clear' else 'fail' end, ms = took, misses = fr.mistakes,
           outcome = jsonb_build_object('run', fr.id, 'n', fr.n, 'result', fr.result, 'ended', fr.ended, 'mistakes', fr.mistakes, 'hints', fr.hints)
     where id = a.id returning * into a;
    if ok then return public.tower_clear(a) || jsonb_build_object('ms', took, 'misses', fr.mistakes); end if;
    return public.tower_fail(a, took, fr.mistakes, null, why);
  elsif kind = 'hw' then
    select r.points, r.ai_points, r.level, r.played_at into hr from public.hw_results r where r.game_id = a.ref and r.user_id = a.user_id;
    if hr.points is null then
      if extract(epoch from now() - a.started_at) * 1000 <= a.limit_ms + grace then raise exception 'not_over'; end if;
      update public.tower_attempts set finished_at = now(), result = 'fail', ms = (extract(epoch from now() - a.started_at) * 1000)::int
       where id = a.id returning * into a;
      return public.tower_fail(a, a.ms, null, null, 'slow');
    end if;
    took := (extract(epoch from hr.played_at - a.started_at) * 1000)::int;
    margin := coalesce((a.challenge ->> 'points')::int, 1);
    why := case when hr.level is distinct from (case when a.game = 'hidden_word_plus' then 'plus' else 'basic' end) then 'board'
                when hr.points <= hr.ai_points then 'lost'
                when took > a.limit_ms + grace then 'slow'
                when a.challenge ->> 'kind' = 'margin' and hr.points - hr.ai_points < margin then 'margin' end;
    ok := why is null;
    update public.tower_attempts set finished_at = now(), result = case when ok then 'clear' else 'fail' end, ms = took,
           outcome = jsonb_build_object('match', a.ref, 'me', hr.points, 'ai', hr.ai_points, 'level', hr.level)
     where id = a.id returning * into a;
    if ok then return public.tower_clear(a) || jsonb_build_object('ms', took, 'me', hr.points, 'opp', hr.ai_points); end if;
    return public.tower_fail(a, took, null, null, why);
  end if;
  raise exception 'bad_kind';
end $$;

-- ------------------------------------------------------------------ 7. finish: AI games in the browser (client)
-- `p_outcome`: { result: 'win'|'loss'|'draw', me?, opp?, place?, detail? } as the page saw it.
-- The ticketed game_results row may land a moment after this call (reportGame saves it in parallel): while it is not
-- there yet the call answers { wait: true } without ending the attempt, and the page asks again; `p_final` ends it.
create or replace function public.tower_finish_client(p_attempt uuid, p_outcome jsonb, p_final boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.tower_attempts; took int; res text; me numeric; opp numeric; place int; min_ms numeric; v_flag text; why text; ok boolean;
        saved boolean; grace constant int := 5000;
begin
  select * into a from public.tower_attempts where id = p_attempt and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if public.tower_kind(a.game) <> 'client' then raise exception 'bad_kind'; end if;
  if p_outcome is null or jsonb_typeof(p_outcome) <> 'object' or length(p_outcome::text) > 4000 then raise exception 'bad_outcome'; end if;
  took := (extract(epoch from now() - a.started_at) * 1000)::int;
  res := p_outcome ->> 'result';
  me := case when jsonb_typeof(p_outcome -> 'me') = 'number' then (p_outcome ->> 'me')::numeric end;
  opp := case when jsonb_typeof(p_outcome -> 'opp') = 'number' then (p_outcome ->> 'opp')::numeric end;
  place := case when jsonb_typeof(p_outcome -> 'place') = 'number' then (p_outcome ->> 'place')::int end;
  saved := exists (select 1 from public.game_results g where g.user_id = a.user_id and g.game = a.game and g.result = 'win'
                    and g.played_at >= a.started_at and g.played_at <= now());
  if res = 'win' and not saved and not p_final then return jsonb_build_object('wait', true); end if;
  -- An optional floor per game (or for all of them) on the time a win can take: measure only while unset.
  select val into min_ms from public.run_guard where key in ('tower_min_ms_' || a.game, 'tower_min_ms_ai') order by key = 'tower_min_ms_ai' limit 1;
  if res = 'win' and min_ms is not null and took < min_ms then v_flag := 'fast'; end if;
  why := case when res is distinct from 'win' then 'lost'
              when not saved then 'record'
              when v_flag is not null then 'flag'
              when took > a.limit_ms + grace then 'slow'
              when a.challenge ->> 'kind' = 'margin' and (me is null or opp is null or me - opp < (a.challenge ->> 'points')::numeric) then 'margin'
              when a.challenge ->> 'kind' = 'first' and coalesce(place, 0) <> 1 then 'place' end;
  ok := why is null;
  update public.tower_attempts set finished_at = now(), result = case when ok then 'clear' else 'fail' end, ms = took, flag = v_flag,
         outcome = p_outcome - 'replay'
   where id = a.id returning * into a;
  if ok then return public.tower_clear(a) || jsonb_build_object('ms', took); end if;
  return public.tower_fail(a, took, null, v_flag, why);
end $$;

-- ------------------------------------------------------------------ 8. reading the tower
-- Me: highest cleared floor, place, how many are climbing, and my last attempt's floor and result.
create or replace function public.tower_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'best', coalesce(p.best, 0), 'reached_at', p.reached_at, 'attempts', coalesce(p.attempts, 0), 'clears', coalesce(p.clears, 0),
    'border_off', coalesce(p.border_off, false), 'rank', public.tower_rank_of(auth.uid()),
    'climbers', (select count(*)::int from public.tower_progress where best > 0),
    'nickname', public.tower_nick(auth.uid()), 'stone', public.effective_stone(auth.uid()),
    'tries_here', (select count(*)::int from public.tower_attempts x where x.user_id = auth.uid() and x.floor = coalesce(p.best, 0) + 1),
    'last', (select jsonb_build_object('floor', x.floor, 'result', x.result, 'at', x.started_at) from public.tower_attempts x
              where x.user_id = auth.uid() order by x.started_at desc limit 1))
  from (select 1) one left join public.tower_progress p on p.user_id = auth.uid()
  where auth.uid() is not null
$$;

-- The tower around a floor: floors center−5 … center+5 (0 = the entrance: started, nothing cleared yet). On each floor
-- the players standing there (highest cleared floor = that floor), newest arrivals first, me always shown, up to
-- `p_per` names; `count` = everyone there, `passed` = everyone who has cleared it. Players who hide from the hall of fame
-- (show_in_hall = false) are counted but not named.
create or replace function public.tower_view(p_center int default null, p_per int default 8) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c int; lo int; hi int; uid uuid := auth.uid();
begin
  c := coalesce(p_center, (select best from public.tower_progress where user_id = uid), 0);
  c := greatest(0, least(100, c));
  lo := greatest(0, c - 5); hi := least(100, c + 5);
  return jsonb_build_object('center', c, 'floors', coalesce((
    select jsonb_agg(jsonb_build_object('floor', f.n,
      'count', (select count(*)::int from public.tower_progress x where x.best = f.n),
      'passed', case when f.n = 0 then null else (select count(*)::int from public.tower_progress x where x.best >= f.n) end,
      'players', coalesce((
        select jsonb_agg(jsonb_build_object('nickname', public.tower_nick(q.user_id), 'stone', public.effective_stone(q.user_id), 'is_me', q.user_id = uid,
                                            'at', q.reached_at) order by q.is_me desc, q.reached_at desc)
          from (select x.user_id, x.reached_at, x.user_id = uid as is_me from public.tower_progress x
                  join public.profiles pr on pr.id = x.user_id
                 where x.best = f.n and (pr.show_in_hall or x.user_id = uid)
                 order by (x.user_id = uid) desc, x.reached_at desc limit greatest(1, least(p_per, 20))) q), '[]'::jsonb))
      order by f.n desc)
    from generate_series(lo, hi) f(n)), '[]'::jsonb));
end $$;

-- The ranking: highest floor, then who got there first. My own row is added when I am outside the list.
create or replace function public.tower_ranking(p_limit int default 50)
returns table (rank int, nickname text, stone text, best int, reached_at timestamptz, is_me boolean)
language sql stable security definer set search_path = public as $$
  with r as (
    select x.user_id, x.best, x.reached_at, (row_number() over (order by x.best desc, x.reached_at))::int as rnk
      from public.tower_progress x join public.profiles pr on pr.id = x.user_id
     where x.best > 0 and (pr.show_in_hall or x.user_id = auth.uid())
  )
  select r.rnk, public.tower_nick(r.user_id), public.effective_stone(r.user_id), r.best::int, r.reached_at, r.user_id = auth.uid()
    from r where r.rnk <= greatest(1, least(p_limit, 200)) or r.user_id = auth.uid()
   order by r.rnk
$$;

revoke all on function public.tower_start(int), public.tower_abandon(uuid), public.tower_finish_pool(uuid, jsonb, int),
  public.tower_finish_ref(uuid), public.tower_finish_client(uuid, jsonb, boolean), public.tower_me(), public.tower_view(int, int),
  public.tower_ranking(int) from public, anon;
grant execute on function public.tower_start(int), public.tower_abandon(uuid), public.tower_finish_pool(uuid, jsonb, int),
  public.tower_finish_ref(uuid), public.tower_finish_client(uuid, jsonb, boolean), public.tower_me() to authenticated;
grant execute on function public.tower_view(int, int), public.tower_ranking(int) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
