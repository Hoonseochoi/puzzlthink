-- 퍼즐 크라임: the 조합 tab (owner's EP.2 playtest, 12/02). Combining moved out of the evidence view into its own tab, which
-- lists only the cards that can still take part, number first. An episode can also show each card's topics there, so
-- matching by sum and topic tells the player what goes together.
--
--   ms_episodes.card_topics   the flag: true for ep2 only. EP.1 stays false (one of its topics is the 결정적 증거, which
--                             a topic on the card itself would hand over).
--   ms_card_topics(run)       { card_topics: { card: [topic, …] } } for a flagged episode: every held card in a
--                             combination not made yet whose sealed ??? card is showing (its 'after' met); {} otherwise.
--   ms_view(run)              as live (last written in 20271217300000_puzzle_crime_report_gate.sql), plus ms_card_topics.
-- Additive: one column, one function, one key in ms_view for ep2 only. EP.1's views are unchanged byte for byte.
-- Order: after 20271219400000_puzzle_crime_ep1_polish.sql (either order works). No seed change for this file.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271219500000_puzzle_crime_combine_topics.sql
begin;

alter table public.ms_episodes add column if not exists card_topics boolean not null default false;
update public.ms_episodes set card_topics = (id = 'ep2') where card_topics is distinct from (id = 'ep2');

create or replace function public.ms_card_topics(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select case when not coalesce(e.card_topics, false) then '{}'::jsonb else jsonb_build_object('card_topics', coalesce((
    select jsonb_object_agg(k.id, k.topics) from (
      select c.id, jsonb_agg(distinct x ->> 'topic' order by x ->> 'topic') as topics
        from jsonb_array_elements(e.combos) x, lateral (values (x ->> 'a'), (x ->> 'b')) c(id)
       where x ? 'n' and coalesce(x ->> 'topic', '') <> ''
         and not (coalesce(x -> 'out' ->> 'id', '') = any (r.deductions))
         and public.ms_met(r, x -> 'after') and public.ms_held(r, c.id)
       group by c.id) k), '{}'::jsonb)) end
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_card_topics(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_view(r public.ms_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.ms_goal(r) || public.ms_report_gate(r) || public.ms_card_topics(r) || jsonb_build_object(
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
$function$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

commit;
notify pgrst, 'reload schema';

-- Rollback (by hand): ms_view from 20271217300000_puzzle_crime_report_gate.sql; drop function public.ms_card_topics(public.ms_runs).
