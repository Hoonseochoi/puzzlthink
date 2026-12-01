// 슬리더링크 대항전: picks the seeds for the big boards (12 and 13 dots) from the same engine the slither-finish Edge
// Function runs, keeping only seeds whose board builds quickly (the browser and the Edge Function both build the board
// from its seed; a few seeds take seconds at these sizes). Prints SQL values for rw_seed_pool.
//   node --experimental-strip-types scripts/region-war/seed-pool.mjs 12 400 13 80 > /tmp/pool.sql
import { generatePuzzle } from '../../supabase/functions/slither-finish/slitherlink.ts';

const MAX_MS = 250; // on an M-series Mac; a phone is 3–5× slower
const args = process.argv.slice(2).map(Number);
const out = [];
for (let i = 0; i < args.length; i += 2) {
  const dots = args[i], want = args[i + 1];
  const seen = new Set();
  let n = 0, tries = 0;
  while (n < want && tries < want * 20) {
    tries++;
    const seed = Math.floor(Math.random() * 2_000_000_000);
    if (seen.has(seed)) continue;
    seen.add(seed);
    const t0 = performance.now();
    try { generatePuzzle(dots, seed); } catch { continue; }
    // build twice: the second run is the warm number (the first may include JIT warm-up)
    const t1 = performance.now();
    generatePuzzle(dots, seed);
    const ms = Math.max(t1 - t0 > MAX_MS * 4 ? Infinity : 0, performance.now() - t1);
    if (ms > MAX_MS) continue;
    out.push(`(${dots}, ${seed})`);
    n++;
  }
  console.error(`${dots} dots: ${n} seeds from ${tries} tries`);
}
console.log(out.join(',\n'));
