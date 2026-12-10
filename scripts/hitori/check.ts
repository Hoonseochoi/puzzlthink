// 히토리 checks: the solver against a brute force, generated boards are unique and solved, and a recorded move log
// replays on the server's terms (logic_finish) to the stored answer.
// Usage: node scripts/hitori/check.ts [boards per size = 100] [pool.sql to verify]
// 1. Brute force: every stone pattern of random 4×4 and 5×5 boards, checked by an independent rule walk; the count must
//    agree with countSolutions and isSolved, and a board the step solver finishes must have exactly one answer.
// 2. Generator: per size, `boards` seeds → the same board twice, exactly one answer by search, the answer is solved,
//    the step solver finishes it within the size's ladder (10×10 needs a hard step), the pool string round-trips.
// 3. Trace: a person-like move log (stones, rings, a wrong stone taken back) replayed the way logic_finish does
//    (cells 0–2, times never back, ring = empty) reaches the pool answer, and the board just before the last move does not.
// 4. With a pool file: every row's answer rebuilds the board for its seed.
// 5. Demo board (home card, guide, replay: 6×6 seed 20271216): the plain rules finish it, and the replay's moves end on
//    the answer.
import { readFileSync } from 'node:fs';
import * as h from '../../src/lib/hitori.ts';

const boardsPerSize = Number(process.argv[2] ?? 100);
const poolFile = process.argv[3];
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

// ── 1. brute force ──
/** Independent rule check (no shared code with hitori.ts). */
function valid(n: number, grid: number[], black: number[]): boolean {
  const at = (r: number, c: number) => r * n + c;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = at(r, c);
    if (!black[i]) continue;
    if ((c + 1 < n && black[at(r, c + 1)]) || (r + 1 < n && black[at(r + 1, c)])) return false;
    let twin = false;
    for (let k = 0; k < n; k++) {
      if (k !== c && !black[at(r, k)] && grid[at(r, k)] === grid[i]) twin = true;
      if (k !== r && !black[at(k, c)] && grid[at(k, c)] === grid[i]) twin = true;
    }
    if (!twin) return false;
  }
  for (let r = 0; r < n; r++) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (!black[at(r, a)] && !black[at(r, b)] && grid[at(r, a)] === grid[at(r, b)]) return false;
    if (!black[at(a, r)] && !black[at(b, r)] && grid[at(a, r)] === grid[at(b, r)]) return false;
  }
  const white = [...black.keys()].filter((i) => !black[i]);
  if (!white.length) return true;
  const seen = new Set([white[0]]), q = [white[0]];
  while (q.length) {
    const x = q.shift()!, r = Math.floor(x / n), c = x % n;
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const y = at(rr, cc);
      if (!black[y] && !seen.has(y)) { seen.add(y); q.push(y); }
    }
  }
  return seen.size === white.length;
}
{
  const rand = h.rng(424242);
  let boards = 0, unique = 0, many = 0, none = 0;
  for (let t = 0; t < 60; t++) {
    const n = t < 40 ? 4 : 5, N = n * n;
    // A quarter random numbers, a quarter a cyclic Latin square with a few cells changed (often several answers), half
    // generated boards (unique by construction).
    const grid = t % 4 === 1 ? Array.from({ length: N }, () => 1 + Math.floor(rand() * n))
      : t % 4 === 3 ? Array.from({ length: N }, (_, i) => (rand() < 0.3 ? 1 + Math.floor(rand() * n) : 1 + ((Math.floor(i / n) + (i % n)) % n)))
      : h.generate(n, 900 + t).grid;
    let count = 0;
    const black = new Array<number>(N).fill(0);
    for (let mask = 0; mask < 1 << N; mask++) {
      for (let i = 0; i < N; i++) black[i] = (mask >> i) & 1;
      const v = valid(n, grid, black);
      if (v !== h.isSolved({ size: n, grid }, black)) { fail(`isSolved disagrees on ${n}×${n} ${grid.join('')} mask ${mask}`); break; }
      if (v) count++;
    }
    const got = h.countSolutions(n, grid, 1e6, 1e7).count;
    if (got !== count) fail(`countSolutions ${got} ≠ brute ${count} for ${grid.join('')}`);
    const s = h.solveSteps(n, grid);
    if (s.solved && count !== 1) fail(`step solver finished a board with ${count} answers: ${grid.join('')}`);
    if (t % 2 === 0 && count !== 1) fail(`generated ${n}×${n} board has ${count} answers`);
    boards++;
    if (count === 1) unique++; else if (count > 1) many++; else none++;
  }
  console.log(`brute force: ${boards} 4×4/5×5 boards (${unique} unique, ${many} with more answers, ${none} with none) agree`);
}

// ── 2. generator ──
for (const n of h.HITORI_SIZES) {
  const times: number[] = [];
  let probes = 0, stones = 0, cuts = 0;
  for (let s = 1; s <= boardsPerSize; s++) {
    const seed = 1000 + s * 7919;
    const t0 = performance.now();
    const g = h.generate(n, seed);
    times.push(performance.now() - t0);
    const again = h.generate(n, seed);
    if (again.grid.join() !== g.grid.join() || again.answer.join() !== g.answer.join()) fail(`${n}×${n} seed ${seed} is not deterministic`);
    if (g.grid.some((v) => v < 1 || v > n)) fail(`${n}×${n} seed ${seed}: a number outside 1–${n}`);
    if (!h.isSolved({ size: n, grid: g.grid }, g.answer)) fail(`${n}×${n} seed ${seed}: the answer breaks a rule`);
    const c = h.countSolutions(n, g.grid, 2, 500_000);
    if (c.count !== 1) fail(`${n}×${n} seed ${seed}: ${c.count} answers`);
    const run = h.solveSteps(n, g.grid);
    if (!run.solved) fail(`${n}×${n} seed ${seed}: the step solver does not finish it`);
    if (n === 6 && run.probes) fail(`6×6 seed ${seed} needs a what-if step`);
    const hard = run.steps.some((x) => x.rule === 'cut' || x.rule === 'probe');
    if (n === 10 && !hard) fail(`10×10 seed ${seed} has no hard step`);
    probes += run.probes; if (hard) cuts++;
    stones += g.answer.filter(Boolean).length;
    const enc = h.encodeCells(g.answer);
    if (enc.length !== n * n || [...enc].some((ch, i) => Number(ch) !== g.answer[i])) fail(`${n}×${n} seed ${seed}: encodeCells`);
  }
  times.sort((a, b) => a - b);
  const q = (x: number) => times[Math.min(times.length - 1, Math.floor(x * times.length))].toFixed(1);
  console.log(`${n}×${n}: ${boardsPerSize} boards unique · generate median ${q(0.5)} ms, p90 ${q(0.9)} ms, max ${q(1)} ms · ${(stones / boardsPerSize).toFixed(1)} stones · hard step in ${cuts} · ${(probes / boardsPerSize).toFixed(1)} what-if steps`);
}

// ── 3. trace replay (logic_finish's default branch) ──
/** The server: replay [cell, value, ms] from an empty board; a ring (2) counts as empty; compare with the answer. */
function serverReplay(want: string, steps: [number, number, number][]): { good: boolean; endOk: boolean } {
  const cells = want.length;
  let marks = new Array<number>(cells).fill(0), lastT = 0;
  const enc = (m: number[]) => m.map((v) => (v === 1 ? '1' : '0')).join('');
  for (const [i, v, t] of steps) {
    if (i < 0 || i >= cells || ![0, 1, 2].includes(v) || t < lastT - 2000) return { good: false, endOk: false };
    marks[i] = v; lastT = Math.max(lastT, t);
  }
  const good = enc(marks) === want;
  marks = new Array<number>(cells).fill(0);
  for (const [i, v, t] of steps) { if (t >= lastT) break; marks[i] = v; }
  return { good, endOk: good && enc(marks) !== want };
}
{
  let runs = 0;
  for (const n of h.HITORI_SIZES) for (let s = 1; s <= 10; s++) {
    const g = h.generate(n, 77 + s);
    const want = h.encodeCells(g.answer);
    const rand = h.rng(s * 13 + n);
    const steps: [number, number, number][] = [];
    let t = 900;
    const board = new Array<number>(n * n).fill(0);
    const push = (c: number, v: number) => { steps.push([c, v, t]); board[c] = v; return h.isSolved({ size: n, grid: g.grid }, board); };
    let over = false;
    for (const step of h.solveSteps(n, g.grid).steps) {
      for (const c of step.cells) {
        t += 200 + Math.floor(rand() * 900);
        // Now and then a wrong stone first, taken back (to a ring or to empty).
        if (step.value === 2 && rand() < 0.1) {
          if (push(c, 1)) { over = true; break; }
          t += 400;
          if (push(c, rand() < 0.5 ? 2 : 0)) { over = true; break; }
          continue;
        }
        // People rarely ring every kept cell: skip most rings.
        if (step.value === 2 && rand() < 0.7) continue;
        if (push(c, step.value)) { over = true; break; }
      }
      if (over) break;
    }
    const r = serverReplay(want, steps);
    if (!r.good) fail(`${n}×${n} trace does not replay to the answer`);
    if (!r.endOk) fail(`${n}×${n} trace: the board was already solved before the last move`);
    const marks = new Array<number>(n * n).fill(0);
    for (const [i, v] of steps) marks[i] = v;
    if (!h.isSolved({ size: n, grid: g.grid }, marks)) fail(`${n}×${n} trace: isSolved says no`);
    const cut = steps.filter(([, v]) => v === 1).slice(0, -1);
    if (serverReplay(want, cut).good) fail(`${n}×${n} trace: a board missing a stone replays as solved`);
    if (serverReplay(want, [...steps, [0, 3, t + 10]]).good) fail('a value outside 0–2 was accepted');
    runs++;
  }
  console.log(`trace: ${runs} move logs replay to the stored answer on the server's terms`);
}

// ── 4. pool file ──
if (poolFile) {
  const rows = [...readFileSync(poolFile, 'utf8').matchAll(/\('hitori', (\d+), (\d+), '([01]+)'\)/g)];
  for (const [, seed, size, answer] of rows) {
    const g = h.generate(Number(size), Number(seed));
    if (h.encodeCells(g.answer) !== answer) fail(`pool seed ${seed} does not rebuild`);
  }
  console.log(`pool: ${rows.length} rows rebuild`);
}

// ── 5. demo board ──
{
  const demo = h.generate(6, 20271216);
  const run = h.solveSteps(6, demo.grid, false);
  if (!run.solved) fail('demo board: the plain rules do not finish it');
  const marks = new Array<number>(36).fill(0);
  for (const s of run.steps) for (const c of s.cells) marks[c] = s.value;
  if (!h.isSolved({ size: 6, grid: demo.grid }, marks)) fail('demo replay does not end solved');
  if (h.encodeCells(marks) !== h.encodeCells(demo.answer)) fail('demo replay ends off the answer');
  const rules = new Set(run.steps.map((s) => s.rule));
  console.log(`demo 6×6: ${run.steps.length} steps, rules used: ${[...rules].join(', ')}`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all hitori checks passed');
