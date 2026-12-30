-- 블랙피스 7W (2027-01-06 00:00 KST): AI 헬 모드의 3층 오목이 시작되고, 컬러 링크는 6W로 끝나요.
-- One rule says it: public.hell_game_on(game, played_at) (src/lib/hell.ts HELL_FIRST_WEEK / HELL_LAST_WEEK is the same rule).
--   color_link_duel: a win before the cut-over keeps its black piece, its certificate and its place on every past board, and one
--     never claimed can still be claimed; from the cut-over on, no black piece and no new certificate.
--   three_story_omok: the other way round. A win from the cut-over on pays like every hell game; an earlier one does not.
-- HIDDEN MISSION · ALL HELL asks for the games in hell mode at the time (hell_games(now())), so it changes at the same moment.
-- Changed: hell_game_on, hell_games, is_hell_clear, mission_games('hell'), black_piece_counted, hell_ai_record_live.
-- Unchanged: claim_hell_clear, check_clear_missions, black_piece_rows / alltime / balance, finalize_hell_weeks (they read the rule),
-- the whole 피스 side, every table.
--
-- Dated, so it can be applied any time before the cut-over; right after the front end is deployed is fine.
-- Apply in ONE transaction: docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < this file
-- (no BEGIN/COMMIT of its own). Idempotent.
-- Guard, inside the same transaction and on one snapshot: every black piece counted before the cut-over, every board up to 6W, and
-- the all-time 블랙피스 and 피스 rows must be the same before and after. Any difference raises, so nothing is applied.
-- Rollback: scripts/hell-renewal/rollback.sql (the previous definitions, from the live DB).

set transaction isolation level repeatable read;
do $tx$ begin
  if now() = statement_timestamp() then raise exception 'run this file in one transaction: psql -1 (nothing applied)'; end if;
  if current_setting('transaction_isolation') not in ('repeatable read', 'serializable') then
    raise exception 'needs one snapshot: start the transaction with this file first (nothing applied)';
  end if;
end $tx$;

create or replace function pg_temp.hell7w_state() returns table(k text, h text) language sql as $$
  select 'counted', md5(coalesce(string_agg(w || c::text, '|' order by w, c::text), ''))
    from generate_series(1, 6) w cross join lateral public.black_piece_counted(w) c
  union all
  select 'boards', md5(coalesce(string_agg(w || c::text, '|' order by w, c::text), ''))
    from generate_series(1, 6) w cross join lateral public.black_piece_rows(w) c
  union all
  select 'alltime', md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_alltime_rows() t
   where now() < timestamptz '2027-01-06 00:00:00+09' -- later the running week may rightly differ
  union all
  select 'piece_alltime', md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.piece_alltime_rows() t
$$;
drop table if exists hell7w_before;
create temp table hell7w_before on commit drop as select * from pg_temp.hell7w_state();

-- ===== the rule
create or replace function public.hell_game_on(p_game text, p_at timestamptz)
returns boolean language sql immutable parallel safe as $$
  select case p_game
    when 'russian_janggi' then p_at < timestamptz '2026-12-02 00:00:00+09'
    when 'color_link_duel' then p_at < timestamptz '2027-01-06 00:00:00+09'
    when 'three_story_omok' then p_at >= timestamptz '2027-01-06 00:00:00+09'
    else p_game in ('wallgo2', 'wallgo', 'janggi', 'blind_gomoku') end;
$$;

create or replace function public.hell_games(p_at timestamptz)
returns text[] language sql immutable parallel safe as $$
  select array(select g.game from unnest(array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel']) with ordinality g(game, i)
                where public.hell_game_on(g.game, p_at) order by g.i);
$$;

revoke all on function public.hell_game_on(text, timestamptz) from public, anon, authenticated;
revoke all on function public.hell_games(timestamptz) from public, anon, authenticated;

-- A 매우 어려움 win, whenever it was played (the date is hell_game_on's part).
create or replace function public.is_hell_clear(p_game text, p_mode text, p_result text, p_detail jsonb)
returns boolean language sql immutable set search_path to 'public' as $$
  select p_result = 'win' and p_mode = 'ai'
     and coalesce(p_detail ->> 'difficulty', p_detail ->> 'level', '') = 'hell'
     and p_game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel')
     and (p_game not in ('wallgo', 'wallgo2') or coalesce(p_detail ->> 'players', '') = '2');
$$;

create or replace function public.mission_games(p_kind text)
returns text[] language sql immutable as $$
  select case p_kind
    when 'hard' then array['three_story_omok', 'choice_holdem', 'gold_silver_bronze', 'mine_oblivion', 'time_auction', 'sniper_holdem', 'card_janggi', 'color_link_duel', 'gradation', 'point_omok', 'two_sided_poker', 'monorail', 'flip_omok',
                           'nine_mens_morris', 'wallgo2', 'indian_poker', 'piggy_bank', 'black_white', 'black_white_2', 'laser_janggi',
                           'blind_gomoku', 'wallgo', 'russian_roulette', 'heavy13', 'janggi', 'russian_janggi', 'sudoku']
    when 'hell' then array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel']
  end;
$$;

-- ===== black pieces: the live definition with three_story_omok in the list
create or replace function public.black_piece_counted(p_week integer)
returns table(user_id uuid, game text, played_at timestamptz)
language sql stable security definer set search_path to 'public'
as $function$
  with b as (
    select * from public.hell_week_bounds(p_week)
  ), hell as (
    select r.user_id, r.game, r.played_at,
           lag(r.played_at) over (partition by r.user_id, r.game order by r.played_at) as prev_at
      from public.game_results r, b
     where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel')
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
$function$;

-- ===== the AI's record on the hell page: 3층 오목 from its first hell day; the others exactly as before
create or replace function public.hell_ai_record_live()
returns table(game text, ai_wins integer, ai_losses integer, draws integer)
language sql stable security definer set search_path to 'public'
as $function$
  select r.game,
         count(*) filter (where r.result = 'loss')::int,
         count(*) filter (where r.result = 'win')::int,
         count(*) filter (where r.result = 'draw')::int
    from public.game_results r
   where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel')
     and r.mode = 'ai'
     and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hell'
     and (r.game not in ('wallgo', 'wallgo2') or coalesce(r.detail ->> 'players', '') = '2')
     and (r.game <> 'three_story_omok' or public.hell_game_on(r.game, r.played_at))
   group by r.game;
$function$;

revoke all on function public.black_piece_counted(integer) from public, anon, authenticated;
revoke all on function public.hell_ai_record_live() from public, anon, authenticated;

-- ===== guard: after
do $guard$
declare bad text;
begin
  select string_agg(coalesce(a.k, b.k), ', ') into bad
    from hell7w_before b full join pg_temp.hell7w_state() a on a.k = b.k where a.h is distinct from b.h;
  if bad is not null then raise exception 'past black pieces changed (%): nothing applied', bad; end if;
end $guard$;

notify pgrst, 'reload schema';
