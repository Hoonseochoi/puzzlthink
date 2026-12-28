-- PUZZLSTAGE (퍼즐스테이지): 곡별 랭킹 (each album at each difficulty), 종합 랭킹, and 인기차트 (plays by week).
--
-- ORDER, all before RANK_ON is switched on in src/lib/stage/rank.ts and deployed:
--   20280101005000_stage_icons.sql (either order works) → this file → the charts (npx tsx scripts/stage/charts.ts | psql) →
--   the two private files (reports/puzzle-stage: stage-smell.sql, stage-config.sql) → deploy → select public.stage_open_at(now()); at the opening.
-- Not applied automatically. Running it twice changes nothing, and so does running it over the first version of this file (#721). Ranking off at once: delete from public.stage_config where key = 'open';
--
-- 1. Charts (stage_charts): the notes of every album and difficulty, loaded by hand from the repository. `ver` is made from the
--    notes. A run names the ver it was played on; only runs on the live ver are ranked, so nothing played on an older chart,
--    and no record kept in a browser, ever gets in. A new album is in every list here as soon as its charts are loaded.
-- 2. stage_start gives a ticket when the song starts, to guests as well. stage_done counts it once as a play. For a member the
--    ticket is also a run, sent whole with stage_finish: every judgement and every press, never the page's own score. The
--    server goes through it once more (stage_judge): each note once, each hit with a press in its lane at that moment, PERFECT
--    only inside its window, a hold only while a finger was down. Combo, fever, score and accuracy are computed here with the
--    rules of src/lib/stage/play.ts. What does not add up is refused.
-- 3. Fairness: a run that does add up is looked at once more by stage_smell; a flagged one is kept but not ranked, and earns
--    nothing. That function's body and its settings (stage_config) are NOT in the repository; while they are missing nothing is
--    ranked. stage_watch() lists the runs, stage_void_run() takes one out.
-- 4. 곡별: one row a member in stage_bests, the best score; a tie goes to who was first. Hidden members (show_in_hall) are not listed.
-- 5. 종합: the best 어려움 (hard) score of every album added up as it is, from stage_bests; a tie goes to who got there first.
-- 6. Rewards: every run that passes, best or not, goes to public.stage_grant_rewards (…005000_stage_icons.sql) when it exists,
--    with the stones the chart was loaded with and the grade worked out here. An error in it is only a warning.
-- 7. 인기차트: stage_plays has one number a song and week; a week starts on Monday 00:00 in Seoul, so nothing is ever reset.
--    A play counts when the song could have been played through since the ticket was given. A ticket says nothing about who.
-- 8. Presses and judgements are kept for a member's best runs and for flagged ones; of the others for 30 days, tickets for 60
--    (stage_prune). The counts of judgements of every run stay, so scores can be worked out again by another rule.
--
-- An account that is deleted takes its runs along (foreign key). The lists shared by all games (game_results, count_play …) are
-- not touched here: the page of the public opening reports to them.
begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.stage_config (
  key text primary key check (key ~ '^[a-z_]{1,20}$'),
  value numeric not null
);
create table if not exists public.stage_charts (
  song text not null check (song ~ '^[a-z0-9-]{1,40}$'),
  diff text not null check (diff in ('easy', 'normal', 'hard')),
  ver text not null check (ver ~ '^[0-9a-f]{8}$'),
  live boolean not null default true,
  bar int not null check (bar > 0), stones int not null check (stones between 1 and 5), starts int not null, ends int not null,                       -- times: 0.01 ms
  at int[] not null, lane int[] not null, kind int[] not null, fin int[] not null, dest int[] not null,   -- kind: 0 tap, 1 hold, 2 flick, 3 slide
  total int not null,                                                                             -- judgements in all
  loaded_at timestamptz not null default now(),
  primary key (song, diff, ver)
);
create unique index if not exists stage_charts_live on public.stage_charts (song, diff) where live;

create table if not exists public.stage_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song text not null, diff text not null, ver text not null,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  score int, acc int,                                              -- acc: 0.01 %
  perfect int, great int, good int, miss int, combo int, fevers int,
  was int, was_at timestamptz,                                     -- the member's best before this run
  flag text, void text,
  stats jsonb,                                                     -- what stage_smell saw
  mark text,
  hits int[], keys jsonb, pauses int[],
  foreign key (song, diff, ver) references public.stage_charts (song, diff, ver)
);
alter table public.stage_runs add column if not exists was int, add column if not exists was_at timestamptz;   -- over the first version
drop index if exists public.stage_runs_rank;
create index if not exists stage_runs_user on public.stage_runs (user_id, started_at desc);
create index if not exists stage_runs_mark on public.stage_runs (mark);

create table if not exists public.stage_bests (
  user_id uuid not null references auth.users(id) on delete cascade,
  song text not null, diff text not null, ver text not null,
  run uuid not null references public.stage_runs(id) on delete cascade,
  score int not null, acc int not null, combo int not null, miss int not null, at timestamptz not null,
  primary key (user_id, song, diff, ver)
);
create index if not exists stage_bests_rank on public.stage_bests (song, diff, ver, score desc, at);
create index if not exists stage_bests_run on public.stage_bests (run);
insert into public.stage_bests (user_id, song, diff, ver, run, score, acc, combo, miss, at)          -- runs from before this table
  select distinct on (r.user_id, r.song, r.diff, r.ver) r.user_id, r.song, r.diff, r.ver, r.id, r.score, r.acc, r.combo, r.miss, r.finished_at from public.stage_runs r
   where r.finished_at is not null and r.flag is null and r.void is null and r.score > 0 order by r.user_id, r.song, r.diff, r.ver, r.score desc, r.finished_at
  on conflict do nothing;

create table if not exists public.stage_tickets (
  id uuid primary key default gen_random_uuid(),
  song text not null, needs_ms int not null,
  started_at timestamptz not null default clock_timestamp(),
  done_at timestamptz, counted boolean not null default false
);
create index if not exists stage_tickets_started on public.stage_tickets (started_at);
create table if not exists public.stage_plays (song text not null, week date not null, n int not null default 0, primary key (song, week));

do $$
declare t text;
begin
  foreach t in array array['stage_config', 'stage_charts', 'stage_runs', 'stage_bests', 'stage_tickets', 'stage_plays'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ 2. helpers
create or replace function public.stage_cfg(p_key text) returns numeric language sql stable security definer set search_path = public as $$
  select c.value from public.stage_config c where c.key = p_key
$$;
create or replace function public.stage_is_open() returns boolean language sql stable security definer set search_path = public as $$
  select count(*) = 9 and coalesce(bool_or(c.key = 'open' and c.value = 1), false) from public.stage_config c where c.key not in ('play_day', 'opened')
$$;
-- The Monday (Seoul) of the week a moment is in.
create or replace function public.stage_week(p_at timestamptz) returns date language sql immutable set search_path = public as $$
  select date_trunc('week', p_at at time zone 'Asia/Seoul')::date
$$;

create or replace function public.stage_load_chart(p_song text, p_diff text, p_ver text, p_stones int, p_bar int, p_starts int, p_ends int, p_at int[], p_lane int[], p_kind int[], p_fin int[], p_dest int[]) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n int := cardinality(p_at);
begin
  if n = 0 or cardinality(p_lane) <> n or cardinality(p_kind) <> n or cardinality(p_fin) <> n or cardinality(p_dest) <> n then raise exception 'stage: % % does not add up', p_song, p_diff; end if;
  update public.stage_charts set live = false where song = p_song and diff = p_diff and ver <> p_ver and live;
  insert into public.stage_charts (song, diff, ver, stones, bar, starts, ends, at, lane, kind, fin, dest, total)
  values (p_song, p_diff, p_ver, p_stones, p_bar, p_starts, p_ends, p_at, p_lane, p_kind, p_fin, p_dest, n + (select count(*)::int from unnest(p_fin) f where f > 0))
  on conflict (song, diff, ver) do update set live = true, stones = excluded.stones;
  return format('%s %s %s: %s notes', p_song, p_diff, p_ver, n);
end $$;

-- Goes through a run once more. Null `why` = it adds up. The numbers follow src/lib/stage/play.ts and stageEngine.ts.
create or replace function public.stage_judge(c public.stage_charts, p_hits int[], p_keys jsonb, p_pauses int[],
  out why text, out score int, out perfect int, out great int, out good int, out miss int, out combo int, out fevers int)
language plpgsql immutable set search_path = public, pg_temp as $$
declare
  n constant int := cardinality(c.at);
  eps constant int := 300;                                         -- 3 ms: rounding
  late constant int := 100000;                                     -- a frame that took long: 1 s
  kd int[]; ku int[]; kl int[]; used boolean[]; nk int;            -- presses
  sa int[]; sb int[]; sl int[]; ns int;                            -- and where each finger was from when to when
  seen boolean[] := array_fill(false, array[2 * n]); headkey int[] := array_fill(0, array[n]); headmiss boolean[] := array_fill(true, array[n]);
  k int; i int; q int; j int; t int; dt int; own int; hit_at int; found int; p int := 1; s0 int := 1; prev int := -1000000000; back int;
  run int := 0; until bigint := -9223372036854775807; bonus int; tail boolean; paused boolean;
begin
  score := 0; perfect := 0; great := 0; good := 0; miss := 0; combo := 0; fevers := 0;
  if cardinality(p_hits) <> 4 * c.total then why := 'count'; return; end if;
  select coalesce(array_agg((x.e->>0)::int order by x.o), '{}'), array_agg((x.e->>1)::int order by x.o), array_agg((x.e->>2)::int order by x.o), count(*)::int into kd, ku, kl, nk
    from jsonb_array_elements(p_keys) with ordinality x(e, o);
  select coalesce(array_agg(g.a order by g.a), '{}'), array_agg(g.b order by g.a), array_agg(g.l order by g.a), count(*)::int into sa, sb, sl, ns from (
    select case when m.v = 2 then (x.e->>0)::int else (x.e->>(m.v - 1))::int end as a,
           coalesce((x.e->>(m.v + 1))::int, case when (x.e->>1)::int < 0 then 2147483647 else (x.e->>1)::int end) as b, (x.e->>m.v)::int as l
      from jsonb_array_elements(p_keys) x(e), lateral generate_series(2, jsonb_array_length(x.e) - 1, 2) m(v)) g;
  used := array_fill(false, array[greatest(nk, 1)]);
  -- a finger never seen coming up: at most four at each pause and at the end
  if (select count(*) from unnest(ku) u where u < 0) > 4 * (cardinality(p_pauses) + 1) then why := 'keys'; return; end if;
  back := case when cardinality(p_pauses) > 0 then 2 * c.bar else 35000 end;

  for k in 0 .. c.total - 1 loop
    q := p_hits[4 * k + 1]; j := p_hits[4 * k + 2]; t := p_hits[4 * k + 3]; dt := p_hits[4 * k + 4];
    if q is null or q < 0 or q >= 2 * n or j not between 0 and 3 or t is null or dt is null or seen[q + 1] then why := 'note'; return; end if;
    seen[q + 1] := true; i := q / 2 + 1; tail := q % 2 = 1;
    if t < prev - back then why := 'order'; return; end if;
    prev := greatest(prev, t);
    paused := exists (select 1 from unnest(p_pauses) z where abs(z - t) <= eps);

    if not tail then
      if j = 3 then
        if t < c.at[i] + 13000 - eps then why := 'miss'; return; end if;
      else
        own := abs(dt) - 1;                                         -- 0.01 ms either way: rounding
        if j < (case when own <= 4000 then 0 when own <= 8000 then 1 when own <= 13000 then 2 else 3 end) then why := 'window'; return; end if;
        own := abs(dt) + 1;                                         -- worse than the offset says only for a flick not swept: GOOD
        if j > (case when own <= 4000 then 0 when own <= 8000 then 1 else 2 end) and not (c.kind[i] = 2 and j = 2) then why := 'window'; return; end if;
        hit_at := c.at[i] + dt;
        if t < hit_at - eps or t > hit_at + (case when c.kind[i] = 2 then 28000 + late else eps end) then why := 'time'; return; end if;
        while p < nk and kd[p] < hit_at - 600000 loop p := p + 1; end loop;
        found := 0;
        for m in p .. nk loop
          exit when kd[m] > hit_at + 600000;
          if not used[m] and kl[m] = c.lane[i] and abs(kd[m] - hit_at) <= eps then found := m; exit; end if;
        end loop;
        if found = 0 then why := 'press'; return; end if;
        used[found] := true; headkey[i] := found; headmiss[i] := false;
      end if;
    else
      if c.fin[i] = 0 or not seen[q] then why := 'tail'; return; end if;   -- seen[q] = the head's place
      if j < 3 then
        if (t < c.fin[i] - 13000 - eps or t > c.fin[i] + 13000 + late) and not paused then why := 'tail'; return; end if;
        if j < 2 and headmiss[i] then why := 'tail'; return; end if;
        if j < 2 and c.kind[i] = 1 then
          if j = 1 or not (ku[headkey[i]] < 0 or ku[headkey[i]] >= c.fin[i] - 13000 - eps or paused) then why := 'hold'; return; end if;
        elsif not paused then
          while s0 < ns and sa[s0] < c.at[i] - 1500000 loop s0 := s0 + 1; end loop;
          found := 0;
          for m in s0 .. ns loop
            exit when sa[m] > c.fin[i] + 13000 + eps;
            if sb[m] >= (case when j < 2 then c.fin[i] - 13000 - eps else c.at[i] - 13000 end)
               and (sl[m] = c.dest[i] or (j = 2 and sl[m] = c.lane[i])) then found := m; exit; end if;
          end loop;
          if found = 0 then why := 'hold'; return; end if;
        end if;
      end if;
    end if;

    if j = 3 then miss := miss + 1; run := 0; until := -9223372036854775807;
    else
      run := run + 1; combo := greatest(combo, run);
      if run % 100 = 0 and t >= until then until := t + 8::bigint * c.bar; fevers := fevers + 1; end if;
      bonus := least(run, 200) * 3;
      score := score + (case j when 0 then 1200 when 1 then 840 else 400 end + bonus) * case when t < until then 2 else 1 end;
      if j = 0 then perfect := perfect + 1; elsif j = 1 then great := great + 1; else good := good + 1; end if;
    end if;
  end loop;
end $$;

-- The second look at a run that adds up. The real one is private (not in the repository); until it is loaded every run is kept
-- with the flag 'closed' and nothing is ranked. One that is already loaded is left as it is.
do $$
begin
  if to_regprocedure('public.stage_smell(public.stage_charts, int[], jsonb, int[], bigint)') is null then
    execute 'create function public.stage_smell(c public.stage_charts, p_hits int[], p_keys jsonb, p_pauses int[], p_wall_ms bigint) returns jsonb
      language sql stable security definer set search_path = public, pg_temp as ''select jsonb_build_object(''''flag'''', ''''closed'''')''';
  end if;
end $$;

-- Everybody's best run on the charts of today, with the place.
create or replace function public.stage_best_rows(p_song text default null, p_diff text default null)
returns table(song text, diff text, user_id uuid, score int, acc int, combo int, miss int, at timestamptz, rnk int)
language sql stable security definer set search_path = public as $$
  select b.song, b.diff, b.user_id, b.score, b.acc, b.combo, b.miss, b.at, (row_number() over (partition by b.song, b.diff order by b.score desc, b.at, b.user_id))::int
    from public.stage_bests b join public.stage_charts c on c.song = b.song and c.diff = b.diff and c.ver = b.ver and c.live join public.profiles p on p.id = b.user_id
   where p.show_in_hall and (p_song is null or b.song = p_song) and (p_diff is null or b.diff = p_diff)
$$;
create or replace function public.stage_total_rows()
returns table(user_id uuid, total bigint, albums int, rnk int)
language sql stable security definer set search_path = public as $$
  select b.user_id, sum(b.score), count(*)::int, (row_number() over (order by sum(b.score) desc, max(b.at), b.user_id))::int from public.stage_best_rows(null, 'hard') b group by b.user_id
$$;
-- A member's best run is taken over again from the runs that count.
create or replace function public.stage_rebest(p_user uuid, p_song text, p_diff text, p_ver text) returns void
language sql volatile security definer set search_path = public as $$
  delete from public.stage_bests b where b.user_id = p_user and b.song = p_song and b.diff = p_diff and b.ver = p_ver;
  insert into public.stage_bests (user_id, song, diff, ver, run, score, acc, combo, miss, at)
  select r.user_id, r.song, r.diff, r.ver, r.id, r.score, r.acc, r.combo, r.miss, r.finished_at from public.stage_runs r
   where r.user_id = p_user and r.song = p_song and r.diff = p_diff and r.ver = p_ver and r.finished_at is not null and r.flag is null and r.void is null and r.score > 0
   order by r.score desc, r.finished_at limit 1;
$$;
-- gradeOf in src/lib/stage/play.ts
create or replace function public.stage_grade(p_acc int) returns text language sql immutable set search_path = public as $$
  select case when p_acc >= 9500 then 'S' when p_acc >= 8800 then 'A' when p_acc >= 7800 then 'B' when p_acc >= 6000 then 'C' else 'D' end
$$;
create or replace function public.stage_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- Old presses go; so do runs that were never finished, and old tickets.
create or replace function public.stage_prune() returns void language sql volatile security definer set search_path = public as $$
  delete from public.stage_runs r where r.finished_at is null and r.started_at < now() - interval '2 days';
  delete from public.stage_tickets k where k.started_at < now() - case when k.counted then interval '60 days' else interval '2 days' end;
  update public.stage_runs r set hits = null, keys = null, pauses = null
   where r.hits is not null and r.flag is null and r.void is null and r.finished_at < now() - interval '30 days' and not exists (select 1 from public.stage_bests b where b.run = r.id);
$$;

-- ------------------------------------------------------------------ 3. what the page calls
-- A ticket for a play. For a member whose chart is the one of today it is a run for the ranking as well, under the same id.
create or replace function public.stage_start(p_song text, p_diff text, p_ver text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v uuid := gen_random_uuid(); ms int;
begin
  select (c.ends - c.starts) / 100 into ms from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.live;
  if ms is null then raise exception 'chart'; end if;
  if not public.rate_ok(coalesce('stage_start:' || uid, public.rate_ip_key('stage_start')), case when uid is null then 600 else 120 end, interval '1 hour') then raise exception 'rate'; end if;
  insert into public.stage_tickets (id, song, needs_ms) values (v, p_song, ms);
  if uid is not null and public.stage_is_open() and exists (select 1 from public.profiles p where p.id = uid)
     and exists (select 1 from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.ver = p_ver and c.live) then
    insert into public.stage_runs (id, user_id, song, diff, ver) values (v, uid, p_song, p_diff, p_ver);
  end if;
  return v;
end $$;

create or replace function public.stage_count(p_song text, p_at timestamptz) returns void language sql volatile security definer set search_path = public as $$
  insert into public.stage_plays (song, week, n) values (p_song, public.stage_week(p_at), 1) on conflict (song, week) do update set n = public.stage_plays.n + 1
$$;
-- The song was played to its end. Once a ticket, not sooner than the song lasts, and only so many a day for one hand.
create or replace function public.stage_done(p_ticket uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare k public.stage_tickets; at_ timestamptz := clock_timestamp(); early numeric := public.stage_cfg('clock_ms'); most numeric := public.stage_cfg('play_day'); ok boolean;
begin
  select * into k from public.stage_tickets x where x.id = p_ticket and x.done_at is null for update;
  if not found or early is null or most is null or at_ > k.started_at + interval '1 hour' or at_ < k.started_at + (k.needs_ms - early) * interval '1 millisecond' then return; end if;
  ok := public.rate_ok(coalesce('stage_play:' || k.song || ':' || auth.uid(), public.rate_ip_key('stage_play:' || k.song)), most::int, interval '1 day');
  update public.stage_tickets x set done_at = at_, counted = ok where x.id = k.id;
  if ok then perform public.stage_count(k.song, at_); end if;
  if random() < 0.01 then perform public.stage_prune(); end if;
end $$;

-- How a finished run stands. `best`: it is the member's best one. `up`: places gained by it, null for the first one. `gap`: points to
-- the one above. `overall`: the place in 종합, for 어려움. `rewards`: given for it just now.
drop function if exists public.stage_told(public.stage_runs, text[]);
create or replace function public.stage_told(r public.stage_runs, p_rewards text[] default '{}') returns jsonb
language sql stable security definer set search_path = public as $$
  with b as materialized (select * from public.stage_best_rows(r.song, r.diff)), m as (select * from b where b.user_id = r.user_id),
       mine as (select exists (select 1 from public.stage_bests x where x.run = r.id) as yes)
  select jsonb_build_object('ranked', r.flag is null and r.void is null, 'score', r.score, 'acc', r.acc, 'rank', (select m.rnk from m), 'players', (select count(*)::int from b), 'best', (select yes from mine),
    'up', case when r.was is not null and (select yes from mine) then (select 1 + count(*) from b where b.user_id <> r.user_id and (b.score > r.was or b.score = r.was and b.at < r.was_at)) - (select m.rnk from m) end,
    'gap', (select b.score - m.score from b, m where b.rnk = m.rnk - 1),
    'overall', case when r.diff = 'hard' then (select jsonb_build_object('rank', x.rnk, 'players', x.n) from (select w.user_id, w.rnk, (count(*) over ())::int as n from public.stage_total_rows() w) x where x.user_id = r.user_id) end,
    'rewards', to_jsonb(p_rewards), 'icons', to_jsonb(p_rewards))                                   -- icons: for a page opened before this
$$;

create or replace function public.stage_finish(p_run uuid, p_hits int[], p_keys jsonb, p_pauses int[]) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.stage_runs; c public.stage_charts; v record; s jsonb; at_ timestamptz := clock_timestamp(); m text; got text[] := '{}'; f text; had public.stage_bests;
begin
  select * into r from public.stage_runs x where x.id = p_run and x.user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return public.stage_told(r); end if;      -- asked again after a bad line
  if at_ > r.started_at + interval '1 hour' then raise exception 'late'; end if;
  if not public.stage_is_open() then raise exception 'closed'; end if;
  select * into c from public.stage_charts x where x.song = r.song and x.diff = r.diff and x.ver = r.ver;
  if p_hits is null or p_keys is null or jsonb_typeof(p_keys) <> 'array' or jsonb_array_length(p_keys) > 6 * c.total + 200 or length(p_keys::text) > 600000 or coalesce(cardinality(p_pauses), 0) > 200 then raise exception 'bad: size'; end if;
  p_pauses := coalesce(p_pauses, '{}');
  begin
    select * into v from public.stage_judge(c, p_hits, p_keys, p_pauses);
    s := public.stage_smell(c, p_hits, p_keys, p_pauses, (extract(epoch from at_ - r.started_at) * 1000)::bigint);
  exception when others then raise exception 'bad: shape'; end;
  if v.why is not null then raise exception 'bad: %', v.why; end if;

  select md5(string_agg(p_hits[4 * k + 4]::text, ',' order by p_hits[4 * k + 1])) into m from generate_series(0, c.total - 1) k where p_hits[4 * k + 2] < 3;
  f := coalesce(s->>'flag', case when v.perfect + v.great + v.good >= 50 and exists (select 1 from public.stage_runs o where o.mark = m) then 'copy' end);
  perform pg_advisory_xact_lock(hashtextextended('stage:' || uid, 0));         -- one run of a member at a time
  select * into had from public.stage_bests b where b.user_id = uid and b.song = r.song and b.diff = r.diff and b.ver = r.ver;
  update public.stage_runs x set finished_at = at_, score = v.score, acc = (v.perfect * 100 + v.great * 70 + v.good * 35) * 100 / c.total,
         perfect = v.perfect, great = v.great, good = v.good, miss = v.miss, combo = v.combo, fevers = v.fevers, was = had.score, was_at = had.at, flag = f, stats = s, mark = m, hits = p_hits, keys = p_keys, pauses = p_pauses
   where x.id = r.id returning x.* into r;
  if f is null then
    insert into public.stage_bests as b (user_id, song, diff, ver, run, score, acc, combo, miss, at) select uid, r.song, r.diff, r.ver, r.id, r.score, r.acc, r.combo, r.miss, r.finished_at where r.score > 0
      on conflict (user_id, song, diff, ver) do update set run = excluded.run, score = excluded.score, acc = excluded.acc, combo = excluded.combo, miss = excluded.miss, at = excluded.at where b.score < excluded.score;
    if to_regprocedure('public.stage_grant_rewards(uuid, text, text, integer, text)') is not null then
      begin
        execute 'select public.stage_grant_rewards($1, $2, $3, $4, $5)' into got using uid, r.song, r.diff, c.stones, public.stage_grade(r.acc);
      exception when others then raise warning 'stage_grant_rewards: %', sqlerrm;
      end;
    end if;
  end if;
  return public.stage_told(r, coalesce(got, '{}'));
end $$;

-- The first 20 of an album at a difficulty, and me.
create or replace function public.stage_board(p_song text, p_diff text) returns jsonb
language sql stable security definer set search_path = public as $$
  with r as materialized (select * from public.stage_best_rows(p_song, p_diff) where p_song is not null and p_diff is not null and public.stage_is_open()),
       o as (select r.rnk, r.user_id, jsonb_build_object('rank', r.rnk, 'name', public.stage_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'score', r.score, 'acc', r.acc, 'full', r.miss = 0,
                                                         'me', coalesce(r.user_id = auth.uid(), false)) as j from r where r.rnk <= 20 or r.user_id = auth.uid())
  select jsonb_build_object('open', public.stage_is_open(), 'players', (select count(*)::int from r), 'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = auth.uid()))
$$;
create or replace function public.stage_total() returns jsonb
language sql stable security definer set search_path = public as $$
  with r as materialized (select * from public.stage_total_rows() where public.stage_is_open()),
       o as (select r.rnk, r.user_id, jsonb_build_object('rank', r.rnk, 'name', public.stage_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'score', r.total, 'albums', r.albums,
                                                         'me', coalesce(r.user_id = auth.uid(), false)) as j from r where r.rnk <= 20 or r.user_id = auth.uid())
  select jsonb_build_object('open', public.stage_is_open(), 'players', (select count(*)::int from r), 'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = auth.uid()),
                            'mine', (select coalesce(jsonb_object_agg(b.song, b.score), '{}'::jsonb) from public.stage_bests b join public.stage_charts c on c.song = b.song and c.diff = b.diff and c.ver = b.ver and c.live
                                      where b.user_id = auth.uid() and b.diff = 'hard'))
$$;

-- 인기차트: this week, last week and all plays of every album. The page works out the places (src/lib/stage/popular.ts).
create or replace function public.stage_popular_at(p_now timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
  with w as (select public.stage_week(p_now) as now)
  select jsonb_build_object('week', w.now, 'songs', (select coalesce(jsonb_agg(jsonb_build_object('song', x.song, 'week', x.this, 'last', x.last, 'total', x.total) order by x.song), '[]'::jsonb) from (
      select c.song, coalesce(sum(p.n) filter (where p.week = w.now), 0)::int as this, coalesce(sum(p.n) filter (where p.week = w.now - 7), 0)::int as last, coalesce(sum(p.n) filter (where p.week <= w.now), 0)::int as total
        from (select distinct song from public.stage_charts where live) c left join public.stage_plays p on p.song = c.song group by c.song) x)) from w
$$;
create or replace function public.stage_popular() returns jsonb language sql stable security definer set search_path = public as $$ select public.stage_popular_at(now()) $$;

-- ------------------------------------------------------------------ 4. for the operator (psql only)
create or replace function public.stage_watch(p_days integer default 1)
returns table(run uuid, nickname text, song text, diff text, score int, acc int, miss int, stats jsonb, flag text, void text, member_days int, at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, public.stage_nick(r.user_id), r.song, r.diff, r.score, r.acc, r.miss, r.stats - 'flag', r.flag, r.void, (r.finished_at::date - u.created_at::date), r.finished_at
    from public.stage_runs r join auth.users u on u.id = r.user_id where r.finished_at > now() - p_days * interval '1 day' order by (r.flag is not null) desc, r.song, r.diff, r.score desc
$$;
create or replace function public.stage_void_run(p_run uuid) returns void language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.stage_runs;
begin
  update public.stage_runs set void = 'operator' where id = p_run returning * into r;
  if exists (select 1 from public.stage_bests b where b.run = p_run) then perform public.stage_rebest(r.user_id, r.song, r.diff, r.ver); end if;
end $$;
-- The moment of the public opening: plays before it leave the 인기차트. Run it then or up to 50 days later; again to move it.
create or replace function public.stage_open_at(p_at timestamptz) returns text language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n bigint;
begin
  if p_at is null or p_at > clock_timestamp() or p_at < clock_timestamp() - interval '50 days' then raise exception 'stage: the opening must be now or up to 50 days ago'; end if;
  lock table public.stage_plays in share row exclusive mode;
  insert into public.stage_config (key, value) values ('opened', extract(epoch from p_at)) on conflict (key) do update set value = excluded.value;
  delete from public.stage_plays;
  insert into public.stage_plays (song, week, n) select k.song, public.stage_week(k.done_at), count(*)::int from public.stage_tickets k where k.counted and k.done_at >= p_at group by 1, 2;
  select coalesce(sum(x.n), 0) into n from public.stage_plays x;
  return format('counting from %s: %s plays', p_at, n);
end $$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('stage_cfg', 'stage_is_open', 'stage_week', 'stage_load_chart', 'stage_judge', 'stage_smell', 'stage_best_rows',
    'stage_total_rows', 'stage_rebest', 'stage_nick', 'stage_grade', 'stage_prune', 'stage_start', 'stage_count', 'stage_done', 'stage_told', 'stage_finish', 'stage_board', 'stage_total', 'stage_popular_at', 'stage_popular', 'stage_watch', 'stage_void_run', 'stage_open_at') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.stage_start(text, text, text), public.stage_done(uuid), public.stage_board(text, text), public.stage_total(), public.stage_popular() to anon, authenticated;
grant execute on function public.stage_finish(uuid, int[], jsonb, int[]) to authenticated;

commit;
notify pgrst, 'reload schema';
