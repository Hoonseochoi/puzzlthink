-- 퍼즐 크라임: the 목표 line from the server. The steps of an episode follow its solution order, so they live in the
-- private seed (ms_episodes.goals) and a run is sent only the step it is on, like the act titles.
--   ms_episodes.goals   { main: [{ show: [ids], done: [ids], text }], sub: [same] } — written by the private seed.
--                       Ids are anything ms_met knows (locks, cards, lines, moves); 'report' = the run is finished.
--   ms_goal(r)          { goal: { text, done }, goal_sub: { text } } — the first step whose show ids are all met and
--                       none of whose done ids is; '{}' for an episode without goals (EP.1: nothing changes).
--   ms_view             + ms_goal(r) merged in (patched from its LIVE definition, once).
-- Order: after 20271217000000_puzzle_crime_ep2_icons.sql. Idempotent. Rollback at the end.
begin;

alter table public.ms_episodes add column if not exists goals jsonb;

create or replace function public.ms_goal(r public.ms_runs)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare g jsonb; v_out jsonb := '{}'::jsonb; k text; s jsonb;
begin
  select e.goals into g from public.ms_episodes e where e.id = r.episode;
  if g is null or r.finished_at is not null then return '{}'::jsonb; end if;
  foreach k in array array['main', 'sub'] loop
    select x.s into s
      from jsonb_array_elements(coalesce(g -> k, '[]'::jsonb)) with ordinality x(s, i)
     where not exists (select 1 from jsonb_array_elements_text(coalesce(x.s -> 'show', '[]'::jsonb)) w(id)
                        where not (case when w.id = 'report' then false else public.ms_met(r, jsonb_build_array(w.id)) end))
       and not exists (select 1 from jsonb_array_elements_text(coalesce(x.s -> 'done', '[]'::jsonb)) d(id)
                        where case when d.id = 'report' then false else public.ms_met(r, jsonb_build_array(d.id)) end)
     order by x.i limit 1;
    if s is not null then
      v_out := v_out || jsonb_build_object(case k when 'main' then 'goal' else 'goal_sub' end,
                                           jsonb_build_object('text', s ->> 'text', 'done', coalesce(s -> 'done', '[]'::jsonb)));
    end if;
    s := null;
  end loop;
  return v_out;
end $$;
revoke all on function public.ms_goal(public.ms_runs) from public, anon, authenticated;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure);
  if position('ms_goal(r)' in d) > 0 then return; end if;
  if position(E'  select jsonb_build_object(\n    ''run'', r.id' in d) = 0 then raise exception 'unexpected ms_view: %', left(d, 400); end if;
  execute replace(d, E'  select jsonb_build_object(\n    ''run'', r.id', E'  select public.ms_goal(r) || jsonb_build_object(\n    ''run'', r.id');
  if position('ms_goal(r)' in pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure)) = 0 then raise exception 'ms_view was not patched'; end if;
end $$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback: in ms_view replace "select public.ms_goal(r) || jsonb_build_object(" with "select jsonb_build_object(";
--   drop function if exists public.ms_goal(public.ms_runs); alter table public.ms_episodes drop column if exists goals;
