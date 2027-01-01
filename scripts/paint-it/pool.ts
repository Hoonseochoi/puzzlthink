// Paint it: makes boards of one level and writes them as JSON lines (the pool stays private, outside the repository).
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/paint-it/pool.ts <hard|galaxy> <seconds> <seed> <out.jsonl>
// Every board kept passed judge() in src/lib/paint/gen.ts: the fewest pushes proved by an exhaustive search and inside the
// level's range, few wandering players finish it, wrong pushes that lose the board (어려움) or an order that matters (은하).
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { dirsToText, replay } from '../../src/lib/paint/engine';
import { SPECS, attempt, canonical, rng, type Level } from '../../src/lib/paint/gen';
import { trapsOf } from '../../src/lib/paint/gen';

const [lv, secs, seed, out] = process.argv.slice(2);
const level = lv as Level, specs = SPECS[level];
if (!specs || !Number(secs) || !out) throw new Error('usage: pool.ts <level> <seconds> <seed> <out.jsonl>');
const seen = new Set<string>();
if (existsSync(out)) for (const l of readFileSync(out, 'utf8').split('\n').filter(Boolean)) seen.add(JSON.parse(l).key);
const r = rng(Number(seed)), end = Date.now() + Number(secs) * 1000;
let tries = 0;
while (Date.now() < end) {
  const made = attempt(r, specs[Math.floor(r() * specs.length)]);
  tries++;
  if (!made) continue;
  const { board: b, sol, luck } = made, key = canonical(b);
  if (seen.has(key)) continue;
  const e = replay(b, sol.moves);
  if (!e.solved || e.bad >= 0 || e.pushes !== sol.min) throw new Error('the answer does not finish its board');
  seen.add(key);
  appendFileSync(out, JSON.stringify({ key, level, w: b.w, h: b.h, cells: b.cells, start: b.start, target: sol.min, traps: made.traps || trapsOf(b, sol), luck, answer: dirsToText(sol.moves) }) + '\n');
}
console.log(level, 'kept', seen.size, 'after', tries, 'tries');
