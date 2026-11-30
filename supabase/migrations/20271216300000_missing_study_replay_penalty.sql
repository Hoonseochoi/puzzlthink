-- 퍼즐 크라임 재도전 랭킹: a time penalty by run number, and the run number on each row (owner, 11/30:
-- "n회차면 2회차 +0분 3회차 +3분 4회차 +5분 이런식으로 2분씩 밀자 그리고 기록에 n회차 클리어 표시").
--   penalty: 1·2회차 0, n회차 (n ≥ 3) (2n − 3)분  → 3회차 +3, 4회차 +5, 5회차 +7, …
--   time_ms is the ranked time (run time + penalty); penalty_ms and run_no are new columns. The best replay per member
--   is picked on the penalized time. The grade itself is unchanged. 'first' rows have run_no 1 and no penalty.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271216300000_missing_study_replay_penalty.sql
-- Rollback: re-run 20271216200000_missing_study_replays_count.sql

begin;

drop function if exists public.ms_true_ranking(text, integer, text);
create function public.ms_true_ranking(p_episode text default 'ep1', p_limit integer default 50, p_board text default 'first')
returns table (rank integer, nickname text, stone text, grade text, time_ms bigint, hints integer, peeks integer,
               wrongs integer, finished_at bigint, first_play boolean, is_me boolean, run_no integer, penalty_ms bigint)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  with numbered as (
    -- every member's finished runs, numbered: 1회차, 2회차, …
    select r as run, r.user_id, r.finished_at, r.ending, row_number() over (partition by r.user_id order by r.finished_at, r.started_at, r.id)::int as run_no
      from public.ms_runs r
     where r.episode = p_episode and r.finished_at is not null and r.ending is not null and r.user_id is not null
  ), runs as (
    select x.user_id, x.finished_at, g.j, x.run_no,
           -- replay penalty: 2회차 +0, 3회차 +3분, 4회차 +5분, … (+2분 a run)
           (case when x.run_no <= 2 then 0 else (2 * x.run_no - 3) * 60000 end)::bigint as pen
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
              (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint + x.pen, x.finished_at
  ), ranked as (
    select x.user_id, x.finished_at, x.j ->> 'grade' as grade,
           (x.j ->> 'hints')::int as hints, (x.j ->> 'peeks')::int as peeks, (x.j ->> 'wrongs')::int as wrongs,
           (x.j ->> 'time_ms')::bigint + x.pen as t, x.run_no, x.pen,
           row_number() over (order by coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5),
                                       (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint + x.pen, x.finished_at)::int as rn
      from best x
  )
  select k.rn,
         case when n.nick is null or public.name_problem(n.nick, k.user_id) is not null then '탐정' else n.nick end,
         public.effective_stone(k.user_id),
         k.grade, k.t, k.hints, k.peeks, k.wrongs,
         (extract(epoch from k.finished_at) * 1000)::bigint,
         p_board is distinct from 'second',
         coalesce(k.user_id = auth.uid(), false),
         k.run_no, k.pen
    from ranked k
    cross join lateral (select public.member_nick(k.user_id) as nick) n
   where k.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;
revoke all on function public.ms_true_ranking(text, integer, text) from public;
grant execute on function public.ms_true_ranking(text, integer, text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
