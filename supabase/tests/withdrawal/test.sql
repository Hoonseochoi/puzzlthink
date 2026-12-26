-- 바로 탈퇴 (20280101002500_instant_withdrawal.sql). Run on ms_test ONLY through run.sh (begin; migration; this file; rollback).
-- What GoTrue does with the ban is not visible in SQL: scripts/withdrawal/stack-proof.mjs runs the real servers.
\set QUIET on
\pset tuples_only on
\set a '''00000000-0000-0000-0000-0000000ed0a1'''
\set b '''00000000-0000-0000-0000-0000000ed0a2'''

insert into auth.users (id, email) values (:a, 'wd-a@example.com'), (:b, 'wd-b@example.com');
insert into public.profiles (id, nickname, show_in_hall) values (:a, 'wd-test-a', true), (:b, 'wd-test-b', true)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('00000000-0000-0000-0001-0000000ed0a1', :a, now(), now()), ('00000000-0000-0000-0002-0000000ed0a1', :a, now(), now()),
  ('00000000-0000-0000-0001-0000000ed0a2', :b, now(), now());
insert into auth.refresh_tokens (instance_id, token, user_id, session_id) values
  ('00000000-0000-0000-0000-000000000000', 'wd-a-1', :a, '00000000-0000-0000-0001-0000000ed0a1'),
  ('00000000-0000-0000-0000-000000000000', 'wd-a-old', :a, null), -- from before sessions existed: no cascade
  ('00000000-0000-0000-0000-000000000000', 'wd-b-1', :b, '00000000-0000-0000-0001-0000000ed0a2');
insert into auth.flow_state (id, user_id, auth_code, code_challenge_method, code_challenge, provider_type, authentication_method) values
  ('00000000-0000-0000-0003-0000000ed0a1', :a, 'wd-code-a', 's256', 'x', 'google', 'oauth'),
  ('00000000-0000-0000-0003-0000000ed0a2', :b, 'wd-code-b', 's256', 'x', 'google', 'oauth');
set local session_replication_role = replica; -- plain rows: no result triggers
insert into public.game_results (id, user_id, game, mode, result, detail) values
  (gen_random_uuid(), :a, 'janggi', 'ai', 'win', '{}'), (gen_random_uuid(), :b, 'janggi', 'ai', 'win', '{}');
insert into public.push_devices (user_id, endpoint, p256dh, auth, locale, platform) values
  (:a, 'https://fcm.googleapis.com/wd-a', 'x', 'x', 'ko', 'android'), (:b, 'https://fcm.googleapis.com/wd-b', 'x', 'x', 'ko', 'android');
set local session_replication_role = origin;

create temp table checks (n serial, name text, ok boolean);
grant all on checks, checks_n_seq to anon, authenticated;
grant usage on schema public, auth to anon, authenticated;

-- Who may call what.
insert into checks (name, ok) values
 ('anon may not call withdraw_my_account', not has_function_privilege('anon', 'public.withdraw_my_account(text)', 'execute')),
 ('authenticated may call withdraw_my_account', has_function_privilege('authenticated', 'public.withdraw_my_account(text)', 'execute')),
 ('nobody on the API may call delete_account_data', not has_function_privilege('anon', 'public.delete_account_data(uuid)', 'execute') and not has_function_privilege('authenticated', 'public.delete_account_data(uuid)', 'execute')),
 ('the old delete_my_account is closed', not has_function_privilege('authenticated', 'public.delete_my_account(text)', 'execute')),
 ('there is one withdraw_my_account and it takes no user id', (select count(*) = 1 and bool_and(pg_get_function_identity_arguments(oid) = 'p_confirm text') from pg_proc where proname = 'withdraw_my_account')),
 ('search_path is pinned on both functions', (select count(*) = 2 from pg_proc where proname in ('withdraw_my_account', 'withdrawn_gate') and proconfig @> array['search_path=""'])),
 ('RLS is on and there are no policies', (select relrowsecurity from pg_class where oid = 'public.account_withdrawals'::regclass) and not exists (select 1 from pg_policies where tablename = 'account_withdrawals')),
 ('the API roles hold no right on the table', not has_table_privilege('anon', 'public.account_withdrawals', 'select, insert, update, delete') and not has_table_privilege('authenticated', 'public.account_withdrawals', 'select, insert, update, delete'));

set local role anon;
do $$ begin
  begin perform public.withdraw_my_account('WITHDRAW'); insert into checks (name, ok) values ('anon call refused', false);
  exception when insufficient_privilege then insert into checks (name, ok) values ('anon call refused', true); end;
end $$;
reset role;
set local role authenticated;
do $$ begin
  perform set_config('request.jwt.claims', '{}', true), set_config('request.jwt.claim.sub', '', true);
  begin perform public.withdraw_my_account('WITHDRAW'); insert into checks (name, ok) values ('a call without a user is refused', false);
  exception when raise_exception then insert into checks (name, ok) values ('a call without a user is refused', sqlerrm = 'not signed in'); end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000ed0a1', true);
  begin perform public.withdraw_my_account('DELETE'); insert into checks (name, ok) values ('a call without WITHDRAW is refused', false);
  exception when raise_exception then insert into checks (name, ok) values ('a call without WITHDRAW is refused', sqlerrm = 'confirmation required'); end;
  begin perform public.withdrawn_gate(); insert into checks (name, ok) values ('the gate lets A through before', true);
  exception when others then insert into checks (name, ok) values ('the gate lets A through before', false); end;
end $$;
reset role;
insert into checks (name, ok) values ('nothing happened so far', not exists (select 1 from public.account_withdrawals) and not exists (select 1 from auth.users where banned_until is not null and id in (:a, :b)));

-- A withdraws, twice.
set local role authenticated;
insert into checks (name, ok) select 'withdraw_my_account returns true', public.withdraw_my_account('WITHDRAW');
reset role;
create temp table first_call as select requested_at from public.account_withdrawals where user_id = :a;
update public.account_withdrawals set requested_at = requested_at - interval '2 hours' where user_id = :a; -- as if pressed again later
set local role authenticated;
insert into checks (name, ok) select 'a second call returns true', public.withdraw_my_account('WITHDRAW');
do $$ begin
  begin perform public.withdrawn_gate(); insert into checks (name, ok) values ('the gate stops A''s old token', false);
  exception when sqlstate 'PT403' then insert into checks (name, ok) values ('the gate stops A''s old token', sqlerrm = 'account_withdrawn'); end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000ed0a2', true);
  begin perform public.withdrawn_gate(); insert into checks (name, ok) values ('the gate lets B through', true);
  exception when others then insert into checks (name, ok) values ('the gate lets B through', false); end;
end $$;
reset role;
set local role anon;
do $$ begin
  perform set_config('request.jwt.claim.sub', '', true);
  begin perform public.withdrawn_gate(); insert into checks (name, ok) values ('the gate lets visitors through', true);
  exception when others then insert into checks (name, ok) values ('the gate lets visitors through', false); end;
end $$;
reset role;

insert into checks (name, ok) values
 ('one pending row for A, with the first time kept', (select count(*) = 1 and bool_and(w.status = 'pending' and w.requested_at = f.requested_at - interval '2 hours') from public.account_withdrawals w, first_call f where w.user_id = :a)),
 ('A is banned, with a date GoTrue can read', (select banned_until > now() + interval '99 years' and isfinite(banned_until) from auth.users where id = :a)),
 ('A has no session', not exists (select 1 from auth.sessions where user_id = :a)),
 ('A has no refresh token, the old kind included', not exists (select 1 from auth.refresh_tokens where user_id = :a)),
 ('A has no half-done sign-in', not exists (select 1 from auth.flow_state where user_id = :a)),
 ('A is out of the rankings', not (select show_in_hall from public.profiles where id = :a)),
 ('A gets no notifications', not exists (select 1 from public.push_devices where user_id = :a)),
 ('A''s records are untouched', (select count(*) = 1 from public.game_results where user_id = :a) and (select nickname = 'wd-test-a' from public.profiles where id = :a)),
 ('B: no request, no ban', not exists (select 1 from public.account_withdrawals where user_id = :b) and (select banned_until is null from auth.users where id = :b)),
 ('B: session, refresh token and sign-in kept', exists (select 1 from auth.sessions where user_id = :b) and exists (select 1 from auth.refresh_tokens where user_id = :b) and exists (select 1 from auth.flow_state where user_id = :b)),
 ('B: ranking, device and record kept', (select show_in_hall from public.profiles where id = :b) and exists (select 1 from public.push_devices where user_id = :b) and exists (select 1 from public.game_results where user_id = :b));

-- The operator deletes the data; then the same person signs up again.
select public.delete_account_data(:a);
insert into checks (name, ok) values
 ('delete_account_data removes account, request and records', not exists (select 1 from auth.users where id = :a) and not exists (select 1 from public.account_withdrawals where user_id = :a) and not exists (select 1 from public.profiles where id = :a) and not exists (select 1 from public.game_results where user_id = :a));
select set_config('request.jwt.claim.sub', :a, true) \g /dev/null
set local role authenticated;
insert into checks (name, ok) select 'an old token of a deleted account: harmless', public.withdraw_my_account('WITHDRAW');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ed0a3', 'wd-a@example.com');
insert into checks (name, ok) values
 ('the same email signs up again, not banned and not listed', (select banned_until is null from auth.users where email = 'wd-a@example.com') and not exists (select 1 from public.account_withdrawals)),
 ('B still there after the deletion', exists (select 1 from public.profiles where id = :b and nickname = 'wd-test-b'));

select case when ok then 'PASS ' else 'FAIL ' end || name from checks order by n;
select 'TOTAL ' || count(*) filter (where ok) || '/' || count(*) from checks;
