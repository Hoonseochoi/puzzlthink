-- 히든 워드: 라이어 공개방 랭킹 승점: 라이어 승 +3 · 플레이어 승 +1 · 라이어 패 −1 · 플레이어 패 0.
-- (Before: liar wins ×3 + player wins, losses not counted.) Same return shape, so callers stay as they are; the board
-- still lists only players with at least one 공개방 win. The #1 crown is re-settled at the end.

create or replace function public.hwl_rank_rows()
returns table (user_id uuid, liar_wins int, citizen_wins int, games int, points int, rnk int)
language sql stable security definer set search_path = public, pg_temp
as $$
  with t as (
    select g.user_id,
           count(*) filter (where g.result = 'win' and g.detail ->> 'role' = 'liar')::int as liar_wins,
           count(*) filter (where g.result = 'win' and g.detail ->> 'role' = 'citizen')::int as citizen_wins,
           count(*) filter (where g.result = 'loss' and g.detail ->> 'role' = 'liar')::int as liar_losses,
           count(*)::int as games, max(g.played_at) filter (where g.result = 'win') as last_win
      from public.game_results g where g.game = 'hidden_word_liar' and g.detail ->> 'kind' = 'house' group by g.user_id   -- 공개방 (matched) games only
  ), s as (
    select t.*, t.liar_wins * 3 + t.citizen_wins - t.liar_losses as pts from t
  )
  select s.user_id, s.liar_wins, s.citizen_wins, s.games, s.pts,
         (row_number() over (order by s.pts desc, (s.liar_wins + s.citizen_wins)::numeric / greatest(s.games, 1) desc, s.last_win))::int
    from s join public.profiles p on p.id = s.user_id
   where s.liar_wins + s.citizen_wins > 0 and p.show_in_hall;
$$;

-- My own totals: the same 승점 next to the wins.
create or replace function public.hwl_my_stats()
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'liarWins', count(*) filter (where result = 'win' and detail ->> 'role' = 'liar' and detail ->> 'kind' = 'house'),
    'citizenWins', count(*) filter (where result = 'win' and detail ->> 'role' = 'citizen' and detail ->> 'kind' = 'house'),
    'points', coalesce(sum(case when detail ->> 'kind' <> 'house' then 0
                                when result = 'win' and detail ->> 'role' = 'liar' then 3
                                when result = 'win' and detail ->> 'role' = 'citizen' then 1
                                when result = 'loss' and detail ->> 'role' = 'liar' then -1
                                else 0 end), 0),
    'games', count(*) filter (where detail ->> 'kind' = 'house'),
    'friendGames', count(*) filter (where detail ->> 'kind' = 'friend'),
    'piecesToday', public.hwl_pieces_today(auth.uid()), 'dailyCap', (public.hwl_cfg() ->> 'dailyCap')::int)
    from public.game_results where game = 'hidden_word_liar' and user_id = auth.uid()
$$;

select public.hwl_refresh_crown();
