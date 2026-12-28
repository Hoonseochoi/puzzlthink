#!/bin/sh
# The server of OX:실력과운 tried on a database of its own (ox_test): the live SCHEMA without a single row, the migrations twice, then
# server.trial.sql, which rolls back. "keep" as first argument leaves the database for the next run.
set -e
cd "$(dirname "$0")/../.."
P="docker exec -i supabase-db psql -U postgres"
if [ "$($P -Atc "select 1 from pg_database where datname = 'ox_test'")" != 1 ]; then
  $P -q -c "create database ox_test"
  docker exec supabase-db sh -c "pg_dump -U postgres -s -d postgres --no-publications --no-subscriptions | psql -U postgres -q -d ox_test" >/dev/null 2>&1 || true
fi
# the points migration gives ox_solo_rows more columns, which the first file cannot replace: out of the way first
try() { $P -q -d ox_test -v ON_ERROR_STOP=1 < "$1" >/dev/null 2>&1 || $P -q -d ox_test -v ON_ERROR_STOP=1 < "$1"; }
for k in 1 2; do
  $P -q -d ox_test -c "drop function if exists public.ox_solo_rows()" 2>/dev/null
  try supabase/migrations/20280101004300_ox_quiz.sql; try supabase/migrations/20280101004800_ox_points.sql
done
$P -d ox_test < scripts/ox-quiz/server.trial.sql 2>&1 | grep -v '^$' | sed 's/^NOTICE:  //'
[ "$1" = keep ] || $P -q -c "drop database ox_test"
