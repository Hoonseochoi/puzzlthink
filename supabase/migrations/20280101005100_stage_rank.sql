-- PUZZLSTAGE (퍼즐스테이지): the ranking of each album at each difficulty, and the points over all of them.
--
-- 1. Charts (stage_charts): the notes of every album and difficulty, loaded by hand from the repository
--    (npx tsx scripts/stage/charts.ts). `ver` is made from the notes. A run names the ver it was played on; only runs on the
--    live ver are ranked, so nothing played on an older chart, and no record kept in a browser, ever gets in.
-- 2. A run: stage_start when the song starts, stage_finish with every judgement and every press at its end. The page's own
--    score is not even sent. The server goes through the judgements once more (stage_judge): each note once, each hit with a
--    press in its lane at that moment, PERFECT only inside its window, a hold only while a finger was down. Combo, fever,
--    score and accuracy are computed here with the rules of src/lib/stage/play.ts. What does not add up is refused.
-- 3. Fairness: stage_smell looks at a run that does add up for what no hand does: too even, the same offset again and again,
--    presses all alike, faster or slower than the song, a copy of an earlier run. Such a run is kept with a flag, not ranked,
--    and earns nothing. The limits are in stage_config and are NOT in the repository; while one is missing the ranking is
--    closed. stage_watch() lists runs with these numbers, stage_void_run() takes one out.
-- 4. Ranking: each member's best run; score, then accuracy, then who was first. Hidden members (show_in_hall) are not listed.
-- 5. 종합 순위: each member's best 어려움 (hard) score of every album, added up as it is, no weighting. Ties: more albums, then
--    who got there first.
-- 6. Icons: after each run that counts, public.stage_grant_icons (…005000_stage_icons.sql) is called when it exists, with the
--    stones the chart was loaded with and the grade worked out here. An error in it is only a warning. The two files may be
--    applied in either order.
-- 7. Presses and judgements are kept for a member's best runs and for flagged ones; of the others for 30 days (stage_prune).
--
-- An account that is deleted takes its runs along (foreign key). The lists shared by all games (기록실, 홈, game_results …) are
-- not touched here: they come with the public launch.
-- Not applied automatically. Running it twice changes nothing. Then the charts, then the private settings; then RANK_ON in
-- src/lib/stage/rank.ts. Off at once: delete from public.stage_config where key = 'open';
begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.stage_config (
  key text primary key check (key in ('open', 'sd_min', 'same_max', 'tap_min', 'tap_sd_min', 'lane_min', 'clock_ms', 'slow_ms', 'pause_max')),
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
  flag text, void text,
  stats jsonb,                                                     -- what stage_smell saw
  mark text,                                                       -- md5 of the offsets: finds copies
  hits int[], keys jsonb, pauses int[],
  foreign key (song, diff, ver) references public.stage_charts (song, diff, ver)
);
create index if not exists stage_runs_rank on public.stage_runs (song, diff, ver, user_id, score desc) where finished_at is not null and flag is null and void is null;
create index if not exists stage_runs_user on public.stage_runs (user_id, started_at desc);
create index if not exists stage_runs_mark on public.stage_runs (mark);

do $$
declare t text;
begin
  foreach t in array array['stage_config', 'stage_charts', 'stage_runs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ 2. helpers
create or replace function public.stage_cfg(p_key text) returns numeric language sql stable security definer set search_path = public as $$
  select c.value from public.stage_config c where c.key = p_key
$$;
create or replace function public.stage_is_open() returns boolean language sql stable security definer set search_path = public as $$
  select count(*) = 9 and coalesce(bool_or(c.key = 'open' and c.value = 1), false) from public.stage_config c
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

-- What a hand cannot do. Returns the numbers, and the first limit that is broken in `flag`.
create or replace function public.stage_smell(c public.stage_charts, p_hits int[], p_keys jsonb, p_pauses int[], p_wall_ms bigint) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare n int; sd numeric; same numeric; tap numeric; tap_sd numeric; quick int; song_ms bigint := (c.ends - c.starts) / 100; f text;
begin
  with h as (select p_hits[4 * k + 4] / 100.0 as dt from generate_series(0, cardinality(p_hits) / 4 - 1) k where p_hits[4 * k + 1] % 2 = 0 and p_hits[4 * k + 2] < 3)
  select count(*), stddev_pop(h.dt), (select max(g.c)::numeric from (select count(*) as c from h group by round(h.dt, 1)) g) / nullif(count(*), 0) into n, sd, same from h;
  with x as (select (e->>0)::int as d, (e->>1)::int as u, (e->>2)::int as l from jsonb_array_elements(p_keys) e),
       y as (select x.*, x.d - lag(x.d) over (partition by x.l order by x.d) as gap from x)
  select percentile_cont(0.5) within group (order by (y.u - y.d) / 100.0) filter (where y.u >= 0 and y.u - y.d < 30000), stddev_pop((y.u - y.d) / 100.0) filter (where y.u >= 0 and y.u - y.d < 30000),
         count(*) filter (where y.gap < public.stage_cfg('lane_min') * 100) into tap, tap_sd, quick from y;
  if n >= 50 then
    f := case when sd < public.stage_cfg('sd_min') then 'even' when same > public.stage_cfg('same_max') then 'same'
              when tap < public.stage_cfg('tap_min') or tap_sd < public.stage_cfg('tap_sd_min') then 'tap' when quick > n / 20 then 'lane' end;
  end if;
  f := coalesce(f, case when p_wall_ms < song_ms - public.stage_cfg('clock_ms') then 'clock'
                        when cardinality(p_pauses) = 0 and p_wall_ms > song_ms + public.stage_cfg('slow_ms') then 'slow'
                        when cardinality(p_pauses) > public.stage_cfg('pause_max') then 'pauses' end);
  return jsonb_build_object('n', n, 'sd', round(sd, 2), 'same', round(same, 3), 'tap', round(tap, 1), 'tap_sd', round(tap_sd, 1), 'quick', quick, 'wall', p_wall_ms, 'pauses', cardinality(p_pauses), 'flag', f);
end $$;

-- Everybody's best run on the charts of today, with the place.
create or replace function public.stage_best_rows(p_song text default null, p_diff text default null)
returns table(song text, diff text, user_id uuid, score int, acc int, combo int, miss int, at timestamptz, rnk int)
language sql stable security definer set search_path = public as $$
  with b as (
    select distinct on (r.song, r.diff, r.user_id) r.song, r.diff, r.user_id, r.score, r.acc, r.combo, r.miss, r.finished_at
      from public.stage_runs r join public.stage_charts c on c.song = r.song and c.diff = r.diff and c.ver = r.ver and c.live
     where r.finished_at is not null and r.flag is null and r.void is null and r.score > 0 and (p_song is null or r.song = p_song) and (p_diff is null or r.diff = p_diff)
     order by r.song, r.diff, r.user_id, r.score desc, r.acc desc, r.finished_at
  )
  select b.song, b.diff, b.user_id, b.score, b.acc, b.combo, b.miss, b.finished_at, (row_number() over (partition by b.song, b.diff order by b.score desc, b.acc desc, b.finished_at, b.user_id))::int
    from b join public.profiles p on p.id = b.user_id where p.show_in_hall
$$;
create or replace function public.stage_total_rows()
returns table(user_id uuid, total bigint, albums int, rnk int)
language sql stable security definer set search_path = public as $$
  select b.user_id, sum(b.score), count(*)::int, (row_number() over (order by sum(b.score) desc, count(*) desc, max(b.at), b.user_id))::int from public.stage_best_rows(null, 'hard') b group by b.user_id
$$;
-- gradeOf in src/lib/stage/play.ts
create or replace function public.stage_grade(p_acc int) returns text language sql immutable set search_path = public as $$
  select case when p_acc >= 9500 then 'S' when p_acc >= 8800 then 'A' when p_acc >= 7800 then 'B' when p_acc >= 6000 then 'C' else 'D' end
$$;
create or replace function public.stage_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- Old presses go; so do runs that were never finished.
create or replace function public.stage_prune() returns void language sql volatile security definer set search_path = public as $$
  delete from public.stage_runs r where r.finished_at is null and r.started_at < now() - interval '2 days';
  update public.stage_runs r set hits = null, keys = null, pauses = null
   where r.hits is not null and r.flag is null and r.void is null and r.finished_at < now() - interval '30 days'
     and exists (select 1 from public.stage_runs o where o.user_id = r.user_id and o.song = r.song and o.diff = r.diff and o.ver = r.ver and o.flag is null and o.void is null and o.score > r.score);
$$;

-- ------------------------------------------------------------------ 3. what the page calls
create or replace function public.stage_start(p_song text, p_diff text, p_ver text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v uuid;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if not public.stage_is_open() then raise exception 'closed'; end if;
  if not exists (select 1 from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.ver = p_ver and c.live) then raise exception 'chart'; end if;
  if not public.rate_ok('stage_start:' || uid, 120, interval '1 hour') then raise exception 'rate'; end if;
  insert into public.stage_runs (user_id, song, diff, ver) values (uid, p_song, p_diff, p_ver) returning id into v;
  return v;
end $$;

-- How a finished run stands. `best`: it is the member's best one. `icons`: given for it just now.
create or replace function public.stage_told(r public.stage_runs, p_icons text[] default '{}') returns jsonb
language sql stable security definer set search_path = public as $$
  with b as materialized (select * from public.stage_best_rows(r.song, r.diff)), m as (select * from b where b.user_id = r.user_id)
  select jsonb_build_object('ranked', r.flag is null and r.void is null, 'score', r.score, 'acc', r.acc, 'rank', (select m.rnk from m), 'players', (select count(*)::int from b),
                            'best', r.flag is null and r.void is null and coalesce((select m.at = r.finished_at from m), false), 'icons', to_jsonb(p_icons))
$$;

create or replace function public.stage_finish(p_run uuid, p_hits int[], p_keys jsonb, p_pauses int[]) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.stage_runs; c public.stage_charts; v record; s jsonb; at_ timestamptz := clock_timestamp(); m text; got text[] := '{}'; f text;
begin
  select * into r from public.stage_runs x where x.id = p_run and x.user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return public.stage_told(r); end if;      -- asked again after a bad line
  if at_ > r.started_at + interval '1 hour' then raise exception 'late'; end if;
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
  update public.stage_runs x set finished_at = at_, score = v.score, acc = (v.perfect * 100 + v.great * 70 + v.good * 35) * 100 / c.total,
         perfect = v.perfect, great = v.great, good = v.good, miss = v.miss, combo = v.combo, fevers = v.fevers, flag = f, stats = s, mark = m, hits = p_hits, keys = p_keys, pauses = p_pauses
   where x.id = r.id returning x.* into r;
  if f is null and to_regprocedure('public.stage_grant_icons(uuid, text, text, integer, text)') is not null then
    begin
      execute 'select public.stage_grant_icons($1, $2, $3, $4, $5)' into got
        using uid, r.song, r.diff, c.stones, public.stage_grade(r.acc);
    exception when others then raise warning 'stage_grant_icons: %', sqlerrm;
    end;
  end if;
  if random() < 0.01 then perform public.stage_prune(); end if;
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
                            'me', (select o.j from o where o.user_id = auth.uid()))
$$;

-- My highest grade at each album and difficulty: opens the skins in 작업실 on another device.
create or replace function public.stage_mine() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('song', x.song, 'diff', x.diff, 'grade', public.stage_grade(x.acc))), '[]'::jsonb)
    from (select r.song, r.diff, max(r.acc) as acc from public.stage_runs r where r.user_id = auth.uid() and r.finished_at is not null and r.flag is null and r.void is null group by r.song, r.diff) x
$$;

-- ------------------------------------------------------------------ 4. for the operator (psql only)
create or replace function public.stage_watch(p_days integer default 1)
returns table(run uuid, nickname text, song text, diff text, score int, acc int, miss int, stats jsonb, flag text, void text, member_days int, at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, public.stage_nick(r.user_id), r.song, r.diff, r.score, r.acc, r.miss, r.stats - 'flag', r.flag, r.void, (r.finished_at::date - u.created_at::date), r.finished_at
    from public.stage_runs r join auth.users u on u.id = r.user_id where r.finished_at > now() - p_days * interval '1 day' order by (r.flag is not null) desc, r.song, r.diff, r.score desc
$$;
create or replace function public.stage_void_run(p_run uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.stage_runs set void = 'operator' where id = p_run
$$;

revoke all on function public.stage_cfg(text), public.stage_is_open(), public.stage_load_chart(text, text, text, int, int, int, int, int[], int[], int[], int[], int[]), public.stage_judge(public.stage_charts, int[], jsonb, int[]),
  public.stage_smell(public.stage_charts, int[], jsonb, int[], bigint), public.stage_best_rows(text, text), public.stage_total_rows(), public.stage_nick(uuid), public.stage_grade(int), public.stage_mine(), public.stage_prune(), public.stage_told(public.stage_runs, text[]),
  public.stage_start(text, text, text), public.stage_finish(uuid, int[], jsonb, int[]), public.stage_board(text, text), public.stage_total(), public.stage_watch(integer), public.stage_void_run(uuid) from public, anon, authenticated;
grant execute on function public.stage_board(text, text), public.stage_total() to anon, authenticated;
grant execute on function public.stage_mine(), public.stage_start(text, text, text), public.stage_finish(uuid, int[], jsonb, int[]) to authenticated;

commit;
notify pgrst, 'reload schema';
