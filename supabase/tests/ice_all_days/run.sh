#!/bin/sh
# Runs the test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/ice_all_days/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
{ echo 'begin;'; cat supabase/migrations/20280101002600_ice_all_days.sql supabase/tests/ice_all_days/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR|TOTAL' | sed 's/^NOTICE: *//'
