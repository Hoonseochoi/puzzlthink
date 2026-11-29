-- 퍼즐 크라임: 진술 (statements the player can break with evidence) and the culprit's moves on the phone.
--
-- Data (private seed, scripts/missing-study/build-sql.ts):
--   ms_episodes.statements  [{ who, after, brush, lines: [{ id, text, expr, after?, requires?, cards?, react?, gives? }] }]
--   ms_episodes.watch       [{ id, kind, after, requires?, show, card }]
-- Run state: ms_runs.broken (statement lines broken) and ms_runs.events (moves caught).
-- The state (ms_view) lists the sheets and lines a run has reached; a broken line comes with its reaction and the card
-- it gave. Which card breaks a line stays here. A move shows once its locks are open and its lines broken; its card
-- comes with it once caught.
--
--   ms_present(run, line, card)  a held card against an open line. Right → the line is broken: { ok, react, gives }.
--                                Wrong → +10 s and the witness's brush-off: { ok: false, brush, penalty_ms }.
--                                One try at a time (the 1.5 s gap of wrong codes). error: run | done | line | held | slow
--   ms_event(run, event, late)   catch a move of the culprit: its card, once. late → +30 s. error: run | done | event
-- ms_held also counts the cards broken lines and caught moves handed out (combine and report accept them).
-- Order: after 20271215300000_missing_study_sealed.sql. Idempotent. No run reset: new columns start empty.
alter table public.ms_episodes add column if not exists statements jsonb not null default '[]'::jsonb;
alter table public.ms_episodes add column if not exists watch jsonb not null default '[]'::jsonb;
alter table public.ms_runs add column if not exists broken text[] not null default '{}';
alter table public.ms_runs add column if not exists events text[] not null default '{}';

-- Every id in a jsonb array is in a text[] (an absent list is empty).
create or replace function public.ms_all_in(p_list jsonb, p_set text[])
returns boolean language sql immutable as $$
  select array(select jsonb_array_elements_text(coalesce(p_list, '[]'::jsonb))) <@ coalesce(p_set, '{}'::text[]);
$$;
revoke all on function public.ms_all_in(jsonb, text[]) from public, anon, authenticated;

-- A statement line has been said in this run: its sheet's and its own locks are open, the lines it follows are broken.
create or replace function public.ms_line_open(r public.ms_runs, p_sheet jsonb, p_line jsonb)
returns boolean language sql stable as $$
  select public.ms_all_in(p_sheet -> 'after', r.solved) and public.ms_all_in(p_line -> 'after', r.solved)
     and public.ms_all_in(p_line -> 'requires', r.broken);
$$;
revoke all on function public.ms_line_open(public.ms_runs, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.ms_held(r public.ms_runs, p_clue text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select p_clue is not null and (
    p_clue = any (r.found_clues) or p_clue = any (r.deductions)
    or ('door' = any (r.solved) and exists (select 1 from public.ms_episodes e where e.id = r.episode and p_clue = any (e.public_clues)))
    or exists (select 1 from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)
                and (coalesce(l.reveal -> 'grant', '[]'::jsonb) ? p_clue
                     or exists (select 1 from jsonb_array_elements(coalesce(l.reveal -> 'clues', '[]'::jsonb)) c where c ->> 'id' = p_clue)))
    or exists (select 1 from public.ms_episodes e, jsonb_array_elements(e.statements) s, jsonb_array_elements(s -> 'lines') ln
                where e.id = r.episode and ln ->> 'id' = any (r.broken) and ln -> 'gives' ->> 'id' = p_clue)
    or exists (select 1 from public.ms_episodes e, jsonb_array_elements(e.watch) w
                where e.id = r.episode and w ->> 'id' = any (r.events) and w -> 'card' ->> 'id' = p_clue));
$$;
revoke all on function public.ms_held(public.ms_runs, text) from public, anon, authenticated;

create or replace function public.ms_view(r public.ms_runs)
returns jsonb
language sql stable security definer set search_path to 'public'
as $$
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
                         where e.id = r.episode and x ? 'n' and public.ms_all_in(x -> 'after', r.solved)), '[]'::jsonb),
    'statements', coalesce((select jsonb_agg(jsonb_build_object('who', u.s ->> 'who', 'brush', u.s ->> 'brush', 'lines', coalesce((
                               select jsonb_agg(jsonb_build_object('id', t.l ->> 'id', 'text', t.l ->> 'text', 'expr', t.l ->> 'expr', 'broken', (t.l ->> 'id') = any (r.broken))
                                                || case when (t.l ->> 'id') = any (r.broken) then jsonb_strip_nulls(jsonb_build_object('react', t.l -> 'react', 'gives', t.l -> 'gives')) else '{}'::jsonb end
                                                order by t.li)
                                 from jsonb_array_elements(u.s -> 'lines') with ordinality t(l, li)
                                where public.ms_line_open(r, u.s, t.l)), '[]'::jsonb)) order by u.si)
                              from public.ms_episodes e, jsonb_array_elements(e.statements) with ordinality u(s, si)
                             where e.id = r.episode and public.ms_all_in(u.s -> 'after', r.solved)), '[]'::jsonb),
    'watch', coalesce((select jsonb_agg(jsonb_build_object('id', v.w ->> 'id', 'kind', v.w ->> 'kind', 'show', v.w -> 'show', 'done', (v.w ->> 'id') = any (r.events))
                                        || case when (v.w ->> 'id') = any (r.events) then jsonb_build_object('card', v.w -> 'card') else '{}'::jsonb end order by v.wi)
                         from public.ms_episodes e, jsonb_array_elements(e.watch) with ordinality v(w, wi)
                        where e.id = r.episode and public.ms_all_in(v.w -> 'after', r.solved) and public.ms_all_in(v.w -> 'requires', r.broken)), '[]'::jsonb),
    'broken', to_jsonb(r.broken), 'events', to_jsonb(r.events),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_present(p_run uuid, p_line text, p_card text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; sh jsonb; ln jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  select u.s, t.l into sh, ln
    from jsonb_array_elements(e.statements) u(s), jsonb_array_elements(u.s -> 'lines') t(l)
   where t.l ->> 'id' = p_line limit 1;
  if ln is null or not public.ms_line_open(r, sh, ln) then return jsonb_build_object('ok', false, 'error', 'line'); end if;
  if p_line = any (r.broken) then
    return jsonb_build_object('ok', true, 'again', true, 'react', ln -> 'react', 'gives', ln -> 'gives');
  end if;
  if not public.ms_held(r, p_card) then return jsonb_build_object('ok', false, 'error', 'held'); end if;
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  if coalesce(ln -> 'cards', '[]'::jsonb) ? p_card then
    update public.ms_runs set broken = array_append(broken, p_line) where id = r.id;
    return jsonb_build_object('ok', true, 'react', ln -> 'react', 'gives', ln -> 'gives');
  end if;
  update public.ms_runs set penalty_ms = penalty_ms + 10000, wrong_at = now() where id = r.id returning * into r;
  return jsonb_build_object('ok', false, 'brush', sh ->> 'brush', 'penalty_ms', r.penalty_ms);
end $$;

create or replace function public.ms_event(p_run uuid, p_event text, p_late boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; w jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  select v.w into w from jsonb_array_elements(e.watch) v(w) where v.w ->> 'id' = p_event limit 1;
  if w is null or not public.ms_all_in(w -> 'after', r.solved) or not public.ms_all_in(w -> 'requires', r.broken) then
    return jsonb_build_object('ok', false, 'error', 'event');
  end if;
  if p_event = any (r.events) then return jsonb_build_object('ok', true, 'again', true, 'card', w -> 'card', 'penalty_ms', r.penalty_ms); end if;
  update public.ms_runs set events = array_append(events, p_event),
         penalty_ms = penalty_ms + case when coalesce(p_late, false) then 30000 else 0 end
   where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'card', w -> 'card', 'penalty_ms', r.penalty_ms);
end $$;

revoke all on function public.ms_present(uuid, text, text) from public;
revoke all on function public.ms_event(uuid, text, boolean) from public;
grant execute on function public.ms_present(uuid, text, text) to anon, authenticated;
grant execute on function public.ms_event(uuid, text, boolean) to anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_present(uuid, text, text), public.ms_event(uuid, text, boolean),
--     public.ms_line_open(public.ms_runs, jsonb, jsonb);
--   re-run 20271215300000_missing_study_sealed.sql (ms_view) and the ms_held of 20271213000000_missing_study.sql;
--   drop function if exists public.ms_all_in(jsonb, text[]) only after that (the sealed ms_view of 20271215300000 does not use it);
--   alter table public.ms_runs drop column if exists broken, drop column if exists events;
--   alter table public.ms_episodes drop column if exists statements, drop column if exists watch;
