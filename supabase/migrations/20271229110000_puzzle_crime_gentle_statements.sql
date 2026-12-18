-- 퍼즐 크라임 EP.3: holding up the wrong card against a statement costs no time any more (owner, 12/19: "not like an exam").
-- Instead of the +10 s brush-off, EP.3 answers with a soft word the browser turns into one line:
--   soft = 'firm' → the line has no card that breaks it (a refusal, a true line): "이 말은 증거로 깰 수 없어요."
--   soft = 'miss' → the line can be broken, but not with this card:                  "이 카드로는 안 맞아요."
-- The 1.5 s pause between tries stays (wrong_at), so cards cannot be machine-gunned. EP.1 and EP.2 are unchanged
-- (their wrong card still costs 10 s and gets the witness's brush-off).
-- Rollback: re-run ms_present from 20271215400000_missing_study_statements.sql (this body without the EP.3 block). Grants carry over.
begin;

create or replace function public.ms_present(p_run uuid, p_line text, p_card text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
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
  -- EP.3: no time lost, a soft word instead of the brush-off
  if r.episode = 'ep3' then
    update public.ms_runs set wrong_at = now() where id = r.id returning * into r;
    return jsonb_build_object('ok', false, 'penalty_ms', r.penalty_ms,
      'soft', case when jsonb_array_length(coalesce(ln -> 'cards', '[]'::jsonb)) = 0 then 'firm' else 'miss' end);
  end if;
  update public.ms_runs set penalty_ms = penalty_ms + 10000, wrong_at = now() where id = r.id returning * into r;
  return jsonb_build_object('ok', false, 'brush', sh ->> 'brush', 'penalty_ms', r.penalty_ms);
end $function$;

notify pgrst, 'reload schema';
commit;
