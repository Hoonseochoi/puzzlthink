-- 퍼즐의 탑: everyone on one floor, for the tower view's floor sheet (tap a floor to see who stands on it). Same rules as
-- tower_view: players who hide from the hall of fame are counted but not listed, except to themselves. Newest arrivals
-- first, me first. Paged (p_limit ≤ 100). Read-only; anyone may call it.
--
-- Apply by hand (after 20271227100600). Idempotent. Rollback: drop function public.tower_floor(int, int, int).

begin;
set local lock_timeout = '4s';

create or replace function public.tower_floor(p_floor int, p_limit int default 60, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f int := greatest(0, least(100, coalesce(p_floor, 0))); uid uuid := auth.uid();
begin
  return jsonb_build_object('floor', f,
    'count', (select count(*)::int from public.tower_progress x where x.best = f),
    'passed', case when f = 0 then null else (select count(*)::int from public.tower_progress x where x.best >= f) end,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object('nickname', public.tower_nick(q.user_id), 'stone', public.effective_stone(q.user_id),
                                          'is_me', q.user_id = uid, 'at', q.reached_at) order by q.is_me desc, q.reached_at desc)
        from (select x.user_id, x.reached_at, x.user_id = uid as is_me from public.tower_progress x
                join public.profiles pr on pr.id = x.user_id
               where x.best = f and (pr.show_in_hall or x.user_id = uid)
               order by (x.user_id = uid) desc, x.reached_at desc
               limit greatest(1, least(coalesce(p_limit, 60), 100)) offset greatest(0, coalesce(p_offset, 0))) q), '[]'::jsonb));
end $$;

revoke all on function public.tower_floor(int, int, int) from public;
grant execute on function public.tower_floor(int, int, int) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
