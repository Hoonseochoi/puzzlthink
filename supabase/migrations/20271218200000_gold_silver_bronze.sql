-- 금은동 (gold_silver_bronze) in the shared records: results and play counts, its #1 crown icon ('c-gold_silver_bronze',
-- already allowed by the c-[a-z0-9_] icon pattern; the hard-clear icon 'x-gold_silver_bronze' likewise) and the 어려움
-- clear list of the HIDDEN MISSION (mission_games 'hard'). A win against the 어려움 AI is a hard clear (is_hard_clear reads
-- detail.difficulty = 'hard'), and like every hard win without items it counts toward the week's 피스 (piece_period_pieces
-- excludes only russian_roulette, indian_poker and two_sided_poker; nothing to change there).
--
-- Note for the reviewer: mission_hard_need() stays 24. With this game the 'hard' list has 25 games, so ALL HARD becomes
-- "any 24 of 25". To keep "every game", raise it to 25 (and HARD_MISSION_NEED in src/lib/hardClear.ts) in the same go.
--
-- Order-independent, like 20271201000000_mine_oblivion.sql: it patches whatever is live instead of shipping copies of
-- the shared definitions. It reads each definition, adds 'gold_silver_bronze' to its game list next to 'mine_oblivion'
-- and re-creates it; running it twice changes nothing. Apply after any migration that re-creates these lists wholesale.
-- Rollback: see the comment at the end.
do $$
declare
  def text;
  c record;
begin
  -- 1. The game CHECKs on game_results and game_plays_daily: add the id next to 'mine_oblivion'.
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('game_results_game_check', 'game_plays_daily_game_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('''gold_silver_bronze''' in def) = 0 then
      if position('''mine_oblivion''::text' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '''mine_oblivion''::text', '''mine_oblivion''::text, ''gold_silver_bronze''::text');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  -- 2. count_play (play counter), refresh_game_crowns (#1 icons) and mission_games('hard'): the same list edit.
  foreach def in array array['public.count_play(text, text)', 'public.refresh_game_crowns()', 'public.mission_games(text)'] loop
    def := pg_get_functiondef(def::regprocedure);
    if position('''gold_silver_bronze''' in def) = 0 then
      if def like '%mission_games%' then
        if position('when ''hard'' then array[''' in def) = 0 then raise exception 'unexpected mission_games: %', def; end if;
        def := replace(def, 'when ''hard'' then array[''', 'when ''hard'' then array[''gold_silver_bronze'', ''');
      else
        if position('''mine_oblivion''' in def) = 0 then raise exception 'mine_oblivion not found in %', left(def, 120); end if;
        def := replace(def, '''mine_oblivion''', '''mine_oblivion'', ''gold_silver_bronze''');
      end if;
      execute def;
    end if;
  end loop;
end $$;

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback (only if no gold_silver_bronze rows were recorded; delete them first otherwise): run the same block with
-- replace(def, ', ''gold_silver_bronze''::text', '') for the checks, replace(def, ', ''gold_silver_bronze''', '') for
-- count_play and refresh_game_crowns, and replace(def, '''gold_silver_bronze'', ', '') for mission_games.
