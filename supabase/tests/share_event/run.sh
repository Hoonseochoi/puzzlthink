#!/bin/sh
# Runs the share event test in ONE transaction on ms_test (never the live postgres database) and rolls it all back.
#   supabase/tests/share_event/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
{ echo 'begin;'; cat supabase/migrations/20280101000500_share_event.sql supabase/migrations/20280101000600_share_event_tiers.sql; cat supabase/tests/share_event/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^NOTICE: *//'
