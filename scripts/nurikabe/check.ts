// 누리카베 checks: the solver against a brute force, generated boards are unique and solved, and a recorded move log
// replays on the server's terms (logic_finish) to the stored answer.
// Usage: node scripts/nurikabe/check.ts [boards per size = 100] [pool.sql to verify]
// 1. Brute force: every stone pattern of random 4×4 boards (2^16), counted apart from countSolutions and isSolved's
//    own walk; the counts must agree, boards with many answers included.
// 2. Generator: per size, `boards` seeds → the same board twice, exactly one answer by search, the answer is solved,
//    the step solver finishes it within the size's ladder, the pool string round-trips. Prints generation times.
// 3. Trace: a person-like move log (taps, dots, a wrong stone taken back, drags) replayed the way logic_finish does
//    (cells 0–2, times never back, ✕/dot = empty) reaches the pool answer, and the board just before the last move does not.
// 4. With a pool file: every row's answer rebuilds the board for its seed.
// 5. Demo board (home card, guide, replay: 6×6 seed 20271211): the plain rules finish it, and the replay's moves
//    (the solver's steps, one cell each) end on the answer.
import { readFileSync } from 'node:fs';
import * as nk from '../../src/lib/nurikabe.ts';

const boardsPerSize = Number(process.argv[2] ?? 100);
const poolFile = process.argv[3];
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

// ── 1. brute force ──
/** Independent rule check (no shared code with nurikabe.ts). */
function valid(n: number, clues: number[], black: number[]): boolean {
  const N = n * n;
  const at = (r: number, c: number) => (r >= 0 && c >= 0 && r < n && c < n ? r * n + c : -1);
  for (let i = 0; i < N; i++) if (clues[i] && black[i]) return false;
  for (let r = 0; r + 1 < n; r++) for (let c = 0; c + 1 < n; c++) if (black[at(r, c)] && black[at(r + 1, c)] && black[at(r, c + 1)] && black[at(r + 1, c + 1)]) return false;
  const label = new Array<number>(N).fill(-1);
  let comps = 0;
  const sizes: number[] = [], nums: number[][] = [], colour: number[] = [];
  for (let i = 0; i < N; i++) {
    if (label[i] >= 0) continue;
    const q = [i]; label[i] = comps; let size = 0; const ns: number[] = [];
    while (q.length) {
      const x = q.shift()!; size++;
      if (clues[x]) ns.push(clues[x]);
      const r = Math.floor(x / n), c = x % n;
      for (const y of [at(r - 1, c), at(r + 1, c), at(r, c - 1), at(r, c + 1)]) if (y >= 0 && label[y] < 0 && black[y] === black[i]) { label[y] = comps; q.push(y); }
    }
    sizes.push(size); nums.push(ns); colour.push(black[i]); comps++;
  }
  if (colour.filter((b) => b === 1).length > 1) return false;
  for (let k = 0; k < comps; k++) if (colour[k] === 0 && (nums[k].length !== 1 || nums[k][0] !== sizes[k])) return false;
  return true;
}
function islands(n: number, sea: number[]): number[][] {
  const seen = new Array<boolean>(n * n).fill(false), out: number[][] = [];
  for (let i = 0; i < n * n; i++) {
    if (sea[i] || seen[i]) continue;
    const cells = [i]; seen[i] = true;
    for (let k = 0; k < cells.length; k++) {
      const x = cells[k], r = Math.floor(x / n), c = x % n;
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const y = rr * n + cc;
        if (!sea[y] && !seen[y]) { seen[y] = true; cells.push(y); }
      }
    }
    out.push(cells);
  }
  return out;
}
{
  const rand = nk.rng(424242);
  let boards = 0, unique = 0, many = 0, none = 0;
  for (let t = 0; t < 60; t++) {
    const n = 4, N = 16;
    // Half the boards: random numbers (often no answer); half: numbers on the islands of a random valid sea.
    const clues = new Array<number>(N).fill(0);
    if (t % 2) {
      const k = 1 + Math.floor(rand() * 4);
      for (let j = 0; j < k; j++) clues[Math.floor(rand() * N)] = 1 + Math.floor(rand() * 5);
    } else {
      for (;;) {
        const mask = Math.floor(rand() * (1 << N));
        const sea = Array.from({ length: N }, (_, i) => (mask >> i) & 1);
        const isl = islands(n, sea);
        const cl = new Array<number>(N).fill(0);
        for (const cells of isl) cl[cells[Math.floor(rand() * cells.length)]] = cells.length;
        if (sea.some((b) => b) && valid(n, cl, sea)) { cl.forEach((v, i) => { clues[i] = v; }); break; }
      }
    }
    let count = 0;
    const black = new Array<number>(N).fill(0);
    for (let mask = 0; mask < 1 << N; mask++) {
      for (let i = 0; i < N; i++) black[i] = (mask >> i) & 1;
      const v = valid(n, clues, black);
      if (v !== nk.isSolved({ size: n, clues }, black)) { fail(`isSolved disagrees on 4×4 clues ${clues.join('')} mask ${mask}`); break; }
      if (v) count++;
    }
    const got = nk.countSolutions(n, clues, 1e6, 1e7).count;
    if (got !== count) fail(`countSolutions ${got} ≠ brute ${count} for clues ${clues.join(',')}`);
    // A board the step solver finishes must have exactly one answer.
    const s = nk.solveSteps(n, clues);
    if (s.solved && count !== 1) fail(`step solver finished a board with ${count} answers: ${clues.join(',')}`);
    boards++;
    if (count === 1) unique++; else if (count > 1) many++; else none++;
  }
  console.log(`brute force: ${boards} 4×4 boards (${unique} unique, ${many} with more answers, ${none} with none) agree`);
}

// ── 2. generator ──
for (const n of nk.NURI_SIZES) {
  const times: number[] = [];
  let probes = 0, clueCount = 0, ones = 0;
  for (let s = 1; s <= boardsPerSize; s++) {
    const seed = 1000 + s * 7919;
    const t0 = performance.now();
    const g = nk.generate(n, seed);
    times.push(performance.now() - t0);
    const again = nk.generate(n, seed);
    if (again.clues.join() !== g.clues.join() || again.answer.join() !== g.answer.join()) fail(`${n}×${n} seed ${seed} is not deterministic`);
    if (!nk.isSolved({ size: n, clues: g.clues }, g.answer)) fail(`${n}×${n} seed ${seed}: the answer breaks a rule`);
    const c = nk.countSolutions(n, g.clues, 2, 500_000);
    if (c.count !== 1) fail(`${n}×${n} seed ${seed}: ${c.count} answers`);
    const steps = nk.solveSteps(n, g.clues);
    if (!steps.solved) fail(`${n}×${n} seed ${seed}: the step solver does not finish it`);
    probes += steps.probes;
    for (const v of g.clues) if (v) { clueCount++; if (v === 1) ones++; }
    const enc = nk.encodeCells(g.answer);
    if (enc.length !== n * n || [...enc].some((ch, i) => Number(ch) !== g.answer[i])) fail(`${n}×${n} seed ${seed}: encodeCells`);
  }
  times.sort((a, b) => a - b);
  const q = (x: number) => times[Math.min(times.length - 1, Math.floor(x * times.length))].toFixed(1);
  console.log(`${n}×${n}: ${boardsPerSize} boards unique · generate median ${q(0.5)} ms, p90 ${q(0.9)} ms, max ${q(1)} ms · ${(clueCount / boardsPerSize).toFixed(1)} numbers (${(ones / boardsPerSize).toFixed(1)} ones) · ${(probes / boardsPerSize).toFixed(1)} what-if steps`);
}

// ── 3. trace replay (logic_finish's default branch) ──
/** The server: replay [cell, value, ms] from an empty board; a ✕ / dot (2) counts as empty; compare with the answer. */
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
  for (const n of nk.NURI_SIZES) for (let s = 1; s <= 10; s++) {
    const g = nk.generate(n, 77 + s);
    const want = nk.encodeCells(g.answer);
    const rand = nk.rng(s * 13 + n);
    const steps: [number, number, number][] = [];
    let t = 900;
    // The solver's order: stones as taps, land as dots; now and then a wrong stone first, taken back. The page ends the
    // run (and sends the log) at the move that solves the board, so recording stops there.
    const board = new Array<number>(n * n).fill(0);
    const push = (c: number, v: number) => { steps.push([c, v, t]); board[c] = v; return nk.isSolved({ size: n, clues: g.clues }, board); };
    let over = false;
    for (const step of nk.solveSteps(n, g.clues).steps) {
      for (const c of step.cells) {
        t += 200 + Math.floor(rand() * 900);
        if (step.value === 2 && rand() < 0.1) { push(c, 1); t += 400; }
        if (push(c, step.value)) { over = true; break; }
      }
      if (over) break;
    }
    const r = serverReplay(want, steps);
    if (!r.good) fail(`${n}×${n} trace does not replay to the answer`);
    if (!r.endOk) fail(`${n}×${n} trace: the board was already solved before the last move`);
    // Same for the browser's rule check.
    const marks = new Array<number>(n * n).fill(0);
    for (const [i, v] of steps) marks[i] = v;
    if (!nk.isSolved({ size: n, clues: g.clues }, marks)) fail(`${n}×${n} trace: isSolved says no`);
    // Missing one stone: not solved, not the answer.
    const cut = steps.filter(([, v]) => v === 1).slice(0, -1);
    if (serverReplay(want, cut).good) fail(`${n}×${n} trace: a board missing a stone replays as solved`);
    // A move with value 3 voids the replay.
    if (serverReplay(want, [...steps, [0, 3, t + 10]]).good) fail('a value outside 0–2 was accepted');
    runs++;
  }
  console.log(`trace: ${runs} move logs replay to the stored answer on the server's terms`);
}

// ── 4. pool file ──
if (poolFile) {
  const rows = [...readFileSync(poolFile, 'utf8').matchAll(/\('nurikabe', (\d+), (\d+), '([01]+)'\)/g)];
  for (const [, seed, size, answer] of rows) {
    const g = nk.generate(Number(size), Number(seed));
    if (nk.encodeCells(g.answer) !== answer) fail(`pool seed ${seed} does not rebuild`);
  }
  console.log(`pool: ${rows.length} rows rebuild`);
}

// ── 5. demo board ──
{
  const demo = nk.generate(6, 20271211);
  const run = nk.solveSteps(6, demo.clues, false);
  if (!run.solved) fail('demo board: the plain rules do not finish it');
  const marks = new Array<number>(36).fill(0);
  for (const s of run.steps) for (const c of s.cells) { if (demo.clues[c]) fail(`demo replay writes on number cell ${c}`); marks[c] = s.value; }
  if (!nk.isSolved({ size: 6, clues: demo.clues }, marks)) fail('demo replay does not end solved');
  if (nk.encodeCells(marks) !== nk.encodeCells(demo.answer)) fail('demo replay ends off the answer');
  const rules = new Set(run.steps.map((s) => s.rule));
  console.log(`demo 6×6: ${run.steps.length} steps, rules used: ${[...rules].join(', ')}`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all nurikabe checks passed');
