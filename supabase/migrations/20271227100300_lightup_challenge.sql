-- 라이트업 (lightup, page /light-up): 맵 뺏기 on the shared map-challenge tables (새로운 맵 · 맵 뺏기 · 랭킹), the same way
-- as 누리카베, 히토리, 켄켄 and 육각 슬리더링크. Until now the page was practice only. Apply after
-- 20271222110000_hexslither.sql: every patch below anchors on the 'hexslither' entries that migration adds, and stops if
-- they are missing.
--
-- - logic_pool.answer: one '0'/'1' per cell of the 10×10 board, row by row ('1' = a bulb; black cells '0'). Rows:
--   scripts/logic-pool.ts lightup=N.
-- - logic_marks_ok needs no change: the marks are 0 (empty), 1 (bulb), 2 (dot), the default branch, and a dot counts as
--   no bulb against the answer (every board has exactly one answer: scripts/lightup/check.ts). logic_finish's move check
--   takes 0–2 already.
-- - logic_finish: the move-spread check (logic_pace) gets 블록쌓기's smaller input count for lightup: a 10×10 board can be
--   solved with fewer bulbs than the default count, and a player who places only bulbs was flagged in the trial.
-- - logic_floor_ms: an entry for lightup (a 10×10 map).
-- - Every game list that names hexslither gets 'lightup' (patched in place from the live definitions; each patch stops
--   the migration if its text is not found, and a function or CHECK that already names lightup is left alone, so running
--   it twice changes nothing):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-lightup),
--   logic_floor_ms, logic_finish.
-- - profile_icons_icon_check already takes c-lightup (its c-[a-z0-9_]{1,40} pattern); the check at the end makes sure.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results / game_plays_daily where game = 'lightup',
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
    if def is null then raise exception 'lightup: % has no %', t, c; end if;
    if position('''lightup''' in def) > 0 then continue; end if;
    if position('''hexslither''::text' in def) = 0 then raise exception 'lightup: % does not list hexslither (apply the hexslither migration first)', c; end if;
    def := replace(def, '''hexslither''::text', '''hexslither''::text, ''lightup''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.lu_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''lightup''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'lightup: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.lu_patch('challenge_rows', array['''kenken'', ''hexslither'')'], array['''kenken'', ''hexslither'', ''lightup'')']);
select pg_temp.lu_patch('count_play', array['''kenken'', ''hexslither'', '], array['''kenken'', ''hexslither'', ''lightup'', ']);
select pg_temp.lu_patch('logic_start_new', array['''kenken'', ''hexslither'')'], array['''kenken'', ''hexslither'', ''lightup'')']);
select pg_temp.lu_patch('rank_snapshot_ensure', array['''kenken'', ''hexslither'', '], array['''kenken'', ''hexslither'', ''lightup'', ']);
select pg_temp.lu_patch('my_game_ranks', array['(''hexslither'', ''hexslither''), '], array['(''hexslither'', ''hexslither''), (''lightup'', ''lightup''), ']);
select pg_temp.lu_patch('rank_mission_tick', array['(''hexslither'', ''hexslither''), '], array['(''hexslither'', ''hexslither''), (''lightup'', ''lightup''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'kenken', 'hexslither', (replace covers both).
select pg_temp.lu_patch('refresh_game_crowns',
  array['''kenken'', ''hexslither'', ', 'when ''hexslither'' then ''hexslither'' '],
  array['''kenken'', ''hexslither'', ''lightup'', ', 'when ''hexslither'' then ''hexslither'' when ''lightup'' then ''lightup'' ']);
-- logic_finish: lightup's input count for logic_pace is 블록쌓기's.
select pg_temp.lu_patch('logic_finish',
  array['when b.game in (''blockstack'', ''blockglass'') then 10 else 20 end'],
  array['when b.game in (''blockstack'', ''blockglass'', ''lightup'') then 10 else 20 end']);
select pg_temp.lu_patch('logic_floor_ms', array['when ''hexslither'' then 30000 '], array['when ''hexslither'' then 30000 when ''lightup'' then 15000 ']);

-- Checks (each raises if a patch did not land).
do $$
declare f text;
begin
  if not public.logic_floor_ms('lightup') = 15000 then raise exception 'lightup: logic_floor_ms'; end if;
  foreach f in array array['challenge_rows', 'count_play', 'logic_start_new', 'rank_snapshot_ensure', 'my_game_ranks', 'rank_mission_tick', 'refresh_game_crowns', 'logic_finish'] loop
    if position('''lightup''' in (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f)) = 0 then raise exception 'lightup: %', f; end if;
  end loop;
  -- refresh_game_crowns: in both lists and in the board map.
  if (select array_length(regexp_split_to_array(pg_get_functiondef('public.refresh_game_crowns()'::regprocedure), '''lightup'''), 1)) - 1 < 4 then raise exception 'lightup: refresh_game_crowns lists'; end if;
  -- the default marks check: bulb = '1', dot and empty = '0'
  if not public.logic_marks_ok('lightup', 2, '0110', array[2, 1, 1, 0]::smallint[], null, null) or public.logic_marks_ok('lightup', 2, '0110', array[1, 1, 1, 0]::smallint[], null, null) then raise exception 'lightup: logic_marks_ok'; end if;
  if not 'c-lightup' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = 'profile_icons_icon_check')) from '''(\^.*\$)''') then raise exception 'lightup: profile_icons_icon_check refuses c-lightup'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
