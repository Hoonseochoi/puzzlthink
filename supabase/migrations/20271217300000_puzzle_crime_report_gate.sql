-- 퍼즐 크라임: tell the browser whether the 신고 is open yet. ms_report2 already refuses a report until the episode's
-- judge.after is met (private seed); the run view now says so too, so the 신고 button can wait instead of being
-- pressable from the front door.
--   ms_report_gate(r)   { report_open: bool } for an episode judged by ms_report2 (ms_episodes.judge), '{}' otherwise
--                       (EP.1: nothing changes).
--   ms_view             + ms_report_gate(r) merged in, next to ms_goal(r) (patched from its LIVE definition, once).
-- Order: after 20271217100000_puzzle_crime_goal_line.sql. Idempotent. Rollback at the end.
begin;

create or replace function public.ms_report_gate(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select jsonb_build_object('report_open', r.finished_at is null and public.ms_met(r, coalesce(e.judge -> 'after', '[]'::jsonb)))
                     from public.ms_episodes e where e.id = r.episode and e.judge is not null), '{}'::jsonb);
$$;
revoke all on function public.ms_report_gate(public.ms_runs) from public, anon, authenticated;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure);
  if position('ms_report_gate(r)' in d) > 0 then return; end if;
  if position('select public.ms_goal(r) || jsonb_build_object(' in d) = 0 then raise exception 'unexpected ms_view: %', left(d, 400); end if;
  execute replace(d, 'select public.ms_goal(r) || jsonb_build_object(', 'select public.ms_goal(r) || public.ms_report_gate(r) || jsonb_build_object(');
  if position('ms_report_gate(r)' in pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure)) = 0 then raise exception 'ms_view was not patched'; end if;
end $$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback: in ms_view replace "public.ms_goal(r) || public.ms_report_gate(r) ||" with "public.ms_goal(r) ||";
--   drop function if exists public.ms_report_gate(public.ms_runs);
