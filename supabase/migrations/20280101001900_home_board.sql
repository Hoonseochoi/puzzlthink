-- The rebuilt home page ("오늘 판"): the order of 지금 많이 하는 게임 and what a member has done today, in one call.
--
-- 1. home_chart: the games in the order they were played over the last seven KST days (today included), from
--    game_plays_daily (one row per day, game and mode: a few hundred rows, never game_results). Refreshed every hour by
--    pg_cron 'home-chart'; the page only reads the stored order. 블록쌓기's glass mode counts with 블록쌓기.
--    Only the order leaves the database: no function here returns a number of plays.
-- 2. home_board(): for anyone. chart = game ids, best first. region = the open 지역대전 season's end (null between
--    seasons, so the page drops it). ice = whether 산타의 빙판 배달 deals maps today. me = null for guests; for a member,
--    today's (KST) own clears, read from the tables each game keeps. Reads only: no lobby function is called, so nothing
--    is settled, dealt or released by opening the home page.
--
-- A page that finds no function (this file not run yet) shows its built-in order and no progress; order of release free.
-- Idempotent. Not applied automatically: run by hand on supabase-db.
-- Rollback: select cron.unschedule('home-chart'); drop function public.home_board(), public.home_chart_refresh();
--           drop table public.home_chart;

begin;
set local lock_timeout = '4s';

create table if not exists public.home_chart (
  rank smallint primary key check (rank > 0),
  game text not null unique,
  refreshed_at timestamptz not null default now()
);
alter table public.home_chart enable row level security;
revoke all on table public.home_chart from public, anon, authenticated;

-- Nothing played in the window (a fresh copy, a broken counter): the last order stays.
create or replace function public.home_chart_refresh() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare today date := public.kst_today(); n integer;
begin
  if not exists (select 1 from public.game_plays_daily d where d.day > today - 7 and d.day <= today and d.count > 0) then return 0; end if;
  lock table public.home_chart in share row exclusive mode;
  delete from public.home_chart;
  insert into public.home_chart (rank, game)
  select row_number() over (order by sum(d.count) desc, d.g), d.g
    from (select case when x.game = 'blockglass' then 'blockstack' else x.game end as g, x.count
            from public.game_plays_daily x where x.day > today - 7 and x.day <= today) d
   group by d.g having sum(d.count) > 0;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.home_chart_refresh() from public, anon, authenticated;

create or replace function public.home_board() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); today date := public.kst_today(); since timestamptz := public.kst_today()::timestamp at time zone 'Asia/Seoul';
        s public.rw_seasons; v_ice boolean := false; ice_day date; cube_day date; v_me jsonb;
begin
  select * into s from public.rw_seasons x where x.finalized_at is null and x.starts_at <= now() and x.ends_at > now() order by x.starts_at desc limit 1;
  ice_day := public.ice_today();
  v_ice := public.ice_from() is not null and ice_day >= public.ice_from() and public.ice_ready();
  if uid is not null then
    cube_day := public.cube_today();
    v_me := jsonb_build_object(
      -- a run that is hidden from the boards (flag, void) is no clear here either
      'cube', case when cube_day is not null then jsonb_build_object(
                'ms', (select min(r.ms) from public.cube_runs r where r.user_id = uid and r.day = cube_day and r.ended = 'solved' and r.flag is null and not r.void),
                'left', public.cube_left(uid, cube_day)) end,
      'prop', (select case when r.finished_at is null then 'running' else r.result end from public.prop_runs r where r.user_id = uid and r.day = today),
      'parking', (select count(distinct r.lot_id)::int from public.parking_runs r
                   where r.user_id = uid and r.finished_at >= since and r.result = 'clear' and r.flag is null),
      'ice', (select count(*)::int from public.ice_runs r join public.ice_maps m on m.id = r.map_id
               where r.user_id = uid and m.day = ice_day and r.score is not null and r.flag is null),
      'iceMaps', 33,
      'fog', (select count(*)::int from public.fog_runs r
               where r.user_id = uid and r.mode = 'map' and r.finished_at >= since and r.result = 'clear' and r.flag is null),
      'region', case when s.id is not null then (select count(distinct l.idx)::int from public.rw_log l
               where l.season = s.id and l.user_id = uid and l.at >= since) end);
  end if;
  return jsonb_build_object(
    'day', today,
    'chart', (select coalesce(jsonb_agg(c.game order by c.rank), '[]'::jsonb) from public.home_chart c),
    'region', case when s.id is not null then jsonb_build_object('ends', s.ends_at) end,
    'ice', v_ice,
    'me', v_me);
end $$;
revoke all on function public.home_board() from public;
grant execute on function public.home_board() to anon, authenticated;

select public.home_chart_refresh();

-- pg_cron lives in the live database only (test copies have none).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('home-chart', '7 * * * *', 'select public.home_chart_refresh()');
  end if;
end $$;

notify pgrst, 'reload schema';
commit;
