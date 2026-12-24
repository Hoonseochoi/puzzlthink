#!/bin/sh
# Runs the push test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/push/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
# The migration may be there already: it is taken out and put in again, inside the same transaction.
CLEAN="set client_min_messages = warning; do \$\$ declare r record; begin
  for r in select c.oid::regclass as t from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'push\_%' loop execute format('drop table %s cascade', r.t); end loop;
  for r in select p.oid::regprocedure as f from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'push\_%' loop execute format('drop function if exists %s cascade', r.f); end loop;
  delete from vault.secrets where name = 'push_token'; end \$\$; reset client_min_messages;"
{ echo 'begin;'; echo "$CLEAN"; cat supabase/migrations/20280101001500_push.sql supabase/tests/push/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^ *//'
