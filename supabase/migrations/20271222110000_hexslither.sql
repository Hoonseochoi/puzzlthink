-- 육각 슬리더링크 (hexslither, page /hex-slitherlink): a logic puzzle on the shared map-challenge tables (새로운 맵 · 맵 뺏기 ·
-- 랭킹), the same way as 누리카베, 히토리 and 켄켄. Apply after 20271221220000_kenken.sql: every patch below anchors on the
-- 'kenken' entries that migration adds, and stops if they are missing.
--
-- - logic_pool.answer: one '0'/'1' per side of the hex board (⬡6 = 306 sides), in the order of src/lib/hexslither.ts
--   geometry(). Rows: scripts/logic-pool.ts hexslither=N.
-- - logic_finish and logic_marks_ok need no change: the marks are 0 (empty), 1 (line), 2 (✕), the default branch,
--   and a ✕ counts as no line against an answer of '0'/'1' (every board has exactly one loop: scripts/hexslither/check.ts).
-- - logic_floor_ms: 30 s for a ⬡6 map (about 100 lines to draw; the default for unlisted games is 25 s).
-- - Every game list that names kenken gets 'hexslither' (patched in place from the live definitions; each patch stops
--   the migration if its text is not found, and a function that already names hexslither is left alone):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-hexslither; the
--   icon id pattern c-* is already allowed), logic_floor_ms.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results / game_plays_daily where game = 'hexslither',
-- then run the patches below with the replacements reversed.

begin;
-- The CHECK swaps lock busy tables (game_results): give up quickly instead of queueing behind live traffic; rerun if it times out.
set local lock_timeout = '4s';

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'hexslither: % has no %', t, c; end if;
    if position('''hexslither''' in def) > 0 then continue; end if;
    if position('''kenken''::text' in def) = 0 then raise exception 'hexslither: % does not list kenken (apply the kenken migration first)', c; end if;
    def := replace(def, '''kenken''::text', '''kenken''::text, ''hexslither''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.hx_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''hexslither''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'hexslither: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.hx_patch('challenge_rows', array['''hitori'', ''kenken'')'], array['''hitori'', ''kenken'', ''hexslither'')']);
select pg_temp.hx_patch('count_play', array['''hitori'', ''kenken'', '], array['''hitori'', ''kenken'', ''hexslither'', ']);
select pg_temp.hx_patch('logic_start_new', array['''hitori'', ''kenken'')'], array['''hitori'', ''kenken'', ''hexslither'')']);
select pg_temp.hx_patch('rank_snapshot_ensure', array['''hitori'', ''kenken'', '], array['''hitori'', ''kenken'', ''hexslither'', ']);
select pg_temp.hx_patch('my_game_ranks', array['(''kenken'', ''kenken''), '], array['(''kenken'', ''kenken''), (''hexslither'', ''hexslither''), ']);
select pg_temp.hx_patch('rank_mission_tick', array['(''kenken'', ''kenken''), '], array['(''kenken'', ''kenken''), (''hexslither'', ''hexslither''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'hitori', 'kenken', (replace covers both).
select pg_temp.hx_patch('refresh_game_crowns',
  array['''hitori'', ''kenken'', ', 'when ''kenken'' then ''kenken'' '],
  array['''hitori'', ''kenken'', ''hexslither'', ', 'when ''kenken'' then ''kenken'' when ''hexslither'' then ''hexslither'' ']);
select pg_temp.hx_patch('logic_floor_ms', array['when ''kenken'' then 20000 '], array['when ''kenken'' then 20000 when ''hexslither'' then 30000 ']);

-- Checks (each raises if a patch did not land).
do $$
begin
  if not public.logic_floor_ms('hexslither') = 30000 then raise exception 'hexslither: logic_floor_ms'; end if;
  if position('''hexslither''' in pg_get_functiondef('public.logic_start_new(text)'::regprocedure)) = 0 then raise exception 'hexslither: logic_start_new'; end if;
  if position('''hexslither''' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'hexslither: challenge_rows'; end if;
  -- the default marks check: line = '1', ✕ and empty = '0'
  if not public.logic_marks_ok('hexslither', 2, '0110', array[2, 1, 1, 0]::smallint[], null, null) or public.logic_marks_ok('hexslither', 2, '0110', array[1, 1, 1, 0]::smallint[], null, null) then raise exception 'hexslither: logic_marks_ok'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
