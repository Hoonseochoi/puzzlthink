-- Timing fixes for the logic map challenges and 슬리더링크 맵 뺏기 (players' reports, 12/06).
--
-- 1. A move stamped a little earlier than the move before it no longer voids a real clear. The page stamped moves with
--    the device's wall clock (Date.now()), which the device may step back by a few hundred ms when it corrects its time;
--    three real clears (11/30, 12/05, 12/06) were refused for exactly one such step. logic_finish now counts a step back
--    of up to `back_ok` at the time of the move before it (the page uses a clock that never goes back since this change);
--    a larger step back still voids the run, now with signals.srv.bad = 'back' so a review sees why.
-- 2. 맵 뺏기 judged slower than the screen showed. The server counts from logic_start_* (the row's started_at); the page
--    started its clock only after the board had come back and been built (스타배틀 10×10 takes up to about a second to
--    build, more on a phone), and the clear's own trip to the server counts on the server too. The page now starts its
--    clock when it asks for the board, so it never shows more time than the server counts, and the run's time is the
--    page's board clock when that is at most `clock_lag` below the server's measure (never more than the server's
--    measure, never further below it; the same bound the server already allows a finish after a silence, see
--    logic_contact). signals.srv.paused.srvMs keeps the server's own measure. slither_finish_checked gets the same rule
--    through a new optional p_clock (sent by the slither-finish Edge Function); 대항전 (region) runs are unchanged.
--
-- logic_finish and slither_finish_checked are re-created from their live definitions (12/06) with only the changes above.

CREATE OR REPLACE FUNCTION public.logic_finish(p_run uuid, p_steps jsonb, p_away jsonb DEFAULT '[]'::jsonb, p_trace jsonb DEFAULT NULL::jsonb, p_signals jsonb DEFAULT NULL::jsonb, p_clock integer DEFAULT NULL)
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

-- p_clock (new, optional): the page's board clock at the finish, as slither-finish settled it (older callers send none).
drop function if exists public.slither_finish_checked(uuid, uuid, boolean, integer, text, integer, integer);
CREATE OR REPLACE FUNCTION public.slither_finish_checked(p_run uuid, p_user uuid, p_cleared boolean, p_hints integer, p_flag text, p_marks integer, p_erases integer, p_clock integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.slither_runs; c public.slither_challenges; took integer; ok boolean; place integer; total integer; mine integer;
        rival uuid; rival_name text; took_n integer; lost_n integer;
begin
  select * into r from public.slither_runs where id = p_run and user_id = p_user and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  took := public.slither_active_ms(r);
  -- The page's board clock (the slither-finish function sends it, never below the last move's time) counts when it is
  -- at most 3 s below the server's measure (20271219900000, as logic_finish). 대항전 keeps the server's time.
  if p_clock is not null and r.kind <> 'region' then took := greatest(least(took, p_clock), took - 3000); end if;
  select * into c from public.slither_challenges where id = r.challenge_id for update;
  -- a hint that was not paid for (an older page): take the piece now if the player has one
  if coalesce(p_hints, 0) > 0 and not exists (select 1 from public.piece_spends x where x.ref = r.id and x.reason = 'slither_hint')
     and public.piece_balance(p_user) >= 1 then
    insert into public.piece_spends (user_id, reason, ref) values (p_user, 'slither_hint', r.id);
  end if;
  ok := p_cleared and p_flag is null and took <= 3 * 3600 * 1000 and (r.kind in ('new', 'region') or took <= coalesce(r.limit_ms, c.holder_ms) + 1500);
  update public.slither_runs
     set finished_at = now(), ms = took, hints = greatest(0, least(coalesce(p_hints, 0), 9)), result = case when ok then 'clear' else 'fail' end,
         flag = case when p_cleared then p_flag end, mark_moves = p_marks, erase_moves = p_erases, paused_at = null, saved = null
   where id = r.id;
  -- 대항전: the cell is decided by rw_on_finish (20271217500000_slither_region_war.sql)
  if r.kind = 'region' then
    return jsonb_build_object('ok', ok, 'ms', took, 'rank', null, 'total', null, 'maps', null,
      'flagged', p_cleared and p_flag is not null, 'flag', case when p_cleared then p_flag end,
      'region', public.rw_on_finish(p_user, r.challenge_id, r.id, ok, took, coalesce(p_hints, 0)));
  end if;
  if ok and r.kind = 'new' and c.published_at is null then
    update public.slither_challenges set published_at = now(), first_user = p_user, first_ms = took, holder = p_user, holder_ms = took where id = c.id;
  elsif ok and r.kind = 'beat' and took <= c.holder_ms + 1500 then
    rival := c.holder;
    if rival is not null and rival <> p_user then
      insert into public.slither_takeovers (challenge_id, taker, loser) values (c.id, p_user, rival);
      took_n := public.slither_took(p_user, rival);
      lost_n := public.slither_took(rival, p_user);
      rival_name := (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = rival);
    end if;
    update public.slither_challenges set holder = p_user, holder_ms = least(took, c.holder_ms), takeovers = takeovers + 1 where id = c.id;
  end if;
  if ok then
    select x.rnk, x.maps into place, mine from public.slither_owner_rows() x where x.user_id = p_user;
    select count(*)::int into total from public.slither_owner_rows();
  end if;
  return jsonb_build_object('ok', ok, 'ms', took, 'rank', place, 'total', total, 'maps', mine, 'flagged', p_cleared and p_flag is not null, 'flag', case when p_cleared then p_flag end,
    'rival', rival_name, 'took_n', took_n, 'lost_n', lost_n,
    'outrun', ok and r.kind = 'beat' and took > c.holder_ms + 1500,
    'outrun_by', case when ok and r.kind = 'beat' and took > c.holder_ms + 1500 then (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = c.holder) end, 'outrun_ms', case when ok and r.kind = 'beat' and took > c.holder_ms + 1500 then c.holder_ms end);
end; $function$;

revoke all on function public.slither_finish_checked(uuid, uuid, boolean, integer, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.slither_finish_checked(uuid, uuid, boolean, integer, text, integer, integer, integer) to service_role;
revoke execute on function public.logic_finish(uuid, jsonb, jsonb, jsonb, jsonb, integer) from public, anon;
grant execute on function public.logic_finish(uuid, jsonb, jsonb, jsonb, jsonb, integer) to authenticated, service_role;

notify pgrst, 'reload schema';
