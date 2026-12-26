-- 산타의 빙판 배달: the ranking shown outside the game (랭킹 · 기록실 · my rank) counts the houses a member holds
-- on EVERY day together, as 오늘의 주차장 and 퍼즐 스너그 already do (owner, 2026-12-26). Until now that board was
-- today's day ranking only, so it emptied at every midnight while the houses won on earlier days stayed theirs.
--
-- Unchanged: the day ranking inside the game (ice_lobby) and the daily 1등 icon (ice_settle) still go by one day,
-- through ice_day_rows(day).
--
-- Applied by hand on the live database (docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1).
-- Undo: put `public.ice_day_rows(public.ice_today())` back in challenge_rows(text) and drop ice_owner_rows().

-- Every day's houses together: points held, then who reached them first (members shown in the hall).
create or replace function public.ice_owner_rows()
returns table(user_id uuid, points integer, maps integer, space integer, reached timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with o as (
    select m.holder as user_id, sum(m.points)::int as points, count(*)::int as maps,
           (count(*) filter (where m.level = 'space'))::int as space, max(m.holder_at) as reached
      from public.ice_maps m where m.holder is not null and m.day <= public.ice_today() group by m.holder
  )
  select o.user_id, o.points, o.maps, o.space, o.reached, (rank() over (order by o.points desc, o.reached asc))::int
    from o join public.profiles p on p.id = o.user_id where p.show_in_hall
$$;
revoke all on function public.ice_owner_rows() from public, anon, authenticated;

do $$
declare def text; old constant text := 'from public.ice_day_rows(public.ice_today()) i where p_board = ''ice_delivery''';
        neu constant text := 'from public.ice_owner_rows() i where p_board = ''ice_delivery''';
begin
  def := pg_get_functiondef('public.challenge_rows(text)'::regprocedure);
  if position(neu in def) > 0 then return; end if;
  if position(old in def) = 0 then raise exception 'ice_all_days: challenge_rows anchor not found'; end if;
  execute replace(def, old, neu);
  if position(neu in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'ice_all_days: challenge_rows not patched'; end if;
end $$;

notify pgrst, 'reload schema';
