-- 2048: runs a person could not have played don't count, and block icons need a saved game that made the block.
--  - m2_run_ok(detail): the biggest block fits the moves (all blocks add up to at most 4·(moves + 2)), and a run
--    that reports its length was not faster than 8 moves a second (people top out near 5; scripts play 15–60).
--  - challenge_rows: the 2048 board skips runs that fail it (with the existing score bound).
--  - grant_icon_2048_on_result: icons only from runs that pass it.
--  - claim_icon_2048 (called mid-game when a 2048+ block appears): no longer trusts the number it is sent.
--    It gives the 2048 icon, and bigger ones only up to the biggest block of the player's saved, valid games;
--    the rest arrive when the run is saved (the trigger above).

create or replace function public.m2_run_ok(d jsonb)
returns boolean language sql immutable set search_path = public as $$
  select (d ->> 'moves') ~ '^[0-9]{1,7}$'
     and (not ((d ->> 'max') ~ '^[0-9]{1,7}$') or (d ->> 'max')::bigint <= 4 * ((d ->> 'moves')::bigint + 2))
     and (not ((d ->> 'durationMs') ~ '^[0-9]{1,12}$') or (d ->> 'moves')::int < 200
          or (d ->> 'moves')::bigint * 1000 <= 8 * greatest((d ->> 'durationMs')::bigint, 1));
$$;

CREATE OR REPLACE FUNCTION public.challenge_rows(p_board text)
 RETURNS TABLE(user_id uuid, score integer, sub integer, rnk integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with runs as (
    select r.user_id, (r.detail ->> 'score')::int as score, nullif(r.detail ->> 'durationMs', '')::int as sub, r.played_at
      from public.game_results r
     where p_board in ('gyulhap10', 'gyulhap5') and r.game = 'gyulhap' and r.mode = 'solo'
       and r.detail ->> 'mode' = case p_board when 'gyulhap10' then 'challenge10' else 'challenge5' end
       and (r.detail ->> 'score') ~ '^-?[0-9]+$' and not (r.detail ? 'voided')
    union all
    select r.user_id, (r.detail ->> 'score')::int, null, r.played_at
      from public.game_results r
     where p_board = 'hexagon' and r.game = 'hexagon' and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and (r.detail ->> 'score') ~ '^-?[0-9]+$' and not (r.detail ? 'voided')
    union all
    -- 수식 신호등 · 수식의 탑 10분 챌린지: equations solved / points. For 수식 신호등, sub = guesses used (fewer first on a tie).
    select r.user_id, (r.detail ->> 'score')::int,
           case when r.game = 'equation_signal' and (r.detail ->> 'guesses') ~ '^[0-9]{1,5}$' then (r.detail ->> 'guesses')::int end, r.played_at
      from public.game_results r
     where ((p_board = 'eqsignal' and r.game = 'equation_signal')
            or (p_board = 'eqtower' and r.game = 'equation_tower' and coalesce(r.detail ->> 'level', 'hard') = 'hard'))
       and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and (r.detail ->> 'score') ~ '^[0-9]{1,4}$' and not (r.detail ? 'voided')
    union all
    -- sub = minus the run's biggest block: the ranking shows it as the player's picture, and on a tied score
    -- the bigger block goes first (sub sorts ascending).
    select r.user_id, (r.detail ->> 'score')::int,
           case when (r.detail ->> 'max') ~ '^[0-9]{1,6}$' then -((r.detail ->> 'max')::int) end, r.played_at
      from public.game_results r
     where p_board = 'merge2048' and r.game = 'merge2048' and r.mode = 'solo' and r.detail ->> 'mode' = 'endless'
       and (r.detail ->> 'score') ~ '^[0-9]+$' and (r.detail ->> 'moves') ~ '^[0-9]+$' and not (r.detail ? 'voided')
       -- A run spawns at most a 4 per move, so its blocks add up to at most 4·(moves + 2), and every point of
       -- score is one of those values merged again (at most 16 times on the way to 131072): drop runs past that.
       and (r.detail ->> 'score')::bigint <= 64 * ((r.detail ->> 'moves')::bigint + 2)
       and public.m2_run_ok(r.detail)
    union all
    select r.user_id, (r.detail ->> 'correct')::int, nullif(r.detail ->> 'avgMs', '')::int, r.played_at
      from public.game_results r
     where p_board like 'nemo\_%' and r.game = 'nemo_count' and r.mode = 'solo'
       and r.detail ->> 'difficulty' = substr(p_board, 6) and (r.detail ->> 'correct') ~ '^[0-9]+$' and not (r.detail ? 'voided')
  ),
  best as (
    select distinct on (x.user_id) x.user_id, x.score, x.sub, x.played_at
      from runs x where x.score > 0
     order by x.user_id, x.score desc, x.sub asc nulls last, x.played_at
  ),
  ranked as (
    select b.user_id, b.score, b.sub, (row_number() over (order by b.score desc, b.sub asc nulls last, b.played_at))::int as rnk
      from best b join public.profiles p on p.id = b.user_id where p.show_in_hall
  )
  select * from ranked
  union all
  select o.user_id, o.maps, o.best_ms, o.rnk from public.slither_owner_rows() o where p_board = 'slither'
  union all
  select l.user_id, l.maps, l.best_ms, l.rnk from public.logic_owner_rows(p_board) l where p_board in ('masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap')
  union all
  select h.user_id, h.points, h.games, h.rnk from public.hw_rank_rows() h where p_board = 'hidden_word'
  union all
  select h.user_id, h.points, h.games, h.rnk from public.hw_level_rank_rows('plus') h where p_board = 'hidden_word_plus';
$function$;

CREATE OR REPLACE FUNCTION public.grant_icon_2048_on_result()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.game = 'merge2048' and new.user_id is not null and (new.detail ->> 'max') ~ '^[0-9]{1,7}$' and (new.detail ->> 'max')::int >= 2048
     and not (new.detail ? 'voided') and public.m2_run_ok(new.detail) then
    begin
      perform public.grant_icons_2048(new.user_id, (new.detail ->> 'max')::int);
    exception when others then null; -- never block saving the game
    end;
  end if;
  return new;
end; $function$;

CREATE OR REPLACE FUNCTION public.claim_icon_2048(p_max integer DEFAULT 2048)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_saved integer;
begin
  if auth.uid() is null or p_max is null or p_max < 2048 or p_max > 131072 then return false; end if;
  select max((r.detail ->> 'max')::int) into v_saved
    from public.game_results r
   where r.user_id = auth.uid() and r.game = 'merge2048' and (r.detail ->> 'max') ~ '^[0-9]{1,7}$'
     and not (r.detail ? 'voided') and public.m2_run_ok(r.detail);
  return public.grant_icons_2048(auth.uid(), least(p_max, greatest(2048, coalesce(v_saved, 0))));
end; $function$;
revoke all on function public.claim_icon_2048(integer) from public, anon;
grant execute on function public.claim_icon_2048(integer) to authenticated;

delete from public.rpc_cache where key like 'challenge_top:merge2048:%' or key like 'hall_of_fame:%';
