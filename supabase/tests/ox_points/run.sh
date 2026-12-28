#!/bin/sh
# OX:실력과운, points of all days and the solo bonus, tried on a database of its own (ox_points_test): the live SCHEMA without a
# single row, the migration twice, then test.sql, which rolls back. The database is dropped at the end. Nothing is written to
# the live database, and no other test database is touched.
#   supabase/tests/ox_points/run.sh
set -eu
DB=ox_points_test
cd "$(dirname "$0")/../../.."
P="docker exec -i supabase-db psql -U postgres -X -q"
[ "$($P -At -c "select 1 from pg_database where datname = '$DB'")" != 1 ] || { echo "$DB is there already: another run, or one that broke off (drop it by hand)" >&2; exit 1; }
$P -c "create database $DB"
trap '$P -c "drop database if exists $DB"' EXIT
docker exec supabase-db sh -c "pg_dump -U postgres -s -d postgres --no-publications --no-subscriptions | psql -U postgres -q -d $DB" >/dev/null 2>&1 || true
for k in 1 2; do $P -d $DB -v ON_ERROR_STOP=1 < supabase/migrations/20280101004800_ox_points.sql; done
$P -d $DB -v ON_ERROR_STOP=1 < supabase/tests/ox_points/test.sql 2>&1 | grep -E 'PASS|FAIL|ERROR|LINE|CONTEXT' | sed 's/^NOTICE: *//'
