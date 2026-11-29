-- 후원자 얼리 액세스 알림: a one-time popup telling each supporter that PUZZLTHINK ORIGINAL early access (퍼즐 크라임,
-- supporters first) is open for them. Supporters granted later see it folded into the thank-you card instead.
alter table public.supporter_covers add column if not exists early_noticed_at timestamptz;

-- True once per supporter (and marks it shown).
create or replace function public.claim_early_access_notice()
 returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare hit boolean;
begin
  update public.supporter_covers set early_noticed_at = now()
   where user_id = auth.uid() and early_noticed_at is null returning true into hit;
  return coalesce(hit, false);
end; $$;
revoke all on function public.claim_early_access_notice() from public, anon;
grant execute on function public.claim_early_access_notice() to authenticated;

notify pgrst, 'reload schema';
