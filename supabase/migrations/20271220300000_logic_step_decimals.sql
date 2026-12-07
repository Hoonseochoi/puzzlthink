-- Hotfix 2026-12-07: since #457 (12/06 22:46 KST) the page stamps moves with a monotonic clock
-- (performance.timeOrigin + performance.now()), which has a fraction of a millisecond. logic_finish read each move time
-- with (e ->> 2)::int, which raises on "1731.1", so a real clear came back as an error: the page showed 실패 and the
-- run stayed open (맵 뺏기 and 새 맵 in every logic game; slitherlink checks in its Edge Function and was not affected).
-- Fix: move times are rounded to whole ms on the way in (logic_finish, logic_pause), the saved moves of open runs are
-- rounded once, and logic_current no longer casts them. The page also rounds them again (same PR).
-- Not applied automatically: run by hand on supabase-db (applied 2026-12-07 by the chief session).

create or replace function public.logic_norm_steps(p_steps jsonb)
returns jsonb language sql immutable set search_path = public, pg_temp as $$
  select case when p_steps is null or jsonb_typeof(p_steps) <> 'array' then p_steps
    else coalesce((select jsonb_agg(case when jsonb_typeof(e) = 'array' and jsonb_array_length(e) = 3 and jsonb_typeof(e -> 2) = 'number'
                                      then jsonb_build_array(e -> 0, e -> 1, round((e ->> 2)::numeric)::bigint) else e end order by k)
                     from jsonb_array_elements(p_steps) with ordinality x(e, k)), '[]'::jsonb) end;
$$;
revoke all on function public.logic_norm_steps(jsonb) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.logic_finish(p_run uuid, p_steps jsonb, p_away jsonb DEFAULT '[]'::jsonb, p_trace jsonb DEFAULT NULL::jsonb, p_signals jsonb DEFAULT NULL::jsonb, p_clock integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.logic_runs; b public.logic_boards; want text; took integer; wall integer; marks smallint[]; init_marks smallint[]; st jsonb; i integer; v integer; t integer;
        last_t integer := 0; cells integer; start_cells smallint[]; fixed_text text; good boolean := false; end_ok boolean := false; v_flag text; ok boolean; place integer; total integer; mine integer; rival_name text;
        v_trace jsonb; v_signals jsonb; trace_n integer; v_pace jsonb; v_rush jsonb;
        v_clock integer; srv_took integer; v_steps jsonb; back_n integer := 0; back_max integer := 0;
        back_ok constant integer := 2000; clock_lag constant integer := 3000;
begin
  p_steps := public.logic_norm_steps(p_steps); -- whole-ms move times (20271220300000)
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  -- Settle the time with the page's clock first (logic_contact): a clear that reached the server late (the phone slept
  -- right after the last move) or a pause or resume that never arrived does not count time away from the board. The
  -- page's clock can never be earlier than its own last move.
  v_clock := case when p_clock is null then null
    else greatest(p_clock, coalesce((select max((e ->> 2)::int) from jsonb_array_elements(case when jsonb_typeof(p_steps) = 'array' then p_steps else '[]'::jsonb end) e where jsonb_typeof(e) = 'array'), 0)) end;
  perform public.logic_contact(r.id, v_clock, 'finish');
  select * into r from public.logic_runs where id = p_run;
  wall := (extract(epoch from now() - r.started_at) * 1000)::int;
  -- The run's time (20271219900000): the page's board clock, as the player saw it, when it is at most clock_lag below
  -- the server's measure (the clear's trip to the server); never more than the server's measure, never further below.
  srv_took := public.logic_active_ms(r);
  took := case when v_clock is null then srv_took else greatest(least(srv_took, v_clock), srv_took - clock_lag) end;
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
      if i < 0 or i >= cells or (b.game = 'magicswap' and (v < 1 or v > cells)) or (b.game in ('blockstack', 'blockglass') and (v < 0 or v > 9)) or (b.game not in ('magicswap', 'blockstack', 'blockglass') and v not in (0, 1, 2)) or t > wall + 2000 then good := false; exit; end if;
      -- A move stamped a little before the one before it (the device's clock stepped back) counts at the earlier
      -- move's time (20271219900000); a large step back still voids the run.
      if t < last_t then
        back_max := greatest(back_max, last_t - t);
        if last_t - t > back_ok then good := false; exit; end if;
        back_n := back_n + 1; t := last_t;
      end if;
      marks[i + 1] := v; last_t := t;
    end loop;
    if good then good := public.logic_marks_ok(b.game, b.size, want, marks, start_cells, fixed_text); end if;
    -- The moves with their times as counted (a clamped step takes the time of the step before it).
    v_steps := case when good and back_n > 0 then
        (select jsonb_agg(jsonb_build_array(e -> 0, e -> 1, tm) order by k)
           from (select e, k, max((e ->> 2)::int) over (order by k) tm from jsonb_array_elements(p_steps) with ordinality x(e, k)) w)
      else p_steps end;
    if good then
      -- Does the last input complete the answer? (The board just before it is not a solution.)
      if last_t > 0 then
        marks := init_marks;
        for st in select * from jsonb_array_elements(v_steps) loop
          exit when (st ->> 2)::int >= last_t;
          marks[(st ->> 0)::int + 1] := (st ->> 1)::int;
        end loop;
        end_ok := not public.logic_marks_ok(b.game, b.size, want, marks, start_cells, fixed_text);
      end if;
      -- How the moves were spread over the run (20271211400000_challenge_run_validation), and coming back to enter
      -- most of the board at once (logic_rush). Leaving the board no longer voids anything.
      v_pace := public.logic_pace(v_steps, took, case when b.game = 'magicswap' then 0 when b.game in ('blockstack', 'blockglass') then 10 else 20 end, end_ok);
      v_rush := public.logic_rush(b.game, v_steps, r.pauses, took);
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
      'paused', jsonb_build_object('n', jsonb_array_length(r.pauses), 'ms', r.paused_ms, 'clock', p_clock, 'srvMs', srv_took),
      'back', case when back_n > 0 then jsonb_build_object('n', back_n, 'max', back_max) end));
  elsif back_max > back_ok then
    -- Voided by a large step back in time: said in the signals, so a review finds it.
    v_signals := coalesce(v_signals, '{}'::jsonb) || jsonb_build_object('srv', jsonb_build_object('bad', 'back', 'back', jsonb_build_object('n', back_n + 1, 'max', back_max)));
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

CREATE OR REPLACE FUNCTION public.logic_pause(p_run uuid, p_steps jsonb DEFAULT NULL::jsonb, p_clock integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.logic_runs;
begin
  p_steps := public.logic_norm_steps(p_steps); -- whole-ms move times (20271220300000)
  select * into r from public.logic_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if p_steps is not null and (jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) > 6000 or pg_column_size(p_steps) > 1048576) then
    raise exception 'bad_steps';
  end if;
  -- A second copy of the same pause (keepalive and normal request) only updates the moves.
  if r.paused_at is null or p_clock is distinct from r.seen_c then perform public.logic_contact(r.id, p_clock, 'pause'); end if;
  update public.logic_runs set saved = coalesce(p_steps, saved) where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'elapsed', public.logic_active_ms(r));
end; $function$;

CREATE OR REPLACE FUNCTION public.logic_current(p_game text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.logic_run_state(r) - 'steps' || jsonb_build_object('moves', (select count(distinct (e ->> 2)) from jsonb_array_elements(coalesce(r.saved, '[]'::jsonb)) e where (e ->> 2)::numeric > 0))
    from public.logic_runs r
   where r.user_id = auth.uid() and r.game = p_game and r.finished_at is null
     and (r.paused_at is not null or r.saved is not null or r.seen_at < now() - interval '1 minute') -- left without a pause reaching us
   order by r.started_at desc limit 1;
$function$;

update public.logic_runs set saved = public.logic_norm_steps(saved)
 where finished_at is null and saved is not null and jsonb_typeof(saved) = 'array';
