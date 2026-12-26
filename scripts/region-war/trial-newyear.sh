#!/bin/sh
# 지역대전 새해판 (20280101003700_rw_newyear.sql) trial: ms_test only, one transaction that rolls back.
#   sh scripts/region-war/trial-newyear.sh <layout.sql> <boards.sql> <seeds.sql> <fog boards.sql>
# The four files are private (outside this repository) and fed in without their begin/commit. The migration goes in twice.
set -e
cd "$(dirname "$0")/../.."
[ $# -ge 4 ] || { sed -n 2,5p "$0" >&2; exit 2; }
M=supabase/migrations/20280101003700_rw_newyear.sql
strip() { sed -E -e '/^(begin|commit);[[:space:]]*$/d' -e '/^notify pgrst/d' "$1"; }
{ echo '\set QUIET on'; echo 'begin;'; echo "set local client_min_messages = warning; set local lock_timeout = '20s';"
  echo "do \$\$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end \$\$;"
  echo "insert into public.rw_settings (id) values (true) on conflict (id) do nothing;"
  strip "$M"; strip "$M"; for f in "$@"; do strip "$f"; strip "$f"; done
  echo "set local client_min_messages = notice;"; cat scripts/region-war/trial-newyear.sql; } \
  | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -At
