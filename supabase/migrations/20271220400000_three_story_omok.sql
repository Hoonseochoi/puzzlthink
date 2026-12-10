-- 3층 오목 (three_story_omok) in the shared records: results and play counts, its #1 crown icon ('c-three_story_omok',
-- already allowed by the c-[a-z0-9_] icon pattern) and the 어려움 clear list of the HIDDEN MISSION (mission_games 'hard').
-- A win against the 어려움 AI is a hard clear (the client sends detail.level = 'hard'; is_hard_clear reads it), so it also
-- counts for the 피스 race through the existing hard-AI-win rule — nothing to change there. Its 어려움 clear badge
-- 'x-three_story_omok' is allowed by the x-[a-z0-9_] pattern and granted by the hard_clears trigger.
-- Note for the reviewer: mission_hard_need() stays as it is, so ALL HARD stays "any N of the list". To keep "every game",
-- raise it (and HARD_MISSION_NEED in src/lib/hardClear.ts).
--
-- Order-independent, like 20271218500000_choice_holdem.sql: it reads each live definition, adds 'three_story_omok' next to
-- 'hit_stay' and re-creates it. Running it twice changes nothing. Apply after any migration that re-creates these lists
-- wholesale. Rollback: see the end.
--
-- Trial (scratch copy or begin … rollback):
--   begin;
--   \i supabase/migrations/20271220400000_three_story_omok.sql
--   select pg_get_constraintdef(oid) like '%three_story_omok%' from pg_constraint where conname in ('game_results_game_check', 'game_plays_daily_game_check');
--   select position('three_story_omok' in pg_get_functiondef(p::regprocedure)) > 0 from unnest(array['public.count_play(text, text)', 'public.refresh_game_crowns()', 'public.mission_games(text)']) p;
--   select 'three_story_omok' = any (public.mission_games('hard'));
--   select public.count_play('three_story_omok', 'ai');            -- accepted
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
    if position('''three_story_omok''' in def) = 0 then
      if position('''hit_stay''::text' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '''hit_stay''::text', '''hit_stay''::text, ''three_story_omok''::text');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  -- 2. count_play (play counter), refresh_game_crowns (#1 icons) and mission_games('hard'): the same list edit.
  foreach def in array array['public.count_play(text, text)', 'public.refresh_game_crowns()', 'public.mission_games(text)'] loop
    def := pg_get_functiondef(def::regprocedure);
    if position('''three_story_omok''' in def) = 0 then
      if def like '%mission_games%' then
        if position('when ''hard'' then array[''' in def) = 0 then raise exception 'unexpected mission_games: %', def; end if;
        def := replace(def, 'when ''hard'' then array[''', 'when ''hard'' then array[''three_story_omok'', ''');
      else
        if position('''hit_stay''' in def) = 0 then raise exception 'hit_stay not found in %', left(def, 120); end if;
        def := replace(def, '''hit_stay''', '''hit_stay'', ''three_story_omok''');
      end if;
      execute def;
    end if;
  end loop;
end $$;

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback (only if no three_story_omok rows were recorded; delete them first otherwise): run the same block with
-- replace(def, ', ''three_story_omok''::text', '') for the checks, replace(def, ', ''three_story_omok''', '') for count_play and
-- refresh_game_crowns, and replace(def, '''three_story_omok'', ', '') for mission_games.
