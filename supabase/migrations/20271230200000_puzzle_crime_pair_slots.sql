-- 퍼즐 크라임 (EP.3 draft): pairs show up as slots, the EP.2 way (owner, 12/20: "combine evidence the EP.2 way, without
-- making it hard; sorting evidence should be easy").
--
-- EP.2's 조합 tab shows a sealed ??? card once its two cards are in reach, and the cards carry its topic, so what goes
-- together is plain. EP.3's pairs (ms_pair, kind 'report' rows whose answers are "a+b") worked the other way: any two
-- of the player's cards, by trial and error. Now the run's view says which pairs are ready, and the browser shows
-- each one as a slot with its two cards, and a 「합치기」 button.
--
--   ms_pair_slots(run)   { pair_slots: [{ id, made, cards: [a, b] }], pair_more: n } for an episode with pair rows:
--                        a pair is listed once it is made, or once what it needs is solved and the run holds both
--                        cards of one of its answers. pair_more counts the pairs not listed yet. {} for every other
--                        episode (EP.1 and EP.2 have no pair rows).
--   ms_card_topics(run)  as before (20271219500000_puzzle_crime_combine_topics.sql), plus ms_pair_slots. ms_view already
--                        adds ms_card_topics to the view, so ms_view itself is not touched.
-- ms_pair is unchanged: it still checks the two cards itself.
-- Rollback: re-run ms_card_topics from 20271219500000_puzzle_crime_combine_topics.sql, then
--   drop function public.ms_pair_slots(public.ms_runs);
begin;

create or replace function public.ms_pair_slots(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  with p as (
    select l.id, l.id = any (r.solved) as made,
           (select string_to_array(a, '+') from unnest(l.answers) with ordinality u(a, i)
             where l.id = any (r.solved) or (public.ms_held(r, split_part(a, '+', 1)) and public.ms_held(r, split_part(a, '+', 2)))
             order by i limit 1) as cards,
           public.ms_met(r, to_jsonb(l.requires)) as met
      from public.ms_locks l
     where l.episode = r.episode and l.kind = 'report' and exists (select 1 from unnest(l.answers) a where a like '%+%'))
  select case when not exists (select 1 from p) then '{}'::jsonb else jsonb_build_object(
    'pair_slots', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'made', made, 'cards', to_jsonb(cards)) order by made, id)
                              from p where made or (met and cards is not null)), '[]'::jsonb),
    'pair_more', (select count(*) from p where not made and not (met and cards is not null))) end;
$$;
revoke all on function public.ms_pair_slots(public.ms_runs) from public, anon, authenticated;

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
       group by c.id) k), '{}'::jsonb)) end || public.ms_pair_slots(r)
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_card_topics(public.ms_runs) from public, anon, authenticated;

notify pgrst, 'reload schema';
commit;
