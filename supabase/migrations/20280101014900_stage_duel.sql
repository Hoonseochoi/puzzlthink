-- PUZZLSTAGE (퍼즐스테이지): 친구대전 랭킹 (1:1 duels between two members).
--
-- Not applied automatically. Needs 20280101005100_stage_rank.sql. Running it twice changes nothing. Until it is applied a duel can be
-- played all the same; only the points and the ranking are missing.
--
-- 1. A duel is two runs (stage_runs) under one id. The browser of the one whose room it is makes the id when both are ready; each
--    player ties the run of theirs to it at the start (stage_duel_join): the same chart, at the same time, two different members.
-- 2. Nobody sends a result. It is read from the two runs once the server has scored them (stage_finish), the same runs that
--    count for the album ranking. Somebody who never finishes has lost, a minute after the song could have been over.
--    A run that is not ranked makes the duel count for nobody.
-- 3. Points: 3 for a win, 1 each for a draw, 0 for a loss. The same two members get points for the first five duels of a day (Seoul).
--    A week starts on Monday 00:00 in Seoul (stage_week).
-- 4. stage_duel_told: how my duel stands. stage_duel_board: this week's or all-time places. stage_duel_versus: me against one member.
--    Members who do not show in the rankings (profiles.show_in_hall) are left out of the board; their friends still get their points.
begin;
set local lock_timeout = '4s';

create table if not exists public.stage_duels (
  id uuid primary key,
  song text not null, diff text not null, ver text not null,
  a uuid not null references auth.users(id) on delete cascade,
  b uuid references auth.users(id) on delete cascade,
  run_a uuid not null, run_b uuid,                                 -- no foreign key: unfinished runs are cleared away after two days
  at timestamptz not null default clock_timestamp(),
  settled_at timestamptz,
  win smallint check (win between -1 and 2),                       -- 1 a, 2 b, 0 a draw, -1 does not count; null = not known yet
  points boolean not null default false                            -- one of the first five of the day for these two
);
create index if not exists stage_duels_a on public.stage_duels (a, at desc);
create index if not exists stage_duels_b on public.stage_duels (b, at desc);
create index if not exists stage_duels_open on public.stage_duels (at) where win is null;
create index if not exists stage_duels_points on public.stage_duels (at) where points;
create unique index if not exists stage_duels_run_a on public.stage_duels (run_a);
create unique index if not exists stage_duels_run_b on public.stage_duels (run_b);
alter table public.stage_duels enable row level security;
revoke all on table public.stage_duels from public, anon, authenticated;

-- My run of this song is one side of duel `p_duel`. True once both sides are there. Asked again it says the same.
create or replace function public.stage_duel_join(p_duel uuid, p_run uuid) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.stage_runs; d public.stage_duels; now_ timestamptz := clock_timestamp();
begin
  if uid is null then raise exception 'sign_in'; end if;
  select * into r from public.stage_runs x where x.id = p_run and x.user_id = uid and x.finished_at is null and x.started_at > now_ - interval '40 seconds';
  if p_duel is null or not found then raise exception 'not_found'; end if;
  if not public.rate_ok('stage_duel:' || uid, 120, interval '1 hour') then raise exception 'rate'; end if;
  insert into public.stage_duels (id, song, diff, ver, a, run_a, at) values (p_duel, r.song, r.diff, r.ver, uid, r.id, r.started_at) on conflict do nothing;
  select * into d from public.stage_duels x where x.id = p_duel for update;
  if not found then raise exception 'not_found'; end if;                       -- this run is in another duel already
  if d.a = uid then return d.b is not null; end if;
  if d.b is not null then
    if d.b = uid then return true; end if;
    raise exception 'closed';
  end if;
  if (d.song, d.diff, d.ver) is distinct from (r.song, r.diff, r.ver) or abs(extract(epoch from r.started_at - d.at)) > 30
     or exists (select 1 from public.stage_duels x where x.run_a = r.id or x.run_b = r.id) then raise exception 'closed'; end if;
  update public.stage_duels x set b = uid, run_b = r.id where x.id = p_duel;
  return true;
end $$;

-- Reads the result from the two runs, if it is known by now.
create or replace function public.stage_duel_settle(p_duel uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare d public.stage_duels; x public.stage_runs; y public.stage_runs; now_ timestamptz := clock_timestamp(); over_ timestamptz; w smallint; ok boolean;
begin
  select * into d from public.stage_duels k where k.id = p_duel and k.win is null for update;
  if not found then return; end if;
  select d.at + ((c.ends - c.starts) / 100 + 60000) * interval '1 millisecond' into over_ from public.stage_charts c where c.song = d.song and c.diff = d.diff and c.ver = d.ver;
  over_ := coalesce(over_, d.at + interval '10 minutes');
  select * into x from public.stage_runs k where k.id = d.run_a and k.finished_at is not null;
  select * into y from public.stage_runs k where k.id = d.run_b and k.finished_at is not null;
  if d.b is null then
    if now_ < over_ then return; end if;
    w := -1;                                                                  -- the friend was not signed in
  elsif x.id is null or y.id is null then
    if now_ < over_ then return; end if;
    w := case when x.id is not null then case when x.flag is null and x.void is null and x.score > 0 then 1 else -1 end
              when y.id is not null then case when y.flag is null and y.void is null and y.score > 0 then 2 else -1 end else -1 end;
  elsif x.flag is not null or x.void is not null or y.flag is not null or y.void is not null or greatest(x.score, y.score) = 0 then w := -1;
  else w := case when x.score > y.score then 1 when x.score < y.score then 2 else 0 end;
  end if;
  if w >= 0 then
    perform pg_advisory_xact_lock(hashtextextended('stage_duel:' || least(d.a, d.b) || greatest(d.a, d.b), 0));
    ok := (select count(*) < 5 from public.stage_duels k where k.points and least(k.a, k.b) = least(d.a, d.b) and greatest(k.a, k.b) = greatest(d.a, d.b) and k.a in (d.a, d.b)
             and (k.at at time zone 'Asia/Seoul')::date = (d.at at time zone 'Asia/Seoul')::date);
  end if;
  update public.stage_duels k set win = w, points = coalesce(ok, false), settled_at = now_ where k.id = p_duel;
end $$;
-- Those whose page never asked.
create or replace function public.stage_duel_settle_old() returns void language sql volatile security definer set search_path = public as $$
  select public.stage_duel_settle(x.id) from (select d.id from public.stage_duels d where d.win is null and d.at < now() - interval '12 minutes' order by d.at limit 200) x
$$;

create or replace function public.stage_duel_rows(p_week boolean)
returns table(user_id uuid, points int, win int, draw int, loss int, rnk int)
language sql stable security definer set search_path = public as $$
  with g as (select d.at, v.who, v.me, d.win from public.stage_duels d, lateral (values (d.a, 1), (d.b, 2)) v(who, me)
              where d.points and (not p_week or d.at >= public.stage_week(now())::timestamp at time zone 'Asia/Seoul')),
       s as (select g.who, (3 * count(*) filter (where g.win = g.me) + count(*) filter (where g.win = 0))::int as p, (count(*) filter (where g.win = g.me))::int as w,
                    (count(*) filter (where g.win = 0))::int as d, (count(*) filter (where g.win > 0 and g.win <> g.me))::int as l, max(g.at) as last from g group by g.who)
  select s.who, s.p, s.w, s.d, s.l, (row_number() over (order by s.p desc, s.w desc, s.l, s.last, s.who))::int from s join public.profiles p on p.id = s.who where p.show_in_hall and s.p > 0
$$;

-- Me against one member, over all time.
create or replace function public.stage_duel_versus(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('win', count(*) filter (where d.win = case when d.a = auth.uid() then 1 else 2 end), 'draw', count(*) filter (where d.win = 0),
                            'loss', count(*) filter (where d.win = case when d.a = auth.uid() then 2 else 1 end))
    from public.stage_duels d where d.win >= 0 and auth.uid() is not null and p_user is distinct from auth.uid() and ((d.a = auth.uid() and d.b = p_user) or (d.b = auth.uid() and d.a = p_user))
$$;

-- How a duel of mine stands. state: 'wait' (the friend's run is not in), 'guest' (the friend is not a member), 'out' (does not count), 'done'.
create or replace function public.stage_duel_told(p_duel uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); d public.stage_duels; me int; other uuid;
begin
  if uid is null then raise exception 'sign_in'; end if;
  perform 1 from public.stage_duels x where x.id = p_duel and uid in (x.a, x.b);
  if not found then raise exception 'not_found'; end if;
  perform public.stage_duel_settle(p_duel);
  select * into d from public.stage_duels x where x.id = p_duel;
  me := case when d.a = uid then 1 else 2 end; other := case me when 1 then d.b else d.a end;
  if d.b is null then return jsonb_build_object('state', 'guest'); end if;
  if d.win is null then return jsonb_build_object('state', 'wait'); end if;
  if d.win < 0 then return jsonb_build_object('state', 'out'); end if;
  return jsonb_build_object('state', 'done', 'counted', d.points, 'points', case when not d.points then 0 when d.win = me then 3 when d.win = 0 then 1 else 0 end,
    'versus', public.stage_duel_versus(other),
    'week', (select jsonb_build_object('rank', r.rnk, 'points', r.points, 'players', (select count(*)::int from public.stage_duel_rows(true))) from public.stage_duel_rows(true) r where r.user_id = uid));
end $$;

-- The first 20 and me. p_period: 'week' or 'all'.
create or replace function public.stage_duel_board(p_period text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  perform public.stage_duel_settle_old();
  return (with r as materialized (select * from public.stage_duel_rows(p_period is distinct from 'all') where public.stage_is_open()),
       o as (select r.rnk, r.user_id, jsonb_build_object('rank', r.rnk, 'name', public.stage_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'points', r.points, 'win', r.win, 'draw', r.draw, 'loss', r.loss,
                                                         'me', coalesce(r.user_id = auth.uid(), false)) as j from r where r.rnk <= 20 or r.user_id = auth.uid())
  select jsonb_build_object('open', public.stage_is_open(), 'players', (select count(*)::int from r), 'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = auth.uid())));
end $$;

-- For the operator (psql only): the duels of one member count for nobody any more.
create or replace function public.stage_duel_void(p_user uuid) returns integer language sql volatile security definer set search_path = public as $$
  with u as (update public.stage_duels d set win = -1, points = false, settled_at = coalesce(d.settled_at, now()) where p_user in (d.a, d.b) and d.win is distinct from -1 returning 1) select count(*)::int from u
$$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('stage_duel_join', 'stage_duel_settle', 'stage_duel_settle_old', 'stage_duel_rows', 'stage_duel_versus', 'stage_duel_told', 'stage_duel_board', 'stage_duel_void') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.stage_duel_board(text) to anon, authenticated;
grant execute on function public.stage_duel_join(uuid, uuid), public.stage_duel_told(uuid), public.stage_duel_versus(uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
