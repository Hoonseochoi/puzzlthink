-- 퍼즐 크라임 재도전 랭킹: every replay counts (owner, 11/30: "재도전 true 엔드가 없다고 뜨는데 다회차여서 그런건가?
-- 그러면 그냥 다회차도 인정해주고"). Replaces 20271216100000's 2회차-only rule: the 'second' board now takes each
-- member's best TRUE END among all their runs after the 1st (2회차, 3회차, …). 'first' is unchanged (the 1st finished run).
-- One row per member, same columns and order as before. Idempotent.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271216200000_missing_study_replays_count.sql
-- Rollback: re-run 20271216100000_missing_study_run_boards.sql

begin;

drop function if exists public.ms_true_ranking(text, integer, text);
create function public.ms_true_ranking(p_episode text default 'ep1', p_limit integer default 50, p_board text default 'first')
returns table (rank integer, nickname text, stone text, grade text, time_ms bigint, hints integer, peeks integer,
               wrongs integer, finished_at bigint, first_play boolean, is_me boolean)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  with numbered as (
    -- every member's finished runs, numbered: 1회차, 2회차, …
    select r as run, r.user_id, r.finished_at, r.ending, row_number() over (partition by r.user_id order by r.finished_at, r.started_at, r.id)::int as run_no
      from public.ms_runs r
     where r.episode = p_episode and r.finished_at is not null and r.ending is not null and r.user_id is not null
  ), runs as (
    select x.user_id, x.finished_at, g.j
      from numbered x
      join public.profiles p on p.id = x.user_id
      cross join lateral (select public.ms_grade(x.run) as j) g
     where (case when p_board = 'second' then x.run_no >= 2 else x.run_no = 1 end)
       and x.ending = 'true' and coalesce(p.show_in_hall, true)
  ), best as (
    -- 재도전: a member's best TRUE END among all their replays (one row each)
    select distinct on (x.user_id) x.*
      from runs x
     order by x.user_id, coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5),
              (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint, x.finished_at
  ), ranked as (
    select x.user_id, x.finished_at, x.j ->> 'grade' as grade,
           (x.j ->> 'hints')::int as hints, (x.j ->> 'peeks')::int as peeks, (x.j ->> 'wrongs')::int as wrongs,
           (x.j ->> 'time_ms')::bigint as t,
           row_number() over (order by coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5),
                                       (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint, x.finished_at)::int as rn
      from best x
  )
  select k.rn,
         case when n.nick is null or public.name_problem(n.nick, k.user_id) is not null then '탐정' else n.nick end,
         public.effective_stone(k.user_id),
         k.grade, k.t, k.hints, k.peeks, k.wrongs,
         (extract(epoch from k.finished_at) * 1000)::bigint,
         p_board is distinct from 'second',
         coalesce(k.user_id = auth.uid(), false)
    from ranked k
    cross join lateral (select public.member_nick(k.user_id) as nick) n
   where k.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;
revoke all on function public.ms_true_ranking(text, integer, text) from public;
grant execute on function public.ms_true_ranking(text, integer, text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
