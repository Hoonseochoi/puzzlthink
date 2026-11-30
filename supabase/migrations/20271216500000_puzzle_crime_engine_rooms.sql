-- 퍼즐 크라임 engine, part 2: what a house of rooms (EP.2 「퍼즐 저택 살인사건」) needs from the ms_* server, kept episode-
-- agnostic. EP.1 behaves exactly as before (its gates name only locks, and broken lines for follow-ups: checked on the
-- live data, no id of one kind is also an id of another).
--
--   ms_met(run, ids)          every id is met: a lock solved, a card held, a statement line broken or a move caught. It
--                             replaces ms_all_in(…, solved) / ms_all_in(…, broken) in the gates of ms_view (sealed cards,
--                             statements, the culprit's moves), ms_line_open, ms_event and ms_try (a lock's `requires`):
--                             a key handed over in a statement, or the card that opens an act, can now open a door.
--   ms_locks.kind 'look'      a place to look: no code, it opens as soon as its `requires` are met (a room's spot, a
--                             second look at an object once a new card is held, a call made). ms_try solves it at once.
--   ms_locks.wrong_ms         what a wrong code costs on that lock (default 30 s, as every EP.1 lock).
--   ms_episodes.judge         the report of an episode that is not EP.1, judged by ordered rules (private seed):
--                               { after: [ids], fields: { f: { key: [answers], alt?: [{ answer, needs: [ids] }],
--                                 all?: [cards], any?: [cards] } }, rules: [{ answer?: { f: v }, proven?: [f],
--                                 unproven?: [f], ending }], default: ending, bonus?: [ids] }
--                             A field is proven when its answer is a key (or an alt whose needs are met), every card
--                             attached is held, the attached cards hold all of `all` and one of `any`. The first rule
--                             whose answers, proven and unproven fields all match picks the ending.
--   ms_report2(run, answers, evidence)
--                             the 신고 for such an episode. Once per run (a second call returns the first result).
--                             Score as EP.1: TRUE 1000 · NORMAL* 600 · others 200, + 200 for the bonus, + 30 per proven
--                             field, + 50 per magnifier left. A member's first finished run is ranked.
--
-- Order: after 20271216400000_puzzle_crime_episode_gate.sql. Idempotent. Rollback at the end.

-- 1. ms_met, the 'look' kind, the judge column ──────────────────────────────────────────────────────────────────────
create or replace function public.ms_met(r public.ms_runs, p_ids jsonb)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select not exists (
    select 1 from jsonb_array_elements_text(coalesce(p_ids, '[]'::jsonb)) x(id)
     where not (x.id = any (r.solved) or x.id = any (r.broken) or x.id = any (r.events) or public.ms_held(r, x.id)));
$$;
revoke all on function public.ms_met(public.ms_runs, jsonb) from public, anon, authenticated;

alter table public.ms_locks drop constraint if exists ms_locks_kind_check;
alter table public.ms_locks add constraint ms_locks_kind_check check (kind in ('digits', 'word', 'colors', 'slither', 'report', 'look'));
alter table public.ms_episodes add column if not exists judge jsonb;
-- what a wrong code costs on this lock (EP.1: 30 s everywhere; EP.2's number locks cost nothing, bible 18-5)
alter table public.ms_locks add column if not exists wrong_ms integer not null default 30000 check (wrong_ms >= 0);

-- 2. Patched from their LIVE definitions: ms_all_in(…, solved / broken) → ms_met(r, …) ─────────────────────────────

create or replace function public.ms_line_open(r ms_runs, p_sheet jsonb, p_line jsonb)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $$
  select public.ms_met(r, p_sheet -> 'after') and public.ms_met(r, p_line -> 'after') and public.ms_met(r, p_line -> 'requires');
$$;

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
    'broken', to_jsonb(r.broken), 'events', to_jsonb(r.events),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;

create or replace function public.ms_event(p_run uuid, p_event text, p_late boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; w jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  select v.w into w from jsonb_array_elements(e.watch) v(w) where v.w ->> 'id' = p_event limit 1;
  if w is null or not public.ms_met(r, w -> 'after') or not public.ms_met(r, w -> 'requires') then
    return jsonb_build_object('ok', false, 'error', 'event');
  end if;
  if p_event = any (r.events) then return jsonb_build_object('ok', true, 'again', true, 'card', w -> 'card', 'penalty_ms', r.penalty_ms); end if;
  update public.ms_runs set events = array_append(events, p_event),
         penalty_ms = penalty_ms + case when coalesce(p_late, false) then 30000 else 0 end
   where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'card', w -> 'card', 'penalty_ms', r.penalty_ms);
end $$;

-- ms_try: requires via ms_met, and the 'look' kind (from the live definition)

create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer;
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
  update public.ms_runs set penalty_ms = penalty_ms + l.wrong_ms, wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
end $$;

revoke all on function public.ms_line_open(public.ms_runs, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

-- 3. The report of a later episode ──────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_report2(p_run uuid, p_answers jsonb, p_evidence jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; j jsonb; f record; rl jsonb; ans text; ev jsonb;
  fine boolean; ok_map jsonb := '{}'::jsonb; v_proven integer := 0; v_ending text; v_bonus boolean; v_score integer; v_first boolean;
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  if r.finished_at is not null then return public.ms_result(r); end if;
  select * into e from public.ms_episodes where id = r.episode;
  j := e.judge;
  if j is null then return jsonb_build_object('error', 'report'); end if;
  if not public.ms_met(r, j -> 'after') then return jsonb_build_object('error', 'locked'); end if;
  p_answers := coalesce(p_answers, '{}'::jsonb); p_evidence := coalesce(p_evidence, '{}'::jsonb);
  for f in select key, value from jsonb_each(coalesce(j -> 'fields', '{}'::jsonb)) loop
    ans := p_answers ->> f.key;
    ev := coalesce(p_evidence -> f.key, '[]'::jsonb);
    if jsonb_typeof(ev) <> 'array' then ev := jsonb_build_array(ev); end if;
    fine := ans is not null
      and (coalesce(f.value -> 'key', '[]'::jsonb) ? ans
           or exists (select 1 from jsonb_array_elements(coalesce(f.value -> 'alt', '[]'::jsonb)) a where a ->> 'answer' = ans and public.ms_met(r, a -> 'needs')))
      and not exists (select 1 from jsonb_array_elements_text(ev) c(id) where not public.ms_held(r, c.id))
      and not exists (select 1 from jsonb_array_elements_text(coalesce(f.value -> 'all', '[]'::jsonb)) c(id) where not ev ? c.id)
      and (f.value -> 'any' is null or exists (select 1 from jsonb_array_elements_text(f.value -> 'any') c(id) where ev ? c.id));
    ok_map := ok_map || jsonb_build_object(f.key, fine);
    if fine then v_proven := v_proven + 1; end if;
  end loop;
  v_ending := j ->> 'default';
  for rl in select value from jsonb_array_elements(coalesce(j -> 'rules', '[]'::jsonb)) loop
    if not exists (select 1 from jsonb_each_text(coalesce(rl -> 'answer', '{}'::jsonb)) a where (p_answers ->> a.key) is distinct from a.value)
       and not exists (select 1 from jsonb_array_elements_text(coalesce(rl -> 'proven', '[]'::jsonb)) p(k) where not coalesce((ok_map ->> p.k)::boolean, false))
       and not exists (select 1 from jsonb_array_elements_text(coalesce(rl -> 'unproven', '[]'::jsonb)) p(k) where coalesce((ok_map ->> p.k)::boolean, false)) then
      v_ending := rl ->> 'ending'; exit;
    end if;
  end loop;
  v_bonus := j ? 'bonus' and public.ms_met(r, j -> 'bonus');
  v_score := case when v_ending = 'true' then 1000 when v_ending like 'normal%' then 600 else 200 end
           + case when v_bonus then 200 else 0 end + 30 * v_proven + 50 * r.tokens;
  v_first := r.user_id is not null and not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode and x.ranked);
  update public.ms_runs set finished_at = now(), ending = v_ending, bonus = v_bonus, score = v_score, ranked = v_first,
         answers = p_answers || jsonb_build_object('evidence', p_evidence, 'checks', ok_map)
   where id = r.id returning * into r;
  return public.ms_result(r);
end $$;
revoke all on function public.ms_report2(uuid, jsonb, jsonb) from public;
grant execute on function public.ms_report2(uuid, jsonb, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback (no EP.2 lock of kind 'look' may be left, nor an EP.2 run finished through ms_report2 you want to keep):
--   drop function if exists public.ms_report2(uuid, jsonb, jsonb);
--   ms_view / ms_line_open / ms_event / ms_try: re-run their definitions from 20271215400000_missing_study_statements.sql
--     (ms_view: then 20271215300000 / 20271214100000 as layered live) and 20271213000000_missing_study.sql (ms_try)
--   delete from public.ms_locks where kind = 'look';
--   alter table public.ms_locks drop constraint ms_locks_kind_check;
--   alter table public.ms_locks add constraint ms_locks_kind_check check (kind in ('digits', 'word', 'colors', 'slither', 'report'));
--   alter table public.ms_episodes drop column if exists judge;
--   alter table public.ms_locks drop column if exists wrong_ms;
--   drop function if exists public.ms_met(public.ms_runs, jsonb);
