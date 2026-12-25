#!/bin/sh
# EP.3's profile icons (20280101002300): one transaction on ms_test, all rolled back, never the live postgres database.
# The same EP.1 and EP.2 runs are played before and after the migration (before.sql, test.sql) and must earn the same.
#   supabase/tests/crime_ep3_icons/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")"
M=../../migrations/20280101002300_puzzle_crime_ep3_icons.sql
OUT=$({ echo 'begin;'; cat before.sql "$M" "$M" test.sql undo.sql undo.sql after.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR|DONE' | sed 's/^NOTICE: *//')
printf '%s\n' "$OUT"
case "$OUT" in *FAIL*|*ERROR*) exit 1;; *DONE*) ;; *) echo 'did not reach the end' >&2; exit 1;; esac
