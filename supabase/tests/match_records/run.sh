#!/bin/sh
# Runs the match records test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/match_records/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
{ echo 'begin;'; cat supabase/migrations/20280101002100_match_records.sql supabase/tests/match_records/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^NOTICE: *//'
