#!/bin/sh
# 퍼즐띵크 지역대전 (20271230100000_pt_region_war.sql) trial: ms_test only, one transaction that rolls back.
#   sh scripts/region-war/trial-pt.sh <fog pool .sql>
# The fog pool file (8×8 and 9×9 'region' boards, from `node scripts/fog-slither/pool.ts <file> pt`) lives outside this
# repository; it is fed in without its begin/commit. The migration goes in twice (it must be idempotent), inside the
# trial's single transaction; trial-pt.sql ends with rollback and prints 'pt region trial ok'.
set -e
cd "$(dirname "$0")/../.."
POOL="$1"
[ -f "$POOL" ] || { echo "usage: sh scripts/region-war/trial-pt.sh <fog pool .sql outside the repo>" >&2; exit 2; }
M=supabase/migrations/20271230100000_pt_region_war.sql
strip() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^set local lock_timeout/d' "$1"; }
{ echo '\set QUIET on'; echo 'begin;'; echo "do \$\$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end \$\$;"
  echo "insert into public.rw_settings (id) values (true) on conflict (id) do nothing; -- as on live, before the migration"
  strip "$M"; strip "$M"; strip "$POOL"; cat scripts/region-war/trial-pt.sql; } \
  | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
