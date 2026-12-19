// 퍼즐의 탑: prints the server's copy of the floor table (public.tower_floors) from src/lib/puzzleTower/floors.ts.
// The server judges every clear against its own copy, so after retuning floors.ts run
//   npx tsx scripts/puzzle-tower/floors-sql.ts > floors.sql
// and apply floors.sql (an upsert of all 100 rows; idempotent). `--md` prints the table as markdown for the design doc.
import { FLOORS, bandOf } from '../../src/lib/puzzleTower/floors';

const q = (s: string | undefined | null) => (s == null ? 'null' : `'${s.replace(/'/g, "''")}'`);

if (process.argv.includes('--md')) {
  const rows = FLOORS.map((f) => {
    const ch = f.challenge ? (f.challenge.kind === 'margin' ? `margin ≥ ${f.challenge.points}` : f.challenge.kind === 'score' ? `score ≥ ${f.challenge.points}` : f.challenge.kind === 'passes' ? `${f.challenge.count} rooms in a row` : f.challenge.kind) : '';
    const t = `${Math.floor(f.limitSec / 60)}:${String(f.limitSec % 60).padStart(2, '0')}`;
    return `| ${f.floor}${f.boss ? ' ★' : ''} | ${bandOf(f.floor)} | ${f.game} | ${f.size ? `${f.size}×${f.size}` : f.level ?? ''} | ${t} | ${ch} |`;
  });
  console.log(['| floor | band | game | size / level | limit | challenge |', '|---|---|---|---|---|---|', ...rows].join('\n'));
} else {
  const values = FLOORS.map((f) => `  (${f.floor}, ${q(f.game)}, ${f.size ?? 'null'}, ${q(f.level)}, ${f.limitSec * 1000}, ${f.challenge ? q(JSON.stringify(f.challenge)) + '::jsonb' : 'null'})`);
  console.log(`insert into public.tower_floors (floor, game, size, level, limit_ms, challenge) values
${values.join(',\n')}
on conflict (floor) do update set game = excluded.game, size = excluded.size, level = excluded.level, limit_ms = excluded.limit_ms,
  challenge = excluded.challenge, updated_at = now()
where (tower_floors.game, tower_floors.size, tower_floors.level, tower_floors.limit_ms, tower_floors.challenge)
  is distinct from (excluded.game, excluded.size, excluded.level, excluded.limit_ms, excluded.challenge);`);
}
