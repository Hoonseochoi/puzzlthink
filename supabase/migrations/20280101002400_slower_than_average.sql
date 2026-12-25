-- 「공략 보시고 다시 해볼까요?」 on result screens (src/components/GuideNudge.tsx): was this clear slower than the average
-- clear of the same game and size/level? Answers true or false only, or null when it cannot say (an unknown game or
-- level, or too few clears yet); never a time, a count or a name.
--
--   Average = plain mean of the players' own clears. Left out: flagged and voided runs, and 맵 뺏기 (beat / steal) runs,
--   whose clock is cut at the holder's record and would pull the mean down.
--   p_level: board size for 슬리더링크 and the logic games ('11', '15' …), the level's id where the game has levels
--   ('normal', 'hard' …), '' for the games with one kind of board (명제 바둑, 큐브).
--   Cost: one read of rpc_cache. The averages of a game are worked out again at most every 6 hours, by one caller.
--
-- Safe to run again. No table or index is added.

create or replace function public.clear_time_averages(p_game text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with clears(lv, ms) as (
    select c.dots::text, r.ms::numeric from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id
     where p_game = 'slitherlink' and r.kind = 'new' and r.result = 'clear' and r.flag is null
    union all
    select b.size::text, r.ms from public.logic_runs r join public.logic_boards b on b.id = r.board_id
     where r.game = p_game and r.kind = 'new' and r.result = 'clear' and r.flag is null
    union all
    select r.level, r.ms from public.fog_runs r
     where p_game = 'fog_slither' and r.mode in ('practice', 'map') and r.kind is distinct from 'beat' and r.result = 'clear' and r.flag is null
    union all
    select '', r.ms + r.penalty_ms from public.prop_runs r
     where p_game = 'proposition_go' and r.result = 'clear' and r.flag is null
    union all
    select '', r.ms from public.cube_runs r
     where p_game = 'puzzle_cube' and r.ended = 'solved' and r.flag is null and not coalesce(r.void, false)
    union all
    select g.detail->>'level', coalesce(g.detail->>'durationMs', g.detail->>'ms')::numeric from public.game_results g
     where p_game in ('parking', 'puzzle_snug', 'ice_delivery') and g.game = p_game and g.mode = 'solo' and g.result = 'win'
       and g.detail->>'flag' is null and g.detail->>'voided' is null and g.detail->>'kind' is distinct from 'steal'
    union all
    select g.detail->>'difficulty', (g.detail->>'seconds')::numeric * 1000 from public.game_results g
     where p_game = 'sudoku' and g.game = 'sudoku' and g.mode = 'solo' and g.result = 'win' and g.detail->>'voided' is null
  )
  select coalesce(jsonb_object_agg(lv, mean), '{}'::jsonb)
    from (select lv, round(avg(ms)) mean from clears where lv is not null and ms > 0 group by lv having count(*) >= 30) t;
$$;
revoke all on function public.clear_time_averages(text) from public, anon, authenticated;

create or replace function public.slower_than_average(p_game text, p_level text, p_ms integer)
returns boolean language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare j jsonb; mean numeric;
begin
  if p_ms is null or p_ms <= 0 or p_game is null or p_game not in (
    'slitherlink', 'fog_slither', 'masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'nurikabe',
    'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro', 'blockstack', 'blockglass', 'proposition_go', 'puzzle_cube',
    'parking', 'puzzle_snug', 'ice_delivery', 'sudoku') then return null; end if;
  j := public.rpc_cache_get('clear_avg:' || p_game, interval '6 hours');
  if j is null then
    j := public.clear_time_averages(p_game);
    perform public.rpc_cache_put('clear_avg:' || p_game, j);
  end if;
  mean := (j->>coalesce(p_level, ''))::numeric;
  return p_ms > mean; -- null when there is no average to compare with
end $$;
revoke all on function public.slower_than_average(text, text, integer) from public;
grant execute on function public.slower_than_average(text, text, integer) to anon, authenticated;
