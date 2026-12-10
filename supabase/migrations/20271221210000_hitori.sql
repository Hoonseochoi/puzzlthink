-- 히토리 (hitori, page /hitori): a logic puzzle on the shared map-challenge tables (새로운 맵 · 맵 뺏기 · 랭킹),
-- the same way as 스타배틀 and 누리카베. Apply after 20271221200000_nurikabe.sql: every patch below anchors on the
-- 'nurikabe' entries that migration adds, and stops if they are missing.
--
-- - logic_pool.answer: one '0'/'1' per cell, row by row, '1' = a stone (a covered number). Rows: scripts/logic-pool.ts hitori=N.
-- - logic_finish needs no change: the player's marks are 0 empty, 1 stone, 2 ring (kept), and its default branch already
--   replays the move log and compares the stones with the answer (a ring counts as empty). Every board has exactly one
--   answer (scripts/hitori/check.ts).
-- - logic_floor_ms: 15 s for a 10×10 map (about 29 stones; rings are optional).
-- - Every game list that names nurikabe gets 'hitori' (patched in place from the live definitions, so other sessions'
--   changes to those functions are kept; each patch stops the migration if its text is not found, and a list that
--   already names hitori is left alone, so running it twice changes nothing):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-hitori; the
--   icon id pattern c-* is already allowed), logic_floor_ms.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results / game_plays_daily where game = 'hitori',
-- then run the patches below with the replacements reversed.

begin;

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'hitori: % has no %', t, c; end if;
    if position('''hitori''' in def) > 0 then continue; end if;
    if position('''nurikabe''::text' in def) = 0 then raise exception 'hitori: % does not list nurikabe (apply the nurikabe migration first)', c; end if;
    def := replace(def, '''nurikabe''::text', '''nurikabe''::text, ''hitori''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.ht_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''hitori''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'hitori: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.ht_patch('challenge_rows', array['''blockglass'', ''nurikabe'')'], array['''blockglass'', ''nurikabe'', ''hitori'')']);
select pg_temp.ht_patch('count_play', array['''blockglass'', ''nurikabe'', '], array['''blockglass'', ''nurikabe'', ''hitori'', ']);
select pg_temp.ht_patch('logic_start_new', array['''blockglass'', ''nurikabe'')'], array['''blockglass'', ''nurikabe'', ''hitori'')']);
select pg_temp.ht_patch('rank_snapshot_ensure', array['''blockglass'', ''nurikabe'', '], array['''blockglass'', ''nurikabe'', ''hitori'', ']);
select pg_temp.ht_patch('my_game_ranks', array['(''nurikabe'', ''nurikabe''), '], array['(''nurikabe'', ''nurikabe''), (''hitori'', ''hitori''), ']);
select pg_temp.ht_patch('rank_mission_tick', array['(''nurikabe'', ''nurikabe''), '], array['(''nurikabe'', ''nurikabe''), (''hitori'', ''hitori''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'blockglass', 'nurikabe', (replace covers both).
select pg_temp.ht_patch('refresh_game_crowns',
  array['''blockglass'', ''nurikabe'', ', 'when ''nurikabe'' then ''nurikabe'' '],
  array['''blockglass'', ''nurikabe'', ''hitori'', ', 'when ''nurikabe'' then ''nurikabe'' when ''hitori'' then ''hitori'' ']);
select pg_temp.ht_patch('logic_floor_ms', array['when ''nurikabe'' then 20000 '], array['when ''nurikabe'' then 20000 when ''hitori'' then 15000 ']);

-- Checks (each raises if a patch did not land).
do $$
begin
  if not public.logic_floor_ms('hitori') = 15000 then raise exception 'hitori: logic_floor_ms'; end if;
  if position('''hitori''' in pg_get_functiondef('public.logic_start_new(text)'::regprocedure)) = 0 then raise exception 'hitori: logic_start_new'; end if;
  if position('''hitori''' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'hitori: challenge_rows'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
