-- 피스 경쟁전 역대 이야기와 블랙피스 게임별 순위 (2026-12-31). Read-only: two new functions, nothing existing changes.
--
-- piece_race_story(): what the 역대 tab tells. Every finished week's first three from the frozen board (piece_race_final), and for
--   each player who was ever in the first three, the rank and pieces of every finished week they were on the board. A player is a
--   number made up for this one answer ("who"), never an id. Whoever turned 명예의 전당 off (profiles.show_in_hall) comes without
--   a number, a name or any other week; a deleted account's place is simply missing.
-- black_piece_game_ranking(week, limit): a 블랙피스 week's best per target game, from the frozen board, or live for the running week.

create or replace function public.piece_race_story()
returns jsonb
language sql stable security definer set search_path to 'public'
as $$
  with done as (
    select f.week from public.contest_frozen f where f.kind = 'piece' and f.week < public.piece_period_of(now())
  ), podium as (
    select f.week, f.rank, f.user_id, f.pieces, f.per_game, f.last_win, coalesce(p.show_in_hall, false) as shown
      from public.piece_race_final f join done d on d.week = f.week left join public.profiles p on p.id = f.user_id
     where f.rank <= 3
  ), people as (
    select k.user_id, row_number() over (order by min(k.week * 10 + k.rank)) as who
      from podium k where k.shown group by k.user_id
  )
  select jsonb_build_object(
    'weeks', coalesce((
      select jsonb_agg(jsonb_build_object('week', w.week, 'top', w.top) order by w.week)
        from (select k.week::int as week, jsonb_agg(jsonb_build_object('rank', k.rank, 'who', e.who, 'pieces', k.pieces, 'per_game', k.per_game, 'last_win', k.last_win) order by k.rank) as top
                from podium k left join people e on e.user_id = k.user_id group by k.week) w), '[]'::jsonb),
    'players', coalesce((
      select jsonb_agg(jsonb_build_object('who', e.who, 'nickname', coalesce(p.nickname, 'Player'), 'is_me', coalesce(e.user_id = auth.uid(), false),
               'path', (select jsonb_object_agg(f.week::text, jsonb_build_array(f.rank, f.pieces)) from public.piece_race_final f join done d on d.week = f.week where f.user_id = e.user_id)) order by e.who)
        from people e join public.profiles p on p.id = e.user_id), '[]'::jsonb));
$$;
revoke all on function public.piece_race_story() from public;
grant execute on function public.piece_race_story() to anon, authenticated, service_role;

create or replace function public.black_piece_game_ranking(p_week integer, p_limit integer default 10)
returns table(game text, rank integer, nickname text, pieces bigint, is_me boolean)
language sql stable security definer set search_path to 'public'
as $$
  with r as (
    select f.user_id, f.per_game from public.black_piece_final f where f.week = p_week and p_week < public.hell_week_of(now())
    union all
    select k.user_id, k.per_game from public.black_piece_rows(case when p_week = public.hell_week_of(now()) then p_week end) k
  ), g as (
    select e.key as game, r.user_id, e.value::bigint as n, coalesce(p.nickname, 'Player') as nickname,
           rank() over (partition by e.key order by e.value::bigint desc)::int as rk,
           row_number() over (partition by e.key order by e.value::bigint desc, p.nickname) as line
      from r cross join lateral jsonb_each_text(r.per_game) e join public.profiles p on p.id = r.user_id
     where p.show_in_hall and e.value::bigint > 0
  )
  select g.game, g.rk, g.nickname, g.n, coalesce(g.user_id = auth.uid(), false) from g
   where g.line <= least(greatest(p_limit, 1), 50) or g.user_id = auth.uid()
   order by g.game, g.rk, g.line;
$$;
revoke all on function public.black_piece_game_ranking(integer, integer) from public;
grant execute on function public.black_piece_game_ranking(integer, integer) to anon, authenticated, service_role;
