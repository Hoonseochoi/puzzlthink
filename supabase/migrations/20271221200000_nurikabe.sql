-- 누리카베 (nurikabe, page /nurikabe): a logic puzzle on the shared map-challenge tables (새로운 맵 · 맵 뺏기 · 랭킹),
-- the same way as 스타배틀.
--
-- - logic_pool.answer: one '0'/'1' per cell, row by row, '1' = a stone (the sea). Rows: scripts/logic-pool.ts nurikabe=N.
-- - logic_finish needs no change: the player's marks are 0 empty, 1 stone, 2 dot (land), and its default branch already
--   replays the move log and compares the stones with the answer (a dot counts as empty). Numbered cells are '0' in the
--   answer and the page never marks them. Every board has exactly one answer (scripts/nurikabe/check.ts).
-- - logic_floor_ms: 20 s for a 10×10 map (about 55 stones; a drag lays several at once).
-- - Every game list that names blockglass gets 'nurikabe' (patched in place from the live definitions, so other
--   sessions' changes to those functions are kept; each patch stops the migration if its text is not found, and a list
--   that already names nurikabe is left alone, so running it twice changes nothing):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-nurikabe; the
--   icon id pattern c-* is already allowed), logic_floor_ms.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results / game_plays_daily where game = 'nurikabe',
-- then run the patches below with the replacements reversed.

begin;

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'nurikabe: % has no %', t, c; end if;
    if position('''nurikabe''' in def) > 0 then continue; end if;
    if position('''blockglass''::text' in def) = 0 then raise exception 'nurikabe: % does not list blockglass', c; end if;
    def := replace(def, '''blockglass''::text', '''blockglass''::text, ''nurikabe''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.nk_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''nurikabe''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'nurikabe: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.nk_patch('challenge_rows', array['''blockstack'', ''blockglass'')'], array['''blockstack'', ''blockglass'', ''nurikabe'')']);
select pg_temp.nk_patch('count_play', array['''blockstack'', ''blockglass'', '], array['''blockstack'', ''blockglass'', ''nurikabe'', ']);
select pg_temp.nk_patch('logic_start_new', array['''blockstack'', ''blockglass'')'], array['''blockstack'', ''blockglass'', ''nurikabe'')']);
select pg_temp.nk_patch('rank_snapshot_ensure', array['''blockstack'', ''blockglass'', '], array['''blockstack'', ''blockglass'', ''nurikabe'', ']);
select pg_temp.nk_patch('my_game_ranks', array['(''blockglass'', ''blockglass''), '], array['(''blockglass'', ''blockglass''), (''nurikabe'', ''nurikabe''), ']);
select pg_temp.nk_patch('rank_mission_tick', array['(''blockglass'', ''blockglass''), '], array['(''blockglass'', ''blockglass''), (''nurikabe'', ''nurikabe''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'blockstack', 'blockglass', (replace covers both).
select pg_temp.nk_patch('refresh_game_crowns',
  array['''blockstack'', ''blockglass'', ', 'when ''blockglass'' then ''blockglass'' '],
  array['''blockstack'', ''blockglass'', ''nurikabe'', ', 'when ''blockglass'' then ''blockglass'' when ''nurikabe'' then ''nurikabe'' ']);
select pg_temp.nk_patch('logic_floor_ms', array['when ''blockglass'' then 25000 '], array['when ''blockglass'' then 25000 when ''nurikabe'' then 20000 ']);

-- Checks (each raises if a patch did not land).
do $$
begin
  if not public.logic_floor_ms('nurikabe') = 20000 then raise exception 'nurikabe: logic_floor_ms'; end if;
  if position('''nurikabe''' in pg_get_functiondef('public.logic_start_new(text)'::regprocedure)) = 0 then raise exception 'nurikabe: logic_start_new'; end if;
  if position('''nurikabe''' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'nurikabe: challenge_rows'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
