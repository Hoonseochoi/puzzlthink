-- 퍼즐 크라임 EP.2, the last pieces of the engine: the star box's word slot and the 관계도 (relationship map).
--   ms_locks.free_wrongs   wrong codes that cost nothing before wrong_ms starts (EP.2's star box: 5). They do not count
--                          as wrongs for the grade either. 0 everywhere else, so nothing changes for EP.1.
--   ms_locks.scores        for a word slot: how close each word is ({"word": {"p": %, "r": rank, "x": crossed out}}).
--                          A wrong word gets its entry, or a fixed 0–19 % from its letters. Private: written by the seed.
--   ms_episodes.links      the 관계도 lines, each a list of steps (a name, and what must be met for it). Private.
--   ms_link_step(r, step)  is a line's step met: its needs (ms_met; 'ending:true' = the run ended TRUE), and for "two of
--                          these" its any + k.
--   ms_view                + 'links': every line as far as the run has got (the last step met), nothing about the rest.
--   ms_try                 + free_wrongs, + 'score' on a wrong word for a lock with scores (patched from 20271216500000).
--   ms_grade               free wrongs left out of the count. An episode with links (EP.2, bible 14): S = TRUE + bonus
--                          (the star box) + 80 % of the side lines + hints ≤ 3; A = TRUE + hints ≤ 5; B = TRUE or a
--                          NORMAL ending; else C. No time limits. EP.1 (no links) is graded exactly as before.
-- Order: after 20271216600000_puzzle_crime_ending_slots.sql. Idempotent. Rollback at the end.
begin;

-- 1. Columns ───────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.ms_locks add column if not exists free_wrongs integer not null default 0 check (free_wrongs >= 0);
alter table public.ms_locks add column if not exists scores jsonb;
alter table public.ms_episodes add column if not exists links jsonb;

-- 2. A line's step ─────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_link_step(r public.ms_runs, p_step jsonb)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select public.ms_met(r, coalesce(p_step -> 'needs', '[]'::jsonb) - 'ending:true')
     and (not coalesce(p_step -> 'needs', '[]'::jsonb) ? 'ending:true' or r.ending = 'true')
     and (p_step -> 'any' is null
          or (select count(*) from jsonb_array_elements_text(p_step -> 'any') x(id) where public.ms_met(r, jsonb_build_array(x.id)))
             >= coalesce((p_step ->> 'k')::int, 1));
$$;
revoke all on function public.ms_link_step(public.ms_runs, jsonb) from public, anon, authenticated;

-- the lines a run has met, as the browser sees them
create or replace function public.ms_links(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'id', k.l ->> 'id', 'a', k.l ->> 'a', 'b', k.l ->> 'b', 'side', coalesce((k.l ->> 'side')::boolean, false),
           'name', st.s ->> 'name', 'step', st.si, 'steps', jsonb_array_length(k.l -> 'steps'), 'names', k.l -> 'names'))
           order by k.li), '[]'::jsonb)
    from public.ms_episodes e, jsonb_array_elements(coalesce(e.links, '[]'::jsonb)) with ordinality k(l, li),
         lateral (select x.s, x.si from jsonb_array_elements(k.l -> 'steps') with ordinality x(s, si)
                   where public.ms_link_step(r, x.s) order by x.si desc limit 1) st
   where e.id = r.episode;
$$;
revoke all on function public.ms_links(public.ms_runs) from public, anon, authenticated;

-- 3. ms_view + links (from 20271216500000) ─────────────────────────────────────────────────────────────────────────
create or replace function public.ms_view(r ms_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  select jsonb_build_object(
    'run', r.id, 'episode', r.episode, 'member', r.user_id is not null,
    'deductions', coalesce((select jsonb_agg(x -> 'out') from public.ms_episodes e, jsonb_array_elements(e.combos) x
                             where e.id = r.episode and x -> 'out' ->> 'id' = any (r.deductions)), '[]'::jsonb),
    'combinable', coalesce((select jsonb_agg(distinct c.id) from public.ms_episodes e, jsonb_array_elements(e.combos) x,
                              lateral (values (x ->> 'a'), (x ->> 'b')) c(id)
                             where e.id = r.episode and not (coalesce(x -> 'out' ->> 'id', '') = any (r.deductions))
                               and public.ms_held(r, c.id)), '[]'::jsonb),
    'sealed', coalesce((select jsonb_agg(jsonb_build_object('n', (x ->> 'n')::int, 'topic', coalesce(x ->> 'topic', ''),
                                                            'made', (x -> 'out' ->> 'id') = any (r.deductions)) order by (x ->> 'n')::int)
                          from public.ms_episodes e, jsonb_array_elements(e.combos) x
                         where e.id = r.episode and x ? 'n' and public.ms_met(r, x -> 'after')), '[]'::jsonb),
    'statements', coalesce((select jsonb_agg(jsonb_build_object('who', u.s ->> 'who', 'brush', u.s ->> 'brush', 'lines', coalesce((
                               select jsonb_agg(jsonb_build_object('id', t.l ->> 'id', 'text', t.l ->> 'text', 'expr', t.l ->> 'expr', 'broken', (t.l ->> 'id') = any (r.broken))
                                                || case when (t.l ->> 'id') = any (r.broken) then jsonb_strip_nulls(jsonb_build_object('react', t.l -> 'react', 'gives', t.l -> 'gives')) else '{}'::jsonb end
                                                order by t.li)
                                 from jsonb_array_elements(u.s -> 'lines') with ordinality t(l, li)
                                where public.ms_line_open(r, u.s, t.l)), '[]'::jsonb)) order by u.si)
                              from public.ms_episodes e, jsonb_array_elements(e.statements) with ordinality u(s, si)
                             where e.id = r.episode and public.ms_met(r, u.s -> 'after')), '[]'::jsonb),
    'watch', coalesce((select jsonb_agg(jsonb_build_object('id', v.w ->> 'id', 'kind', v.w ->> 'kind', 'show', v.w -> 'show', 'done', (v.w ->> 'id') = any (r.events))
                                        || case when (v.w ->> 'id') = any (r.events) then jsonb_build_object('card', v.w -> 'card') else '{}'::jsonb end order by v.wi)
                         from public.ms_episodes e, jsonb_array_elements(e.watch) with ordinality v(w, wi)
                        where e.id = r.episode and public.ms_met(r, v.w -> 'after') and public.ms_met(r, v.w -> 'requires')), '[]'::jsonb),
    'links', public.ms_links(r),
    'broken', to_jsonb(r.broken), 'events', to_jsonb(r.events),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

-- 4. ms_try + free wrongs + a word's score (from 20271216500000) ───────────────────────────────────────────────────
create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer; v_score jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind <> 'report';
  if not found then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not public.ms_met(r, to_jsonb(l.requires)) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  -- A place to look ('look'): no code; it opens as soon as what it needs is met (a room's spot, a second look at an
  -- object once a new card is held, a call made). Free of the wrong-code gap.
  if l.kind = 'look' then
    update public.ms_runs set solved = array_append(solved, p_lock) where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  -- One wrong code at a time (no machine-gun guessing): a second within 1.5 s is refused, uncounted.
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  code := public.ms_norm(l.kind, p_code);
  if code <> '' and exists (select 1 from unnest(l.answers) a where public.ms_norm(l.kind, a) = code) then
    update public.ms_runs set solved = array_append(solved, p_lock), tokens = tokens + 1 where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  n := coalesce((r.wrongs ->> p_lock)::int, 0) + 1;
  update public.ms_runs set penalty_ms = penalty_ms + case when n > l.free_wrongs then l.wrong_ms else 0 end,
         wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  -- a word slot answers how close the word was: its entry, or 0–19 % fixed by its letters
  if l.scores is not null and code <> '' then
    v_score := coalesce(l.scores -> code, jsonb_build_object('p', abs(hashtext(code)) % 20));
  end if;
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs)
         || case when v_score is null then '{}'::jsonb else jsonb_build_object('score', v_score) end;
end $$;

-- 5. ms_grade: free wrongs left out; an episode with links grades by bible 14 (from 20271215500000) ─────────────────
create or replace function public.ms_grade(r ms_runs)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare
  v_hints integer; v_peeks integer; v_wrongs integer; v_help integer; v_t bigint; v_bonus boolean;
  v_grade text; v_next text; v_need text[] := '{}';
  v_links jsonb; v_side integer := 0; v_side_met integer := 0; v_map boolean := true;
begin
  select coalesce(sum(case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int else 0 end), 0)::int into v_hints
    from jsonb_each(coalesce(r.hints, '{}'::jsonb)) x(k, v);
  select coalesce(sum(case when jsonb_typeof(v) = 'number'
                           then greatest(0, (v #>> '{}')::numeric::int - coalesce((select l.free_wrongs from public.ms_locks l
                                                                                     where l.episode = r.episode and l.id = k), 0))
                           else 0 end), 0)::int into v_wrongs
    from jsonb_each(coalesce(r.wrongs, '{}'::jsonb)) x(k, v);
  v_peeks := coalesce(cardinality(r.peeks), 0);
  v_help := v_hints + v_peeks;
  v_t := coalesce(r.active_ms, 0) + coalesce(r.penalty_ms, 0);
  v_bonus := coalesce(r.bonus, false);
  select e.links into v_links from public.ms_episodes e where e.id = r.episode;

  if v_links is not null and jsonb_array_length(v_links) > 0 then
    -- a later episode with a relationship map (EP.2, bible 14)
    select count(*), count(*) filter (where exists (select 1 from jsonb_array_elements(k.l -> 'steps') s(x) where public.ms_link_step(r, s.x)))
      into v_side, v_side_met
      from jsonb_array_elements(v_links) k(l) where coalesce((k.l ->> 'side')::boolean, false);
    v_map := v_side = 0 or v_side_met >= round(v_side * 0.8);
    v_grade := coalesce(r.grade, case
      when r.ending = 'true' and v_bonus and v_map and v_help <= 3 then 'S'
      when r.ending = 'true' and v_help <= 5 then 'A'
      when r.ending = 'true' or r.ending like 'normal%' then 'B'
      else 'C' end);
    v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
    if v_next in ('S', 'A') and r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_next = 'S' then
      if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
      if not v_map then v_need := array_append(v_need, 'map80'); end if;
      if v_help > 3 then v_need := array_append(v_need, 'help3'); end if;
    elsif v_next = 'A' then
      if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
    elsif v_next = 'B' then
      v_need := array_append(v_need, 'culprit');
    end if;
    return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
      'time_ms', v_t, 'next', v_next, 'need', to_jsonb(v_need), 'map', jsonb_build_object('side', v_side, 'met', v_side_met));
  end if;

  v_grade := coalesce(r.grade, case
    when r.ending = 'true' and v_bonus and v_help = 0 and v_wrongs <= 3 and v_t <= 45 * 60000 then 'S'
    when r.ending = 'true' and v_help <= 3 and v_t <= 75 * 60000 then 'A'
    when r.ending = 'true' or (r.ending = 'normal' and v_help <= 5) then 'B'
    else 'C' end);
  v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
  if v_next = 'S' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
    if v_help > 0 then v_need := array_append(v_need, 'help0'); end if;
    if v_wrongs > 3 then v_need := array_append(v_need, 'wrongs3'); end if;
    if v_t > 45 * 60000 then v_need := array_append(v_need, 'time45'); end if;
  elsif v_next = 'A' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_help > 3 then v_need := array_append(v_need, 'help3'); end if;
    if v_t > 75 * 60000 then v_need := array_append(v_need, 'time75'); end if;
  elsif v_next = 'B' then
    if r.ending is distinct from 'normal' and r.ending is distinct from 'true' then v_need := array_append(v_need, 'culprit'); end if;
    if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
  end if;
  return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
    'time_ms', v_t, 'next', v_next, 'need', to_jsonb(v_need));
end $$;

commit;

-- Rollback:
--   re-run ms_view / ms_try from 20271216500000_puzzle_crime_engine_rooms.sql and ms_grade from 20271215500000_missing_study_rewards.sql
--   drop function if exists public.ms_links(public.ms_runs); drop function if exists public.ms_link_step(public.ms_runs, jsonb);
--   alter table public.ms_episodes drop column if exists links;
--   alter table public.ms_locks drop column if exists scores, drop column if exists free_wrongs;
