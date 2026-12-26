#!/bin/sh
# Runs the test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/home_tops/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=$(grep -vE '^(begin|commit);$' supabase/migrations/20280101001900_home_board.sql)
{ echo 'begin;'; echo "$M"; cat supabase/migrations/20280101002700_home_tops.sql supabase/migrations/20280101002700_home_tops.sql supabase/tests/home_tops/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR|TOTAL' | sed 's/^NOTICE: *//'
