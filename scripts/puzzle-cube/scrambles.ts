// Makes the challenge's numbered cubes, or the cubes of the days (오늘의 큐브). They are secret until dealt: write them
// OUTSIDE this repository.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-cube/scrambles.ts <out.sql> [count=100]
//   … scrambles.ts <out.sql> <count> --daily <first day YYYY-MM-DD> [--avoid <file>…]
// --daily writes cube_daily rows, one a day from the first day on, each with the one way of holding everybody gets that
// day (random). --avoid: files whose cubes must not come again (any 54-letter sticker string in them, in any of the 24
// ways of holding), e.g. the numbered cubes.
// Prints only totals. Every cube is scrambled by the same number of turns and must be:
//   · far from solved: proven to need more than 10 turns (no meeting point between everything within 5 turns of solved and
//     everything within 5 turns of it), with at most two pieces already home;
//   · as much work as the others for the beginner method, whichever way it is dealt (the server holds it one of 24 ways):
//     the guide's own solution, averaged over them, within a narrow band, and no way of holding far outside it.
// The seed comes from the system and is not kept. Limits of the fairness checks (cube_config) are private too and are
// written by hand into the same folder.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { applied, cubieKind, faceletText, fromFacelets, randomMoves, solvedCube, turn, type Cube, type Move } from '../../src/lib/cube/engine';
import { guideSolve } from '../../src/lib/cube/guide';
import { heldAs } from './held';

const args = process.argv.slice(2), flag = (k: string) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const daily = flag('--daily'), avoidFiles: string[] = [];
for (let f = flag('--avoid'); f; f = flag('--avoid')) avoidFiles.push(f);
const [out, n = '100'] = args;
if (!out) throw new Error('where to? (a file outside the repository)');
if (daily && !/^\d{4}-\d{2}-\d{2}$/.test(daily)) throw new Error('--daily YYYY-MM-DD');
// the same cube held any of the 24 ways is the same cube
const canon = (c: Cube) => Array.from({ length: 24 }, (_, g) => faceletText(heldAs(c, g))).sort()[0];
const avoid = new Set<string>();
for (const f of avoidFiles) for (const m of readFileSync(f, 'utf8').matchAll(/'([URFDLB]{54})'/g)) { const c = fromFacelets(m[1]); if (c) avoid.add(canon(c)); }
if (avoidFiles.length) console.log(`${avoid.size} cubes to avoid`);
const TURNS = 25, BAND = 6, SPREAD = 34;
const rnd = () => randomInt(2 ** 40) / 2 ** 40;

const MIX = Array.from({ length: 26 * 24 }, () => [randomInt(2 ** 32 - 1), randomInt(2 ** 21)]);
const key = (c: Cube) => { let a = 0, b = 0; for (let i = 0; i < 26; i++) if (cubieKind(i) !== 1) { const m = MIX[i * 24 + c[i]]; a = (a ^ m[0]) >>> 0; b ^= m[1]; } return b * 4294967296 + a; };
function within(from: Cube, depth: number, hit: (k: number) => boolean): boolean {
  let level: { c: Cube; f: number }[] = [{ c: from, f: -1 }];
  if (hit(key(from))) return true;
  const seen = new Set([key(from)]);
  for (let d = 0; d < depth; d++) {
    const next: typeof level = [];
    for (const x of level) for (let m: Move = 0; m < 18; m++) {
      const f = (m / 3) | 0; if (f === x.f) continue;
      const c = turn(x.c.slice(), m), k = key(c);
      if (seen.has(k)) continue; seen.add(k);
      if (hit(k)) return true;
      if (d < depth - 1) next.push({ c, f });
    }
    level = next;
  }
  return false;
}
const near = new Set<number>(); within(solvedCube(), 5, (k) => { near.add(k); return false; });
console.log(`${near.size} cubes within 5 turns of solved`);

// the usual amount of work, measured first
const work = (c: Cube) => Array.from({ length: 24 }, (_, g) => guideSolve(heldAs(c, g)).moves.length);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const centre = mean(Array.from({ length: 300 }, () => mean(work(applied(solvedCube(), randomMoves(TURNS, rnd))))));
const kept: { state: string; mean: number; min: number; max: number }[] = [];
let tried = 0;
while (kept.length < Number(n)) {
  tried++;
  const c = applied(solvedCube(), randomMoves(TURNS, rnd));
  if (c.reduce((k, r, i) => k + (cubieKind(i) !== 1 && r === 0 ? 1 : 0), 0) > 2) continue;
  const w = work(c), m = mean(w);
  if (Math.abs(m - centre) > BAND || Math.max(...w) > centre + SPREAD || Math.min(...w) < centre - SPREAD) continue;
  if (within(c, 5, (k) => near.has(k))) continue;
  const state = faceletText(c), key = canon(c);
  if (avoid.has(key)) continue;
  avoid.add(key);
  kept.push({ state, mean: m, min: Math.min(...w), max: Math.max(...w) });
}
const dayOf = (i: number) => { const d = new Date(`${daily}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); };
writeFileSync(out, daily
  ? `-- 퍼즐띵크 큐브: the cubes of ${kept.length} days from ${daily} (secret). After migration 20280101001200.\ninsert into public.cube_daily (day, state, sym) values\n${kept.map((k, i) => `  ('${dayOf(i)}', '${k.state}', ${randomInt(24)})`).join(',\n')}\non conflict (day) do nothing;\n`
  : `-- 퍼즐띵크 큐브: the ${kept.length} numbered cubes (secret). After migration 20280101000800.\ninsert into public.cube_scrambles (no, state, turns) values\n${kept.map((k, i) => `  (${i + 1}, '${k.state}', ${TURNS})`).join(',\n')}\non conflict (no) do nothing;\n`);
console.log(`${kept.length} cubes of ${tried} tried → ${out}`);
console.log(`beginner method: ${Math.min(...kept.map((k) => k.mean)).toFixed(0)}–${Math.max(...kept.map((k) => k.mean)).toFixed(0)} turns on average (usual ${centre.toFixed(0)}); any one way of holding ${Math.min(...kept.map((k) => k.min))}–${Math.max(...kept.map((k) => k.max))}`);
