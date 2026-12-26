-- Switches withdrawn_gate() off again. Do this BEFORE dropping the function.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < scripts/withdrawal/gate-off.sql
-- Set to empty rather than reset: this is the form stack-proof.mjs checks.
alter role authenticator in database postgres set pgrst.db_pre_request = '';
notify pgrst, 'reload config';
