// Makes the challenge's numbered cubes. They are secret until dealt: write them OUTSIDE this repository.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-cube/scrambles.ts <out.sql> [count=100]
// Prints only totals. Every cube is scrambled by the same number of turns and must be:
//   · far from solved: proven to need more than 10 turns (no meeting point between everything within 5 turns of solved and
//     everything within 5 turns of it), with at most two pieces already home;
//   · as much work as the others for the beginner method, whichever way it is dealt (the server holds it one of 24 ways):
//     the guide's own solution, averaged over them, within a narrow band, and no way of holding far outside it.
// The seed comes from the system and is not kept. Limits of the fairness checks (cube_config) are private too and are
// written by hand into the same folder.
import { writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { applied, cubieKind, faceletText, randomMoves, solvedCube, turn, type Cube, type Move } from '../../src/lib/cube/engine';
import { guideSolve } from '../../src/lib/cube/guide';
import { heldAs } from './held';

const [out, n = '100'] = process.argv.slice(2);
if (!out) throw new Error('where to? (a file outside the repository)');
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
  const state = faceletText(c);
  if (kept.some((x) => x.state === state)) continue;
  kept.push({ state, mean: m, min: Math.min(...w), max: Math.max(...w) });
}
writeFileSync(out, `-- 퍼즐띵크 큐브: the ${kept.length} numbered cubes (secret). After migration 20280101000800.\ninsert into public.cube_scrambles (no, state, turns) values\n${kept.map((k, i) => `  (${i + 1}, '${k.state}', ${TURNS})`).join(',\n')}\non conflict (no) do nothing;\n`);
console.log(`${kept.length} cubes of ${tried} tried → ${out}`);
console.log(`beginner method: ${Math.min(...kept.map((k) => k.mean)).toFixed(0)}–${Math.max(...kept.map((k) => k.mean)).toFixed(0)} turns on average (usual ${centre.toFixed(0)}); any one way of holding ${Math.min(...kept.map((k) => k.min))}–${Math.max(...kept.map((k) => k.max))}`);
