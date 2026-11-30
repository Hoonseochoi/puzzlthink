-- 퍼즐 크라임: the ending shelf of a later episode. ms_collection listed EP.1's five ending ids, so an EP.2 run saw five
-- slots (two of them EP.1's) instead of its own seven. The slots now come from the episode's own endings, in one fixed
-- order: TRUE first, then NORMAL, then BAD, then EP.1's last two. EP.1's endings are true · normal · bad · suicide · lost,
-- so its five slots, their order and 'total' stay exactly as they are.
--   ms_collection(user, episode, run)   slots = the ids below that the episode has an ending for; total = how many.
-- Patched from the live definition (20271215500000_missing_study_rewards.sql); nothing else changes.
-- Order: after 20271216500000_puzzle_crime_engine_rooms.sql. Idempotent. Rollback at the end.
begin;

create or replace function public.ms_collection(p_user uuid, p_episode text, p_run uuid default null)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  with seen as (
    select x.ending, bool_or(coalesce(x.bonus, false) and x.ending = 'true') as bonus
      from public.ms_runs x
     where x.episode = p_episode and x.finished_at is not null and x.ending is not null
       and (case when p_user is not null then x.user_id = p_user else x.id = p_run end)
     group by x.ending
  ),
  slot as (
    select o.id, row_number() over (order by o.n) as n
      from public.ms_episodes e,
           unnest(array['true', 'normal', 'normal2', 'bad', 'bad2', 'bad3', 'bad4', 'suicide', 'lost']) with ordinality o(id, n)
     where e.id = p_episode and e.endings ? o.id
  )
  select jsonb_build_object(
    'seen', (select count(*) from seen)::int,
    'total', (select count(*) from slot)::int,
    'slots', (select jsonb_agg(jsonb_build_object(
                'id', case when s.ending is not null then o.id end,
                'sub', coalesce(e.endings -> o.id ->> 'sub', 'END'),
                'title', case when s.ending is not null then e.endings -> o.id ->> 'title' end,
                'seen', s.ending is not null,
                'bonus', coalesce(s.bonus, false)) order by o.n)
                from slot o
                left join seen s on s.ending = o.id))
    from public.ms_episodes e where e.id = p_episode;
$$;
revoke all on function public.ms_collection(uuid, text, uuid) from public, anon, authenticated;

commit;

-- Rollback: re-run section 4 of 20271215500000_missing_study_rewards.sql (the fixed five ids, total 5).
