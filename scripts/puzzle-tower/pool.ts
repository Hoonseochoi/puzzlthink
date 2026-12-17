// 퍼즐의 탑: builds the tower's board pool (public.tower_pool): seeds with their one answer, for every (game, size) a
// logic floor of src/lib/puzzleTower/floors.ts uses. The browser rebuilds the board from the seed; the server keeps the
// answer and replays each clear against it (tower_finish_pool).
//
// Usage: npx tsx scripts/puzzle-tower/pool.ts [count=200] [batch=1] [only=game:size,…] > tower-pool.sql
//        then apply tower-pool.sql to the database (rows already there are kept: on conflict do nothing).
// A new batch number gives new seeds, to grow the pool later. Keep the output out of the repository (answers).
import { FLOORS, isPoolGame, type PoolGame } from '../../src/lib/puzzleTower/floors';
import { buildTowerBoard, towerAnswer, towerEncode, towerSolved } from '../../src/lib/puzzleTower/boards';
import { rng } from '../../src/lib/slitherlink';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=') as [string, string]));
const count = Number(args.count ?? 200);
const batch = Number(args.batch ?? 1);
const only = args.only ? new Set(args.only.split(',')) : null;

const combos = new Map<string, { game: PoolGame; size: number }>();
for (const f of FLOORS) if (isPoolGame(f.game) && f.size) combos.set(`${f.game}:${f.size}`, { game: f.game, size: f.size });

const out: string[] = ['begin;'];
for (const [key, { game, size }] of combos) {
  if (only && !only.has(key)) continue;
  const pick = rng(20271227 + batch * 7919 + size * 31 + [...game].reduce((s, ch) => s * 33 + ch.charCodeAt(0), 7) % 100000);
  const seeds = new Set<number>();
  while (seeds.size < count) seeds.add(1 + Math.floor(pick() * 2_000_000_000));
  const rows: string[] = [];
  const t0 = Date.now();
  for (const seed of seeds) {
    const b = buildTowerBoard(game, size, seed);
    const answer = towerAnswer(b);
    if (!towerSolved(b, answer)) throw new Error(`${key} seed ${seed}: the answer does not solve its own board`);
    rows.push(`('${game}', ${size}, ${seed}, '${towerEncode(b, answer)}')`);
  }
  console.error(`${key}: ${rows.length} boards in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (let i = 0; i < rows.length; i += 500) {
    out.push(`insert into public.tower_pool (game, size, seed, answer) values\n${rows.slice(i, i + 500).join(',\n')}\non conflict do nothing;`);
  }
}
out.push('commit;');
console.log(out.join('\n'));
