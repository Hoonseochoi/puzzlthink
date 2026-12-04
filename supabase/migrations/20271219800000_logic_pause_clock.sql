-- Logic map challenges (비나이로 · 한붓길 · 컬러 잇기 · 마방진 스왑 · 스타배틀 · 마슈 · 노노그램 · 블록쌓기): leaving the board
-- pauses the run instead of voiding it (owner's decision, 12/04), the 슬리더링크 way (20271215000000_slither_pause_resume).
--
-- 1. Pause and resume. Leaving the board (another tab or app, the screen off, closing the page) calls logic_pause: the
--    run's clock stops and the moves so far are kept with it, so it can be picked up later, here or on another device
--    (logic_current, logic_resume). The run's time is the time the board was open: now - started_at - paused_ms.
--    The server keeps every pause it saw ([board time at the pause, length]) and only its own clock decides the time:
--    nothing the browser reports takes time off.
-- 2. The away rule is gone: logic_finish no longer flags 'away' (p_away is still accepted from older pages and ignored).
--    Runs flagged 'away' before this keep their flag.
-- 3. A clear sent while the run is still paused on the server (a resume that never arrived) counts the open pause as
--    board time: a clear is only made on the board.
-- 4. Move times are checked against the real time since the start (pauses included), as in slither-finish: board time
--    on the two sides drifts a little with every pause, so the old check against board time could refuse honest clears.
-- 5. 'pace' end_gap (last move long before the finish) no longer applies when the last input is the one that completes
--    the answer: the page sends the clear the moment the board is solved, so a long gap there is the server's clock
--    running while the phone was asleep (a pause that never arrived), which only costs the player time.
-- 6. Coming back and entering most of the board at once: segments of the run that begin right after a pause and are
--    entered much faster than any person solves are counted, and a clear made mostly of such segments is flagged
--    'pace' (logic_rush). Its limits are kept in public.run_guard, set by hand on the server and not in this
--    repository. With no limits set nothing is flagged by it (the run's pieces are still counted in its signals).
--
-- logic_finish is re-created from its live definition (12/04) with only the changes above.

-- ─── storage ─────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.logic_runs
  add column if not exists paused_at timestamptz,
  add column if not exists paused_ms integer not null default 0,
  add column if not exists saved jsonb, -- the moves so far ([cell, value, ms]), as of the last pause
  add column if not exists pauses jsonb not null default '[]'::jsonb; -- [board ms at the pause, pause length ms], one per resume

-- Limits of server-side checks that are not published. Read only by security definer functions; no client role can see it.
create table if not exists public.run_guard (
  key text primary key,
  val numeric not null,
  note text
);
alter table public.run_guard enable row level security;
revoke all on table public.run_guard from public, anon, authenticated;

-- ─── pause and resume ────────────────────────────────────────────────────────────────────────────────────────────

/** Time a run's board has been open, in ms (pauses left out). */
create or replace function public.logic_active_ms(r public.logic_runs)
returns integer language sql stable set search_path = public as $$
  select greatest(0, (extract(epoch from coalesce(r.paused_at, now()) - r.started_at) * 1000)::int - coalesce(r.paused_ms, 0));
$$;

/** The run as the browser needs it to carry on: board, time so far and the saved moves. */
create or replace function public.logic_run_state(r public.logic_runs)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('run', r.id, 'board', b.id, 'game', r.game, 'kind', r.kind, 'seed', b.seed, 'size', b.size,
    'limit_ms', r.limit_ms, 'elapsed', public.logic_active_ms(r), 'paused', r.paused_at is not null,
    'steps', coalesce(r.saved, '[]'::jsonb),
    'holder', case when r.kind = 'beat' then (select coalesce(nullif(p.nickname, ''), 'Player') from public.profiles p where p.id = b.holder) end)
  from public.logic_boards b where b.id = r.board_id;
$$;

/** Pause my run: the clock stops and `p_steps` (the moves so far) are kept. Calling it again only updates the moves. */
create or replace function public.logic_pause(p_run uuid, p_steps jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.logic_runs;
begin
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if p_steps is not null and (jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) > 6000 or pg_column_size(p_steps) > 1048576) then
    raise exception 'bad_steps';
  end if;
  update public.logic_runs set paused_at = coalesce(paused_at, now()), saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;
  return jsonb_build_object('ok', true, 'elapsed', public.logic_active_ms(r));
end; $$;

/** Resume my run: the clock runs again from where it stopped, and the pause is kept. Returns the run's state. */
create or replace function public.logic_resume(p_run uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.logic_runs; len integer;
begin
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if r.paused_at is not null then
    len := greatest(0, (extract(epoch from now() - r.paused_at) * 1000)::int);
    update public.logic_runs
       set pauses = case when jsonb_array_length(pauses) < 500 then pauses || jsonb_build_array(jsonb_build_array(public.logic_active_ms(r), len)) else pauses end,
           paused_ms = paused_ms + len, paused_at = null
     where id = r.id returning * into r;
  end if;
  return public.logic_run_state(r);
end; $$;

/** My run of this game waiting to be resumed (paused or saved, not finished); null if none. Does not resume it. */
create or replace function public.logic_current(p_game text)
returns jsonb language sql stable security definer set search_path = public as $$
  select public.logic_run_state(r) - 'steps' || jsonb_build_object('moves', (select count(distinct (e ->> 2)) from jsonb_array_elements(coalesce(r.saved, '[]'::jsonb)) e where (e ->> 2)::int > 0))
    from public.logic_runs r
   where r.user_id = auth.uid() and r.game = p_game and r.finished_at is null and (r.paused_at is not null or r.saved is not null)
   order by r.started_at desc limit 1;
$$;

-- ─── checks ──────────────────────────────────────────────────────────────────────────────────────────────────────

-- Whether a board's marks are a solution (the checks logic_finish has always made, in one place).
create or replace function public.logic_marks_ok(p_game text, p_size integer, p_want text, p_marks smallint[], p_start smallint[], p_fixed text)
returns boolean language plpgsql stable set search_path = public as $$
begin
  if p_game = 'magicswap' then
    -- The fixed tiles (0-based) must still hold their starting numbers.
    return public.magic_square_ok(p_marks, p_size)
      and not exists (select 1 from unnest(string_to_array(nullif(p_fixed, ''), ',')::int[]) f where p_marks[f + 1] is distinct from p_start[f + 1]);
  elsif p_game in ('blockstack', 'blockglass') then
    -- Every board: any build with the same views and cube / glass counts counts (each board has one such build).
    return public.blockstack_ok(p_marks, p_want, p_size);
  end if;
  -- Answers with a '2' (비나이로's white stones) compare raw marks; elsewhere a ✕ (2) counts as empty.
  if (select string_agg(case when m = 1 then '1' when m = 2 and position('2' in p_want) > 0 then '2' else '0' end, '' order by k) from unnest(p_marks) with ordinality u(m, k)) = p_want then
    return true;
  end if;
  -- 컬러 잇기: another filling that follows the rules counts too (some boards have more than one).
  return p_game = 'colorlink' and public.colorlink_ok(p_marks, p_want, p_size);
end; $$;

-- Timing of a replayed move log, as before. `p_end_ok`: the last input completes the answer, so a long gap before the
-- finish is not held against the run (see the head of this file).
create or replace function public.logic_pace(p_steps jsonb, p_took integer, p_min_inputs integer, p_end_ok boolean)
 returns jsonb language sql immutable
as $$
  with g as (select distinct (e ->> 2)::int t from jsonb_array_elements(p_steps) e where (e ->> 2)::int > 0),
  w as (select t, t - lag(t) over (order by t) gap, count(*) over (order by t range between 999 preceding and current row) per_s from g),
  -- bursts: inputs under 150 ms after the one before belong to the same burst
  wb as (select w.*, sum(case when gap < 150 then 0 else 1 end) over (order by t) burst from w),
  s as (select count(*)::int inputs, max(t) last_t, coalesce(max(per_s), 0)::int per_s, count(*) filter (where gap >= 150)::int taps,
               stddev_pop(gap) filter (where gap >= 150) / nullif(avg(gap) filter (where gap >= 150), 0) cv,
               coalesce((select max(n) from (select count(*)::int n from wb group by burst) x), 0) max_burst from wb)
  select jsonb_build_object('inputs', inputs, 'endGap', p_took - coalesce(last_t, 0), 'endOk', p_end_ok, 'perSec', per_s, 'taps', taps, 'cv', round(cv::numeric, 2), 'burst', max_burst,
    'why', case when inputs = 0 then 'end_gap'
                when not p_end_ok and p_took - coalesce(last_t, 0) > 30000 then 'end_gap'
                when inputs < p_min_inputs then 'few'
                when per_s > 40 then 'rate'
                when max_burst >= 10 and max_burst * 2 > inputs then 'burst'
                when taps >= 20 and cv < 0.15 then 'even' end)
  from s;
$$;
create or replace function public.logic_pace(p_steps jsonb, p_took integer, p_min_inputs integer)
 returns jsonb language sql immutable
as $$ select public.logic_pace(p_steps, p_took, p_min_inputs, false) $$;
revoke all on function public.logic_pace(jsonb, integer, integer, boolean) from public, anon, authenticated;
revoke all on function public.logic_pace(jsonb, integer, integer) from public, anon, authenticated;

-- Entering most of the board right after coming back. The run is cut at every pause of at least run_guard
-- 'logic_rush_pause_ms' (board time, as the server kept it); each piece that starts after such a pause is fast when its
-- inputs, first to last, took less than 'logic_rush_pace' × the game's time floor × its share of the run's inputs.
-- `share`: the fast pieces' shares added up; `hit` when that reaches 'logic_rush_share'. Any limit missing: measure only.
-- 마방진 스왑 is left out (one swap is two inputs, and its inputs do not measure the board the same way).
create or replace function public.logic_rush(p_game text, p_steps jsonb, p_pauses jsonb, p_took integer)
returns jsonb language plpgsql stable set search_path = public as $$
declare lim_pause numeric; lim_pace numeric; lim_share numeric; starts integer[]; total integer; k integer; a integer; b integer;
        n integer; t0 integer; t1 integer; share numeric; fast numeric := 0; cuts integer := 0;
begin
  if p_game = 'magicswap' or p_pauses is null or jsonb_typeof(p_pauses) <> 'array' or jsonb_array_length(p_pauses) = 0 then return null; end if;
  select val into lim_pause from public.run_guard where key = 'logic_rush_pause_ms';
  select val into lim_pace from public.run_guard where key = 'logic_rush_pace';
  select val into lim_share from public.run_guard where key = 'logic_rush_share';
  select count(distinct (e ->> 2)::int) into total from jsonb_array_elements(p_steps) e where (e ->> 2)::int > 0;
  if coalesce(total, 0) = 0 then return null; end if;
  select array_agg(distinct (e ->> 0)::int order by (e ->> 0)::int) into starts
    from jsonb_array_elements(p_pauses) e
   where jsonb_typeof(e) = 'array' and (e ->> 1)::numeric >= coalesce(lim_pause, 0);
  for k in 1 .. coalesce(array_length(starts, 1), 0) loop
    a := starts[k]; b := coalesce(starts[k + 1], 2147483647);
    select count(*)::int, min(t), max(t) into n, t0, t1
      from (select distinct (e ->> 2)::int t from jsonb_array_elements(p_steps) e) g where g.t > a and g.t <= b;
    if n = 0 then continue; end if;
    cuts := cuts + 1;
    share := n::numeric / total;
    if lim_pace is not null and (t1 - t0) < lim_pace * public.logic_floor_ms(p_game) * share then fast := fast + share; end if;
  end loop;
  return jsonb_build_object('pieces', cuts, 'share', round(fast, 2),
    'hit', lim_pause is not null and lim_pace is not null and lim_share is not null and fast >= lim_share);
end; $$;
revoke all on function public.logic_rush(text, jsonb, jsonb, integer) from public, anon, authenticated;
revoke all on function public.logic_marks_ok(text, integer, text, smallint[], smallint[], text) from public, anon, authenticated;

-- ─── finish ──────────────────────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.logic_finish(p_run uuid, p_steps jsonb, p_away jsonb DEFAULT '[]'::jsonb, p_trace jsonb DEFAULT NULL::jsonb, p_signals jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.logic_runs; b public.logic_boards; want text; took integer; wall integer; marks smallint[]; init_marks smallint[]; st jsonb; i integer; v integer; t integer;
        last_t integer := 0; cells integer; start_cells smallint[]; fixed_text text; good boolean := false; end_ok boolean := false; v_flag text; ok boolean; place integer; total integer; mine integer; rival_name text;
        v_trace jsonb; v_signals jsonb; trace_n integer; v_pace jsonb; v_rush jsonb;
begin
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  -- The board's open time. A clear sent while the run is still paused counts the open pause as board time.
  wall := (extract(epoch from now() - r.started_at) * 1000)::int;
  took := case when p_steps is null then public.logic_active_ms(r) else greatest(0, wall - coalesce(r.paused_ms, 0)) end;
  select * into b from public.logic_boards where id = r.board_id for update;
  select lp.answer into want from public.logic_pool lp where lp.game = b.game and lp.seed = b.seed;
  if p_steps is not null and jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) between 1 and 6000 and want is not null then
    -- 마방진 스왑: the pool keeps the scrambled start; the replay begins there and the cells hold 1…n².
    if b.game = 'magicswap' then
      start_cells := string_to_array(split_part(want, '|', 1), ',')::smallint[]; fixed_text := split_part(want, '|', 2);
      init_marks := start_cells; cells := b.size * b.size;
    -- 블록쌓기: the pool keeps each board's answer build (digits, z·n² + r·n + c), '|' its hidden face, boards joined by ';'.
    --   The player's cubes are every board's cubes one after another.
    elsif b.game in ('blockstack', 'blockglass') then
      cells := length(regexp_replace(want, '\|[a-z-]*;?', '', 'g')); init_marks := array_fill(0::smallint, array[cells]);
    else init_marks := array_fill(0::smallint, array[length(want)]); cells := length(want); end if;
    marks := init_marks;
    good := true;
    for st in select * from jsonb_array_elements(p_steps) loop
      if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3 then good := false; exit; end if;
      i := (st ->> 0)::int; v := (st ->> 1)::int; t := (st ->> 2)::int;
      -- Move times: board time on the page; no honest one is later than the real time since the start (pauses included).
      if i < 0 or i >= cells or (b.game = 'magicswap' and (v < 1 or v > cells)) or (b.game in ('blockstack', 'blockglass') and (v < 0 or v > 9)) or (b.game not in ('magicswap', 'blockstack', 'blockglass') and v not in (0, 1, 2)) or t < last_t or t > wall + 2000 then good := false; exit; end if;
      marks[i + 1] := v; last_t := t;
    end loop;
    if good then good := public.logic_marks_ok(b.game, b.size, want, marks, start_cells, fixed_text); end if;
    if good then
      -- Does the last input complete the answer? (The board just before it is not a solution.)
      if last_t > 0 then
        marks := init_marks;
        for st in select * from jsonb_array_elements(p_steps) loop
          exit when (st ->> 2)::int >= last_t;
          marks[(st ->> 0)::int + 1] := (st ->> 1)::int;
        end loop;
        end_ok := not public.logic_marks_ok(b.game, b.size, want, marks, start_cells, fixed_text);
      end if;
      -- How the moves were spread over the run (20271211400000_challenge_run_validation), and coming back to enter
      -- most of the board at once (logic_rush). Leaving the board no longer voids anything.
      v_pace := public.logic_pace(p_steps, took, case when b.game = 'magicswap' then 0 when b.game in ('blockstack', 'blockglass') then 10 else 20 end, end_ok);
      v_rush := public.logic_rush(b.game, p_steps, r.pauses, took);
      if took < public.logic_floor_ms(b.game) then v_flag := 'fast';
      elsif v_pace ->> 'why' is not null then v_flag := 'pace';
      elsif coalesce((v_rush ->> 'hit')::boolean, false) then v_flag := 'pace'; end if;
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
  if v_pace is not null then
    v_signals := coalesce(v_signals, '{}'::jsonb) || jsonb_build_object('srv', v_pace || jsonb_build_object('rush', v_rush,
      'paused', jsonb_build_object('n', jsonb_array_length(r.pauses), 'ms', r.paused_ms, 'open', r.paused_at is not null)));
  end if;
  ok := good and v_flag is null and took <= 3 * 3600 * 1000 and (r.kind = 'new' or took <= coalesce(r.limit_ms, b.holder_ms) + 1500);
  update public.logic_runs set finished_at = now(), ms = took, result = case when ok then 'clear' else 'fail' end, flag = v_flag,
         steps = v_trace, signals = v_signals, paused_at = null, saved = null where id = r.id;
  if ok and r.kind = 'new' and b.published_at is null then
    update public.logic_boards set published_at = now(), first_user = auth.uid(), first_ms = took, holder = auth.uid(), holder_ms = took where id = b.id;
  elsif ok and r.kind = 'beat' and took <= b.holder_ms + 1500 then
    if b.holder is not null and b.holder <> auth.uid() then
      rival_name := (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = b.holder);
    end if;
    update public.logic_boards set holder = auth.uid(), holder_ms = least(took, b.holder_ms), takeovers = takeovers + 1 where id = b.id;
  end if;
  -- 블록쌓기: 「내 블록 탑」 grows with clears (both modes): 1, 5 and 20.
  if ok and b.game in ('blockstack', 'blockglass') then perform public.blockstack_tower_tick(auth.uid()); end if;
  if ok then
    select x.rnk, x.maps into place, mine from public.logic_owner_rows(b.game) x where x.user_id = auth.uid();
    select count(*)::int into total from public.logic_owner_rows(b.game);
  end if;
  return jsonb_build_object('ok', ok, 'ms', took, 'rank', place, 'total', total, 'maps', mine, 'flagged', good and v_flag is not null, 'flag', v_flag, 'rival', rival_name, 'board', b.id,
    'outrun', ok and r.kind = 'beat' and took > b.holder_ms + 1500,
    'outrun_by', case when ok and r.kind = 'beat' and took > b.holder_ms + 1500 then (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = b.holder) end, 'outrun_ms', case when ok and r.kind = 'beat' and took > b.holder_ms + 1500 then b.holder_ms end);
end; $function$;

revoke execute on function public.logic_active_ms(public.logic_runs), public.logic_run_state(public.logic_runs) from public, anon, authenticated;
revoke execute on function public.logic_pause(uuid, jsonb), public.logic_resume(uuid), public.logic_current(text) from public, anon;
grant execute on function public.logic_pause(uuid, jsonb), public.logic_resume(uuid), public.logic_current(text) to authenticated;

notify pgrst, 'reload schema';
