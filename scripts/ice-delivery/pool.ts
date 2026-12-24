// 산타의 빙판 배달: makes boards of one level and writes them as JSON lines (the pool stays private, outside the repo).
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/ice-delivery/pool.ts <level> <count> <seed> <out.jsonl> [spec index]
// Every board kept passed judge() in gen.ts: solved by the solver within its level's target range, a single (or at
// most two, 우주산타) shortest answer, thin ice that matters, nothing on the ice that the answer could do without.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { canonical, judge, randomBoard, rng, SPECS, type Level } from './gen';
import { dirsToText } from '../../src/lib/ice/engine';

const [lv, countS, seedS, out, specS] = process.argv.slice(2);
const level = lv as Level, count = Number(countS), seed = Number(seedS);
const specs = SPECS[level];
if (!specs || !count || !out) throw new Error('usage: pool.ts <level> <count> <seed> <out.jsonl> [spec]');
const seen = new Set<string>();
if (existsSync(out)) for (const line of readFileSync(out, 'utf8').split('\n').filter(Boolean)) seen.add(JSON.parse(line).key);
const r = rng(seed);
let made = seen.size, tries = 0;
const t0 = Date.now();
while (made < count) {
  const s = specs[specS !== undefined ? Number(specS) : Math.floor(r() * specs.length)];
  const b = randomBoard(r, s);
  tries++;
  const v = judge(b, s);
  if (!v.ok) continue;
  const key = canonical(b);
  if (seen.has(key)) continue;
  seen.add(key);
  made++;
  const houses = [...b.cells].filter((c) => c === 'H').length, thins = [...b.cells].filter((c) => c === 'X').length;
  appendFileSync(out, JSON.stringify({ key, level, w: b.w, h: b.h, cells: b.cells, start: b.start, target: v.sol.min, ways: v.sol.ways, houses, thins, plain: v.plain, answer: dirsToText(v.sol.moves) }) + '\n');
  if (made % 50 === 0) console.error(`${level} ${made}/${count} (${tries} tries, ${Math.round((Date.now() - t0) / 1000)}s)`);
}
