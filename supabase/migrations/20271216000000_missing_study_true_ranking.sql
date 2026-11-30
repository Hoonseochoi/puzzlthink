-- 퍼즐 크라임 「추리 랭킹」: a grade board that counts only runs that reached the TRUE END (owner, 11/30).
--
-- The 종합 랭킹 (ms_ranking) stays as it is: members' first finished run, score ↓, time ↑. This one is a separate,
-- prestige board:
--   · every finished TRUE END run counts, replays included (ms_runs.ranked marks only the first finished run);
--   · one row per member: their best TRUE END run of the episode;
--   · order: grade S > A > B > C, then fewer hints + peeks, then shorter active_ms + penalty_ms, then earlier finish;
--   · profiles.show_in_hall respected like ms_ranking; nickname through member_nick + name_problem with the '탐정'
--     fallback, like ms_review_list;
--   · the caller's row is always included (is_me), even outside the top N. No user id leaves the function.
-- Counts (hints, peeks, wrongs, time) come from ms_grade(run), the same numbers the result card shows.
-- Nothing about the answers or the ending beyond the fact that it was the TRUE END.
--
-- Changes:
--   ms_true_ranking(episode, limit)   new, public (anon + authenticated)
-- No table, no trigger, no icon: ms_ranking, ms_rank_rows and refresh_ms_tops are untouched.
--
-- Order: after 20271215900000_missing_study_icon_set.sql (needs ms_grade, member_nick, name_problem, effective_stone).
-- Deploy the browser code with it or after it: the page shows an empty board if the function is missing. Idempotent.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271216000000_missing_study_true_ranking.sql

begin;

drop function if exists public.ms_true_ranking(text, integer);
create function public.ms_true_ranking(p_episode text default 'ep1', p_limit integer default 50)
returns table (rank integer, nickname text, stone text, grade text, time_ms bigint, hints integer, peeks integer,
               wrongs integer, finished_at bigint, first_play boolean, is_me boolean)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  with runs as (
    select r.user_id, r.finished_at, r.ranked, g.j
      from public.ms_runs r
      join public.profiles p on p.id = r.user_id
      cross join lateral (select public.ms_grade(r) as j) g
     where r.episode = p_episode and r.ending = 'true' and r.finished_at is not null and r.user_id is not null
       and coalesce(p.show_in_hall, true)
  ), best as (
    -- each member's best TRUE END run, by the board's own order
    select distinct on (x.user_id) x.user_id, x.finished_at, x.ranked,
           x.j ->> 'grade' as grade, coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5) as g,
           (x.j ->> 'hints')::int as hints, (x.j ->> 'peeks')::int as peeks, (x.j ->> 'wrongs')::int as wrongs,
           (x.j ->> 'time_ms')::bigint as t
      from runs x
     order by x.user_id, coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5),
              (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint, x.finished_at
  ), ranked as (
    select b.*, row_number() over (order by b.g, b.hints + b.peeks, b.t, b.finished_at)::int as rn from best b
  )
  select k.rn,
         case when n.nick is null or public.name_problem(n.nick, k.user_id) is not null then '탐정' else n.nick end,
         public.effective_stone(k.user_id),
         k.grade, k.t, k.hints, k.peeks, k.wrongs,
         (extract(epoch from k.finished_at) * 1000)::bigint,
         k.ranked,
         coalesce(k.user_id = auth.uid(), false)
    from ranked k
    cross join lateral (select public.member_nick(k.user_id) as nick) n
   where k.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;
revoke all on function public.ms_true_ranking(text, integer) from public;
grant execute on function public.ms_true_ranking(text, integer) to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_true_ranking(text, integer);
--   notify pgrst, 'reload schema';
