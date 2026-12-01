-- Puzzle Crime: an ending's 진상 해설 (explain pages) goes out only with the TRUE ending, or to a member who has already
-- reached TRUE in that episode. A wrong report used to show the whole solution and spoil the next run. Every other
-- ending still gets its scenes (and its short `missed` line, when the seed has one). EP.1's endings have no explain,
-- so its results are unchanged.
CREATE OR REPLACE FUNCTION public.ms_result(r ms_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'ending', r.ending, 'bonus', r.bonus, 'score', r.score, 'time_ms', r.active_ms + r.penalty_ms,
    'tokens', r.tokens, 'ranked', r.ranked, 'answers', r.answers, 'checks', r.answers -> 'checks',
    'script', case when r.ending = 'true' or (r.user_id is not null and exists (select 1 from public.ms_runs x where x.user_id = r.user_id
      and x.episode = r.episode and x.ending = 'true' and x.finished_at is not null)) then e.endings -> r.ending
      else (e.endings -> r.ending) - 'explain' end,
    'bonus_script', case when r.bonus and r.ending = 'true' then e.endings -> 'true' -> 'bonus' else null end,
    'rank', case when r.ranked then (select count(*) + 1 from public.ms_runs x where x.episode = r.episode and x.ranked and
      (x.score > r.score or (x.score = r.score and x.active_ms + x.penalty_ms < r.active_ms + r.penalty_ms))) else null end,
    'grade', public.ms_grade(r),
    'collection', public.ms_collection(r.user_id, r.episode, r.id),
    -- this run is the first time the member reached this ending (a guest run always is)
    'first_ending', r.user_id is null or not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode
      and x.id <> r.id and x.ending = r.ending and x.finished_at is not null and x.finished_at < r.finished_at),
    'icons', case when r.user_id is null then '[]'::jsonb else coalesce((select jsonb_agg(i.icon order by i.icon) from public.profile_icons i
      where i.user_id = r.user_id and i.icon like (case r.episode when 'ep2' then 'pm-%' else 'pc-%' end) and i.revoked_at is null), '[]'::jsonb) end)
    from public.ms_episodes e where e.id = r.episode;
$function$;
