-- 시점 쌓기 (viewstack): a logic puzzle on the shared map-challenge tables, like 마방진 스왑 / 컬러 잇기.
-- Stack coloured cubes on an n×n base so the build shows the given views (top, front, right, back, left). The
-- challenge board is 5×5, stacks up to 4, 6 colours, 2 glass cubes, one side view hidden.
--
-- - logic_pool.answer for viewstack: the answer build as digits (index z·n² + r·n + c; 0 empty, 1–8 colour, 9 glass),
--   then '|' and the hidden face ('front' | 'right' | 'back' | 'left' | '-'). Rows come from scripts/logic-pool.ts.
-- - viewstack_views (internal): the shown views of a build as one comparable string (glass is see-through).
-- - viewstack_ok (internal): the replayed build has the answer's cube and glass counts, nothing floats, no glass on top
--   of a stack, and every shown view equals the answer's. Any such build counts (boards are generated to have one).
-- - logic_finish: re-created from its live definition (11/30) with only the viewstack branch: digits 0–9, the check
--   above, and a 10-input minimum in logic_pace.
-- - logic_floor_ms: 30 s floor for a 5×5 clear.
-- - Every game list that names magicswap gets viewstack (patched in place from the live definitions, so other
--   sessions' changes to those functions are kept; each patch stops the migration if its text is not found).
-- New helpers are internal (no EXECUTE for public/anon/authenticated); re-created functions keep their grants.

-- ─── tables ───────────────────────────────────────────────────────────────────────────────────────────────────

do $$
declare t text; c text; def text;
begin
  foreach t in array array['logic_pool', 'logic_boards', 'game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'viewstack: % has no %', t, c; end if;
    if position('''viewstack''' in def) > 0 then continue; end if;
    if position('''magicswap''::text' in def) = 0 then raise exception 'viewstack: % does not list magicswap', c; end if;
    def := replace(def, '''magicswap''::text', '''magicswap''::text, ''viewstack''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
end $$;

-- ─── checks ───────────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.viewstack_views(p_cells smallint[], p_n integer, p_h integer, p_hidden text)
 returns text language plpgsql immutable set search_path to 'public'
as $$
declare nn integer := p_n * p_n; o text := ''; r integer; c integer; z integer; k integer; v integer; seen integer;
begin
  -- Top: the highest coloured cube of each stack.
  for k in 0 .. nn - 1 loop
    seen := 0;
    for z in reverse p_h - 1 .. 0 loop
      v := p_cells[z * nn + k + 1];
      if v between 1 and 8 then seen := v; exit; end if;
    end loop;
    o := o || seen;
  end loop;
  -- Side views, layer by layer: the first coloured cube along each line of sight.
  for z in 0 .. p_h - 1 loop
    if p_hidden is distinct from 'front' then
      o := o || 'F';
      for c in 0 .. p_n - 1 loop
        seen := 0;
        for r in reverse p_n - 1 .. 0 loop v := p_cells[z * nn + r * p_n + c + 1]; if v between 1 and 8 then seen := v; exit; end if; end loop;
        o := o || seen;
      end loop;
    end if;
    if p_hidden is distinct from 'back' then
      o := o || 'B';
      for c in reverse p_n - 1 .. 0 loop
        seen := 0;
        for r in 0 .. p_n - 1 loop v := p_cells[z * nn + r * p_n + c + 1]; if v between 1 and 8 then seen := v; exit; end if; end loop;
        o := o || seen;
      end loop;
    end if;
    if p_hidden is distinct from 'left' then
      o := o || 'L';
      for r in 0 .. p_n - 1 loop
        seen := 0;
        for c in 0 .. p_n - 1 loop v := p_cells[z * nn + r * p_n + c + 1]; if v between 1 and 8 then seen := v; exit; end if; end loop;
        o := o || seen;
      end loop;
    end if;
    if p_hidden is distinct from 'right' then
      o := o || 'R';
      for r in reverse p_n - 1 .. 0 loop
        seen := 0;
        for c in reverse p_n - 1 .. 0 loop v := p_cells[z * nn + r * p_n + c + 1]; if v between 1 and 8 then seen := v; exit; end if; end loop;
        o := o || seen;
      end loop;
    end if;
  end loop;
  return o;
end $$;
revoke all on function public.viewstack_views(smallint[], integer, integer, text) from public, anon, authenticated;

create or replace function public.viewstack_ok(p_marks smallint[], p_want text, p_n integer)
 returns boolean language plpgsql immutable set search_path to 'public'
as $$
declare cells text := split_part(p_want, '|', 1); face text := nullif(split_part(p_want, '|', 2), '-');
        nn integer := p_n * p_n; h integer; ans smallint[]; k integer; z integer; i integer; top integer;
begin
  if p_n < 3 or p_n > 6 or length(cells) = 0 or length(cells) % nn <> 0 or cells !~ '^[0-9]+$' then return false; end if;
  h := length(cells) / nn;
  if coalesce(array_length(p_marks, 1), 0) <> nn * h then return false; end if;
  if exists (select 1 from unnest(p_marks) m where m is null or m < 0 or m > 9) then return false; end if;
  ans := (select array_agg(substr(cells, g, 1)::smallint order by g) from generate_series(1, length(cells)) g);
  if (select count(*) from unnest(p_marks) m where m <> 0) <> (select count(*) from unnest(ans) a where a <> 0)
     or (select count(*) from unnest(p_marks) m where m = 9) <> (select count(*) from unnest(ans) a where a = 9) then return false; end if;
  -- Nothing floats, and a stack never ends in glass.
  for k in 0 .. nn - 1 loop
    top := 0;
    for z in 0 .. h - 1 loop
      i := z * nn + k + 1;
      if p_marks[i] <> 0 then
        if z > 0 and p_marks[i - nn] = 0 then return false; end if;
        top := i;
      end if;
    end loop;
    if top > 0 and p_marks[top] = 9 then return false; end if;
  end loop;
  return public.viewstack_views(p_marks, p_n, h, face) = public.viewstack_views(ans, p_n, h, face);
end $$;
revoke all on function public.viewstack_ok(smallint[], text, integer) from public, anon, authenticated;

-- ─── game lists, patched in place ─────────────────────────────────────────────────────────────────────────────

create or replace function pg_temp.vs_patch(p_name text, p_from text[], p_to text[])
 returns void language plpgsql
as $$
declare def text; k integer;
begin
  select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_name;
  if position('''viewstack''' in def) > 0 then return; end if;
  for k in 1 .. array_length(p_from, 1) loop
    if position(p_from[k] in def) = 0 then raise exception 'viewstack: % has changed (% not found)', p_name, p_from[k]; end if;
    def := replace(def, p_from[k], p_to[k]);
  end loop;
  execute def;
end $$;

select pg_temp.vs_patch('challenge_rows', array['''colorlink'', ''magicswap'')'], array['''colorlink'', ''magicswap'', ''viewstack'')']);
select pg_temp.vs_patch('count_play', array['''magicswap'', '], array['''magicswap'', ''viewstack'', ']);
select pg_temp.vs_patch('logic_start_new', array['''colorlink'', ''magicswap'')'], array['''colorlink'', ''magicswap'', ''viewstack'')']);
select pg_temp.vs_patch('rank_snapshot_ensure', array['''magicswap'', '], array['''magicswap'', ''viewstack'', ']);
select pg_temp.vs_patch('my_game_ranks', array['(''magicswap'', ''magicswap''), '], array['(''magicswap'', ''magicswap''), (''viewstack'', ''viewstack''), ']);
select pg_temp.vs_patch('rank_mission_tick', array['(''magicswap'', ''magicswap''), '], array['(''magicswap'', ''magicswap''), (''viewstack'', ''viewstack''), ']);
select pg_temp.vs_patch('refresh_game_crowns',
  array['''merge2048'', ''magicswap'', ', '''colorlink'', ''magicswap'', ''merge2048''', 'when ''magicswap'' then ''magicswap'' '],
  array['''merge2048'', ''magicswap'', ''viewstack'', ', '''colorlink'', ''magicswap'', ''viewstack'', ''merge2048''', 'when ''magicswap'' then ''magicswap'' when ''viewstack'' then ''viewstack'' ']);
select pg_temp.vs_patch('logic_floor_ms', array['when ''magicswap'' then 35000 '], array['when ''magicswap'' then 35000 when ''viewstack'' then 30000 ']);

-- ─── logic_finish ─────────────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.logic_finish(p_run uuid, p_steps jsonb, p_away jsonb DEFAULT '[]'::jsonb, p_trace jsonb DEFAULT NULL::jsonb, p_signals jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.logic_runs; b public.logic_boards; want text; took integer; marks smallint[]; st jsonb; i integer; v integer; t integer;
        last_t integer := 0; cells integer; start_cells smallint[]; fixed_text text; good boolean := false; v_flag text; exits integer := 0; ok boolean; place integer; total integer; mine integer; rival_name text;
        v_trace jsonb; v_signals jsonb; trace_n integer; v_pace jsonb;
begin
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  took := (extract(epoch from now() - r.started_at) * 1000)::int;
  select * into b from public.logic_boards where id = r.board_id for update;
  select lp.answer into want from public.logic_pool lp where lp.game = b.game and lp.seed = b.seed;
  if p_steps is not null and jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) between 1 and 6000 and want is not null then
    -- 마방진 스왑: the pool keeps the scrambled start; the replay begins there and the cells hold 1…n².
    if b.game = 'magicswap' then
      start_cells := string_to_array(split_part(want, '|', 1), ',')::smallint[]; fixed_text := split_part(want, '|', 2);
      marks := start_cells; cells := b.size * b.size;
    -- 시점 쌓기: the pool keeps the answer build (digits, z·n² + r·n + c) and the hidden face after '|'.
    elsif b.game = 'viewstack' then
      cells := length(split_part(want, '|', 1)); marks := array_fill(0::smallint, array[cells]);
    else marks := array_fill(0::smallint, array[length(want)]); cells := length(want); end if;
    good := true;
    for st in select * from jsonb_array_elements(p_steps) loop
      if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3 then good := false; exit; end if;
      i := (st ->> 0)::int; v := (st ->> 1)::int; t := (st ->> 2)::int;
      if i < 0 or i >= cells or (b.game = 'magicswap' and (v < 1 or v > cells)) or (b.game = 'viewstack' and (v < 0 or v > 9)) or (b.game not in ('magicswap', 'viewstack') and v not in (0, 1, 2)) or t < last_t or t > took + 2000 then good := false; exit; end if;
      marks[i + 1] := v; last_t := t;
    end loop;
    if good and b.game = 'magicswap' then
      -- The fixed tiles (after '|', 0-based) must still hold their starting numbers.
      good := public.magic_square_ok(marks, b.size)
        and not exists (select 1 from unnest(string_to_array(nullif(fixed_text, ''), ',')::int[]) f where marks[f + 1] is distinct from start_cells[f + 1]);
    elsif good and b.game = 'viewstack' then
      -- Any build that shows the same views with the same cube and glass counts counts (boards have one such build).
      good := public.viewstack_ok(marks, want, b.size);
    elsif good then
      -- Answers with a '2' (비나이로's white stones) compare raw marks; elsewhere a ✕ (2) counts as empty.
      good := (select string_agg(case when m = 1 then '1' when m = 2 and position('2' in want) > 0 then '2' else '0' end, '' order by k) from unnest(marks) with ordinality u(m, k)) = want;
      -- 컬러 잇기: another filling that follows the rules counts too (some boards have more than one).
      if not good and b.game = 'colorlink' then good := public.colorlink_ok(marks, want, b.size); end if;
    end if;
    if good then
      select count(*) into exits from jsonb_array_elements(coalesce(p_away, '[]'::jsonb)) a
       where jsonb_typeof(a) = 'array' and (a ->> 1)::numeric - (a ->> 0)::numeric >= 2000;
      -- How the moves were spread over the run (challenge run validation, see the head of this file).
      v_pace := public.logic_pace(p_steps, took, case when b.game = 'magicswap' then 0 when b.game = 'viewstack' then 10 else 20 end);
      if took < public.logic_floor_ms(b.game) then v_flag := 'fast';
      elsif v_pace ->> 'why' is not null then v_flag := 'pace';
      elsif exits >= 3 and took < 20 * 60 * 1000 then v_flag := 'away'; end if;
    end if;
  end if;
  -- The input trace, kept for review only (it decides nothing): an array of at most 4,000 steps in 300,000 characters,
  -- signals an object in 8,000. Anything larger is cut or left out, and the signals say so.
  if p_trace is not null and jsonb_typeof(p_trace) = 'array' and length(p_trace::text) <= 300000 then
    trace_n := jsonb_array_length(p_trace);
    v_trace := case when trace_n > 4000 then (select jsonb_agg(e order by k) from jsonb_array_elements(p_trace) with ordinality x(e, k) where k <= 4000) else p_trace end;
  end if;
  if p_signals is not null and jsonb_typeof(p_signals) = 'object' and length(p_signals::text) <= 8000 then v_signals := p_signals; end if;
  if p_trace is not null and (v_trace is null or trace_n > 4000) then
    v_signals := coalesce(v_signals, '{}'::jsonb) || jsonb_build_object('serverCut', case when v_trace is null then 'refused' else 'cut' end);
  elsif p_signals is not null and v_signals is null then
    v_signals := jsonb_build_object('serverCut', 'signals');
  end if;
  if v_pace is not null then v_signals := coalesce(v_signals, '{}'::jsonb) || jsonb_build_object('srv', v_pace); end if;
  ok := good and v_flag is null and took <= 3 * 3600 * 1000 and (r.kind = 'new' or took <= coalesce(r.limit_ms, b.holder_ms) + 1500);
  update public.logic_runs set finished_at = now(), ms = took, result = case when ok then 'clear' else 'fail' end, flag = v_flag,
         steps = v_trace, signals = v_signals where id = r.id;
  if ok and r.kind = 'new' and b.published_at is null then
    update public.logic_boards set published_at = now(), first_user = auth.uid(), first_ms = took, holder = auth.uid(), holder_ms = took where id = b.id;
  elsif ok and r.kind = 'beat' and took <= b.holder_ms + 1500 then
    if b.holder is not null and b.holder <> auth.uid() then
      rival_name := (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = b.holder);
    end if;
    update public.logic_boards set holder = auth.uid(), holder_ms = least(took, b.holder_ms), takeovers = takeovers + 1 where id = b.id;
  end if;
  if ok then
    select x.rnk, x.maps into place, mine from public.logic_owner_rows(b.game) x where x.user_id = auth.uid();
    select count(*)::int into total from public.logic_owner_rows(b.game);
  end if;
  return jsonb_build_object('ok', ok, 'ms', took, 'rank', place, 'total', total, 'maps', mine, 'flagged', good and v_flag is not null, 'flag', v_flag, 'rival', rival_name, 'board', b.id,
    'outrun', ok and r.kind = 'beat' and took > b.holder_ms + 1500,
    'outrun_by', case when ok and r.kind = 'beat' and took > b.holder_ms + 1500 then (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = b.holder) end, 'outrun_ms', case when ok and r.kind = 'beat' and took > b.holder_ms + 1500 then b.holder_ms end);
end; $function$;

notify pgrst, 'reload schema';
