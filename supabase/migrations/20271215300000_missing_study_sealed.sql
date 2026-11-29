-- 퍼즐 크라임: 조합 by numbers. Every card carries a fixed number; each deduction waits in the 조합 tab as a sealed ???
-- card whose number is the sum of the two cards that open it. The state now lists the sealed cards whose area is open:
-- { n, topic, made } per combination whose `after` locks (the locks that hand out both cards) are all solved. The pair
-- behind a number and the deduction's text stay on the server until the run makes it (ms_combine, unchanged).
--
-- Data: each ms_episodes.combos entry gains n (the sum), topic (one word) and after (lock ids); the seed is private and
-- written by scripts/missing-study/build-sql.ts. Before the new seed is applied, entries have no n and nothing is listed.
-- ms_view is internal (called by ms_start / ms_state), so no grant changes. Keeps 'combinable' for older clients.
-- Order: after 20271214100000_missing_study_combinable.sql. Idempotent.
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
                         where e.id = r.episode and x ? 'n'
                           and array(select jsonb_array_elements_text(coalesce(x -> 'after', '[]'::jsonb))) <@ r.solved), '[]'::jsonb),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback: re-run 20271214100000_missing_study_combinable.sql (the ms_view without 'sealed').
