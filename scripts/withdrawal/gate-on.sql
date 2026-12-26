-- Switches on withdrawn_gate() (20280101002500_instant_withdrawal.sql) for the live data API. Run AFTER the migration:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < scripts/withdrawal/gate-on.sql
-- Every data API request calls the hook, so if the function were missing every request would fail: this checks first.
-- `in database postgres` keeps it to the live database; a role setting without it reaches every database on the server.
do $$ begin
  if current_database() <> 'postgres' then raise exception 'live database only'; end if;
  if to_regprocedure('public.withdrawn_gate()') is null
     or not has_function_privilege('anon', 'public.withdrawn_gate()', 'execute')
     or not has_function_privilege('authenticated', 'public.withdrawn_gate()', 'execute') then
    raise exception 'apply 20280101002500_instant_withdrawal.sql first';
  end if;
end $$;
alter role authenticator in database postgres set pgrst.db_pre_request = 'public.withdrawn_gate';
notify pgrst, 'reload config';
