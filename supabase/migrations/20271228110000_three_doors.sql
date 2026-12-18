-- 3개의 문 (three_doors, page /three-doors): a luck run. Every room has three doors; behind two is a 퍼띵 바둑알
-- (pass, the next room has three new doors), behind one the 헬 바둑알 (the run ends). Score = rooms passed.
--
-- Fairness. Nothing about a room exists before its door is picked: td_pick draws the 헬 door on the server at that moment
-- (random()) and only then compares it with the pick, so the page cannot know or influence it. Only runs the server
-- played count: rooms are counted here, and a finished run of a signed-in player goes to game_results from here.
-- Speed: a pick less than td_gap_ms() after the run's previous action (start or pick) is refused ('too_fast', nothing
-- drawn); the page's door animation is longer than that even on fast-forward. A signed-in player's first td_daily_cap()
-- runs of a KST day are ranked; later runs that day still play, unranked (macro grinding for a lucky streak is the only
-- way to beat a fair draw, and a person does not play that many).
--
-- 1. Runs: td_runs + td_start / td_pick / td_view / td_leave. Signed-out players play with this browser's key and are
--    never ranked. A signed-in player has one open run; starting a new one ends the old one ('left', it counts with the
--    rooms it had). Every pick is logged in the run (door, 헬 door, ms since the start) for review.
-- 2. Rankings: td_ranking('day' | 'all') = each player's best run (rooms desc, then who reached that room first),
--    today (KST) or all time; td_me = the caller's bests and places. The all-time board is also 'three_doors' in
--    challenge_rows (ranking page, #1 crown c-three_doors, my_game_ranks, snapshots). Players hidden from the hall are
--    left out; results marked voided do not count.
-- 3. Share: td_card(run) = a finished run's rooms, nickname (members) and time, for the share page and its image.
-- 4. Shared lists (order-independent, like 20271220000000_mystery_sign.sql): the game CHECKs, count_play,
--    challenge_rows, my_game_ranks, rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns, delete_account_data.
-- 5. Lucky icons (src/components/threeDoors/TdIcons.tsx): td-5 / td-10 / td-15 / td-20, kept for good, granted by
--    td_pick the moment a ranked run gets through that room (grant_badge: switched on only over a plain colour or a
--    lower badge). Ranks 64 / 78 / 96 / 150 by rarity (1 in 7.6 / 58 / 438 / 3,325). The #1 crown c-three_doors comes
--    from refresh_game_crowns (section 4). Patched from the live definitions: profile_icons_icon_check,
--    stone_choices_stone_check (+ td-(5|10|15|20)) and badge_rank().
--    Running this file twice changes nothing.
--
-- Trial: scripts/three-doors/trial.sql (begin … rollback, in ms_test).

-- ------------------------------------------------------------------ 1. runs
create table if not exists public.td_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  client_key uuid,
  rooms int not null default 0,
  picks jsonb not null default '[]'::jsonb,       -- [[door, hell door, ms since start], …]
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),     -- the last accepted action (start or pick)
  reached_at timestamptz not null default now(),  -- when the current room count was reached (ties: earlier first)
  finished_at timestamptz,
  end_reason text check (end_reason in ('hell', 'left')),
  ranked boolean not null default false,          -- counts for the rankings (signed in, within the daily cap)
  recorded boolean not null default false         -- its game_results row was written
);
create index if not exists td_runs_user_idx on public.td_runs (user_id, started_at desc);
create unique index if not exists td_runs_one_open on public.td_runs (user_id) where finished_at is null and user_id is not null;
create index if not exists td_runs_best_idx on public.td_runs (user_id, rooms desc, reached_at) where recorded and rooms > 0;
create index if not exists td_runs_day_idx on public.td_runs (reached_at) where recorded and rooms > 0;
create index if not exists td_runs_anon_idx on public.td_runs (started_at) where user_id is null;
alter table public.td_runs enable row level security;
revoke all on table public.td_runs from public, anon, authenticated;

create or replace function public.td_gap_ms() returns int language sql immutable as $$ select 600 $$;
create or replace function public.td_daily_cap() returns int language sql immutable as $$ select 1000 $$;
create or replace function public.td_day_start() returns timestamptz language sql stable as $$
  select date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
$$;

-- What the page sees of a run (no client key).
create or replace function public.td_view(r public.td_runs) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('run', r.id, 'rooms', r.rooms, 'over', r.finished_at is not null, 'end', r.end_reason,
    'ranked', r.ranked, 'recorded', r.recorded, 'gap', public.td_gap_ms(),
    'startedAt', (extract(epoch from r.started_at) * 1000)::bigint, 'reachedAt', (extract(epoch from r.reached_at) * 1000)::bigint)
$$;

-- A run the caller may act on (locked), or null.
create or replace function public.td_own(p_run uuid, p_key uuid) returns public.td_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.td_runs;
begin
  select * into r from public.td_runs where id = p_run for update;
  if not found then return null; end if;
  if r.user_id is not null and r.user_id is distinct from auth.uid() then return null; end if;
  if r.user_id is null and (p_key is null or r.client_key is distinct from p_key) then return null; end if;
  return r;
end $$;

-- Ends a run; a ranked one goes to game_results (id = run id, played_at = when its room count was reached).
create or replace function public.td_end(p_run public.td_runs, p_reason text) returns public.td_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.td_runs := p_run; ok boolean := false;
begin
  if r.finished_at is not null then return r; end if;
  if r.ranked and r.user_id is not null and exists (select 1 from public.profiles p where p.id = r.user_id) then
    insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
    values (r.id, r.user_id, 'three_doors', 'solo', case when r.rooms > 0 then 'win' else 'loss' end,
            jsonb_build_object('mode', 'run', 'rooms', r.rooms, 'score', r.rooms, 'end', p_reason,
                               'durationMs', (extract(epoch from now() - r.started_at) * 1000)::bigint),
            r.reached_at)
    on conflict (id) do nothing;
    ok := found;
  end if;
  update public.td_runs set finished_at = now(), end_reason = p_reason, recorded = ok where id = r.id returning * into r;
  return r;
end $$;

-- Starts a run. p_key: this browser's key (a signed-out player acts on their run with it).
create or replace function public.td_start(p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.td_runs; v_ranked boolean := false; n_today int := 0;
begin
  if uid is null and p_key is null then return jsonb_build_object('error', 'key'); end if;
  if uid is not null then
    -- the open run (another tab, or left mid-way) ends with the rooms it had
    for r in select * from public.td_runs where user_id = uid and finished_at is null for update loop
      perform public.td_end(r, 'left');
    end loop;
    select count(*)::int into n_today from public.td_runs where user_id = uid and started_at >= public.td_day_start();
    v_ranked := exists (select 1 from public.profiles p where p.id = uid) and n_today < public.td_daily_cap();
  else
    -- this browser's earlier open runs end; signed-out runs older than 30 days are dropped
    update public.td_runs set finished_at = now(), end_reason = 'left' where user_id is null and client_key = p_key and finished_at is null;
    delete from public.td_runs where user_id is null and started_at < now() - interval '30 days';
  end if;
  insert into public.td_runs (user_id, client_key, ranked) values (uid, case when uid is null then p_key end, v_ranked) returning * into r;
  perform public.count_play('three_doors', 'solo');
  return public.td_view(r) || jsonb_build_object('today', n_today + 1, 'cap', public.td_daily_cap());
end $$;

-- Picks door p_door (0, 1, 2) in the current room. The 헬 door is drawn now, on the server.
create or replace function public.td_pick(p_run uuid, p_door int, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.td_runs; hell int; since int; pass boolean; badge text;
begin
  r := public.td_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  if r.finished_at is not null then return public.td_view(r) || jsonb_build_object('error', 'over'); end if;
  if p_door is null or p_door not in (0, 1, 2) then return jsonb_build_object('error', 'door'); end if;
  since := (extract(epoch from clock_timestamp() - r.last_at) * 1000)::int;
  if since < public.td_gap_ms() then
    return jsonb_build_object('error', 'too_fast', 'wait', public.td_gap_ms() - since);
  end if;
  hell := floor(random() * 3)::int;
  pass := p_door <> hell;
  update public.td_runs
     set picks = case when jsonb_array_length(picks) < 2000
                      then picks || jsonb_build_array(jsonb_build_array(p_door, hell, (extract(epoch from clock_timestamp() - started_at) * 1000)::bigint))
                      else picks end,
         rooms = rooms + case when pass then 1 else 0 end,
         reached_at = case when pass then clock_timestamp() else reached_at end,
         last_at = clock_timestamp()
   where id = r.id returning * into r;
  if not pass then r := public.td_end(r, 'hell'); end if;
  -- a lucky icon at room 5 / 10 / 15 / 20 of a ranked run (never blocks the pick)
  if pass and r.ranked and r.user_id is not null and r.rooms in (5, 10, 15, 20) then
    begin
      perform public.grant_badge(r.user_id, 'td-' || r.rooms);
      badge := 'td-' || r.rooms;
    exception when others then badge := null;
    end;
  end if;
  return public.td_view(r) || jsonb_build_object('pass', pass, 'door', p_door, 'hell', hell, 'badge', badge);
end $$;

-- The page left mid-run (tab closed, back to the title): the run ends with the rooms it had.
create or replace function public.td_leave(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.td_runs;
begin
  r := public.td_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  r := public.td_end(r, 'left');
  return public.td_view(r);
end $$;

-- ------------------------------------------------------------------ 2. rankings
-- Each player's best ranked run, today (KST) or all time: rooms desc, then who reached that room count first.
create or replace function public.td_rank_rows(p_period text)
returns table (user_id uuid, run_id uuid, rooms int, reached_at timestamptz, rnk int)
language sql stable security definer set search_path = public, pg_temp as $$
  with best as (
    select distinct on (r.user_id) r.user_id, r.id, r.rooms, r.reached_at
      from public.td_runs r
      join public.game_results g on g.id = r.id and g.game = 'three_doors'
     where r.recorded and r.rooms > 0 and not (g.detail ? 'voided')
       and (p_period = 'all' or r.reached_at >= public.td_day_start())
     order by r.user_id, r.rooms desc, r.reached_at
  )
  select b.user_id, b.id, b.rooms, b.reached_at, (row_number() over (order by b.rooms desc, b.reached_at))::int
    from best b join public.profiles p on p.id = b.user_id where p.show_in_hall
$$;

-- The top of a board (period 'day' or 'all') and, for a signed-in caller, their own row.
create or replace function public.td_ranking(p_period text default 'all', p_limit int default 20) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with rows as (select * from public.td_rank_rows(case when p_period = 'day' then 'day' else 'all' end))
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', x.rnk, 'rooms', x.rooms, 'at', (extract(epoch from x.reached_at) * 1000)::bigint,
                       'nickname', case when n.nick is null or public.name_problem(n.nick, x.user_id) is not null then null else n.nick end) order by x.rnk)
                      from rows x cross join lateral (select public.member_nick(x.user_id) as nick) n
                     where x.rnk <= least(greatest(coalesce(p_limit, 20), 1), 100)), '[]'::jsonb),
    'total', (select count(*) from rows),
    'me', (select jsonb_build_object('rank', x.rnk, 'rooms', x.rooms, 'at', (extract(epoch from x.reached_at) * 1000)::bigint)
             from rows x where auth.uid() is not null and x.user_id = auth.uid()))
$$;

-- The signed-in caller's bests (also when hidden from the hall), places and runs today.
create or replace function public.td_me() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'best', (select max(r.rooms) from public.td_runs r where r.user_id = auth.uid() and r.recorded),
    'today', (select max(r.rooms) from public.td_runs r where r.user_id = auth.uid() and r.recorded and r.reached_at >= public.td_day_start()),
    'rankAll', (select x.rnk from public.td_rank_rows('all') x where x.user_id = auth.uid()),
    'rankDay', (select x.rnk from public.td_rank_rows('day') x where x.user_id = auth.uid()),
    'runsToday', (select count(*) from public.td_runs r where r.user_id = auth.uid() and r.started_at >= public.td_day_start()),
    'cap', public.td_daily_cap()) end
$$;

-- ------------------------------------------------------------------ 3. share card
-- A finished run, for the share page and its image: rooms, how it ended, when, and the player's nickname (members
-- whose nickname is fine and who show in the hall; otherwise none).
create or replace function public.td_card(p_run uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('rooms', r.rooms, 'end', r.end_reason, 'at', (extract(epoch from r.finished_at) * 1000)::bigint,
    'nickname', case when r.user_id is null or n.nick is null or public.name_problem(n.nick, r.user_id) is not null
                       or not coalesce((select p.show_in_hall from public.profiles p where p.id = r.user_id), false) then null else n.nick end)
    from public.td_runs r cross join lateral (select public.member_nick(r.user_id) as nick) n
   where r.id = p_run and r.finished_at is not null
$$;

-- Access: the RPCs are public; the helpers are not.
revoke all on function public.td_gap_ms(), public.td_daily_cap(), public.td_day_start(), public.td_view(public.td_runs),
  public.td_own(uuid, uuid), public.td_end(public.td_runs, text), public.td_rank_rows(text) from public, anon, authenticated;
revoke all on function public.td_start(uuid), public.td_pick(uuid, int, uuid), public.td_leave(uuid, uuid),
  public.td_ranking(text, int), public.td_me(), public.td_card(uuid) from public;
grant execute on function public.td_start(uuid), public.td_pick(uuid, int, uuid), public.td_leave(uuid, uuid),
  public.td_ranking(text, int), public.td_me(), public.td_card(uuid) to anon, authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare
  def text;
  c record;
  fn text;
begin
  -- game CHECKs on game_results and game_plays_daily
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('game_results_game_check', 'game_plays_daily_game_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('''three_doors''' in def) = 0 then
      if position('''mystery_sign''::text' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '''mystery_sign''::text', '''mystery_sign''::text, ''three_doors''::text');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  -- count_play: accepted game ids
  def := pg_get_functiondef('public.count_play(text, text)'::regprocedure);
  if position('''three_doors''' in def) = 0 then
    if position('''mystery_sign''' in def) = 0 then raise exception 'count_play: mystery_sign not found'; end if;
    execute replace(def, '''mystery_sign''', '''mystery_sign'', ''three_doors''');
  end if;

  -- challenge_rows: the 'three_doors' board (best run: rooms desc, then who reached them first)
  def := pg_get_functiondef('public.challenge_rows(text)'::regprocedure);
  if position('''three_doors''' in def) = 0 then
    if position(E'\n  ),\n  best as (' in def) = 0 then raise exception 'challenge_rows: anchor not found'; end if;
    def := replace(def, E'\n  ),\n  best as (', E'
    union all
    -- 3개의 문: rooms passed; on a tie whoever reached that room first (played_at = when it was reached). Only runs the
    -- server played and ranked.
    select r.user_id, (r.detail ->> ''rooms'')::int, null::int, r.played_at
      from public.game_results r
     where p_board = ''three_doors'' and r.game = ''three_doors'' and r.mode = ''solo'' and r.detail ->> ''mode'' = ''run''
       and (r.detail ->> ''rooms'') ~ ''^[0-9]{1,4}$'' and not (r.detail ? ''voided'')
       and exists (select 1 from public.td_runs t where t.id = r.id and t.recorded)
  ),
  best as (');
    execute def;
  end if;

  -- my_game_ranks and rank_mission_tick: the (game, board) list
  foreach fn in array array['public.my_game_ranks()', 'public.rank_mission_tick()'] loop
    def := pg_get_functiondef(fn::regprocedure);
    if position('''three_doors''' in def) = 0 then
      if position('(''mystery_sign'', ''mystery_sign'')' in def) = 0 then raise exception '%: anchor not found', fn; end if;
      execute replace(def, '(''mystery_sign'', ''mystery_sign'')', '(''mystery_sign'', ''mystery_sign''), (''three_doors'', ''three_doors'')');
    end if;
  end loop;

  -- rank_snapshot_ensure: daily snapshots of the board
  def := pg_get_functiondef('public.rank_snapshot_ensure()'::regprocedure);
  if position('''three_doors''' in def) = 0 then
    if position('''mystery_sign''' in def) = 0 then raise exception 'rank_snapshot_ensure: anchor not found'; end if;
    execute replace(def, '''mystery_sign''', '''mystery_sign'', ''three_doors''');
  end if;

  -- delete_account_data: the account's runs go with it (the foreign key cascades from auth.users too)
  def := pg_get_functiondef('public.delete_account_data(uuid)'::regprocedure);
  if position('td_runs' in def) = 0 then
    if position('  delete from public.msn_runs where user_id = p_user;' in def) = 0 then raise exception 'delete_account_data: anchor not found'; end if;
    execute replace(def, '  delete from public.msn_runs where user_id = p_user;',
      E'  delete from public.msn_runs where user_id = p_user;\n  delete from public.td_runs where user_id = p_user;');
  end if;

  -- refresh_game_crowns: #1 of the all-time board holds the crown icon c-three_doors
  def := pg_get_functiondef('public.refresh_game_crowns()'::regprocedure);
  if position('''three_doors''' in def) = 0 then
    if position('games text[] := array[''' in def) = 0 or position('no_hall text[] := array[''' in def) = 0
       or position('when ''mystery_sign'' then ''mystery_sign''' in def) = 0 then
      raise exception 'refresh_game_crowns: anchor not found';
    end if;
    def := replace(def, 'games text[] := array[''', 'games text[] := array[''three_doors'', ''');
    def := replace(def, 'no_hall text[] := array[''', 'no_hall text[] := array[''three_doors'', ''');
    def := replace(def, 'when ''mystery_sign'' then ''mystery_sign''', 'when ''mystery_sign'' then ''mystery_sign'' when ''three_doors'' then ''three_doors''');
    execute def;
  end if;
end $$;

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

-- ------------------------------------------------------------------ 5. lucky icons
do $$
declare
  c record;
  def text;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('td-(5|10|15|20)' in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '|ch-(win', '|td-(5|10|15|20)|ch-(win');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('td-20' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''td-20'' then 150' || chr(10) ||
      '    when p_icon = ''td-15'' then 96' || chr(10) ||
      '    when p_icon = ''td-10'' then 78' || chr(10) ||
      '    when p_icon = ''td-5'' then 64' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

notify pgrst, 'reload schema';

-- Rollback: drop the td_* functions and td_runs, then run the DO block with the replacements reversed (delete
-- game_results rows with game = 'three_doors' first, or the CHECK cannot be narrowed). Lucky icons: delete
-- stone_choices / profile_icons rows like 'td-%', re-create badge_rank without the four td- lines and replace
-- '|td-(5|10|15|20)' with '' in both CHECKs (same DO block).
