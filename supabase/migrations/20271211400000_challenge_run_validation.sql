-- Challenge run validation (map challenges and 명제 바둑's daily run).
--
-- 1. Logic map challenges (비나이로 · 한붓길 · 컬러 잇기 · 마방진 스왑 · 스타배틀 · 마슈 · 노노그램): logic_finish already
--    replays the move log against the stored answer. It now also checks how the moves were spread over the run
--    (logic_pace). A clear whose timing does not fit a person playing on the board is flagged 'pace': not counted,
--    shown with the 치팅 감시 notice and its appeal, as 'fast' and 'away' are. The timing summary is kept in the run's
--    signals under `srv` for review either way. The limits were set well outside every recorded clear (owner's notes).
--    The time floors per game are raised, still below the fastest clear on record.
-- 2. 명제 바둑: the server counts wrong answers (prop_runs.wrong, per puzzle). Each wrong answer adds 20 s to the ranked
--    time, answers closer than 1 s apart are not checked, and the 5th wrong answer of a run ends it (result 'giveup',
--    flag 'guesses'). The page only sends a board that fits every card, and every puzzle has exactly one such board,
--    so a person playing on the page does not send wrong answers. The 'fast' floors are raised, still below the
--    fastest clears on record.
-- 3. 슬리더링크 is checked in the slither-finish edge function (replay.ts); nothing changes in the database for it.
--
-- Functions are re-created from their live definitions (11/29) with only the changes above. New helpers are internal
-- (no EXECUTE for public/anon/authenticated); re-created functions keep their grants.

-- ─── 1. logic map challenges ─────────────────────────────────────────────────────────────────────────────────────

create or replace function public.logic_floor_ms(p_game text)
 returns integer language sql immutable
as $$
  select case p_game when 'masyu' then 40000 when 'starbattle' then 12000 when 'binairo' then 20000 when 'onestroke' then 8000
                     when 'colorlink' then 5000 when 'magicswap' then 35000 when 'nonogram' then 50000 else 25000 end;
$$;

-- Timing of a replayed move log ([cell, value, ms since the start], ms 0 = the board's givens). One input = the
-- changes made at one moment (a tap, one batch of a drag). `why` is null for a run that looks played by hand.
-- `p_min_inputs`: fewer inputs than this for the whole board is not a person solving it (0 = no such check).
create or replace function public.logic_pace(p_steps jsonb, p_took integer, p_min_inputs integer)
 returns jsonb language sql immutable
as $$
  with g as (select distinct (e ->> 2)::int t from jsonb_array_elements(p_steps) e where (e ->> 2)::int > 0),
  w as (select t, t - lag(t) over (order by t) gap, count(*) over (order by t range between 999 preceding and current row) per_s from g),
  -- bursts: inputs under 150 ms after the one before belong to the same burst
  wb as (select w.*, sum(case when gap < 150 then 0 else 1 end) over (order by t) burst from w),
  s as (select count(*)::int inputs, max(t) last_t, coalesce(max(per_s), 0)::int per_s, count(*) filter (where gap >= 150)::int taps,
               stddev_pop(gap) filter (where gap >= 150) / nullif(avg(gap) filter (where gap >= 150), 0) cv,
               coalesce((select max(n) from (select count(*)::int n from wb group by burst) x), 0) max_burst from wb)
  select jsonb_build_object('inputs', inputs, 'endGap', p_took - coalesce(last_t, 0), 'perSec', per_s, 'taps', taps, 'cv', round(cv::numeric, 2), 'burst', max_burst,
    'why', case when inputs = 0 or p_took - coalesce(last_t, 0) > 30000 then 'end_gap'
                when inputs < p_min_inputs then 'few'
                when per_s > 40 then 'rate'
                when max_burst >= 10 and max_burst * 2 > inputs then 'burst'
                when taps >= 20 and cv < 0.15 then 'even' end)
  from s;
$$;
revoke all on function public.logic_pace(jsonb, integer, integer) from public, anon, authenticated;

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
    else marks := array_fill(0::smallint, array[length(want)]); cells := length(want); end if;
    good := true;
    for st in select * from jsonb_array_elements(p_steps) loop
      if jsonb_typeof(st) <> 'array' or jsonb_array_length(st) <> 3 then good := false; exit; end if;
      i := (st ->> 0)::int; v := (st ->> 1)::int; t := (st ->> 2)::int;
      if i < 0 or i >= cells or (b.game = 'magicswap' and (v < 1 or v > cells)) or (b.game <> 'magicswap' and v not in (0, 1, 2)) or t < last_t or t > took + 2000 then good := false; exit; end if;
      marks[i + 1] := v; last_t := t;
    end loop;
    if good and b.game = 'magicswap' then
      -- The fixed tiles (after '|', 0-based) must still hold their starting numbers.
      good := public.magic_square_ok(marks, b.size)
        and not exists (select 1 from unnest(string_to_array(nullif(fixed_text, ''), ',')::int[]) f where marks[f + 1] is distinct from start_cells[f + 1]);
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
      v_pace := public.logic_pace(p_steps, took, case when b.game = 'magicswap' then 0 else 20 end);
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

-- ─── 2. 명제 바둑 ────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.prop_runs add column if not exists wrong smallint[] not null default '{0,0,0}';
alter table public.prop_runs add column if not exists last_try_at timestamptz;

create or replace function public.prop_wrong_ms() returns integer language sql immutable as $$ select 20000 $$;
create or replace function public.prop_wrong_cap() returns integer language sql immutable as $$ select 5 $$;
create or replace function public.prop_try_gap_ms() returns integer language sql immutable as $$ select 1000 $$;
revoke all on function public.prop_wrong_ms() from public, anon, authenticated;
revoke all on function public.prop_wrong_cap() from public, anon, authenticated;
revoke all on function public.prop_try_gap_ms() from public, anon, authenticated;

-- The puzzle in front of the player, as before, plus `wrongs` (wrong answers so far, per puzzle), how many more end the
-- run and what one costs. (`wrong: true` stays the flag on the answer that was just wrong.)
CREATE OR REPLACE FUNCTION public.prop_view(r prop_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'done', false, 'run', r.id, 'day', r.day, 'stage', r.stage,
    'elapsed', (extract(epoch from clock_timestamp() - r.started_at) * 1000)::bigint,
    'limit', public.prop_limit_ms(), 'splits', to_jsonb(r.splits), 'hints', to_jsonb(r.hints),
    'puzzle', p.puzzle, 'hint', case when r.hints[r.stage + 1] > 0 then p.hint end,
    'stoneHints', to_jsonb(r.stone_hints),
    'givens', coalesce((select jsonb_agg(jsonb_build_array(h.stone, h.cell) order by h.created_at, h.id) from public.prop_hints h where h.run_id = r.id and h.stage = r.stage and h.kind = 'stone'), '[]'::jsonb),
    'hintsLeft', public.prop_hint_cap() - (select coalesce(sum(x), 0)::int from unnest(r.hints || r.stone_hints) x),
    'wrongs', to_jsonb(r.wrong), 'wrongLeft', public.prop_wrong_cap() - (select coalesce(sum(x), 0)::int from unnest(r.wrong) x), 'wrongMs', public.prop_wrong_ms(),
    'pieces', public.piece_balance(r.user_id), 'tokens', public.piece_token_balance(r.user_id), 'blackPieces', public.black_piece_balance(r.user_id))
  from public.prop_pool p where p.id = (public.prop_day_puzzles(r.day))[r.stage + 1];
$function$;

CREATE OR REPLACE FUNCTION public.prop_result(p_run uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'done', true, 'run', r.id, 'day', r.day, 'result', r.result, 'ms', r.ms, 'penalty', r.penalty_ms,
    'total', case when r.result = 'clear' then r.ms + r.penalty_ms end,
    'splits', to_jsonb(r.splits), 'hints', to_jsonb(r.hints), 'stoneHints', to_jsonb(r.stone_hints), 'solved', coalesce(array_length(r.splits, 1), 0),
    'wrongs', (select coalesce(sum(x), 0)::int from unnest(r.wrong) x), 'wrongMs', public.prop_wrong_ms(),
    'flag', r.flag, 'reward', (select jsonb_build_object('id', g.id, 'amount', g.amount, 'seen', g.seen_at is not null) from public.piece_grants g where g.user_id = r.user_id and g.source = 'prop_fast' and g.day = r.day), 'fastMs', public.prop_fast_ms(),
    'rank', (select x.rnk from public.prop_rank_rows(r.day) x where x.run_id = r.id),
    'players', (select count(*) from public.prop_rank_rows(r.day)),
    'streak', public.prop_streak(r.user_id),
    'crown', exists (select 1 from public.game_crowns c where c.game = 'proposition_go' and c.user_id = r.user_id))
  from public.prop_runs r where r.id = p_run;
$function$;

CREATE OR REPLACE FUNCTION public.prop_solve(p_run uuid, p_stage integer, p_cells text, p_trace jsonb DEFAULT NULL::jsonb, p_signals jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.prop_runs; want text; took integer; v_flag text; hint_n integer; stone_n integer; wrong_n integer; v_next timestamptz;
begin
  select * into r from public.prop_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if public.prop_expire(r.id) or r.finished_at is not null then return public.prop_result(r.id); end if;
  if p_stage is distinct from r.stage then return public.prop_view(r); end if;
  -- One answer a second at most: a faster one is not checked and not counted (the page sends it again after `waitMs`).
  v_next := r.last_try_at + make_interval(secs => public.prop_try_gap_ms() / 1000.0);
  if v_next is not null and clock_timestamp() < v_next then
    return public.prop_view(r) || jsonb_build_object('error', 'wait', 'waitMs', ceil(extract(epoch from v_next - clock_timestamp()) * 1000)::int);
  end if;
  update public.prop_runs set last_try_at = clock_timestamp() where id = r.id returning * into r;
  select p.answer into want from public.prop_pool p where p.id = (public.prop_day_puzzles(r.day))[r.stage + 1];
  if p_cells is null or p_cells !~ '^[0-9a-f]{4,5}$' or p_cells <> want then
    -- A wrong answer: counted per puzzle, +prop_wrong_ms() on the ranked time; the prop_wrong_cap()-th ends the run.
    r.wrong[r.stage + 1] := coalesce(r.wrong[r.stage + 1], 0) + 1;
    wrong_n := (select coalesce(sum(x), 0)::int from unnest(r.wrong) x);
    if wrong_n >= public.prop_wrong_cap() then
      update public.prop_runs set wrong = r.wrong, finished_at = clock_timestamp(), result = 'giveup', flag = 'guesses' where id = r.id;
      insert into public.game_results (id, user_id, game, mode, result, detail)
      values (gen_random_uuid(), r.user_id, 'proposition_go', 'solo', 'loss', jsonb_build_object('mode', 'daily', 'day', r.day, 'solved', coalesce(array_length(r.splits, 1), 0), 'wrong', wrong_n));
      return public.prop_result(r.id);
    end if;
    update public.prop_runs set wrong = r.wrong where id = r.id returning * into r;
    return public.prop_view(r) || jsonb_build_object('wrong', true);
  end if;
  took := (extract(epoch from clock_timestamp() - r.started_at) * 1000)::int;
  update public.prop_runs set
    splits = splits || took, stage = stage + 1,
    steps = steps || jsonb_build_array(case when p_trace is not null and jsonb_typeof(p_trace) = 'array' and length(p_trace::text) <= 100000 then p_trace end),
    signals = signals || jsonb_build_array(case when p_signals is not null and jsonb_typeof(p_signals) = 'object' and length(p_signals::text) <= 8000 then p_signals end)
   where id = r.id returning * into r;
  if r.stage < 3 then return public.prop_view(r); end if;
  -- All three solved. Faster than a person reading the cards (30 s for the run; 6 / 8 / 10 s per puzzle, 2 s less
  -- per 블랙피스 hint on it, never under 4 s): kept, not ranked.
  v_flag := case when took < 30000 or exists (select 1 from generate_series(1, 3) k
                   where r.splits[k] - coalesce(r.splits[k - 1], 0) < greatest(4000, (array[6000, 8000, 10000])[k] - 2000 * coalesce(r.stone_hints[k], 0))) then 'fast' end;
  hint_n := (select coalesce(sum(h), 0)::int from unnest(r.hints) h);
  stone_n := (select coalesce(sum(h), 0)::int from unnest(r.stone_hints) h);
  wrong_n := (select coalesce(sum(x), 0)::int from unnest(r.wrong) x);
  update public.prop_runs set finished_at = clock_timestamp(), result = 'clear', ms = took,
         penalty_ms = hint_n * public.prop_hint_ms() + stone_n * public.prop_stone_hint_ms() + wrong_n * public.prop_wrong_ms(), flag = v_flag
   where id = r.id returning * into r;
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (gen_random_uuid(), r.user_id, 'proposition_go', 'solo', 'win', jsonb_build_object('mode', 'daily', 'day', r.day, 'ms', r.ms, 'hints', hint_n, 'stoneHints', stone_n, 'wrong', wrong_n, 'total', r.ms + r.penalty_ms));
  if v_flag is null then perform public.prop_crown_refresh(); end if;
  return public.prop_result(r.id);
end; $function$;
