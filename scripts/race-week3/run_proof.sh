#!/bin/sh
# Runs proof_hell_week2.sql against the live DB inside one transaction that ends in ROLLBACK (nothing is kept).
# Usage: scripts/race-week3/run_proof.sh > output.txt
set -eu
cd "$(dirname "$0")/../.."
m=supabase/migrations/20271218000000_hell_week2_no_russian_janggi.sql
python3 - "$m" scripts/race-week3/proof_hell_week2.sql <<'PY' | docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1
import re, sys
m = open(sys.argv[1]).read(); s = open(sys.argv[2]).read()
assert not re.search(r'(?im)^\s*(commit|rollback|begin)\s*;\s*$', m), 'the migration must not end the transaction'
lines = s.split('\n')
assert lines.count('--@@MIGRATION@@') == 1
first = next(i for i, l in enumerate(lines) if l.strip().lower().startswith('begin'))
at = lines.index('--@@MIGRATION@@')
assert first < at and lines[-3:].count('rollback;') + lines[-4:].count('rollback;') >= 1 or 'rollback;' in lines[at:]
print('\n'.join(lines[:at] + [m, m] + lines[at + 1:]))
PY
