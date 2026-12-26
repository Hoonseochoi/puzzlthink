-- 회원탈퇴 takes effect the moment the button is pressed (owner, 2026-12-26). /account-deletion calls withdraw_my_account():
-- the account cannot sign in any more and every session of it ends. The data itself is deleted afterwards by hand with
-- delete_account_data(uuid) (20271128000000), as for requests by email; the page promises 7 days.
--   Pending requests: scripts/withdrawal/list.sh
--
-- Why not delete at once, as the old button did: delete_my_account() never worked through the API. PostgREST signs in
-- as `authenticator`, which loads `safeupdate`, and delete_account_data() ends with a DELETE that has no WHERE
-- ("DELETE requires a WHERE clause"), so every press was rolled back. Run by hand in psql it works.
--
-- What blocks sign-in is GoTrue's own ban (auth.users.banned_until): Google sign-in, token refresh and /user all refuse
-- with `user_banned`. A real date, not 'infinity', which GoTrue cannot read. The ban lives on the auth.users row, so
-- delete_account_data() removes it with the account and the same Google account can sign up again as a new member.
--
-- An access token handed out before is good until it expires (at most 1 hour). withdrawn_gate() closes that hour for the
-- data API once it is switched on: scripts/withdrawal/gate-on.sql (off: gate-off.sql). It does nothing until then.
--
-- Undo, if a member changes their mind before the data is deleted (`x` = the user id):
--   update auth.users set banned_until = null where id = 'x';
--   update public.profiles set show_in_hall = true where id = 'x';
--   delete from public.account_withdrawals where user_id = 'x';
--
-- Safe to run again.

-- A row is a request that waits. It goes with the account (cascade), so delete_account_data() needs no change; 'done' is
-- for setting one aside by hand.
create table if not exists public.account_withdrawals (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now(),
  status       text not null default 'pending' check (status in ('pending', 'done'))
);
alter table public.account_withdrawals enable row level security; -- no policies: only the functions below and the operator
revoke all on table public.account_withdrawals from public, anon, authenticated;

-- The signed-in member withdraws. Acts on auth.uid() only. p_confirm must be 'WITHDRAW' (the page has the member type
-- 탈퇴 / DELETE and sends the constant), so a stray call does nothing. Calling it again changes nothing.
create or replace function public.withdraw_my_account(p_confirm text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in';
  end if;
  if p_confirm is distinct from 'WITHDRAW' then
    raise exception 'confirmation required';
  end if;

  -- First, so that a sign-in going on right now waits for this row or finds the ban.
  update auth.users set banned_until = now() + interval '100 years' where id = v_user;
  if not found then
    return true; -- the account is deleted already; only the old token is left
  end if;
  insert into public.account_withdrawals (user_id) values (v_user) on conflict (user_id) do nothing;

  -- Every session, and a sign-in that is half done (GoTrue does not check the ban when it exchanges that code).
  delete from auth.flow_state where user_id = v_user;
  delete from auth.refresh_tokens where user_id = v_user::text;
  delete from auth.sessions where user_id = v_user;

  -- No longer shown as a player: rankings and names (the member's own switch in 기록실), the matchmaking queue, and no
  -- more notifications. Records are left alone.
  update public.profiles set show_in_hall = false where id = v_user;
  delete from public.hwl_queue where uid = v_user;
  delete from public.push_queue where user_id = v_user;
  delete from public.push_devices where user_id = v_user;
  return true;
end;
$$;
revoke all on function public.withdraw_my_account(text) from public, anon;
grant execute on function public.withdraw_my_account(text) to authenticated;

-- PostgREST's pre-request hook: runs before every data API request, so an access token that is still good can neither
-- read nor write once its owner has withdrawn. One primary-key lookup; a visitor without an account matches nothing.
create or replace function public.withdrawn_gate()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.account_withdrawals where user_id = auth.uid()) then
    raise sqlstate 'PT403' using message = 'account_withdrawn';
  end if;
end;
$$;
revoke all on function public.withdrawn_gate() from public;
grant execute on function public.withdrawn_gate() to anon, authenticated, service_role;

-- The old button. It only ever failed; deleting data is the operator's step now.
revoke all on function public.delete_my_account(text) from public, anon, authenticated;

notify pgrst, 'reload schema';
