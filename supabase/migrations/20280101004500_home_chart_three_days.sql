-- 지금 많이 하는 게임: the order over the last three full KST days (yesterday and the two days before), not the last
-- seven days with today. Full days only, so the order changes once a day instead of drifting with the hour.
-- Everything else about home_chart stays as in 20280101001900 (hourly cron, no number of plays leaves the database).
--
-- Idempotent. Not applied automatically: run by hand on supabase-db.
-- Rollback: run home_chart_refresh() from 20280101001900 again.

begin;
set local lock_timeout = '4s';

create or replace function public.home_chart_refresh() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare today date := public.kst_today(); n integer;
begin
  if not exists (select 1 from public.game_plays_daily d where d.day >= today - 3 and d.day < today and d.count > 0) then return 0; end if;
  lock table public.home_chart in share row exclusive mode;
  delete from public.home_chart;
  insert into public.home_chart (rank, game)
  select row_number() over (order by sum(d.count) desc, d.g), d.g
    from (select case when x.game = 'blockglass' then 'blockstack' else x.game end as g, x.count
            from public.game_plays_daily x where x.day >= today - 3 and x.day < today) d
   group by d.g having sum(d.count) > 0;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.home_chart_refresh() from public, anon, authenticated;

select public.home_chart_refresh();

commit;
