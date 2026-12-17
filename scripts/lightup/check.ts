// 라이트업 checks: the solver against a brute force, and generated boards are unique and solved.
// Usage: node scripts/lightup/check.ts [boards per size = 50]
// 1. Brute force: small random boards (5×5, 1/4 black, random numbers and real numbered ones); every subset of bulbs
//    is tried with an independent rule check, and the count must agree with countSolutions (capped at 2) and isSolved;
//    a board the step solver finishes must have exactly one answer.
// 2. Generator: per size, `boards` seeds → the same board twice, exactly one answer by search (the same as the stored
//    answer), isSolved accepts the answer, the step solver finishes it; time per board.
import * as L from '../../src/lib/lightup.ts';

const boardsPerSize = Number(process.argv[2] ?? 50);
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

// ── 1. brute force ──
/** Independent rule check (no shared code with lightup.ts). */
function legal(n: number, cells: number[], bulbs: number[]): boolean {
  const at = (r: number, c: number) => r * n + c;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = at(r, c), v = cells[i];
    if (v !== L.WHITE) {
      if (bulbs[i]) return false;
      if (v >= 0) {
        let k = 0;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n && bulbs[at(rr, cc)]) k++; }
        if (k !== v) return false;
      }
      continue;
    }
    let lit = !!bulbs[i];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let rr = r + dr, cc = c + dc; rr >= 0 && rr < n && cc >= 0 && cc < n && cells[at(rr, cc)] === L.WHITE; rr += dr, cc += dc) {
        if (bulbs[at(rr, cc)]) { if (bulbs[i]) return false; lit = true; }
      }
    }
    if (!lit) return false;
  }
  return true;
}
function brute(n: number, cells: number[]): number {
  const whites = cells.flatMap((v, i) => (v === L.WHITE ? [i] : []));
  let count = 0;
  const bulbs = new Array<number>(n * n).fill(0);
  for (let mask = 0; mask < 1 << whites.length; mask++) {
    for (let k = 0; k < whites.length; k++) bulbs[whites[k]] = (mask >> k) & 1;
    if (legal(n, cells, bulbs)) count++;
  }
  return count;
}
{
  const rand = L.rng(424242);
  let boards = 0, unique = 0;
  for (let t = 0; t < 400; t++) {
    const n = 5, N = 25;
    const cells = new Array<number>(N).fill(L.WHITE);
    for (let i = 0; i < N; i++) if (rand() < 0.26) cells[i] = L.WALL;
    if (cells.filter((v) => v === L.WHITE).length > 20) continue;
    // Half the boards: number the walls from a random legal-ish placement (real puzzles); the rest: random numbers.
    if (t % 2) {
      const bulbs = new Array<number>(N).fill(0);
      for (let i = 0; i < N; i++) if (cells[i] === L.WHITE && rand() < 0.3) bulbs[i] = 1;
      for (let i = 0; i < N; i++) if (cells[i] !== L.WHITE && rand() < 0.7) { let k = 0; const r = Math.floor(i / n), c = i % n; for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n && bulbs[rr * n + cc]) k++; } cells[i] = k; }
    } else {
      for (let i = 0; i < N; i++) if (cells[i] !== L.WHITE && rand() < 0.6) cells[i] = Math.floor(rand() * 4);
    }
    boards++;
    const real = brute(n, cells);
    const got = L.countSolutions(n, cells, 2);
    if (got.count !== Math.min(real, 2)) fail(`brute ${t}: brute ${real}, countSolutions ${got.count}`);
    if (got.sol && !L.isSolved({ size: n, cells }, got.sol)) fail(`brute ${t}: countSolutions answer rejected by isSolved`);
    if (got.sol && !legal(n, cells, got.sol)) fail(`brute ${t}: countSolutions answer rejected by the brute rules`);
    const s = L.solve(n, cells);
    if (s.solved && real !== 1) fail(`brute ${t}: step solver finished a board with ${real} answers`);
    if (s.solved && !legal(n, cells, s.answer)) fail(`brute ${t}: step solver answer is wrong`);
    if (real === 1) unique++;
  }
  console.log(`brute force: ${boards} boards (${unique} with one answer) agree`);
}

// ── 2. generator ──
for (const n of L.LIGHTUP_SIZES) {
  const times: number[] = [], probes: number[] = [], numbers: number[] = [], blacks: number[] = [];
  for (let k = 0; k < boardsPerSize; k++) {
    const seed = 1 + ((k * 2654435761) % 2_000_000_000);
    const t0 = performance.now();
    const b = L.generate(n, seed);
    times.push(performance.now() - t0);
    const again = L.generate(n, seed);
    if (again.cells.join() !== b.cells.join() || again.answer.join() !== b.answer.join()) fail(`${n}×${n} seed ${seed}: not deterministic`);
    if (!L.isSolved({ size: n, cells: b.cells }, b.answer)) fail(`${n}×${n} seed ${seed}: answer rejected by isSolved`);
    if (!legal(n, b.cells, b.answer)) fail(`${n}×${n} seed ${seed}: answer rejected by the independent rules`);
    const c = L.countSolutions(n, b.cells, 2, 2_000_000);
    if (c.count !== 1) fail(`${n}×${n} seed ${seed}: ${c.count} answers by search`);
    else if (c.sol!.join() !== b.answer.join()) fail(`${n}×${n} seed ${seed}: the search's answer differs from the stored one`);
    const s = L.solve(n, b.cells);
    if (!s.solved) fail(`${n}×${n} seed ${seed}: the step solver does not finish it`);
    probes.push(s.probes);
    numbers.push(b.cells.filter((v) => v >= 0).length);
    blacks.push(b.cells.filter((v) => v !== L.WHITE).length);
  }
  const sorted = [...times].sort((a, b) => a - b);
  const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`${n}×${n}: ${boardsPerSize} boards unique · time median ${sorted[Math.floor(sorted.length / 2)].toFixed(1)} ms, p90 ${sorted[Math.floor(sorted.length * 0.9)].toFixed(1)} ms, max ${sorted[sorted.length - 1].toFixed(1)} ms · what-ifs avg ${avg(probes)} (min ${Math.min(...probes)}, max ${Math.max(...probes)}) · black ${avg(blacks)}, numbered ${avg(numbers)}`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all checks passed');
