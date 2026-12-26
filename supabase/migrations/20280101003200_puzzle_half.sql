-- 퍼즐하프 (puzzle_half, page /puzzle-half): cut a shape in two with one straight line, as close to 50 : 50 as you can.
-- The areas are src/lib/half/geometry.ts; half_split below is the same sum in SQL, on the same doubles in the same order
-- (scripts/puzzle-half/server.trial.ts checks that both give the same number on thousands of cuts).
--
-- 1. Shapes (half_shapes) and days (half_days: seq 0, 1, 2 …, ten shapes each: 2 easy, 3 medium, 3 hard, 2 very hard):
--    drawn and checked off-line by scripts/puzzle-half and loaded by hand from a private file; the rows stay out of the
--    repository. The day of seq n is daily_from + n. When the list has run out the days start over (a warning in the
--    log), so the game never stops. half_pool_status() counts what is left (operator only).
-- 2. When: half_config 'daily_from' (yyyymmdd) is the first day. Before it, or while a private setting is missing, the
--    lobby says the challenge is not open and half_start raises 'not_ready'.
-- 3. A run (half_runs): one per member per KST day, no second try. Shape n + 1 is handed out only by the answer to cut n;
--    a cut is final. half_cut takes two points in whole numbers and works the areas out from its own copy of the shape.
--    A line that misses the shape is no cut and costs nothing. The clock of a shape runs from half_show (the shape is on
--    the screen; when that call is lost, from the moment it was handed out) to half_cut, on the server's clock.
-- 4. Counting: share = the left side's part in thousandths of a percent, err = its distance from 50 000. A run's result is
--    the sum of the ten errors, lowest first; a tie goes to the shorter total time. Accuracy shown = 100 − 2 × mean error.
-- 5. Midnight: a run belongs to the day it was started on. It may be finished until 'grace_min' minutes after midnight;
--    after that it stays unfinished and is not ranked. half_settle (from every lobby and from icon_tick) closes each day
--    after that: its top ten go to half_awards and 1st place gets the badge hf-first (kept for good).
-- 6. Icons: hf-clear = all ten shapes of a day cut; hf-exact = a cut that reads 50.0 : 50.0 on a hard or very hard shape
--    of the daily challenge. How close counts as exact is half_tol(): err under 'exact_tol' (thousandths of a percent),
--    50 when it is not set, which is exactly what reads 50.0. Raise the setting to make the icon easier.
-- 7. Fairness: every cut is kept with its points, tool and times. A cut quicker than 'min_cut_ms' (private) flags the run
--    ('fast'): it keeps its result but is left out of rankings and earns no icon. half_watch(day) lists a day's runs for a
--    look, half_void(run) takes one out by hand.
-- 8. 솔로 (half_solo, half_solo_cuts): every shape there is, one at a time in random order whatever its difficulty, at the
--    member's own pace. A cut within 'solo_clear' of half (5 points unless set) clears the shape; any other leaves it in
--    the pile, to come again later. A shape cannot be skipped. Ranked apart from the days: shapes cleared, then the mean
--    accuracy of every solo cut. The shapes of today and tomorrow are held back, so nobody warms up on them. No icons.
--    half_solo_watch() lists it for a look, half_solo_void(user) takes a member out, half_config 'solo_off' = 1 closes it.
-- 9. Shared lists, patched from the LIVE definitions (each patch stops the migration if its anchor is missing; anything
--    that already names the game is left alone): game CHECKs, icon CHECKs (+ hf-*), badge_rank, count_play,
--    challenge_rows (board 'puzzle_half' = each member's best day ever), my_game_ranks, rank_snapshot_ensure, icon_tick,
--    delete_account_data, game_review_record, home_board. Not refresh_game_crowns.
--
-- Not applied automatically: run by hand on supabase-db AFTER the frontend with the hf-* icons is deployed, then the
-- private files (shapes and days, then the settings). Running it twice changes nothing.
-- Days left: select * from public.half_pool_status();
-- Rollback: delete from public.half_config where key = 'daily_from' closes the challenge at once. To remove it all: drop
-- the half_* functions and tables, delete game_results / game_plays_daily rows with game = 'puzzle_half', delete
-- profile_icons / stone_choices rows with hf-*, then undo section 4.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.half_config (
  key text primary key check (key in ('daily_from', 'grace_min', 'exact_tol', 'min_cut_ms', 'solo_clear', 'solo_off')),
  value text not null
);

create table if not exists public.half_shapes (
  id int primary key,
  ko text not null,
  en text not null,
  family text not null,
  level smallint not null check (level between 0 and 3),          -- 쉬움 · 보통 · 어려움 · 매우 어려움
  skin text not null check (skin ~ '^[a-z]+/[a-z]+(/x)?$'),         -- stuff/tone, /x = no face (shapeArt.ts); looks only
  rings text not null check (rings ~ '^[0-9]+( [0-9]+)+(\|[0-9]+( [0-9]+)+)*$'),   -- "x y x y …|x y …", stage 10000 × 10000
  created_at timestamptz not null default now()
);

create table if not exists public.half_days (
  seq int not null check (seq >= 0),                              -- day = daily_from + seq
  idx smallint not null check (idx between 1 and 10),
  shape_id int not null unique references public.half_shapes(id),
  primary key (seq, idx)
);

create table if not exists public.half_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                              -- KST
  started_at timestamptz not null,
  finished_at timestamptz,
  n smallint not null default 0 check (n between 0 and 10),       -- shapes cut
  handed_at timestamptz not null,                                 -- shape n + 1 left the server
  shown_at timestamptz,                                           -- … and was on the screen
  sum_err int not null default 0,
  ms bigint not null default 0,
  exact smallint not null default 0,                              -- cuts that read 50.0
  flag text,                                                      -- 'fast'
  void boolean not null default false,
  outcome jsonb,
  unique (day, user_id)
);
create index if not exists half_runs_user on public.half_runs (user_id, day desc);
create index if not exists half_runs_rank on public.half_runs (day, sum_err, ms) where finished_at is not null and flag is null and not void;

create table if not exists public.half_cuts (
  run_id uuid not null references public.half_runs(id) on delete cascade,
  idx smallint not null check (idx between 1 and 10),
  shape_id int not null references public.half_shapes(id),
  ax int not null, ay int not null, bx int not null, by int not null,
  tool text not null check (tool in ('swipe', 'line')),
  share int not null check (share between 0 and 100000),
  err int not null check (err between 0 and 50000),
  ms int not null,
  exact boolean not null,
  handed_at timestamptz not null,
  shown_at timestamptz not null,
  cut_at timestamptz not null,
  primary key (run_id, idx)
);
create index if not exists half_cuts_shape on public.half_cuts (shape_id);

-- 솔로: where a member is …
create table if not exists public.half_solo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cleared int not null default 0,
  cuts int not null default 0,
  sum_err bigint not null default 0,
  shape_id int references public.half_shapes(id),                 -- the shape to cut now
  handed_at timestamptz,
  cleared_at timestamptz,                                         -- the last clear: a tie goes to who got there first
  void boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists half_solo_rank on public.half_solo (cleared desc) where cleared > 0 and not void;
-- … and every cut made there.
create table if not exists public.half_solo_cuts (
  user_id uuid not null references public.half_solo(user_id) on delete cascade,
  no int not null check (no > 0),
  shape_id int not null references public.half_shapes(id),
  ax int not null, ay int not null, bx int not null, by int not null,
  tool text not null check (tool in ('swipe', 'line')),
  share int not null check (share between 0 and 100000),
  err int not null check (err between 0 and 50000),
  clear boolean not null,
  ms int not null,
  cut_at timestamptz not null,
  primary key (user_id, no)
);
create unique index if not exists half_solo_done on public.half_solo_cuts (user_id, shape_id) where clear;
create index if not exists half_solo_cuts_shape on public.half_solo_cuts (shape_id);

create table if not exists public.half_settled (
  day date primary key,
  players int not null default 0,
  settled_at timestamptz not null default now()
);
create table if not exists public.half_awards (
  day date not null references public.half_settled(day),
  rank smallint not null check (rank between 1 and 10),
  user_id uuid not null references auth.users(id) on delete cascade,
  sum_err int not null,
  ms bigint not null,
  primary key (day, rank)
);
create index if not exists half_awards_user on public.half_awards (user_id, day desc);

do $$
declare t text;
begin
  foreach t in array array['half_config', 'half_shapes', 'half_days', 'half_runs', 'half_cuts', 'half_solo', 'half_solo_cuts', 'half_settled', 'half_awards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
-- The server's clock (one place, so that a trial can move it), and its KST day.
create or replace function public.half_now() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;
create or replace function public.half_today() returns date language sql volatile set search_path = public as $$
  select (public.half_now() at time zone 'Asia/Seoul')::date
$$;
create or replace function public.half_ms(p_at timestamptz) returns bigint language sql immutable as $$
  select (extract(epoch from p_at) * 1000)::bigint
$$;

create or replace function public.half_cfg(p_key text) returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.half_config c where c.key = p_key;
  if v is null or v !~ '^[0-9]+(\.[0-9]+)?$' then raise exception 'not_ready'; end if;
  return v::numeric;
end $$;

-- Errors under this read 50.0 : 50.0 and count as exact (thousandths of a percent).
create or replace function public.half_tol() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select btrim(c.value)::int from public.half_config c where c.key = 'exact_tol' and btrim(c.value) ~ '^[0-9]{1,5}$'), 50)
$$;

create or replace function public.half_from() returns date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.half_config c where c.key = 'daily_from';
  if v is null or v !~ '^[0-9]{8}$' then return null; end if;
  return to_date(v, 'YYYYMMDD');
exception when others then return null;
end $$;

create or replace function public.half_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) = 2 from public.half_config c where c.key in ('grace_min', 'min_cut_ms') and btrim(c.value) ~ '^[0-9]+(\.[0-9]+)?$')
     and exists (select 1 from public.half_days)
$$;

create or replace function public.half_close(p_day date) returns timestamptz language sql stable as $$
  select (p_day + 1)::timestamp at time zone 'Asia/Seoul'
$$;
create or replace function public.half_grace() returns interval
language sql stable security definer set search_path = public as $$
  select public.half_cfg('grace_min') * interval '1 minute'
$$;

create or replace function public.half_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

create or replace function public.half_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;

-- The two areas (the same as geometry.ts split, step by step): share of the left side in thousandths of a percent.
create or replace function public.half_split(p_rings text, ax integer, ay integer, bx integer, by integer) returns integer
language plpgsql immutable as $$
declare dx float8 := bx - ax; dy float8 := by - ay; l float8 := 0; r float8 := 0; ring text; a float8[]; n int; i int;
        px float8; py float8; sp float8; qx float8; qy float8; sq float8; c float8; f float8;
begin
  foreach ring in array string_to_array(p_rings, '|') loop
    a := string_to_array(ring, ' ')::float8[]; n := array_length(a, 1);
    px := a[n - 1] - ax; py := a[n] - ay; sp := dx * py - dy * px;
    i := 1;
    while i < n loop
      qx := a[i] - ax; qy := a[i + 1] - ay; sq := dx * qy - dy * qx;
      c := px * qy - qx * py;
      if sp >= 0 and sq >= 0 then l := l + c;
      elsif sp <= 0 and sq <= 0 then r := r + c;
      else
        f := sp / (sp - sq);
        if sp > 0 then l := l + c * f; r := r + c * (1 - f); else r := r + c * f; l := l + c * (1 - f); end if;
      end if;
      px := qx; py := qy; sp := sq; i := i + 2;
    end loop;
  end loop;
  return floor((l / (l + r)) * 100000 + 0.5)::int;
end $$;

-- 9840 for 98.40: how close to half a run was on average.
create or replace function public.half_acc(p_sum integer) returns integer language sql immutable as $$
  select greatest(0, floor((500000 - p_sum) / 50.0 + 0.5))::int
$$;

-- The shape of a day's place 1 … 10. After the last day of the list it starts over from the first.
create or replace function public.half_shape(p_day date, p_idx integer) returns public.half_shapes
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare s public.half_shapes; k int := p_day - public.half_from(); total int;
begin
  select max(d.seq) + 1 into total from public.half_days d;
  if k is null or k < 0 or total is null then return null; end if;
  if k >= total then raise warning 'half: no shapes left for %, starting over', p_day; k := k % total; end if;
  select x.* into s from public.half_days d join public.half_shapes x on x.id = d.shape_id where d.seq = k and d.idx = p_idx;
  return s;
end $$;

create or replace function public.half_shape_view(s public.half_shapes, p_idx integer) returns jsonb language sql immutable as $$
  select jsonb_build_object('idx', p_idx, 'ko', s.ko, 'en', s.en, 'level', s.level, 'skin', s.skin, 'rings', s.rings)
$$;

-- A day's ranking (members shown in the hall): smallest total error, then the shorter time.
create or replace function public.half_day_rows(p_day date)
returns table(user_id uuid, sum_err integer, ms bigint, exact smallint, rnk integer)
language sql stable security definer set search_path = public as $$
  select r.user_id, r.sum_err, r.ms, r.exact, (row_number() over (order by r.sum_err, r.ms, r.finished_at, r.id))::int
    from public.half_runs r join public.profiles p on p.id = r.user_id
   where r.day = p_day and r.finished_at is not null and r.flag is null and not r.void and p.show_in_hall
$$;

-- Every member's best day ever.
create or replace function public.half_best_rows()
returns table(user_id uuid, sum_err integer, ms bigint, day date, days integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with b as (
    select r.*, row_number() over (partition by r.user_id order by r.sum_err, r.ms, r.day) as k, count(*) over (partition by r.user_id)::int as c
      from public.half_runs r where r.finished_at is not null and r.flag is null and not r.void
  )
  select b.user_id, b.sum_err, b.ms, b.day, b.c, (row_number() over (order by b.sum_err, b.ms, b.finished_at, b.id))::int
    from b join public.profiles p on p.id = b.user_id where b.k = 1 and p.show_in_hall
$$;

create or replace function public.half_rank_row(p_user uuid, p_sum integer, p_ms bigint, p_rank integer, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('rank', p_rank, 'name', public.half_nick(p_user), 'stone', public.effective_stone(p_user),
                            'acc', public.half_acc(p_sum), 'err', p_sum, 'ms', p_ms, 'me', coalesce(p_user = uid, false))
$$;

-- What a member sees of their own run: the cuts so far with their shapes, and the shape to cut now.
create or replace function public.half_run_view(r public.half_runs) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'day', r.day, 'n', r.n, 'over', r.finished_at is not null, 'tol', public.half_tol(),
    'closesAt', public.half_ms(public.half_close(r.day) + public.half_grace()), 'now', public.half_ms(public.half_now()),
    'cuts', (select coalesce(jsonb_agg(jsonb_build_object('shape', public.half_shape_view(s, c.idx), 'cut', jsonb_build_array(c.ax, c.ay, c.bx, c.by),
                                                          'share', c.share, 'err', c.err, 'ms', c.ms, 'exact', c.exact) order by c.idx), '[]'::jsonb)
               from public.half_cuts c join public.half_shapes s on s.id = c.shape_id where c.run_id = r.id),
    'next', case when r.n < 10 then public.half_shape_view(public.half_shape(r.day, r.n + 1), r.n + 1) end,
    'outcome', r.outcome)
$$;

-- Closes every day whose close + grace has passed, oldest first: its top ten, and the badge hf-first for 1st place. Safe
-- to call at any time and by several at once; a day closes after every finish of it has committed (half_cut holds the
-- same lock, shared).
create or replace function public.half_settle() returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare last_day date; since date; d date; champ uuid;
begin
  if not public.half_ready() then return; end if;
  last_day := ((public.half_now() - public.half_grace()) at time zone 'Asia/Seoul')::date - 1;
  since := coalesce((select max(s.day) from public.half_settled s), '-infinity'::date);
  if not exists (select 1 from public.half_runs r where r.day > since and r.day <= last_day) then return; end if;
  perform pg_advisory_xact_lock(hashtext('half:settle'));
  for d in select distinct r.day from public.half_runs r
            where r.day <= last_day and not exists (select 1 from public.half_settled s where s.day = r.day) order by 1 loop
    insert into public.half_settled (day, players, settled_at) values (d, (select count(*)::int from public.half_day_rows(d)), public.half_now())
    on conflict (day) do nothing;
    if not found then continue; end if;
    insert into public.half_awards (day, rank, user_id, sum_err, ms)
    select d, r.rnk, r.user_id, r.sum_err, r.ms from public.half_day_rows(d) r where r.rnk <= 10 on conflict do nothing;
    champ := (select a.user_id from public.half_awards a where a.day = d and a.rank = 1);
    if champ is not null then
      begin perform public.grant_badge(champ, 'hf-first'); exception when others then raise warning 'half hf-first: %', sqlerrm; end;
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
-- The lobby: whether the challenge is open, my run of today, today's ranking, yesterday's top three, the best days ever.
create or replace function public.half_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); today date := public.half_today(); f date := public.half_from(); is_open boolean; v jsonb;
begin
  begin perform public.half_settle(); exception when others then raise warning 'half_settle: %', sqlerrm; end;
  is_open := f is not null and today >= f and public.half_ready();
  select jsonb_build_object(
    'day', today, 'no', case when is_open then today - f + 1 end, 'open', is_open, 'opensOn', f, 'tol', public.half_tol(),
    'closesAt', public.half_ms(public.half_close(today)), 'now', public.half_ms(public.half_now()),
    'names', case when is_open then (select jsonb_agg(g.lv order by g.i) from (select i, (public.half_shape(today, i)).level as lv from generate_series(1, 10) i) g) end,
    'me', case when uid is not null then (
       select jsonb_build_object('n', r.n, 'over', r.finished_at is not null, 'err', r.sum_err, 'acc', case when r.finished_at is not null then public.half_acc(r.sum_err) end,
                                 'ms', r.ms, 'rank', (select x.rnk from public.half_day_rows(today) x where x.user_id = uid))
         from public.half_runs r where r.user_id = uid and r.day = today) end,
    -- a run of yesterday that may still be finished
    'late', case when uid is not null and is_open then (
       select jsonb_build_object('n', r.n, 'until', public.half_ms(public.half_close(r.day) + public.half_grace()))
         from public.half_runs r where r.user_id = uid and r.day = today - 1 and r.finished_at is null
          and public.half_now() < public.half_close(r.day) + public.half_grace()) end,
    'players', (select count(*)::int from public.half_day_rows(today)),
    'ranking', (select coalesce(jsonb_agg(public.half_rank_row(r.user_id, r.sum_err, r.ms, r.rnk, uid) order by r.rnk), '[]'::jsonb) from public.half_day_rows(today) r where r.rnk <= 20),
    'yesterday', (select coalesce(jsonb_agg(public.half_rank_row(r.user_id, r.sum_err, r.ms, r.rnk, uid) order by r.rnk), '[]'::jsonb) from public.half_day_rows(today - 1) r where r.rnk <= 3),
    'best', (select coalesce(jsonb_agg(public.half_rank_row(r.user_id, r.sum_err, r.ms, r.rnk, uid) || jsonb_build_object('day', r.day) order by r.rnk), '[]'::jsonb) from public.half_best_rows() r where r.rnk <= 20),
    'history', case when uid is not null then (
       select coalesce(jsonb_agg(jsonb_build_object('day', x.day, 'acc', public.half_acc(x.sum_err), 'exact', x.exact) order by x.day desc), '[]'::jsonb)
         from (select r.day, r.sum_err, r.exact from public.half_runs r where r.user_id = uid and r.finished_at is not null order by r.day desc limit 14) x) end,
    'past', is_open and today > f)
  into v;
  return v;
end $$;

-- Today's run: made by the first call (shape 1 is handed out), the same one after that, also when it is over.
-- p_day = yesterday carries on with a run started before midnight.
create or replace function public.half_start(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.half_member(); now_ timestamptz := public.half_now(); today date := public.half_today(); r public.half_runs;
begin
  if not public.rate_ok(public.rate_ip_key('half'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.half_ready() or public.half_from() is null or today < public.half_from() then raise exception 'not_ready'; end if;
  if p_day is not null and p_day <> today then
    select * into r from public.half_runs where user_id = uid and day = p_day;
    if not found then raise exception 'not_found'; end if;
    return public.half_run_view(r);
  end if;
  insert into public.half_runs (user_id, day, started_at, handed_at) values (uid, today, now_, now_) on conflict (day, user_id) do nothing;
  select * into r from public.half_runs where user_id = uid and day = today;
  return public.half_run_view(r);
end $$;

-- Shape p_idx is on the screen: its clock starts (once).
create or replace function public.half_show(p_run uuid, p_idx integer) returns void
language sql volatile security definer set search_path = public as $$
  update public.half_runs set shown_at = public.half_now()
   where id = p_run and user_id = auth.uid() and n = p_idx - 1 and shown_at is null and finished_at is null
$$;

-- One cut, for good. Answers the numbers, and the next shape or, after the tenth, the outcome. Sent twice: the same answer.
create or replace function public.half_cut(p_run uuid, p_idx integer, p_cut integer[], p_tool text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.half_runs; s public.half_shapes; c public.half_cuts; now_ timestamptz; v_share int; v_err int; v_ms int;
        d float8; badges text[] := '{}'; v_rank int; v_players int; v_out jsonb; prev_best int;
begin
  perform pg_advisory_xact_lock_shared(hashtext('half:settle'));
  select * into r from public.half_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if p_idx is null or p_idx < 1 or p_idx > 10 or p_idx > r.n + 1 then raise exception 'order'; end if;
  if p_idx = r.n + 1 then
    now_ := public.half_now();
    if now_ >= public.half_close(r.day) + public.half_grace() then raise exception 'closed'; end if;
    if p_cut is null or coalesce(array_length(p_cut, 1), 0) <> 4 or array_position(p_cut, null) is not null
       or exists (select 1 from unnest(p_cut) x where x < -10000 or x > 20000) then raise exception 'cut'; end if;
    d := (p_cut[3] - p_cut[1])::float8 ^ 2 + (p_cut[4] - p_cut[2])::float8 ^ 2;
    if d < 1000000 then raise exception 'cut'; end if;
    s := public.half_shape(r.day, p_idx);
    if s.id is null then raise exception 'not_ready'; end if;
    v_share := public.half_split(s.rings, p_cut[1], p_cut[2], p_cut[3], p_cut[4]);
    if v_share < 50 or v_share > 99950 then return jsonb_build_object('ok', false, 'why', 'miss'); end if;   -- no cut: nothing is spent
    v_err := abs(v_share - 50000);
    v_ms := least(2000000000, greatest(0, extract(epoch from now_ - coalesce(r.shown_at, r.handed_at)) * 1000))::int;
    insert into public.half_cuts (run_id, idx, shape_id, ax, ay, bx, by, tool, share, err, ms, exact, handed_at, shown_at, cut_at)
    values (r.id, p_idx, s.id, p_cut[1], p_cut[2], p_cut[3], p_cut[4], case when p_tool = 'line' then 'line' else 'swipe' end, v_share, v_err, v_ms, v_err < public.half_tol(),
            r.handed_at, coalesce(r.shown_at, r.handed_at), now_) returning * into c;
    update public.half_runs set n = p_idx, sum_err = sum_err + v_err, ms = ms + v_ms, exact = exact + (case when c.exact then 1 else 0 end), handed_at = now_, shown_at = null,
           flag = coalesce(flag, case when v_ms < public.half_cfg('min_cut_ms') then 'fast' end), finished_at = case when p_idx = 10 then now_ end
     where id = r.id returning * into r;
    if r.flag is null and not r.void then
      begin
        if c.exact and s.level >= 2 and public.grant_badge(uid, 'hf-exact') then badges := badges || 'hf-exact'::text; end if;
        if p_idx = 10 and public.grant_badge(uid, 'hf-clear') then badges := badges || 'hf-clear'::text; end if;
      exception when others then raise warning 'half badge: %', sqlerrm;   -- an icon never stops the cut
      end;
    end if;
    if p_idx = 10 then
      select x.rnk into v_rank from public.half_day_rows(r.day) x where x.user_id = uid;
      select count(*)::int into v_players from public.half_day_rows(r.day);
      select min(x.sum_err) into prev_best from public.half_runs x where x.user_id = uid and x.id <> r.id and x.finished_at is not null and x.flag is null and not x.void;
      v_out := jsonb_build_object('err', r.sum_err, 'acc', public.half_acc(r.sum_err), 'ms', r.ms, 'exact', r.exact, 'flag', r.flag, 'rank', v_rank, 'players', v_players,
        'prevAcc', case when prev_best is not null then public.half_acc(prev_best) end,
        -- everybody's mean error on each shape, once enough have cut it
        'avgs', (select jsonb_agg(a.m order by a.idx) from (
                   select k.idx, case when count(*) >= 10 then round(avg(k.err))::int end as m
                     from public.half_cuts k join public.half_runs q on q.id = k.run_id where q.day = r.day and q.flag is null and not q.void group by k.idx) a));
      update public.half_runs set outcome = v_out where id = r.id returning * into r;
      insert into public.game_results (id, user_id, game, mode, result, detail)
      values (r.id, uid, 'puzzle_half', 'solo', 'win', jsonb_strip_nulls(jsonb_build_object('mode', 'daily', 'day', r.day, 'score', public.half_acc(r.sum_err), 'err', r.sum_err,
                                                                                            'durationMs', r.ms, 'exact', r.exact, 'flag', r.flag)))
      on conflict (id) do nothing;
    end if;
  else
    select * into c from public.half_cuts where run_id = r.id and idx = p_idx;
  end if;
  return jsonb_build_object('ok', true, 'idx', c.idx, 'share', c.share, 'err', c.err, 'ms', c.ms, 'exact', c.exact, 'sum', r.sum_err, 'badges', to_jsonb(badges),
    'next', case when r.n < 10 then public.half_shape_view(public.half_shape(r.day, r.n + 1), r.n + 1) end, 'outcome', r.outcome);
end $$;

-- The ten shapes of a day gone by, to play for fun: open to everybody, nothing recorded. Yesterday when no day is given.
create or replace function public.half_past(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare d date := coalesce(p_day, public.half_today() - 1);
begin
  if not public.rate_ok(public.rate_ip_key('half_past'), 300, interval '1 hour') then raise exception 'rate'; end if;
  if public.half_from() is null or d < public.half_from() or d >= public.half_today() then return null; end if;
  return jsonb_build_object('day', d, 'shapes', (select jsonb_agg(public.half_shape_view(public.half_shape(d, i), i) order by i) from generate_series(1, 10) i));
end $$;

-- ---- 솔로
create or replace function public.half_solo_clear() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select btrim(c.value)::int from public.half_config c where c.key = 'solo_clear' and btrim(c.value) ~ '^[0-9]{1,5}$'), 5000)
$$;
create or replace function public.half_solo_open() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.half_shapes) and not exists (select 1 from public.half_config c where c.key = 'solo_off' and btrim(c.value) = '1')
$$;
-- 9412 for 94.12: the mean accuracy of n cuts.
create or replace function public.half_mean_acc(p_sum bigint, p_n integer) returns integer language sql immutable as $$
  select case when p_n > 0 then greatest(0, floor((50000 - p_sum::numeric / p_n) / 5 + 0.5))::int end
$$;
create or replace function public.half_solo_rows()
returns table(user_id uuid, cleared integer, cuts integer, acc integer, rnk integer)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.cleared, s.cuts, public.half_mean_acc(s.sum_err, s.cuts),
         (row_number() over (order by s.cleared desc, s.sum_err::numeric / s.cuts, s.cleared_at, s.user_id))::int
    from public.half_solo s join public.profiles p on p.id = s.user_id
   where s.cleared > 0 and not s.void and p.show_in_hall
$$;
-- A shape the member has not cleared, any difficulty; not the one just cut while there is another. Null when none is left.
create or replace function public.half_solo_draw(p_user uuid, p_last integer) returns integer
language sql volatile security definer set search_path = public as $$
  with n as (select max(d.seq) + 1 as total, public.half_today() - public.half_from() as k from public.half_days d)
  select s.id from public.half_shapes s
   where not exists (select 1 from public.half_solo_cuts c where c.user_id = p_user and c.shape_id = s.id and c.clear)
     and not exists (select 1 from public.half_days d, n where d.shape_id = s.id and n.k >= -1 and d.seq in ((n.k + n.total) % n.total, (n.k + 1) % n.total))
   order by (s.id is not distinct from p_last), random() limit 1
$$;
create or replace function public.half_solo_view(s public.half_solo) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('total', (select count(*)::int from public.half_shapes), 'cleared', s.cleared, 'cuts', s.cuts, 'acc', public.half_mean_acc(s.sum_err, s.cuts),
    'rank', (select r.rnk from public.half_solo_rows() r where r.user_id = s.user_id), 'clear', public.half_solo_clear(), 'tol', public.half_tol(),
    'next', (select public.half_shape_view(x, s.cuts + 1) from public.half_shapes x where x.id = s.shape_id))
$$;
-- Where I am, and the shape to cut now: the same one until it is cut.
create or replace function public.half_solo_start() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.half_member(); s public.half_solo;
begin
  if not public.rate_ok(public.rate_ip_key('half'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.half_solo_open() then raise exception 'not_ready'; end if;
  insert into public.half_solo (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.half_solo where user_id = uid for update;
  if s.shape_id is null then
    update public.half_solo set shape_id = public.half_solo_draw(uid, null), handed_at = public.half_now() where user_id = uid returning * into s;
  end if;
  return public.half_solo_view(s);
end $$;
-- Solo cut number p_no, for good: the numbers, where I am now, and the next shape. Sent twice: the same numbers.
create or replace function public.half_solo_cut(p_no integer, p_cut integer[], p_tool text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); s public.half_solo; x public.half_shapes; c public.half_solo_cuts; now_ timestamptz := public.half_now(); v_share int; v_err int; v_clear boolean;
begin
  if not public.rate_ok(public.rate_ip_key('half_solo'), 2400, interval '1 hour') then raise exception 'rate'; end if;
  select * into s from public.half_solo where user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if p_no is null or p_no < 1 or p_no > s.cuts + 1 then raise exception 'order'; end if;
  if p_no = s.cuts + 1 then
    if not public.half_solo_open() then raise exception 'closed'; end if;
    if s.shape_id is null then raise exception 'order'; end if;
    if p_cut is null or coalesce(array_length(p_cut, 1), 0) <> 4 or array_position(p_cut, null) is not null
       or exists (select 1 from unnest(p_cut) v where v < -10000 or v > 20000) then raise exception 'cut'; end if;
    if (p_cut[3] - p_cut[1])::float8 ^ 2 + (p_cut[4] - p_cut[2])::float8 ^ 2 < 1000000 then raise exception 'cut'; end if;
    select * into x from public.half_shapes where id = s.shape_id;
    v_share := public.half_split(x.rings, p_cut[1], p_cut[2], p_cut[3], p_cut[4]);
    if v_share < 50 or v_share > 99950 then return jsonb_build_object('ok', false, 'why', 'miss'); end if;
    v_err := abs(v_share - 50000); v_clear := v_err <= public.half_solo_clear();
    insert into public.half_solo_cuts (user_id, no, shape_id, ax, ay, bx, by, tool, share, err, clear, ms, cut_at)
    values (uid, p_no, x.id, p_cut[1], p_cut[2], p_cut[3], p_cut[4], case when p_tool = 'line' then 'line' else 'swipe' end, v_share, v_err, v_clear,
            least(2000000000, greatest(0, extract(epoch from now_ - s.handed_at) * 1000))::int, now_) returning * into c;
    update public.half_solo set cuts = p_no, cleared = cleared + (case when v_clear then 1 else 0 end), sum_err = sum_err + v_err,
           cleared_at = case when v_clear then now_ else cleared_at end, shape_id = public.half_solo_draw(uid, x.id), handed_at = now_
     where user_id = uid returning * into s;
  else
    select * into c from public.half_solo_cuts where user_id = uid and no = p_no;
  end if;
  return public.half_solo_view(s) || jsonb_build_object('ok', true, 'share', c.share, 'err', c.err, 'exact', c.err < public.half_tol(), 'cleared_now', c.clear);
end $$;
-- The solo ranking, open to everybody, and my own row.
create or replace function public.half_solo_board() returns jsonb
language sql stable security definer set search_path = public as $$
  with r as materialized (select * from public.half_solo_rows()),
       v as (select r.rnk, jsonb_build_object('rank', r.rnk, 'name', public.half_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'cleared', r.cleared, 'acc', r.acc,
                                              'me', coalesce(r.user_id = auth.uid(), false)) as o, r.user_id from r where r.rnk <= 20 or r.user_id = auth.uid())
  select jsonb_build_object('open', public.half_solo_open(), 'total', (select count(*)::int from public.half_shapes), 'players', (select count(*)::int from r), 'clear', public.half_solo_clear(),
    'ranking', (select coalesce(jsonb_agg(v.o order by v.rnk), '[]'::jsonb) from v where v.rnk <= 20),
    'me', (select jsonb_build_object('cleared', s.cleared, 'cuts', s.cuts, 'acc', public.half_mean_acc(s.sum_err, s.cuts), 'rank', (select v.rnk from v where v.user_id = s.user_id))
             from public.half_solo s where s.user_id = auth.uid()))
$$;

-- For the operator (psql only). The solo ranking with what helps to tell a script from a steady hand.
create or replace function public.half_solo_watch()
returns table(user_id uuid, nickname text, cleared integer, cuts integer, acc integer, median_ms integer, fastest integer, exact integer, void boolean)
language sql stable security definer set search_path = public as $$
  select s.user_id, public.half_nick(s.user_id), s.cleared, s.cuts, public.half_mean_acc(s.sum_err, s.cuts), (percentile_cont(0.5) within group (order by c.ms))::int, min(c.ms),
         (count(*) filter (where c.err < public.half_tol()))::int, s.void
    from public.half_solo s join public.half_solo_cuts c on c.user_id = s.user_id group by s.user_id order by s.cleared desc, 5 desc
$$;
create or replace function public.half_solo_void(p_user uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.half_solo set void = true where user_id = p_user
$$;
-- For the operator (psql only). Days of the list from today on, and the shapes nobody has seen.
create or replace function public.half_pool_status() returns table(days_left integer, last_day date, shapes integer, unseen integer)
language sql stable security definer set search_path = public as $$
  select greatest(0, max(d.seq) + 1 - greatest(0, coalesce(public.half_today() - public.half_from(), 0)))::int, (public.half_from() + max(d.seq))::date,
         count(*)::int, (count(*) filter (where not exists (select 1 from public.half_cuts c where c.shape_id = d.shape_id)))::int
    from public.half_days d
$$;
-- A day's runs, best first, with what helps to tell a script from a steady hand.
create or replace function public.half_watch(p_day date)
returns table(run uuid, nickname text, acc integer, exact smallint, worst integer, ms bigint, fastest integer, lines integer, flag text, void boolean)
language sql stable security definer set search_path = public as $$
  select r.id, public.half_nick(r.user_id), public.half_acc(r.sum_err), r.exact, (select max(c.err) from public.half_cuts c where c.run_id = r.id), r.ms,
         (select min(c.ms) from public.half_cuts c where c.run_id = r.id), (select count(*)::int from public.half_cuts c where c.run_id = r.id and c.tool = 'line'), r.flag, r.void
    from public.half_runs r where r.day = p_day and r.finished_at is not null order by r.sum_err, r.ms
$$;
create or replace function public.half_void(p_run uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.half_runs set void = true where id = p_run;
  update public.game_results set detail = detail || '{"voided": true}'::jsonb where id = p_run and game = 'puzzle_half';
$$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'half\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.half_lobby(), public.half_past(date), public.half_solo_board() to anon, authenticated;
grant execute on function public.half_start(date), public.half_show(uuid, integer), public.half_cut(uuid, integer, integer[], text),
  public.half_solo_start(), public.half_solo_cut(integer, integer[], text) to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'hf-(clear|first|exact)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'puzzle_half: % has no %', t, c; end if;
    if position('''puzzle_half''' in def) > 0 then continue; end if;
    if position('''parking''::text' in def) = 0 then raise exception 'puzzle_half: % does not list parking', c; end if;
    def := replace(def, '''parking''::text', '''parking''::text, ''puzzle_half''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'puzzle_half: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('hf-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'puzzle_half: unexpected badge_rank: %', def; end if;
    execute replace(def, '    else null end;',
      '    when p_icon = ''hf-exact'' then 98' || chr(10) ||
      '    when p_icon = ''hf-first'' then 93' || chr(10) ||
      '    when p_icon = ''hf-clear'' then 63' || chr(10) ||
      '    else null end;');
  end if;
end $$;

create or replace function pg_temp.hf_patch(p_sig text, p_mark text, p_from text, p_to text) returns void language plpgsql as $$
declare def text := pg_get_functiondef(p_sig::regprocedure);
begin
  if position(p_mark in def) > 0 then return; end if;
  if position(p_from in def) = 0 then raise exception 'puzzle_half: % has changed (% not found)', p_sig, p_from; end if;
  execute replace(def, p_from, p_to);
end $$;
select pg_temp.hf_patch('public.count_play(text, text)', 'puzzle_half', '''parking'', ', '''parking'', ''puzzle_half'', ');
-- 퍼즐하프 board: each member's best day ever; score = accuracy in hundredths, sub = that day's total time.
select pg_temp.hf_patch('public.challenge_rows(text)', 'half_best_rows', E'from public.parking_owner_rows() k where p_board = ''parking''',
  E'from public.parking_owner_rows() k where p_board = ''parking''\n  union all\n  select h.user_id, public.half_acc(h.sum_err), least(h.ms, 2000000000)::int, h.rnk from public.half_best_rows() h where p_board = ''puzzle_half''');
select pg_temp.hf_patch('public.my_game_ranks()', 'puzzle_half', '(''parking'', ''parking'')', '(''parking'', ''parking''), (''puzzle_half'', ''puzzle_half'')');
select pg_temp.hf_patch('public.rank_snapshot_ensure()', 'puzzle_half', '''parking'', ', '''parking'', ''puzzle_half'', ');
select pg_temp.hf_patch('public.icon_tick()', 'half_settle', '  perform public.refresh_open_tops();',
  E'  perform public.refresh_open_tops();\n  begin perform public.half_settle(); exception when others then raise warning ''half_settle: %'', sqlerrm; end;');
select pg_temp.hf_patch('public.delete_account_data(uuid)', 'half_runs', '  delete from public.snug_runs where user_id = p_user;',
  E'  delete from public.snug_runs where user_id = p_user;\n  delete from public.half_awards where user_id = p_user;\n  delete from public.half_runs where user_id = p_user;\n  delete from public.half_solo where user_id = p_user;');
-- 리뷰 카드의 기록: days finished, best accuracy.
select pg_temp.hf_patch('public.game_review_record(uuid, text)', 'half_runs', E'  elsif p_game = ''puzzle_snug'' then',
  E'  elsif p_game = ''puzzle_half'' then\n    v_kind := ''clears''; v_type := ''acc'';\n    select public.half_acc(min(r.sum_err)) into v from public.half_runs r\n     where r.user_id = p_user and r.finished_at is not null and r.flag is null and not r.void;\n\n  elsif p_game = ''puzzle_snug'' then');
-- The home page: whether the challenge is open, and how far the member is today. (Test copies without home_board: skipped.)
do $$
begin
  if to_regprocedure('public.home_board()') is null then raise notice 'puzzle_half: no home_board here, skipped'; return; end if;
  perform pg_temp.hf_patch('public.home_board()', '''halfMe''', E'      ''iceMaps'', 33,',
    E'      ''iceMaps'', 33,\n      ''halfMe'', (select jsonb_build_object(''n'', r.n, ''acc'', case when r.finished_at is not null then public.half_acc(r.sum_err) end)\n'
    '                   from public.half_runs r where r.user_id = uid and r.day = public.half_today()),');
  perform pg_temp.hf_patch('public.home_board()', '''halfOpen''', E'    ''ice'', v_ice,',
    E'    ''ice'', v_ice,\n    ''halfOpen'', coalesce(public.half_today() >= public.half_from(), false) and public.half_ready(),');
end $$;

-- Checks (each raises if a patch did not land, or the areas are wrong).
do $$
declare k int; c text; sq constant text := '0 0 100 0 100 100 0 100';
        sigs constant text[] := array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_snapshot_ensure()', 'public.icon_tick()', 'public.delete_account_data(uuid)', 'public.game_review_record(uuid, text)'];
        marks constant text[] := array['puzzle_half', 'half_best_rows', 'puzzle_half', 'puzzle_half', 'half_settle', 'half_runs', 'half_runs'];
begin
  for k in 1 .. array_length(sigs, 1) loop
    if position(marks[k] in pg_get_functiondef(sigs[k]::regprocedure)) = 0 then raise exception 'puzzle_half: % not patched', sigs[k]; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if (select bool_and(i ~ re) is not true or 'hf-x' ~ re from unnest(array['hf-clear', 'hf-first', 'hf-exact']) i,
               lateral (select substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') as re) q group by re) then
      raise exception 'puzzle_half: % does not take the hf icons', c;
    end if;
  end loop;
  if public.badge_rank('hf-exact') <> 98 or public.badge_rank('hf-x') is not null then raise exception 'puzzle_half: badge_rank'; end if;
  if public.half_split(sq, 25, -1000, 25, 1000) + public.half_split(sq, 25, 1000, 25, -1000) <> 100000 or public.half_split(sq, 25, -1000, 25, 1000) not in (25000, 75000)
     or public.half_split(sq || '|40 40 40 60 60 60 60 40', 0, 0, 100, 100) <> 50000 then raise exception 'puzzle_half: areas'; end if;
  if public.half_acc(0) <> 10000 or public.half_acc(8000) <> 9840 or public.half_acc(500000) <> 0 then raise exception 'puzzle_half: accuracy'; end if;
  if public.half_close('2026-12-31') <> timestamptz '2027-01-01 00:00+09' then raise exception 'puzzle_half: close'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
