#!/bin/sh
# Runs the push test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/push/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
{ echo 'begin;'; cat supabase/migrations/20280101001500_push.sql supabase/tests/push/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^ *//'
