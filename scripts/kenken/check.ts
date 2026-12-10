// 켄켄 checks: the solver against a brute force, generated boards are unique and solved, and a recorded move log
// replays on the server's terms (logic_finish + logic_marks_ok's kenken branch) to the stored answer.
// Usage: node scripts/kenken/check.ts [boards per size = 100] [pool.sql to verify]
// 1. Brute force: every Latin square of size 3 and 4 against random cage boards (half generated, half random cages and
//    targets); the count must agree with countSolutions and isSolved, and a board the step solver finishes must have
//    exactly one answer.
// 2. Generator: per size, `boards` seeds → the same board twice, cages cover every cell once, exactly one answer by
//    search, the step solver finishes it within the size's ladder (6×6 needs a "what if"), the pool string round-trips.
// 3. Trace: a person-like move log (numbers typed, a wrong number overwritten, a cell cleared) replayed the way
//    logic_finish does (values 0–n, times never back) reaches the pool answer, and the board before the last move does not.
// 4. With a pool file: every row's answer rebuilds the board for its seed.
// 5. Demo board (home card, guide, replay: 4×4 seed 20271221): the plain rules finish it, and the replay's moves end on
//    the answer.
import { readFileSync } from 'node:fs';
import * as k from '../../src/lib/kenken.ts';

const boardsPerSize = Number(process.argv[2] ?? 100);
const poolFile = process.argv[3];
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

// ── 1. brute force ──
/** Every Latin square of size n (independent of kenken.ts). */
function allLatin(n: number): number[][] {
  const out: number[][] = [], g = new Array<number>(n * n).fill(0);
  const go = (i: number) => {
    if (i === n * n) { out.push(g.slice()); return; }
    const r = Math.floor(i / n), c = i % n;
    for (let v = 1; v <= n; v++) {
      let ok = true;
      for (let q = 0; q < c && ok; q++) if (g[r * n + q] === v) ok = false;
      for (let q = 0; q < r && ok; q++) if (g[q * n + c] === v) ok = false;
      if (!ok) continue;
      g[i] = v; go(i + 1);
    }
  };
  go(0);
  return out;
}
/** Independent cage check. */
function holds(op: string, target: number, vals: number[]): boolean {
  if (op === '=') return vals.length === 1 && vals[0] === target;
  if (op === '+') return vals.reduce((a, b) => a + b, 0) === target;
  if (op === '×') return vals.reduce((a, b) => a * b, 1) === target;
  if (vals.length !== 2) return false;
  const [a, b] = vals;
  if (op === '-') return a - b === target || b - a === target;
  return a === b * target || b === a * target;
}
{
  const rand = k.rng(424242);
  let boards = 0, unique = 0, many = 0, none = 0;
  for (const n of [3, 4]) {
    const squares = allLatin(n);
    if (squares.length !== (n === 3 ? 12 : 576)) fail(`Latin squares of ${n}: ${squares.length}`);
    for (let t = 0; t < 40; t++) {
      let cages: k.Cage[];
      if (t % 2 === 0) cages = k.generate(n, 500 + t).cages;
      else {
        // random dominoes and singles with random operations and targets near a random square's values
        const sq = squares[Math.floor(rand() * squares.length)], used = new Array<boolean>(n * n).fill(false);
        cages = [];
        for (let i = 0; i < n * n; i++) {
          if (used[i]) continue;
          const cells = [i]; used[i] = true;
          const right = i % n < n - 1 && !used[i + 1] ? i + 1 : -1, down = i + n < n * n && !used[i + n] ? i + n : -1;
          const nxt = rand() < 0.5 ? right : down;
          if (nxt >= 0 && rand() < 0.8) { cells.push(nxt); used[nxt] = true; }
          const vals = cells.map((c) => sq[c]);
          const ops = cells.length === 1 ? ['='] : ['+', '-', '×', '÷'];
          const op = ops[Math.floor(rand() * ops.length)] as k.KenOp;
          const target = op === '=' ? vals[0] : op === '+' ? vals[0] + vals[1] : op === '×' ? vals[0] * vals[1] : op === '-' ? Math.abs(vals[0] - vals[1]) || 1 : Math.max(...vals) % Math.min(...vals) === 0 ? Math.max(...vals) / Math.min(...vals) : 2;
          cages.push({ cells, op, target: rand() < 0.15 ? target + 1 : target });
        }
      }
      const p = { size: n, cages };
      let count = 0;
      for (const sq of squares) {
        const v = cages.every((c) => holds(c.op, c.target, c.cells.map((i) => sq[i])));
        if (v !== k.isSolved(p, sq)) { fail(`isSolved disagrees on a ${n}×${n} board`); break; }
        if (v) count++;
      }
      const got = k.countSolutions(p, 1e6, 1e7).count;
      if (got !== count) fail(`countSolutions ${got} ≠ brute ${count} on a ${n}×${n} board`);
      if (k.solveSteps(p).solved && count !== 1) fail(`step solver finished a ${n}×${n} board with ${count} answers`);
      if (t % 2 === 0 && count !== 1) fail(`generated ${n}×${n} board has ${count} answers`);
      boards++;
      if (count === 1) unique++; else if (count > 1) many++; else none++;
    }
  }
  console.log(`brute force: ${boards} 3×3/4×4 boards against every Latin square (${unique} unique, ${many} with more answers, ${none} with none) agree`);
}

// ── 2. generator ──
for (const n of k.KENKEN_SIZES) {
  const times: number[] = [];
  let probes = 0, cageCount = 0;
  for (let s = 1; s <= boardsPerSize; s++) {
    const seed = 1000 + s * 7919;
    const t0 = performance.now();
    const g = k.generate(n, seed);
    times.push(performance.now() - t0);
    const p = { size: n, cages: g.cages };
    const again = k.generate(n, seed);
    if (JSON.stringify(again) !== JSON.stringify(g)) fail(`${n}×${n} seed ${seed} is not deterministic`);
    const cover = g.cages.flatMap((c) => c.cells).sort((a, b) => a - b);
    if (cover.length !== n * n || cover.some((c, i) => c !== i)) fail(`${n}×${n} seed ${seed}: cages do not cover the board once`);
    if (g.cages.some((c) => c.cells.length > 4 || ((c.op === '-' || c.op === '÷') && c.cells.length !== 2))) fail(`${n}×${n} seed ${seed}: a bad cage`);
    if (!k.isSolved(p, g.answer)) fail(`${n}×${n} seed ${seed}: the answer breaks a rule`);
    const c = k.countSolutions(p, 2);
    if (c.count !== 1) fail(`${n}×${n} seed ${seed}: ${c.count} answers`);
    const run = k.solveSteps(p);
    if (!run.solved) fail(`${n}×${n} seed ${seed}: the step solver does not finish it`);
    if (n < 6 && run.probes) fail(`${n}×${n} seed ${seed} needs a what-if step`);
    if (n === 6 && !run.probes) fail(`6×6 seed ${seed} needs no what-if step`);
    probes += run.probes; cageCount += g.cages.length;
    const enc = k.encodeCells(g.answer);
    if (enc.length !== n * n || [...enc].some((ch, i) => Number(ch) !== g.answer[i])) fail(`${n}×${n} seed ${seed}: encodeCells`);
  }
  times.sort((a, b) => a - b);
  const q = (x: number) => times[Math.min(times.length - 1, Math.floor(x * times.length))].toFixed(1);
  console.log(`${n}×${n}: ${boardsPerSize} boards unique · generate median ${q(0.5)} ms, p90 ${q(0.9)} ms, max ${q(1)} ms · ${(cageCount / boardsPerSize).toFixed(1)} cages · ${(probes / boardsPerSize).toFixed(1)} what-if steps`);
}

// ── 3. trace replay (logic_finish with the kenken branch) ──
/** The server: replay [cell, value, ms] from an empty board (values 0…n); the digits must equal the answer. */
function serverReplay(want: string, n: number, steps: [number, number, number][]): { good: boolean; endOk: boolean } {
  const cells = want.length;
  let marks = new Array<number>(cells).fill(0), lastT = 0;
  const enc = (m: number[]) => m.join('');
  for (const [i, v, t] of steps) {
    if (i < 0 || i >= cells || v < 0 || v > n || t < lastT - 2000) return { good: false, endOk: false };
    marks[i] = v; lastT = Math.max(lastT, t);
  }
  const good = enc(marks) === want;
  marks = new Array<number>(cells).fill(0);
  for (const [i, v, t] of steps) { if (t >= lastT) break; marks[i] = v; }
  return { good, endOk: good && enc(marks) !== want };
}
{
  let runs = 0;
  for (const n of k.KENKEN_SIZES) for (let s = 1; s <= 10; s++) {
    const g = k.generate(n, 77 + s);
    const p = { size: n, cages: g.cages };
    const want = k.encodeCells(g.answer);
    const rand = k.rng(s * 13 + n);
    const steps: [number, number, number][] = [];
    let t = 900;
    const board = new Array<number>(n * n).fill(0);
    const push = (c: number, v: number) => { steps.push([c, v, t]); board[c] = v; return k.isSolved(p, board); };
    let over = false;
    for (const st of k.solveSteps(p).steps) {
      t += 400 + Math.floor(rand() * 1800);
      // Now and then a wrong number first, then the right one typed over it (or the cell cleared first).
      if (rand() < 0.12) {
        if (push(st.cell, 1 + ((st.value) % n))) { over = true; break; }
        t += 600;
        if (rand() < 0.5) { push(st.cell, 0); t += 300; }
      }
      if (push(st.cell, st.value)) { over = true; break; }
    }
    void over;
    const r = serverReplay(want, n, steps);
    if (!r.good) fail(`${n}×${n} trace does not replay to the answer`);
    if (!r.endOk) fail(`${n}×${n} trace: the board was already solved before the last move`);
    const marks = new Array<number>(n * n).fill(0);
    for (const [i, v] of steps) marks[i] = v;
    if (!k.isSolved(p, marks)) fail(`${n}×${n} trace: isSolved says no`);
    if (serverReplay(want, n, steps.slice(0, -1)).good) fail(`${n}×${n} trace: a board missing a number replays as solved`);
    if (serverReplay(want, n, [...steps, [0, n + 1, t + 10]]).good) fail('a value above n was accepted');
    // Two numbers swapped in a row still breaks the answer.
    const sw = steps.slice(); const last = sw.length; sw.push([0, g.answer[1], t + 20], [1, g.answer[0], t + 30]);
    if (g.answer[0] !== g.answer[1] && serverReplay(want, n, sw).good) fail('a swapped pair was accepted');
    void last;
    runs++;
  }
  console.log(`trace: ${runs} move logs replay to the stored answer on the server's terms`);
}

// ── 4. pool file ──
if (poolFile) {
  const rows = [...readFileSync(poolFile, 'utf8').matchAll(/\('kenken', (\d+), (\d+), '([0-9]+)'\)/g)];
  for (const [, seed, size, answer] of rows) {
    const g = k.generate(Number(size), Number(seed));
    if (k.encodeCells(g.answer) !== answer) fail(`pool seed ${seed} does not rebuild`);
  }
  console.log(`pool: ${rows.length} rows rebuild`);
}

// ── 5. demo board ──
{
  const demo = k.generate(4, 20271221);
  const p = { size: 4, cages: demo.cages };
  const run = k.solveSteps(p, false);
  if (!run.solved) fail('demo board: the plain rules do not finish it');
  const marks = new Array<number>(16).fill(0);
  for (const s of run.steps) marks[s.cell] = s.value;
  if (!k.isSolved(p, marks)) fail('demo replay does not end solved');
  if (k.encodeCells(marks) !== k.encodeCells(demo.answer)) fail('demo replay ends off the answer');
  const rules = new Set(run.steps.map((s) => s.rule));
  console.log(`demo 4×4: ${run.steps.length} steps, ${demo.cages.map(k.cageLabel).join(' ')} · rules used: ${[...rules].join(', ')}`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all kenken checks passed');
