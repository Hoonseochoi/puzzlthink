-- 카쿠로 (kakuro, page /kakuro): 맵 뺏기 on the shared map-challenge tables (새로운 맵 · 맵 뺏기 · 랭킹), the same way as
-- 켄켄 and 라이트업. Until now the page was practice only (20271227100100_kakuro_play_count.sql gave it the play counter).
-- Apply after 20271227100300_lightup_challenge.sql: every patch below anchors on the 'lightup' entries that migration
-- adds, and stops if they are missing.
--
-- - logic_pool.answer: one digit per cell of the 8×8 board, row by row (1…9 in the white cells, '0' in the black ones).
--   Rows: scripts/logic-pool.ts kakuro=N.
-- - logic_finish: the player's marks are the digits 0 (empty) … 9, so the move check takes 0…9 for kakuro (켄켄 0…n,
--   other games 0–2).
-- - logic_marks_ok: for kakuro, as for kenken, the marks as digits must equal the answer (every board has exactly one
--   answer: scripts/kakuro/check.ts compares the run solver with a plain search). A digit in a black cell never matches.
-- - logic_floor_ms: an entry for kakuro (an 8×8 map).
-- - Every game list that names lightup gets 'kakuro' (patched in place from the live definitions; each patch stops the
--   migration if its text is not found, and a function or CHECK that already names kakuro is left alone, so running it
--   twice changes nothing; game_plays_daily's CHECK and count_play already name kakuro where 20271227100100 ran):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-kakuro),
--   logic_floor_ms, logic_finish, logic_marks_ok.
-- - profile_icons_icon_check already takes c-kakuro (its c-[a-z0-9_]{1,40} pattern); the check at the end makes sure.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results where game = 'kakuro', then run the patches
-- below with the replacements reversed (keep 'kakuro' in game_plays_daily and count_play: the practice counter uses it).

begin;
-- The CHECK swaps lock busy tables (game_results): give up quickly instead of queueing behind live traffic; rerun if it times out.
set local lock_timeout = '4s';

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'kakuro: % has no %', t, c; end if;
    if position('''kakuro''' in def) > 0 then continue; end if;
    if position('''lightup''::text' in def) = 0 then raise exception 'kakuro: % does not list lightup (apply the lightup migration first)', c; end if;
    def := replace(def, '''lightup''::text', '''lightup''::text, ''kakuro''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.kr_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''kakuro''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'kakuro: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.kr_patch('challenge_rows', array['''hexslither'', ''lightup'')'], array['''hexslither'', ''lightup'', ''kakuro'')']);
select pg_temp.kr_patch('count_play', array['''hexslither'', ''lightup'', '], array['''hexslither'', ''lightup'', ''kakuro'', ']);
select pg_temp.kr_patch('logic_start_new', array['''hexslither'', ''lightup'')'], array['''hexslither'', ''lightup'', ''kakuro'')']);
select pg_temp.kr_patch('rank_snapshot_ensure', array['''hexslither'', ''lightup'', '], array['''hexslither'', ''lightup'', ''kakuro'', ']);
select pg_temp.kr_patch('my_game_ranks', array['(''lightup'', ''lightup''), '], array['(''lightup'', ''lightup''), (''kakuro'', ''kakuro''), ']);
select pg_temp.kr_patch('rank_mission_tick', array['(''lightup'', ''lightup''), '], array['(''lightup'', ''lightup''), (''kakuro'', ''kakuro''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'hexslither', 'lightup', (replace covers both).
select pg_temp.kr_patch('refresh_game_crowns',
  array['''hexslither'', ''lightup'', ', 'when ''lightup'' then ''lightup'' '],
  array['''hexslither'', ''lightup'', ''kakuro'', ', 'when ''lightup'' then ''lightup'' when ''kakuro'' then ''kakuro'' ']);
select pg_temp.kr_patch('logic_floor_ms', array['when ''lightup'' then 15000 '], array['when ''lightup'' then 15000 when ''kakuro'' then 20000 ']);

-- logic_finish: kakuro's moves are digits 0…9.
select pg_temp.kr_patch('logic_finish',
  array['(b.game = ''kenken'' and (v < 0 or v > b.size)) or (b.game not in (''magicswap'', ''blockstack'', ''blockglass'', ''kenken'') and v not in (0, 1, 2))'],
  array['(b.game = ''kenken'' and (v < 0 or v > b.size)) or (b.game = ''kakuro'' and (v < 0 or v > 9)) or (b.game not in (''magicswap'', ''blockstack'', ''blockglass'', ''kenken'', ''kakuro'') and v not in (0, 1, 2))']);
-- logic_marks_ok: kakuro's marks as digits must equal the answer, as kenken's.
select pg_temp.kr_patch('logic_marks_ok',
  array[E'  elsif p_game = ''kenken'' then\n'],
  array[E'  elsif p_game in (''kenken'', ''kakuro'') then\n    -- 카쿠로 too (20271227100400): its digits 1…9, black cells 0.\n']);

-- Checks (each raises if a patch did not land).
do $$
declare f text;
begin
  if not public.logic_floor_ms('kakuro') = 20000 then raise exception 'kakuro: logic_floor_ms'; end if;
  foreach f in array array['challenge_rows', 'count_play', 'logic_start_new', 'rank_snapshot_ensure', 'my_game_ranks', 'rank_mission_tick', 'refresh_game_crowns', 'logic_finish', 'logic_marks_ok'] loop
    if position('''kakuro''' in (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f)) = 0 then raise exception 'kakuro: %', f; end if;
  end loop;
  if (select array_length(regexp_split_to_array(pg_get_functiondef('public.refresh_game_crowns()'::regprocedure), '''kakuro'''), 1)) - 1 < 4 then raise exception 'kakuro: refresh_game_crowns lists'; end if;
  if position('''kakuro'' and (v < 0 or v > 9)' in (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'logic_finish')) = 0 then raise exception 'kakuro: logic_finish'; end if;
  -- digits must equal the answer (black cells 0); a wrong digit or a digit in a black cell fails
  if not public.logic_marks_ok('kakuro', 2, '0390', array[0, 3, 9, 0]::smallint[], null, null)
     or public.logic_marks_ok('kakuro', 2, '0390', array[0, 3, 8, 0]::smallint[], null, null)
     or public.logic_marks_ok('kakuro', 2, '0390', array[1, 3, 9, 0]::smallint[], null, null) then raise exception 'kakuro: logic_marks_ok'; end if;
  if not public.logic_marks_ok('kenken', 2, '1221', array[1, 2, 2, 1]::smallint[], null, null) then raise exception 'kakuro: logic_marks_ok broke kenken'; end if;
  if not 'c-kakuro' ~ substring(pg_get_constraintdef((select oid from pg_constraint where conname = 'profile_icons_icon_check')) from '''(\^.*\$)''') then raise exception 'kakuro: profile_icons_icon_check refuses c-kakuro'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
