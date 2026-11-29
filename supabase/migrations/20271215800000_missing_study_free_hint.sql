-- 퍼즐 크라임: a lock can give its first hint tiers for free (ms_locks.free_tiers). EP.1's door gives tier ① free:
-- players who never found the way in (the envelope) get pointed at it without paying; ② and ③ keep their price.
-- ms_hint is the 20271213000000 one with the cost of a tier ≤ free_tiers set to 0 (still recorded as bought).
-- Order: after 20271213000000_missing_study.sql. Idempotent.
alter table public.ms_locks add column if not exists free_tiers integer not null default 0 check (free_tiers between 0 and 3);
update public.ms_locks set free_tiers = 1 where episode = 'ep1' and id = 'door';

create or replace function public.ms_hint(p_run uuid, p_target text, p_tier integer, p_pay text default 'token')
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); l public.ms_locks;
  have integer; cost integer; short integer; left_n integer := null;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_target;
  if not found or p_tier is null or p_tier < 1 or p_tier > 3 then return jsonb_build_object('ok', false, 'error', 'target'); end if;
  have := coalesce((r.hints ->> p_target)::int, 0);
  if p_tier <= have then
    return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, have) i), 'tokens', r.tokens);
  end if;
  if p_tier <> have + 1 then return jsonb_build_object('ok', false, 'error', 'order'); end if;
  cost := case when p_tier <= coalesce(l.free_tiers, 0) then 0 else p_tier end;
  if r.tokens >= cost then
    update public.ms_runs set tokens = tokens - cost, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  else
    if coalesce(p_pay, 'token') <> 'piece' then return jsonb_build_object('ok', false, 'error', 'tokens', 'tokens', r.tokens); end if;
    if r.user_id is null or auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin', 'tokens', r.tokens); end if;
    short := cost - r.tokens;
    left_n := public.spend_currency(r.user_id, 'piece', short, 'missing_study', 'hint:' || p_target || ':' || p_tier, r.id);
    if left_n < 0 then return jsonb_build_object('ok', false, 'error', 'funds', 'tokens', r.tokens); end if;
    update public.ms_runs set tokens = 0, bought = bought + short, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, p_tier) i), 'tokens', r.tokens, 'pieces', left_n);
end $$;
revoke all on function public.ms_hint(uuid, text, integer, text) from public;
grant execute on function public.ms_hint(uuid, text, integer, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback: re-run the ms_hint of 20271213000000_missing_study.sql; alter table public.ms_locks drop column if exists free_tiers;
