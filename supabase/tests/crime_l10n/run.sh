#!/bin/sh
# 퍼즐 크라임 in another language: the overlay's test, in ONE transaction on ms_test (never the live postgres database),
# all rolled back. It brings its own little episode ('zz'); the real episodes' content is private and not read here.
#   supabase/tests/crime_l10n/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=$(cat supabase/migrations/20280101002000_puzzle_crime_l10n.sql)
{ echo 'begin;'; printf '%s\n' "$M"; printf '%s\n' "$M"; cat supabase/tests/crime_l10n/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR' | sed 's/^NOTICE: *//'
