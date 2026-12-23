#!/bin/sh
# Runs the app welcome test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
# The migration goes in twice: applying it again must change nothing.
#   supabase/tests/app_welcome/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=supabase/migrations/20280101001100_app_welcome.sql
{ echo 'begin;'; cat "$M" "$M" supabase/tests/app_welcome/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^NOTICE: *//'
