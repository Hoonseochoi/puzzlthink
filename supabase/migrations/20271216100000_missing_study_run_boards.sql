-- 퍼즐 크라임 추리 랭킹 → two boards, 첫 플레이 and 재도전 (owner, 11/30): "첫 플레이로 트루 결말 본 사람들만 대상으로
-- 시간, 등급 / 재도전 랭킹 따로 만들고 2회차까지만 인정, 3회차부터는 랭킹 기록 안 됨".
--
-- 회차 (run number) = the order of a member's FINISHED runs of the episode (finished_at, then started_at).
--   · 1회차 is exactly the run ms_runs.ranked marks (ms_finish ranks the first finished run), so 「첫 플레이」 means the
--     same thing on every board, the 종합 랭킹 included.
--   · A run left unfinished never uses up a try: 「처음부터 다시 하기」 (ms_start p_fresh) leaves the old run open, and
--     half of those carry no solved lock at all (11/30: 24 such runs, 12 with nothing solved).
--   · 3회차 and later count on no board.
-- Boards (one row per member: they have at most one 1회차 and one 2회차):
--   'first'   the member's 1회차, if it reached the TRUE END
--   'second'  the member's 2회차, if it reached the TRUE END
-- Order (unchanged from 20271216000000): grade S > A > B > C, then fewer hints + peeks, then shorter
-- active_ms + penalty_ms, then earlier finish. show_in_hall, the nickname filter, is_me and the caller's row outside
-- the top N as before; no user id leaves the function.
--
-- Changes:
--   ms_true_ranking(episode, limit)          dropped
--   ms_true_ranking(episode, limit, board)   new, public (anon + authenticated); board defaults to 'first', so a page
--                                            still calling it with two arguments gets the 첫 플레이 board and never
--                                            a 3회차+ run. Same columns; first_play = (board = 'first').
-- ms_ranking, ms_rank_rows, refresh_ms_tops and the icons are untouched.
--
-- Order: after 20271216000000_missing_study_true_ranking.sql. Idempotent. Rollback at the end.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271216100000_missing_study_run_boards.sql

begin;

drop function if exists public.ms_true_ranking(text, integer);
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
     where x.run_no = case p_board when 'second' then 2 else 1 end
       and x.ending = 'true' and coalesce(p.show_in_hall, true)
  ), ranked as (
    select x.user_id, x.finished_at, x.j ->> 'grade' as grade,
           (x.j ->> 'hints')::int as hints, (x.j ->> 'peeks')::int as peeks, (x.j ->> 'wrongs')::int as wrongs,
           (x.j ->> 'time_ms')::bigint as t,
           row_number() over (order by coalesce(array_position(array['S', 'A', 'B', 'C'], x.j ->> 'grade'), 5),
                                       (x.j ->> 'help')::int, (x.j ->> 'time_ms')::bigint, x.finished_at)::int as rn
      from runs x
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

-- Rollback (back to one board of every TRUE END run, replays included):
--   drop function if exists public.ms_true_ranking(text, integer, text);
--   then re-run 20271216000000_missing_study_true_ranking.sql
