-- 퍼즐 크라임 EP.2: five cards to choose from for each statement line (owner 12/12: "진술이 너무 어려워 … 진술별 5개
-- 증거 테두리를 빛나게, 5개 중에 찍을 수 있게").
--   ms_lies(r) + picks { <line id>: [card ids] } for every line said, still standing and turnable (it has cards):
--     a card that turns it, if the player holds one (up to two), mixed with cards the player holds that do not, five
--     in all, in an order fixed per run and line (md5), so the right one never stands out and never moves. A line
--     whose cards the player holds none of gets [] (nothing to show yet). Lines that cannot be turned get no entry.
--   ms_view already merges ms_lies(r) (20271219800000_puzzle_crime_lies_left.sql).
-- Order: after 20271219800000_puzzle_crime_lies_left.sql. Idempotent. Rollback: re-run that file's ms_lies.
begin;

create or replace function public.ms_lies(r public.ms_runs)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_st jsonb; v_goals jsonb; v_pub text[]; v_lies jsonb; v_lines jsonb; v_done text[]; v_need text[]; v_add text[];
  v_best int; d text; v_held text[]; v_picks jsonb; v_out jsonb;
begin
  select e.statements, e.goals, e.public_clues into v_st, v_goals, v_pub from public.ms_episodes e where e.id = r.episode;
  if v_goals is null or v_st is null or r.finished_at is not null then return '{}'::jsonb; end if;

  select coalesce(jsonb_object_agg(q.who, q.n), '{}'::jsonb) into v_lies
    from (select u.s ->> 'who' as who,
                 count(*) filter (where jsonb_array_length(coalesce(t.l -> 'cards', '[]'::jsonb)) > 0
                                    and not ((t.l ->> 'id') = any (r.broken))
                                    and public.ms_line_open(r, u.s, t.l)) as n
            from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l)
           where public.ms_met(r, u.s -> 'after')
           group by 1) q;

  -- every card the player holds (as ms_held counts them), the chairman's quotes left out
  select coalesce(array_agg(distinct h.id), '{}') into v_held
    from (select unnest(r.found_clues) as id
          union select unnest(r.deductions)
          union select unnest(v_pub) where 'door' = any (r.solved)
          union select g from public.ms_locks l, jsonb_array_elements_text(coalesce(l.reveal -> 'grant', '[]'::jsonb)) g
                 where l.episode = r.episode and l.id = any (r.solved)
          union select c ->> 'id' from public.ms_locks l, jsonb_array_elements(coalesce(l.reveal -> 'clues', '[]'::jsonb)) c
                 where l.episode = r.episode and l.id = any (r.solved)
          union select t.l -> 'gives' ->> 'id' from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l)
                 where (t.l ->> 'id') = any (r.broken)
          union select w -> 'card' ->> 'id' from public.ms_episodes e, jsonb_array_elements(e.watch) w
                 where e.id = r.episode and (w ->> 'id') = any (r.events)) h
   where h.id is not null and h.id not like 'words-%';

  select coalesce(jsonb_object_agg(x.line, x.picks), '{}'::jsonb) into v_picks
    from (select t.l ->> 'id' as line,
                 case when not exists (select 1 from jsonb_array_elements_text(t.l -> 'cards') c where c = any (v_held))
                      then '[]'::jsonb
                      else (select jsonb_agg(p.id order by md5(r.id::text || (t.l ->> 'id') || p.id || 'o'))
                              from (select k.id from (
                                      (select c as id, 0 as grp from jsonb_array_elements_text(t.l -> 'cards') c
                                        where c = any (v_held) order by md5(r.id::text || (t.l ->> 'id') || c) limit 2)
                                      union all
                                      (select h as id, 1 as grp from unnest(v_held) h
                                        where not (coalesce(t.l -> 'cards', '[]'::jsonb) ? h)
                                        order by md5(r.id::text || (t.l ->> 'id') || h) limit 5)) k
                                    order by k.grp, md5(r.id::text || (t.l ->> 'id') || k.id) limit 5) p)
                 end as picks
            from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l)
           where jsonb_array_length(coalesce(t.l -> 'cards', '[]'::jsonb)) > 0
             and not ((t.l ->> 'id') = any (r.broken))
             and public.ms_line_open(r, u.s, t.l)) x;

  v_out := jsonb_build_object('lies', v_lies, 'picks', v_picks);

  select coalesce(jsonb_object_agg(t.l ->> 'id', t.l), '{}'::jsonb) into v_lines
    from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l);
  select coalesce(array_agg(x), '{}') into v_done from jsonb_array_elements_text(public.ms_goal(r) -> 'goal' -> 'done') x;
  if cardinality(v_done) = 0 or exists (select 1 from unnest(v_done) x where not (v_lines ? x)) then return v_out; end if;

  -- each done id finishes the step on its own: the fewest lines to turn over all of them
  foreach d in array v_done loop
    v_need := case when d = any (r.broken) then '{}' else array[d] end;
    loop
      select coalesce(array_agg(distinct q), '{}') into v_add
        from unnest(v_need) n, jsonb_array_elements_text(coalesce(v_lines -> n -> 'requires', '[]'::jsonb)) q
       where v_lines ? q and not (q = any (r.broken)) and not (q = any (v_need));
      exit when cardinality(v_add) = 0;
      v_need := v_need || v_add;
    end loop;
    v_best := least(coalesce(v_best, cardinality(v_need)), cardinality(v_need));
  end loop;
  return v_out || jsonb_build_object('flips', v_best);
end $$;
revoke all on function public.ms_lies(public.ms_runs) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
