#!/bin/sh
# Runs the 취업띵크 mock ranking test in ONE transaction on ms_test (never the live postgres database) and rolls it all
# back. The migration goes in twice, to show that it can be run again.
#   sh supabase/tests/job_mock/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=$(ls supabase/migrations/*_job_mock.sql)
body() { grep -vxE '(begin|commit);' "$M"; }
{ echo 'begin;'; body; body; cat supabase/tests/job_mock/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -At -v ON_ERROR_STOP=1 -q 2>&1 | grep -E '^ok|^FAIL|ERROR|DETAIL|CONTEXT|failed'
