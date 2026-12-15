-- 퍼즐 크라임 EP.3: evidence grades (원본 · 사본 · 일부). Owner-only draft; EP.1 · EP.2 play as before (none of their
-- reveals carry `part` or `copy`, and no run of theirs has a part).
--
-- - 일부 (a way around a lock): ms_bypass(run, lock) opens a lock whose reveal has a `part` (a smaller set of cards,
--   what someone else hands over instead), only once two hint tiers of it are bought. The lock counts
--   as solved; ms_runs.parts remembers it, and the run sees `part` in place of the lock's cards.
-- - 사본 (opened with the answer tier bought, tier 3): the reveal drops the cards listed in its `copy`.
-- - ms_held follows the same cards, so a dropped card cannot be cited.
-- - ms_report2 weighs each proven field by its weakest cited card (1 · 0.7 · 0.3); a field whose required cards came
--   only from a way around does not count as proven.
-- `part` and `copy` themselves never go to the browser.

begin;

alter table public.ms_runs add column if not exists parts text[] not null default '{}';

-- the lock's reveal as this run has it (before ms_reveal_out)
create or replace function public.ms_reveal_graded(r public.ms_runs, l public.ms_locks)
returns jsonb language sql stable set search_path to 'public'
as $$
  select case
    when l.reveal is null then null
    when l.id = any (r.parts) and jsonb_typeof(l.reveal -> 'part') = 'array' then
      (l.reveal - 'part' - 'copy') || jsonb_build_object('clues', l.reveal -> 'part')
    when coalesce((r.hints ->> l.id)::int, 0) >= 3 and jsonb_typeof(l.reveal -> 'copy') = 'array' then
      (l.reveal - 'part' - 'copy') || jsonb_build_object('clues', coalesce((
        select jsonb_agg(c.v order by c.i) from jsonb_array_elements(coalesce(l.reveal -> 'clues', '[]'::jsonb)) with ordinality c(v, i)
         where not ((l.reveal -> 'copy') ? (c.v ->> 'id'))), '[]'::jsonb))
    else l.reveal - 'part' - 'copy' end
$$;
revoke all on function public.ms_reveal_graded(public.ms_runs, public.ms_locks) from public, anon, authenticated;

create or replace function public.ms_reveal_for(r public.ms_runs, l public.ms_locks)
returns jsonb language sql stable set search_path to 'public'
as $$ select public.ms_reveal_out(public.ms_reveal_graded(r, l)) $$;
revoke all on function public.ms_reveal_for(public.ms_runs, public.ms_locks) from public, anon, authenticated;

-- a held card's grade: 0.3 when its lock was got around, 0.7 when the answer tier was bought, else 1
create or replace function public.ms_card_grade(r public.ms_runs, p_clue text)
returns numeric language sql stable set search_path to 'public'
as $$
  select coalesce(max(case when l.id = any (r.parts) then 0.3 when coalesce((r.hints ->> l.id)::int, 0) >= 3 then 0.7 else 1 end), 1)
    from public.ms_locks l
   where l.episode = r.episode and l.id = any (r.solved)
     and exists (select 1 from jsonb_array_elements(coalesce(public.ms_reveal_graded(r, l) -> 'clues', '[]'::jsonb)) c where c ->> 'id' = p_clue)
$$;
revoke all on function public.ms_card_grade(public.ms_runs, text) from public, anon, authenticated;

create or replace function public.ms_held(r public.ms_runs, p_clue text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select p_clue is not null and (
    p_clue = any (r.found_clues) or p_clue = any (r.deductions)
    or ('door' = any (r.solved) and exists (select 1 from public.ms_episodes e where e.id = r.episode and p_clue = any (e.public_clues)))
    or exists (select 1 from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)
                and (coalesce(l.reveal -> 'grant', '[]'::jsonb) ? p_clue
                     or exists (select 1 from jsonb_array_elements(coalesce(public.ms_reveal_graded(r, l) -> 'clues', '[]'::jsonb)) c where c ->> 'id' = p_clue)))
    or exists (select 1 from public.ms_episodes e, jsonb_array_elements(e.statements) s, jsonb_array_elements(s -> 'lines') ln
                where e.id = r.episode and ln ->> 'id' = any (r.broken) and ln -> 'gives' ->> 'id' = p_clue)
    or exists (select 1 from public.ms_episodes e, jsonb_array_elements(e.watch) w
                where e.id = r.episode and w ->> 'id' = any (r.events) and w -> 'card' ->> 'id' = p_clue));
$$;
revoke all on function public.ms_held(public.ms_runs, text) from public, anon, authenticated;

-- A way around a lock (일부): only a lock with a `part`, only after two hint tiers of it.
create or replace function public.ms_bypass(p_run uuid, p_lock text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind not in ('report', 'look');
  if not found or jsonb_typeof(l.reveal -> 'part') is distinct from 'array' then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'parts', to_jsonb(r.parts));
  end if;
  if not public.ms_met(r, to_jsonb(l.requires)) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  if coalesce((r.hints ->> p_lock)::int, 0) < 2 then return jsonb_build_object('ok', false, 'error', 'hints'); end if;
  update public.ms_runs set solved = array_append(solved, p_lock), parts = array_append(parts, p_lock) where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'parts', to_jsonb(r.parts));
end $$;
revoke all on function public.ms_bypass(uuid, text) from public;
grant execute on function public.ms_bypass(uuid, text) to anon, authenticated;

-- ms_view: reveals as this run has them, and its parts
create or replace function public.ms_view(r ms_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.ms_goal(r) || public.ms_lies(r) || public.ms_report_gate(r) || public.ms_card_topics(r) || jsonb_build_object(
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
    'broken', to_jsonb(r.broken), 'events', to_jsonb(r.events), 'parts', to_jsonb(r.parts),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, public.ms_reveal_for(r, l)) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$function$;

-- ms_try: the same reveals
create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer; v_score jsonb; v_react jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind <> 'report';
  if not found then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not public.ms_met(r, to_jsonb(l.requires)) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  -- A place to look ('look'): no code; it opens as soon as what it needs is met (a room's spot, a second look at an
  -- object once a new card is held, a call made). Free of the wrong-code gap.
  if l.kind = 'look' then
    update public.ms_runs set solved = array_append(solved, p_lock) where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  -- One wrong code at a time (no machine-gun guessing): a second within 1.5 s is refused, uncounted.
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  code := public.ms_norm(l.kind, p_code);
  if code <> '' and exists (select 1 from unnest(l.answers) a where public.ms_norm(l.kind, a) = code) then
    update public.ms_runs set solved = array_append(solved, p_lock), tokens = tokens + 1 where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  n := coalesce((r.wrongs ->> p_lock)::int, 0) + 1;
  update public.ms_runs set penalty_ms = penalty_ms + case when n > l.free_wrongs then l.wrong_ms else 0 end,
         wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  -- a word slot answers how close the word was: its entry, or 0–19 % fixed by its letters
  if l.scores is not null and code <> '' then
    v_score := coalesce(l.scores -> code, jsonb_build_object('p', abs(hashtext(code)) % 20));
  end if;
  -- someone's word on this wrong pick (the sheet's reacts, kept off the browser until a pick is marked wrong)
  v_react := public.ms_react(r.episode, p_lock, p_code);
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs)
         || case when v_score is null then '{}'::jsonb else jsonb_build_object('score', v_score) end
         || case when v_react is null then '{}'::jsonb else jsonb_build_object('react', v_react) end;
end $function$;

-- ms_report2: proven fields weighed by grade
create or replace function public.ms_report2(p_run uuid, p_answers jsonb, p_evidence jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; j jsonb; f record; rl jsonb; ans text; ev jsonb;
  fine boolean; ok_map jsonb := '{}'::jsonb; v_proven integer := 0; v_points numeric := 0; w numeric; v_ending text; v_bonus boolean; v_score integer; v_first boolean;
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
      and (f.value -> 'any' is null or exists (select 1 from jsonb_array_elements_text(f.value -> 'any') c(id) where ev ? c.id))
      -- a card got around its lock (일부) never proves a field that needs it
      and not exists (select 1 from jsonb_array_elements_text(coalesce(f.value -> 'all', '[]'::jsonb)) c(id) where public.ms_card_grade(r, c.id) < 0.5);
    ok_map := ok_map || jsonb_build_object(f.key, fine);
    if fine then
      v_proven := v_proven + 1;
      -- the field is worth what its weakest cited card is: 원본 1 · 사본 0.7 · 일부 0.3
      select coalesce(min(public.ms_card_grade(r, c.id)), 1) into w from jsonb_array_elements_text(ev) c(id);
      v_points := v_points + 30 * w;
    end if;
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
           + case when v_bonus then 200 else 0 end + round(v_points)::integer + 50 * r.tokens;
  v_first := r.user_id is not null and not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode and x.ranked);
  update public.ms_runs set finished_at = now(), ending = v_ending, bonus = v_bonus, score = v_score, ranked = v_first,
         answers = p_answers || jsonb_build_object('evidence', p_evidence, 'checks', ok_map)
   where id = r.id returning * into r;
  return public.ms_result(r);
end $$;
revoke all on function public.ms_report2(uuid, jsonb, jsonb) from public;
grant execute on function public.ms_report2(uuid, jsonb, jsonb) to anon, authenticated;

-- ms_art: a photo a sheet asks to look at up close (a zoom) is sent once the lock that shows the sheet is solved,
-- like the two spot-the-difference photos. Otherwise as in 20271219700000.
create or replace function public.ms_art(p_run uuid, p_card text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; a public.ms_art; uid uuid := auth.uid(); n integer;
begin
  select * into r from public.ms_runs where id = p_run;
  if r.id is null or (r.user_id is not null and r.user_id is distinct from uid) or not public.ms_episode_open(r.episode) then
    return jsonb_build_object('ok', false);
  end if;
  delete from public.ms_art_log where run = p_run and at < now() - interval '1 day';
  select count(*) into n from public.ms_art_log where run = p_run and at > now() - interval '5 minutes';
  if n >= 40 then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  insert into public.ms_art_log (run) values (p_run);
  select * into a from public.ms_art where episode = r.episode and card = p_card;
  if a.card is null or not (
    public.ms_held(r, p_card)
    or exists (select 1 from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)
                and (p_card in (l.reveal -> 'spotdiff' ->> 'aImg', l.reveal -> 'spotdiff' ->> 'bImg')
                     or exists (select 1 from jsonb_each(coalesce(l.reveal -> 'ep3' -> 'zooms', '{}'::jsonb)) z
                                where z.value ->> 'src' = p_card)))
  ) then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'mime', a.mime, 'data', replace(encode(a.data, 'base64'), E'\n', ''));
end $$;
revoke all on function public.ms_art(uuid, text) from public;
grant execute on function public.ms_art(uuid, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;

-- Rollback (no EP.3 run with parts you want to keep):
--   re-run ms_art from 20271219700000_puzzle_crime_spotdiff_art.sql, ms_view and ms_try from 20271225100000_puzzle_crime_reacts_on_try.sql, ms_held from
--   20271215400000_missing_study_statements.sql and ms_report2 from 20271216500000_puzzle_crime_engine_rooms.sql;
--   drop function if exists public.ms_bypass(uuid, text), public.ms_card_grade(public.ms_runs, text),
--     public.ms_reveal_for(public.ms_runs, public.ms_locks), public.ms_reveal_graded(public.ms_runs, public.ms_locks);
--   alter table public.ms_runs drop column if exists parts;
