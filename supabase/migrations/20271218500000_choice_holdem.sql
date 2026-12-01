-- 초이스 홀덤 (choice_holdem) in the shared records: results and play counts, its #1 crown icon ('c-choice_holdem',
-- already allowed by the c-[a-z0-9_] icon pattern) and the 어려움 clear list of the HIDDEN MISSION (mission_games 'hard').
-- A win against an 어려움 regular is a hard clear (the client sends detail.difficulty = 'hard'; 중간 sends 'normal'), so
-- it also counts for the 피스 race through the existing hard-AI-win rule (piece_race_rows: mode 'ai', result 'win',
-- difficulty 'hard', no items, capped per game by piece_period_cap) — nothing to change there.
-- Note for the reviewer: mission_hard_need() stays 24, so ALL HARD becomes "any 24 of N" (with 금은동's
-- 20271218200000 also applied, 24 of 26). To keep "every game", raise it (and HARD_MISSION_NEED in src/lib/hardClear.ts).
--
-- Order-independent, like 20271201000000_mine_oblivion.sql: it reads each live definition, adds 'choice_holdem' next to
-- 'hit_stay' and re-creates it. Running it twice changes nothing. Apply after any migration that re-creates these lists
-- wholesale. Rollback: see the end.
--
-- Trial (scratch copy or begin … rollback):
--   begin;
--   \i supabase/migrations/20271218500000_choice_holdem.sql
--   select pg_get_constraintdef(oid) like '%choice_holdem%' from pg_constraint where conname in ('game_results_game_check', 'game_plays_daily_game_check');
--   select position('choice_holdem' in pg_get_functiondef(p::regprocedure)) > 0 from unnest(array['public.count_play(text, text)', 'public.refresh_game_crowns()', 'public.mission_games(text)']) p;
--   select 'choice_holdem' = any (public.mission_games('hard'));
--   select public.count_play('choice_holdem', 'ai');            -- accepted
--   rollback;
do $$
declare
  def text;
  c record;
begin
  -- 1. The game CHECKs on game_results and game_plays_daily: add the id next to 'hit_stay'.
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('game_results_game_check', 'game_plays_daily_game_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('''choice_holdem''' in def) = 0 then
      if position('''hit_stay''::text' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '''hit_stay''::text', '''hit_stay''::text, ''choice_holdem''::text');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  -- 2. count_play (play counter), refresh_game_crowns (#1 icons) and mission_games('hard'): the same list edit.
  foreach def in array array['public.count_play(text, text)', 'public.refresh_game_crowns()', 'public.mission_games(text)'] loop
    def := pg_get_functiondef(def::regprocedure);
    if position('''choice_holdem''' in def) = 0 then
      if def like '%mission_games%' then
        if position('when ''hard'' then array[''' in def) = 0 then raise exception 'unexpected mission_games: %', def; end if;
        def := replace(def, 'when ''hard'' then array[''', 'when ''hard'' then array[''choice_holdem'', ''');
      else
        if position('''hit_stay''' in def) = 0 then raise exception 'hit_stay not found in %', left(def, 120); end if;
        def := replace(def, '''hit_stay''', '''hit_stay'', ''choice_holdem''');
      end if;
      execute def;
    end if;
  end loop;
end $$;

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback (only if no choice_holdem rows were recorded; delete them first otherwise): run the same block with
-- replace(def, ', ''choice_holdem''::text', '') for the checks, replace(def, ', ''choice_holdem''', '') for count_play and
-- refresh_game_crowns, and replace(def, '''choice_holdem'', ', '') for mission_games.
