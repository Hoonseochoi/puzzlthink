#!/bin/sh
# 퍼즐의 탑 floor 88 (3개의 문) trial: ms_test only, one transaction that rolls back.
#   sh scripts/puzzle-tower/trial-three-doors.sh
# The migration has its own begin/commit, so it is fed in without them (twice: it must be idempotent), inside the
# trial's single transaction; trial-three-doors.sql ends with rollback.
set -e
cd "$(dirname "$0")/../.."
M=supabase/migrations/20271229160000_puzzle_tower_three_doors.sql
strip() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^set local lock_timeout/d' -e '/^notify pgrst/d' "$1"; }
{ echo '\set QUIET on'; echo 'begin;'; echo "do \$\$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end \$\$;"
  strip "$M"; strip "$M"; cat scripts/puzzle-tower/trial-three-doors.sql; } \
  | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
