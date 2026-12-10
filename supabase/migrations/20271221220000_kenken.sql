-- 켄켄 (kenken, page /kenken): a logic puzzle on the shared map-challenge tables (새로운 맵 · 맵 뺏기 · 랭킹),
-- the same way as 스타배틀, 누리카베 and 히토리. Apply after 20271221210000_hitori.sql: every patch below anchors on the
-- 'hitori' entries that migration adds, and stops if they are missing.
--
-- - logic_pool.answer: one digit per cell, row by row, 1…n (n = 6 for the challenge). Rows: scripts/logic-pool.ts kenken=N.
-- - logic_finish: the player's marks are the numbers 0 (empty) … n, so the move check takes 0…b.size for kenken
--   (other games keep 0–2).
-- - logic_marks_ok: for kenken the marks, as digits, must equal the answer (every board has exactly one answer:
--   scripts/kenken/check.ts compares the solver with a brute force over every Latin square).
-- - logic_floor_ms: 20 s for a 6×6 map (36 numbers to enter).
-- - Every game list that names hitori gets 'kenken' (patched in place from the live definitions, so other sessions'
--   changes to those functions are kept; each patch stops the migration if its text is not found, and a function that
--   already names kenken is left alone, so running it twice changes nothing):
--   CHECKs logic_pool / logic_boards / game_results / game_plays_daily, challenge_rows, count_play, logic_start_new,
--   rank_snapshot_ensure, my_game_ranks, rank_mission_tick, refresh_game_crowns (#1 holds the crown c-kenken; the
--   icon id pattern c-* is already allowed), logic_floor_ms, logic_finish, logic_marks_ok.
-- Not applied automatically: run by hand on supabase-db, then load the pool (see the PR).
--
-- Rollback: delete from logic_runs / logic_boards / logic_pool / game_results / game_plays_daily where game = 'kenken',
-- then run the patches below with the replacements reversed.

begin;

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'kenken: % has no %', t, c; end if;
    if position('''kenken''' in def) > 0 then continue; end if;
    if position('''hitori''::text' in def) = 0 then raise exception 'kenken: % does not list hitori (apply the hitori migration first)', c; end if;
    def := replace(def, '''hitori''::text', '''hitori''::text, ''kenken''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

create or replace function pg_temp.kk_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''kenken''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'kenken: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.kk_patch('challenge_rows', array['''nurikabe'', ''hitori'')'], array['''nurikabe'', ''hitori'', ''kenken'')']);
select pg_temp.kk_patch('count_play', array['''nurikabe'', ''hitori'', '], array['''nurikabe'', ''hitori'', ''kenken'', ']);
select pg_temp.kk_patch('logic_start_new', array['''nurikabe'', ''hitori'')'], array['''nurikabe'', ''hitori'', ''kenken'')']);
select pg_temp.kk_patch('rank_snapshot_ensure', array['''nurikabe'', ''hitori'', '], array['''nurikabe'', ''hitori'', ''kenken'', ']);
select pg_temp.kk_patch('my_game_ranks', array['(''hitori'', ''hitori''), '], array['(''hitori'', ''hitori''), (''kenken'', ''kenken''), ']);
select pg_temp.kk_patch('rank_mission_tick', array['(''hitori'', ''hitori''), '], array['(''hitori'', ''hitori''), (''kenken'', ''kenken''), ']);
-- refresh_game_crowns: both its game list and its no-hall list name 'nurikabe', 'hitori', (replace covers both).
select pg_temp.kk_patch('refresh_game_crowns',
  array['''nurikabe'', ''hitori'', ', 'when ''hitori'' then ''hitori'' '],
  array['''nurikabe'', ''hitori'', ''kenken'', ', 'when ''hitori'' then ''hitori'' when ''kenken'' then ''kenken'' ']);
select pg_temp.kk_patch('logic_floor_ms', array['when ''hitori'' then 15000 '], array['when ''hitori'' then 15000 when ''kenken'' then 20000 ']);

-- logic_finish: kenken's moves are numbers 0…n.
select pg_temp.kk_patch('logic_finish',
  array['(b.game not in (''magicswap'', ''blockstack'', ''blockglass'') and v not in (0, 1, 2))'],
  array['(b.game = ''kenken'' and (v < 0 or v > b.size)) or (b.game not in (''magicswap'', ''blockstack'', ''blockglass'', ''kenken'') and v not in (0, 1, 2))']);
-- logic_marks_ok: kenken's marks as digits must equal the answer.
select pg_temp.kk_patch('logic_marks_ok',
  array[E'  end if;\n  -- Answers with a ''2'''],
  array[E'  elsif p_game = ''kenken'' then\n    -- 켄켄: the numbers 1…n, one digit per cell, must be the answer.\n    return (select string_agg(m::text, '''' order by k) from unnest(p_marks) with ordinality u(m, k)) = p_want;\n  end if;\n  -- Answers with a ''2''']);

-- Checks (each raises if a patch did not land).
do $$
begin
  if not public.logic_floor_ms('kenken') = 20000 then raise exception 'kenken: logic_floor_ms'; end if;
  if position('''kenken''' in pg_get_functiondef('public.logic_start_new(text)'::regprocedure)) = 0 then raise exception 'kenken: logic_start_new'; end if;
  if position('''kenken''' in pg_get_functiondef('public.challenge_rows(text)'::regprocedure)) = 0 then raise exception 'kenken: challenge_rows'; end if;
  if not public.logic_marks_ok('kenken', 2, '1221', array[1, 2, 2, 1]::smallint[], null, null) or public.logic_marks_ok('kenken', 2, '1221', array[1, 1, 2, 1]::smallint[], null, null) then raise exception 'kenken: logic_marks_ok'; end if;
  if position('''kenken'' and (v < 0' in (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'logic_finish')) = 0 then raise exception 'kenken: logic_finish'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
