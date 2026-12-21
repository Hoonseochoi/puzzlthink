-- 퍼즐 스너그: maps by date. 30 maps open every KST day (snug_ensure_day) and none ever closes: any day's map can still
-- be claimed (no owner) or stolen (faster clear), one run per member per map as before, and the ranking counts the
-- points held over all days. This adds what the lobby needs to show the days:
--   snug_days_index(p_limit)  one row per day that has maps, newest first: maps, free (no owner), mine (held by me),
--                             holes (블랙홀 owned that day).
--   snug_day_maps(p_day)      one day's maps (snug_map_view each, never a board or an answer), its free / mine counts and
--                             its 블랙홀 owners. Which slots are 블랙홀 is still never told: a 블랙홀 shows as plain until owned.
--   snug_maps_list            now looks over every day, today included (it skipped today before), for the
--                             '전체 날짜에서 찾기' list with paging.
-- Not applied automatically: run by hand on supabase-db after 20280101000100_puzzle_snug_battle.sql. Running it twice
-- changes nothing. Rollback: drop the two new functions and re-run snug_maps_list from 20280101000000_puzzle_snug.sql.

create or replace function public.snug_days_index(p_limit integer default 120)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  d as (
    select m.day, count(*)::int as maps, (count(*) filter (where m.holder is null))::int as free,
           (count(*) filter (where me.uid is not null and m.holder = me.uid))::int as mine,
           (count(*) filter (where m.level = 'hole' and m.holder is not null))::int as holes
      from public.snug_maps m cross join me
     where m.day <= public.kst_today()
     group by m.day
     order by m.day desc
     limit least(greatest(coalesce(p_limit, 120), 1), 400)
  )
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'maps', d.maps, 'free', d.free, 'mine', d.mine, 'holes', d.holes)
                            order by d.day desc), '[]'::jsonb)
    from d
$$;

create or replace function public.snug_day_maps(p_day date)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  ms as (select m.* from public.snug_maps m where m.day = p_day and p_day <= public.kst_today())
  select jsonb_build_object(
    'day', p_day,
    'maps', coalesce((select jsonb_agg(public.snug_map_view(m, me.uid) order by m.slot) from ms m), '[]'::jsonb),
    'free', (select count(*)::int from ms where ms.holder is null),
    'mine', (select count(*)::int from ms where me.uid is not null and ms.holder = me.uid),
    'holes', (select coalesce(jsonb_agg(jsonb_build_object('map', m.id, 'slot', m.slot, 'holder', public.snug_nick(m.holder), 'ms', m.holder_ms)
                                        order by m.holder_at), '[]'::jsonb)
                from ms m where m.level = 'hole' and m.holder is not null))
    from me
$$;

-- Every day's maps. p_filter: 'all', 'steal' (someone else's, not yet run by me), 'free' (no owner, not run by me),
-- 'mine' (I own it). Newest day first.
create or replace function public.snug_maps_list(p_filter text default 'steal', p_limit integer default 40, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  pick as (
    select m from public.snug_maps m, me
     where m.day <= public.kst_today()
       and case coalesce(p_filter, 'all')
             when 'steal' then m.holder is not null and m.holder is distinct from me.uid
                               and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'free' then m.holder is null and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'mine' then m.holder = me.uid
             else true end
  ),
  page as (select * from pick p order by (p.m).day desc, (p.m).slot limit least(greatest(coalesce(p_limit, 40), 1), 100) offset greatest(coalesce(p_offset, 0), 0))
  select jsonb_build_object('total', (select count(*) from pick),
    'maps', coalesce((select jsonb_agg(public.snug_map_view(p.m, (select uid from me)) order by (p.m).day desc, (p.m).slot) from page p), '[]'::jsonb))
$$;

revoke all on function public.snug_days_index(integer), public.snug_day_maps(date) from public, anon;
grant execute on function public.snug_days_index(integer), public.snug_day_maps(date), public.snug_maps_list(text, integer, integer)
  to anon, authenticated;
