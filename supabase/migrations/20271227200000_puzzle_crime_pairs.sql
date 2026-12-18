-- 퍼즐 크라임 (EP.3 draft): put two evidence cards together. (EP.1 · EP.2 keep their own ms_combine for sealed cards.)
--
-- ms_pair(run, a, b): two cards the run holds. When a row of the episode lists "a+b" (or "b+a") among its answers
-- and what it needs is solved, it opens like a lock (solved, its reveal returned). Otherwise the answer is only
-- { ok: false, miss: true }: no wrong count, no clock, and nothing about which pair would have worked.
-- Pair rows are kind 'report', so ms_try and ms_bypass never open them; their hints are bought with ms_hint as usual.
-- EP.1 · EP.2 have no pair rows, so nothing changes for them.
--
-- Rollback: drop function public.ms_pair(uuid, text, text);
begin;

create or replace function public.ms_pair(p_run uuid, p_a text, p_b text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; a text := lower(trim(coalesce(p_a, ''))); b text := lower(trim(coalesce(p_b, '')));
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  if a = '' or b = '' or a = b then return jsonb_build_object('ok', false, 'miss', true); end if;
  -- only cards the run holds can be put together
  if not public.ms_held(r, a) or not public.ms_held(r, b) then return jsonb_build_object('ok', false, 'miss', true); end if;
  select * into l from public.ms_locks
   where episode = r.episode and kind = 'report' and (a || '+' || b) = any (answers)
   order by (id = any (r.solved)) limit 1;
  if not found then return jsonb_build_object('ok', false, 'miss', true); end if;
  if l.id = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'lock', l.id, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not public.ms_met(r, to_jsonb(l.requires)) then return jsonb_build_object('ok', false, 'miss', true); end if;
  update public.ms_runs set solved = array_append(solved, l.id) where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'lock', l.id, 'reveal', public.ms_reveal_for(r, l), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
end $$;
revoke all on function public.ms_pair(uuid, text, text) from public;
grant execute on function public.ms_pair(uuid, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
