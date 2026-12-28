#!/bin/sh
# 퍼즐하프 points: ONE transaction on ms_test, rolled back. ms_test has no half_* tables, so their definitions (no rows) are
# read from the live database first; nothing is written there.
#   supabase/tests/half_points/run.sh
set -eu
DB="${DB:-ms_test}"
[ "$DB" != "postgres" ] || { echo "refusing to test on the live database" >&2; exit 1; }
cd "$(dirname "$0")/../../.."
M=$(grep -hvE '^(begin|commit);$' supabase/migrations/20280101004600_half_points.sql)
{ echo 'begin; set local check_function_bodies = off;'
  docker exec supabase-db pg_dump -U postgres -d postgres -s --no-owner -t 'public.half_*' | grep -vE '^(SET|SELECT pg_catalog|\\)'
  docker exec supabase-db psql -U postgres -d postgres -X -At -c "select pg_get_functiondef(p.oid) || ';' from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'half\_%' and p.proname not in ('half_points', 'half_points_rows', 'half_day_board', 'half_reaward')"
  echo "$M"; echo "$M"; cat supabase/tests/half_points/test.sql; echo 'rollback;'; } \
  | docker exec -i supabase-db psql -U postgres -d "$DB" -X -v ON_ERROR_STOP=1 -q 2>&1 | grep -E 'PASS|FAIL|ERROR|LINE|CONTEXT' | sed 's/^NOTICE: *//'
