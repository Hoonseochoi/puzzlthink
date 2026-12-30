-- Undo 20280101009000_hell_three_story_omok.sql: the previous definitions, verbatim from the live DB (2026-12-31).
-- docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < scripts/hell-renewal/rollback.sql

CREATE OR REPLACE FUNCTION public.black_piece_counted(p_week integer)
 RETURNS TABLE(user_id uuid, game text, played_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with b as (
    select * from public.hell_week_bounds(p_week)
  ), hell as (
    select r.user_id, r.game, r.played_at,
           lag(r.played_at) over (partition by r.user_id, r.game order by r.played_at) as prev_at
      from public.game_results r, b
     where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel')
       and r.mode = 'ai' and r.result = 'win'
       and public.is_hell_clear(r.game, r.mode, r.result, r.detail)
       and public.hell_game_on(r.game, r.played_at)
       and r.played_at >= b.starts and r.played_at < b.ends
  ), spaced as (
    select h.* from hell h where h.prev_at is null or h.played_at - h.prev_at >= interval '60 seconds'
  ), numbered as (
    select s.*,
           row_number() over (partition by s.user_id, s.game order by s.played_at) as k,
           count(*) filter (where s.played_at < timestamptz '2026-11-25 23:06:00+00') over (partition by s.user_id, s.game) as before_cap
      from spaced s
  )
  select n.user_id, n.game, n.played_at from numbered n
   where n.game <> 'russian_janggi' or n.k <= greatest(30, n.before_cap);
$function$
;
CREATE OR REPLACE FUNCTION public.hell_ai_record_live()
 RETURNS TABLE(game text, ai_wins integer, ai_losses integer, draws integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.game,
         count(*) filter (where r.result = 'loss')::int,
         count(*) filter (where r.result = 'win')::int,
         count(*) filter (where r.result = 'draw')::int
    from public.game_results r
   where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel')
     and r.mode = 'ai'
     and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hell'
     and (r.game not in ('wallgo', 'wallgo2') or coalesce(r.detail ->> 'players', '') = '2')
   group by r.game;
$function$
;
CREATE OR REPLACE FUNCTION public.hell_game_on(p_game text, p_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
AS $function$
  select case p_game
    when 'russian_janggi' then p_at < timestamptz '2026-12-02 00:00:00+09'
    else p_game in ('wallgo2', 'wallgo', 'janggi', 'blind_gomoku', 'color_link_duel') end;
$function$
;
CREATE OR REPLACE FUNCTION public.hell_games(p_at timestamp with time zone)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
AS $function$
  select array(select g.game from unnest(array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel']) with ordinality g(game, i)
                where public.hell_game_on(g.game, p_at) order by g.i);
$function$
;
CREATE OR REPLACE FUNCTION public.is_hell_clear(p_game text, p_mode text, p_result text, p_detail jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select p_result = 'win' and p_mode = 'ai'
     and coalesce(p_detail ->> 'difficulty', p_detail ->> 'level', '') = 'hell'
     and p_game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel')
     and (p_game not in ('wallgo', 'wallgo2') or coalesce(p_detail ->> 'players', '') = '2');
$function$
;
CREATE OR REPLACE FUNCTION public.mission_games(p_kind text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case p_kind
    when 'hard' then array['three_story_omok', 'choice_holdem', 'gold_silver_bronze', 'mine_oblivion', 'time_auction', 'sniper_holdem', 'card_janggi', 'color_link_duel', 'gradation', 'point_omok', 'two_sided_poker', 'monorail', 'flip_omok',
                           'nine_mens_morris', 'wallgo2', 'indian_poker', 'piggy_bank', 'black_white', 'black_white_2', 'laser_janggi',
                           'blind_gomoku', 'wallgo', 'russian_roulette', 'heavy13', 'janggi', 'russian_janggi', 'sudoku']
    when 'hell' then array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel']
  end;
$function$
;
notify pgrst, 'reload schema';
