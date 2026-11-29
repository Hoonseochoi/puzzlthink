-- 퍼즐 크라임: the 사건 노트's 타임라인 tab covers the conclusions of deduction cards, so the player works them out from
-- the evidence in time order. Uncovering one costs a hint: one 돋보기, or 1 피스 when the run has none (the same
-- price and payment rules as a first-tier hint in ms_hint). An uncovered conclusion stays uncovered for the run.
--
-- ms_peek(run, clue, pay) → { ok, error?, peeks, tokens, pieces? }
--   clue null     only reads which conclusions this run has uncovered (free; used when the game loads)
--   clue a card   a deduction card this run has made; charged once, asking again is free
--   error         run | done | card | tokens | signin | funds
-- Apply after 20271213000000_missing_study.sql and 20271202000000_item_spends.sql (spend_currency). Idempotent.

alter table public.ms_runs add column if not exists peeks text[] not null default '{}';

create or replace function public.ms_peek(p_run uuid, p_clue text default null, p_pay text default 'token')
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); left_n integer := null;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if p_clue is null or p_clue = any (r.peeks) then
    return jsonb_build_object('ok', true, 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens);
  end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done', 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens); end if;
  if not (p_clue = any (r.deductions)) then return jsonb_build_object('ok', false, 'error', 'card', 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens); end if;
  if r.tokens >= 1 then
    update public.ms_runs set tokens = tokens - 1, peeks = array_append(peeks, p_clue) where id = r.id returning * into r;
  else
    if coalesce(p_pay, 'token') <> 'piece' then return jsonb_build_object('ok', false, 'error', 'tokens', 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens); end if;
    if r.user_id is null or auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin', 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens); end if;
    left_n := public.spend_currency(r.user_id, 'piece', 1, 'missing_study', 'peek:' || p_clue, r.id);
    if left_n < 0 then return jsonb_build_object('ok', false, 'error', 'funds', 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens); end if;
    update public.ms_runs set bought = bought + 1, peeks = array_append(peeks, p_clue) where id = r.id returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'peeks', to_jsonb(r.peeks), 'tokens', r.tokens, 'pieces', left_n);
end $$;

revoke all on function public.ms_peek(uuid, text, text) from public;
grant execute on function public.ms_peek(uuid, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_peek(uuid, text, text);
--   alter table public.ms_runs drop column if exists peeks;
