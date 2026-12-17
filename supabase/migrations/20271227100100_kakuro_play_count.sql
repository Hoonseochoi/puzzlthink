-- 카쿠로 (kakuro, page /kakuro): practice only, so the server keeps nothing but the anonymous play counter.
-- The page calls count_play('kakuro', 'solo') when a board is finished (src/components/kakuro/KakuroGame.tsx); until this
-- runs, that call is refused quietly and nothing else on the page depends on it.
--
-- - game_plays_daily_game_check gets 'kakuro' (next to 'kenken').
-- - count_play's game list gets 'kakuro' (next to 'fog_slither', the last game added there).
-- Patched in place from the live definitions, so other sessions' changes are kept; each patch stops the migration if
-- its anchor is not found, and one that already names kakuro is left alone, so running it twice changes nothing.
-- No results, rankings, crowns or pool: those stay off until a challenge mode is added.
-- Not applied automatically: run by hand on supabase-db.
--
-- Rollback: delete from game_plays_daily where game = 'kakuro'; then run the two patches with the replacements reversed.

begin;

do $$
declare def text;
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.game_plays_daily'::regclass and conname = 'game_plays_daily_game_check';
  if def is null then raise exception 'kakuro: game_plays_daily has no game_plays_daily_game_check'; end if;
  if position('''kakuro''' in def) = 0 then
    if position('''kenken''::text' in def) = 0 then raise exception 'kakuro: game_plays_daily_game_check does not list kenken'; end if;
    def := replace(def, '''kenken''::text', '''kenken''::text, ''kakuro''::text');
    alter table public.game_plays_daily drop constraint game_plays_daily_game_check;
    execute format('alter table public.game_plays_daily add constraint game_plays_daily_game_check %s', def);
  end if;
end $$;

do $$
declare def text;
begin
  def := pg_get_functiondef('public.count_play(text, text)'::regprocedure);
  if position('''kakuro''' in def) > 0 then return; end if;
  if position('''fog_slither'', ' in def) = 0 then raise exception 'kakuro: count_play has changed (''fog_slither'', not found)'; end if;
  execute replace(def, '''fog_slither'', ', '''fog_slither'', ''kakuro'', ');
end $$;

-- Checks.
do $$
begin
  if position('''kakuro''' in pg_get_functiondef('public.count_play(text, text)'::regprocedure)) = 0 then raise exception 'kakuro: count_play'; end if;
  if position('''kakuro''' in (select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.game_plays_daily'::regclass and conname = 'game_plays_daily_game_check')) = 0 then raise exception 'kakuro: game_plays_daily check'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
