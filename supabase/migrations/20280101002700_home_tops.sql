-- The home page's 지금 많이 하는 게임: each game shows who holds its #1 (the 게임 1위 crown) under its name, with that
-- member's own profile icon (owner, 2026-12-26). home_board() gains `tops`: { game: { name, stone } } for the first
-- twenty games of the chart that have a crown holder. The same names are already public through game_crowns_public()
-- and the icons through stone_choices_public(); this only saves the page two more requests.
--
-- Applied by hand on the live database (docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1).
-- A page that finds no `tops` shows the game's genre as before, so order of release is free.
-- Undo: take the `'tops', (…),` lines back out of home_board().
do $$
declare def text; anchor constant text := E'    ''ice'', v_ice,\n';
        add constant text := E'    ''tops'', (select coalesce(jsonb_object_agg(c.game, jsonb_build_object(\n'
          || E'                ''name'', coalesce(nullif(p.nickname, ''''), ''Player''), ''stone'', public.effective_stone(k.user_id))), ''{}''::jsonb)\n'
          || E'               from public.home_chart c join public.game_crowns k on k.game = c.game join public.profiles p on p.id = k.user_id\n'
          || E'              where c.rank <= 20),\n';
begin
  def := pg_get_functiondef('public.home_board()'::regprocedure);
  if position('''tops''' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'home_tops: home_board anchor not found'; end if;
  execute replace(def, anchor, anchor || add);
  if position('''tops''' in pg_get_functiondef('public.home_board()'::regprocedure)) = 0 then raise exception 'home_tops: home_board not patched'; end if;
end $$;

notify pgrst, 'reload schema';
