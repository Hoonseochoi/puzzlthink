-- 퍼즐 크라임 EP.2: how many statements are still to be turned (owner 12/12: "몇 가지 진술을 뒤집어야 하는지").
--   ms_lies(r)  { lies: { <who>: n }, flips: n }, only for an episode with goals (EP.2; EP.1 gets '{}'):
--     lies   per person whose sheet is open: the lines said so far that are still standing and can be turned (a line
--            with cards). Lines not said yet are not counted, so the number never tells what is coming.
--     flips  when the 목표 step is a statement step (every done id is a statement line): the fewest lines still to turn
--            to finish it, the lines it requires first included. Absent otherwise.
--   ms_view     + ms_lies(r) merged in (patched from its LIVE definition, once), like ms_goal.
-- Order: after 20271219700000_puzzle_crime_spotdiff_art.sql. Idempotent. Rollback at the end.
begin;

create or replace function public.ms_lies(r public.ms_runs)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_st jsonb; v_goals jsonb; v_lies jsonb; v_lines jsonb; v_done text[]; v_need text[]; v_add text[];
  v_best int; d text;
begin
  select e.statements, e.goals into v_st, v_goals from public.ms_episodes e where e.id = r.episode;
  if v_goals is null or v_st is null or r.finished_at is not null then return '{}'::jsonb; end if;

  select coalesce(jsonb_object_agg(q.who, q.n), '{}'::jsonb) into v_lies
    from (select u.s ->> 'who' as who,
                 count(*) filter (where jsonb_array_length(coalesce(t.l -> 'cards', '[]'::jsonb)) > 0
                                    and not ((t.l ->> 'id') = any (r.broken))
                                    and public.ms_line_open(r, u.s, t.l)) as n
            from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l)
           where public.ms_met(r, u.s -> 'after')
           group by 1) q;

  select coalesce(jsonb_object_agg(t.l ->> 'id', t.l), '{}'::jsonb) into v_lines
    from jsonb_array_elements(v_st) u(s), jsonb_array_elements(u.s -> 'lines') t(l);
  select coalesce(array_agg(x), '{}') into v_done from jsonb_array_elements_text(public.ms_goal(r) -> 'goal' -> 'done') x;
  if cardinality(v_done) = 0 or exists (select 1 from unnest(v_done) x where not (v_lines ? x)) then
    return jsonb_build_object('lies', v_lies);
  end if;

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
  return jsonb_build_object('lies', v_lies, 'flips', v_best);
end $$;
revoke all on function public.ms_lies(public.ms_runs) from public, anon, authenticated;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure);
  if position('ms_lies(r)' in d) > 0 then return; end if;
  if position('select public.ms_goal(r) || ' in d) = 0 then raise exception 'unexpected ms_view: %', left(d, 400); end if;
  execute replace(d, 'select public.ms_goal(r) || ', 'select public.ms_goal(r) || public.ms_lies(r) || ');
  if position('ms_lies(r)' in pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure)) = 0 then raise exception 'ms_view was not patched'; end if;
end $$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback: in ms_view replace "public.ms_goal(r) || public.ms_lies(r) || " with "public.ms_goal(r) || ";
--   drop function if exists public.ms_lies(public.ms_runs);
