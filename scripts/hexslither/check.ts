// 육각 슬리더링크 checks: the solver against a brute force, generated boards are unique and solved, and a recorded
// move log replays on the server's terms (logic_finish's default branch + logic_marks_ok: line = '1', ✕ = '0') to the
// stored answer.
// Usage: node scripts/hexslither/check.ts [boards per size = 30] [pool.sql to verify]
// 1. Brute force: on ⬡2 and ⬡3, every in/out colouring gives a line set; an independent edge check (every dot 0 or 2
//    lines, one connected loop) decides which are loops. Random clue sets: countSolutions and isSolved agree with the
//    brute force, and a board the step solver finishes has exactly one loop.
// 2. Generator: per size, `boards` seeds → the same board twice, exactly one loop by search, the step solver finishes
//    it within the size's budget, the answer is a loop that meets every clue, the pool string has one digit per side.
// 3. Trace: a person-like move log (lines, ✕ marks, a wrong line erased, a drag) replayed the way logic_finish does
//    (values 0–2, times never back) reaches the pool answer, and the board before the last line does not.
// 4. With a pool file: every row's answer rebuilds the board for its seed.
// 5. Demo board (home card, guide, replay: ⬡4 seed 20271212): the plain rules finish it, and replaying the solver's
//    colour steps as side marks ends on the answer.
import { readFileSync } from 'node:fs';
import * as h from '../../src/lib/hexslither.ts';

const boardsPerSize = Number(process.argv[2] ?? 30);
const poolFile = process.argv[3];
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

/** Independent loop test on a line set: every dot has 0 or 2 lines, at least one line, all lines connected. */
function isLoop(g: h.HexGeometry, lines: number[]): boolean {
  const deg = new Array<number>(g.verts.length).fill(0);
  let first = -1, count = 0;
  lines.forEach((v, e) => { if (v === 1) { deg[g.edges[e].u]++; deg[g.edges[e].v]++; count++; if (first < 0) first = e; } });
  if (!count || deg.some((d) => d !== 0 && d !== 2)) return false;
  const seen = new Set<number>([first]), stack = [first];
  while (stack.length) {
    const e = stack.pop()!;
    for (const v of [g.edges[e].u, g.edges[e].v]) for (const f of g.vertEdges[v]) if (lines[f] === 1 && !seen.has(f)) { seen.add(f); stack.push(f); }
  }
  return seen.size === count;
}
/** The number of lines round each cell. */
const countsOf = (g: h.HexGeometry, lines: number[]) => g.cellEdges.map((es) => es.filter((e) => lines[e] === 1).length);

// ── 1. brute force ──
{
  const rand = h.rng(777);
  let boards = 0, agree = 0;
  for (const size of [2, 3]) {
    const g = h.geometry(size), n = g.cells.length;
    const loops: { lines: number[]; counts: number[] }[] = [];
    for (let mask = 1; mask < 1 << n; mask++) {
      const col = Array.from({ length: n }, (_, i) => ((mask >> i) & 1 ? 1 : 2));
      const lines = g.edges.map((e) => ((e.b < 0 ? 2 : col[e.b]) !== col[e.a] ? 1 : 0));
      if (isLoop(g, lines)) loops.push({ lines, counts: countsOf(g, lines) });
    }
    if (size === 2 && loops.length < 10) fail(`⬡2 has only ${loops.length} loops`);
    for (let t = 0; t < (size === 2 ? 300 : 120); t++) {
      // clues taken from a real loop (so most boards have answers), some random
      const base = loops[Math.floor(rand() * loops.length)];
      const keep = 0.2 + rand() * 0.6;
      const clues = base.counts.map((k) => (rand() < keep ? (rand() < 0.08 ? Math.floor(rand() * 7) : k) : -1));
      const match = loops.filter((l) => l.counts.every((k, i) => clues[i] < 0 || clues[i] === k));
      const p = { size, clues };
      const got = h.countSolutions(p, 1e9, 1e9);
      boards++;
      if (got.count !== match.length) fail(`⬡${size} board ${t}: countSolutions ${got.count}, brute force ${match.length}`);
      else agree++;
      for (const l of match.slice(0, 3)) if (!h.isSolved(p, l.lines)) fail(`⬡${size} board ${t}: isSolved rejects a real loop`);
      const off = base.lines.slice(); off[0] = off[0] ? 0 : 1;
      if (h.isSolved(p, off) && !match.some((l) => l.lines.every((v, e) => v === off[e]))) fail(`⬡${size} board ${t}: isSolved accepts a non-answer`);
      const run = h.solveSteps(p, true);
      if (run.solved && match.length !== 1) fail(`⬡${size} board ${t}: the step solver finished a board with ${match.length} loops`);
      if (run.solved && !match[0].lines.every((v, e) => v === h.edgesOf(size, run.colors)[e])) fail(`⬡${size} board ${t}: the step solver found another loop`);
    }
  }
  console.log(`brute force: ${agree}/${boards} boards agree`);
}

// ── 2. generator ──
const LADDER: Record<number, { probes: number }> = { 4: { probes: 0 }, 5: { probes: 0 }, 6: { probes: 2 } };
const pool: { size: number; seed: number; clues: number[]; answer: number[] }[] = [];
for (const size of h.HEX_SIZES) {
  const g = h.geometry(size);
  const times: number[] = [];
  let probes = 0, clueCount = 0;
  for (let b = 0; b < boardsPerSize; b++) {
    const seed = 9000 + size * 1000 + b;
    const t0 = performance.now();
    const gen = h.generate(size, seed);
    times.push(performance.now() - t0);
    const again = h.generate(size, seed);
    if (again.clues.join() !== gen.clues.join()) fail(`⬡${size} seed ${seed}: not deterministic`);
    if (gen.answer.length !== g.edges.length || h.encodeEdges(gen.answer).length !== g.edges.length) fail(`⬡${size} seed ${seed}: answer length`);
    if (!isLoop(g, gen.answer)) fail(`⬡${size} seed ${seed}: answer is not one loop`);
    const counts = countsOf(g, gen.answer);
    if (gen.clues.some((k, i) => k >= 0 && k !== counts[i])) fail(`⬡${size} seed ${seed}: a clue does not match its loop`);
    if (!h.isSolved({ size, clues: gen.clues }, gen.answer)) fail(`⬡${size} seed ${seed}: isSolved rejects the answer`);
    const sols = h.countSolutions({ size, clues: gen.clues }, 2, 2_000_000);
    if (sols.capped || sols.count !== 1) fail(`⬡${size} seed ${seed}: ${sols.count} loops${sols.capped ? ' (capped)' : ''}`);
    const run = h.solveSteps({ size, clues: gen.clues }, LADDER[size].probes > 0, LADDER[size].probes);
    if (!run.solved) fail(`⬡${size} seed ${seed}: the step solver does not finish it`);
    probes += run.probes;
    clueCount += gen.clues.filter((k) => k >= 0).length;
    pool.push({ size, seed, clues: gen.clues, answer: gen.answer });
  }
  times.sort((a, b) => a - b);
  console.log(`⬡${size}: ${boardsPerSize} boards, ${g.cells.length} cells ${g.edges.length} sides, median ${times[times.length >> 1].toFixed(0)} ms, max ${times[times.length - 1].toFixed(0)} ms, clues ${(clueCount / boardsPerSize).toFixed(1)}, what-ifs ${(probes / boardsPerSize).toFixed(1)}`);
}

// ── 3. trace replay (logic_finish, default branch) ──
/** The server: replay [side, value, ms] from an empty board (values 0–2); line = '1', anything else = '0'. */
function serverReplay(want: string, sides: number, steps: [number, number, number][]): boolean {
  const marks = new Array<number>(sides).fill(0);
  let last = 0;
  for (const [i, v, t] of steps) {
    if (i < 0 || i >= sides || v < 0 || v > 2 || t < last) return false;
    marks[i] = v; last = t;
  }
  return marks.map((m) => (m === 1 ? '1' : '0')).join('') === want;
}
{
  const rand = h.rng(31337);
  let runs = 0;
  for (const b of pool.filter((_, i) => i % 3 === 0)) {
    const g = h.geometry(b.size), want = h.encodeEdges(b.answer);
    const steps: [number, number, number][] = [];
    let t = 0;
    const order = b.answer.map((_, e) => e).sort(() => rand() - 0.5);
    for (const e of order) {
      t += 200 + Math.floor(rand() * 900);
      if (b.answer[e]) {
        if (rand() < 0.1) { steps.push([e, 2, t]); t += 150; } // ✕ first, then fixed
        steps.push([e, 1, t]);
      } else if (rand() < 0.5) steps.push([e, 2, t]);
      else if (rand() < 0.1) { steps.push([e, 1, t]); t += 300; steps.push([e, 0, t]); } // a wrong line erased
    }
    // the final move must be a line so the "one short" test below means something
    const lastLine = steps.map((s, i) => [s, i] as const).filter(([s]) => s[1] === 1 && b.answer[s[0]] === 1).pop()!;
    steps.push(steps.splice(lastLine[1], 1)[0]);
    steps[steps.length - 1][2] = t + 100;
    runs++;
    if (!serverReplay(want, g.edges.length, steps)) fail(`⬡${b.size} seed ${b.seed}: trace does not replay to the answer`);
    if (serverReplay(want, g.edges.length, steps.slice(0, -1))) fail(`⬡${b.size} seed ${b.seed}: one line short replays as solved`);
    if (serverReplay(want, g.edges.length, [...steps, [0, 3, t + 200]])) fail('a value above 2 was accepted');
    const marks = new Array<number>(g.edges.length).fill(0);
    for (const [i, v] of steps) marks[i] = v;
    if (!h.isSolved({ size: b.size, clues: b.clues }, marks)) fail(`⬡${b.size} seed ${b.seed}: the client does not call the traced board solved`);
  }
  console.log(`trace: ${runs} move logs replay to the stored answer on the server's terms`);
}

// ── 4. pool file ──
if (poolFile) {
  const rows = [...readFileSync(poolFile, 'utf8').matchAll(/\('hexslither', (\d+), (\d+), '([01]+)'\)/g)];
  for (const [, seed, size, answer] of rows) {
    const g = h.generate(Number(size), Number(seed));
    if (h.encodeEdges(g.answer) !== answer) fail(`pool seed ${seed} does not rebuild`);
  }
  console.log(`pool: ${rows.length} rows rebuild`);
}

// ── 5. demo board ──
{
  const demo = h.generate(4, 20271212), g = h.geometry(4);
  const p = { size: 4, clues: demo.clues };
  const run = h.solveSteps(p, false);
  if (!run.solved) fail('demo board needs a "what if"');
  const col = new Int8Array(g.cells.length), marks = new Array<number>(g.edges.length).fill(0);
  let frames = 0;
  for (const s of run.steps) {
    col[s.cell] = s.color;
    for (const e of g.cellEdges[s.cell]) {
      const ed = g.edges[e], nb = ed.a === s.cell ? ed.b : ed.a, v = nb < 0 ? 2 : col[nb];
      if (v) marks[e] = v !== s.color ? 1 : 2;
    }
    frames++;
  }
  if (!h.isSolved(p, marks)) fail('demo replay does not end solved');
  if (h.encodeEdges(marks) !== h.encodeEdges(demo.answer)) fail('demo replay ends off the answer');
  console.log(`demo: ⬡4 seed 20271212 solved in ${frames} plain steps, ${demo.clues.filter((k) => k >= 0).length} clues`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all hex slitherlink checks passed');
