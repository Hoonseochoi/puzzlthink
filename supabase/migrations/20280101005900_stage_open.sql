-- 퍼즐스테이지 (PUZZLSTAGE) opens: its record name `puzzle_stage` joins the two shared lists of games.
--
--  * game_results, game_plays_daily: their game CHECKs take 'puzzle_stage'.
--  * count_play(): counts its plays, which is also what 지금 많이 하는 게임 (home_chart_refresh) reads.
--
-- With that, a finished stage is saved the way every other game's is (start_game_ticket → report_game_result): the
-- member's play count, and the saved result that game_review_save asks for before it takes stars. Reviews and reports
-- (game_review_*, submit_bug_report) take any game name, so they need nothing here. No ranking reads these rows: the
-- grade and score in them come from the browser.
--
-- WHEN: apply BEFORE merging and deploying the opening PR. It only adds a name, so the site as it is does not notice.
-- Deployed first instead, the game still plays, but its results and play counts are dropped until this runs.
-- Lists are extended from their definitions at apply time, so names added by other migrations are kept in either
-- order. Running this twice changes nothing.
-- UNDO: leave it. An unused name in the lists does nothing, and rows saved under it would block taking it out.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101005900_stage_open.sql
begin;

do $$
declare t text; c text; def text;
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'stage_open: % has no %', t, c; end if;
    if position('''puzzle_stage''' in def) > 0 then continue; end if;
    if position('''ox_quiz''::text' in def) = 0 then raise exception 'stage_open: % does not list ox_quiz', c; end if;
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, replace(def, '''ox_quiz''::text', '''ox_quiz''::text, ''puzzle_stage''::text'));
  end loop;

  def := pg_get_functiondef('public.count_play(text, text)'::regprocedure);
  if position('''puzzle_stage''' in def) = 0 then
    if position('''ox_quiz'', ' in def) = 0 then raise exception 'stage_open: count_play has changed'; end if;
    execute replace(def, '''ox_quiz'', ', '''ox_quiz'', ''puzzle_stage'', ');
  end if;
end $$;

-- Checks: each raises if a list did not take the name.
do $$
declare c text;
begin
  foreach c in array array['game_results_game_check', 'game_plays_daily_game_check'] loop
    if (select position('''puzzle_stage''' in pg_get_constraintdef(oid)) > 0 and position('''ox_quiz''' in pg_get_constraintdef(oid)) > 0 and convalidated
          from pg_constraint where conname = c and connamespace = 'public'::regnamespace) is not true then
      raise exception 'stage_open: % does not take puzzle_stage', c;
    end if;
  end loop;
  if position('''puzzle_stage''' in pg_get_functiondef('public.count_play(text, text)'::regprocedure)) = 0 then
    raise exception 'stage_open: count_play not patched';
  end if;
end $$;

commit;
