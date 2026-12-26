#!/bin/sh
# Runs the test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/column_feats/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=supabase/migrations/20280101003500_column_feats.sql
{ echo 'begin;'; cat supabase/migrations/20271231100000_column_subjects.sql supabase/migrations/20271231120000_column_subject_icons.sql \
    supabase/migrations/20280101002500_instant_withdrawal.sql supabase/tests/column_feats/setup.sql "$M" "$M" supabase/tests/column_feats/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR|TOTAL' | sed 's/^NOTICE: *//'
