-- 피스 경쟁전 and 블랙피스 (헬모드): an all-time ("전체") board next to the week tabs.
--
-- Read-only. It sums, week by week, what each member EARNED on the weekly boards, from the same functions those boards
-- use: piece_race_rows(week) (hard-AI wins capped per game per week, 30 in 1W and 5 after, plus 명제 바둑 / 히든 워드
-- 라이어 grants) and black_piece_counted(week) (매우 어려움 wins, 60-second spacing, the 러시아장기 cap, games still in
-- hell mode that week). The weekly board score is that minus the week's spends; the all-time total leaves spends out,
-- so spending pieces never lowers it. Nothing here writes: finished weeks, payouts, tokens and balances are untouched.
-- Same filters as the weekly boards: only members with show_in_hall, and a total above zero. Ties go to whoever got
-- there first (the latest counted win), then user id, as on the weekly boards.

-- Every member's earned 피스, all weeks: total, by game, by week (week number as text → pieces), last counted win.
create or replace function public.piece_alltime_rows()
returns table (user_id uuid, total bigint, per_game jsonb, per_week jsonb, last_win timestamptz)
language sql stable security definer set search_path = public as $$
  with wk as (
    select w as week, t.user_id, t.per_game, t.last_win
      from generate_series(1, public.piece_period_of(now())) w cross join lateral public.piece_race_rows(w) t
  ), by_week as (
    select wk.user_id, wk.week, wk.last_win, (select coalesce(sum(v.value::bigint), 0) from jsonb_each_text(wk.per_game) v)::bigint as n
      from wk
  ), by_game as (
    select g.user_id, jsonb_object_agg(g.game, g.n) as per_game
      from (select wk.user_id, e.key as game, sum(e.value::bigint)::bigint as n
              from wk cross join lateral jsonb_each_text(wk.per_game) e group by wk.user_id, e.key) g
     group by g.user_id
  )
  select b.user_id, sum(b.n)::bigint, g.per_game, jsonb_object_agg(b.week::text, b.n) filter (where b.n > 0), max(b.last_win)
    from by_week b join by_game g on g.user_id = b.user_id
   group by b.user_id, g.per_game;
$$;

-- Every member's earned 블랙피스, all hell weeks, same shape.
create or replace function public.black_piece_alltime_rows()
returns table (user_id uuid, total bigint, per_game jsonb, per_week jsonb, last_win timestamptz)
language sql stable security definer set search_path = public as $$
  with c as (
    select w as week, x.user_id, x.game, x.played_at
      from generate_series(1, public.hell_week_of(now())) w cross join lateral public.black_piece_counted(w) x
  ), by_game as (
    select g.user_id, jsonb_object_agg(g.game, g.n) as per_game
      from (select c.user_id, c.game, count(*)::bigint as n from c group by c.user_id, c.game) g group by g.user_id
  ), by_week as (
    select w.user_id, jsonb_object_agg(w.week::text, w.n) as per_week
      from (select c.user_id, c.week, count(*)::bigint as n from c group by c.user_id, c.week) w group by w.user_id
  )
  select c.user_id, count(*)::bigint, g.per_game, w.per_week, max(c.played_at)
    from c join by_game g on g.user_id = c.user_id join by_week w on w.user_id = c.user_id
   group by c.user_id, g.per_game, w.per_week;
$$;

-- The board rows (same columns as competition_ranking / black_piece_ranking, `pieces` = the all-time total, plus
-- per_week): the top p_limit (at most 100) and my own row. prev_rank = rank (no daily change on this board).
create or replace function public.alltime_board(p_kind text, p_limit integer default 50)
returns table (rank integer, nickname text, avatar_url text, pieces bigint, per_game jsonb, last_win timestamptz, is_me boolean, prev_rank integer, per_week jsonb)
language sql stable security definer set search_path = public as $$
  with src as (
    select * from public.piece_alltime_rows() where p_kind = 'piece'
    union all
    select * from public.black_piece_alltime_rows() where p_kind = 'black'
  ), ranked as (
    select s.*, row_number() over (order by s.total desc, s.last_win asc, s.user_id)::int as rn
      from src s join public.profiles p on p.id = s.user_id
     where p.show_in_hall and s.total > 0
  )
  select r.rn, coalesce(p.nickname, 'Player'), p.avatar_url, r.total, r.per_game, r.last_win, r.user_id = auth.uid(), r.rn, coalesce(r.per_week, '{}'::jsonb)
    from ranked r join public.profiles p on p.id = r.user_id
   where r.rn <= least(greatest(p_limit, 1), 100) or r.user_id = auth.uid()
   order by r.rn;
$$;

create or replace function public.competition_alltime(p_limit integer default 50)
returns table (rank integer, nickname text, avatar_url text, pieces bigint, per_game jsonb, last_win timestamptz, is_me boolean, prev_rank integer, per_week jsonb)
language sql stable security definer set search_path = public as $$
  select * from public.alltime_board('piece', p_limit);
$$;

create or replace function public.black_piece_alltime(p_limit integer default 50)
returns table (rank integer, nickname text, avatar_url text, pieces bigint, per_game jsonb, last_win timestamptz, is_me boolean, prev_rank integer, per_week jsonb)
language sql stable security definer set search_path = public as $$
  select * from public.alltime_board('black', p_limit);
$$;

-- Helpers stay closed (they carry user ids); only the two boards are callable from the browser.
revoke all on function public.piece_alltime_rows(), public.black_piece_alltime_rows(), public.alltime_board(text, integer)
  from public, anon, authenticated;
revoke all on function public.competition_alltime(integer), public.black_piece_alltime(integer) from public;
grant execute on function public.competition_alltime(integer), public.black_piece_alltime(integer) to anon, authenticated;

notify pgrst, 'reload schema';
