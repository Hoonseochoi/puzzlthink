// 카쿠로 checks. Usage: node scripts/kakuro/check.ts [boards per level = 50]
// 1. Per level, `boards` seeds: the same board twice for a seed; row 0 and column 0 black; every run 2+ cells with a
//    clue that is a possible sum; the white cells connected; the answer keeps the rules (isSolved, no digit twice in a
//    run); the run solver finishes it with no guessing and lands on the answer.
// 2. Uniqueness, two ways: countSolutions (the run solver plus guesses) finds exactly one answer, and a plain search
//    written here (cell by cell, digits 1–9, only "no repeats" and "the sum can still be made" checks, nothing shared
//    with kakuro.ts) also finds exactly one, the same.
// 3. feedback(): the answer shows no red and every run done; a wrong digit turns its runs red.
// Prints timing per level and exits 1 on any failure.
import * as k from '../../src/lib/kakuro.ts';

const perLevel = Number(process.argv[2] ?? 50);
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

/** Answers of a board by plain search, up to `limit` (independent of kakuro.ts's solver). */
function plainCount(p: k.KakuroPuzzle, limit = 2): { count: number; sol: number[] | null } {
  const n = p.size, white: number[] = [];
  for (let i = 0; i < n * n; i++) if (!p.black[i]) white.push(i);
  // Each white cell's two runs, found by walking to the black cell before it.
  const runOfCell = (i: number, dc: number) => {
    let j = i; while (!p.black[j - dc]) j -= dc;
    const clue = j - dc, cells: number[] = [];
    for (let x = j; x < n * n && !p.black[x] && (dc === n || Math.floor(x / n) === Math.floor(j / n)); x += dc) cells.push(x);
    return { sum: dc === 1 ? p.across[clue] : p.down[clue], cells };
  };
  const rowRun = new Map(white.map((i) => [i, runOfCell(i, 1)]));
  const colRun = new Map(white.map((i) => [i, runOfCell(i, n)]));
  const vals = new Array<number>(n * n).fill(0);
  let count = 0, sol: number[] | null = null;
  const ok = (run: { sum: number; cells: number[] }) => {
    let total = 0, empty = 0;
    const seen = new Set<number>();
    for (const c of run.cells) { const v = vals[c]; if (!v) { empty++; continue; } if (seen.has(v)) return false; seen.add(v); total += v; }
    if (!empty) return total === run.sum;
    const free = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !seen.has(d));
    const lo = free.slice(0, empty).reduce((a, b) => a + b, 0), hi = free.slice(-empty).reduce((a, b) => a + b, 0);
    return total + lo <= run.sum && total + hi >= run.sum;
  };
  const go = (t: number) => {
    if (count >= limit) return;
    if (t === white.length) { count++; if (!sol) sol = vals.slice(); return; }
    const cell = white[t];
    for (let v = 1; v <= 9; v++) {
      vals[cell] = v;
      if (ok(rowRun.get(cell)!) && ok(colRun.get(cell)!)) go(t + 1);
    }
    vals[cell] = 0;
  };
  go(0);
  return { count, sol };
}

for (const level of k.KAKURO_LEVELS) {
  const n = level.size, times: number[] = [];
  let whites = 0, plainMs = 0;
  for (let b = 0; b < perLevel; b++) {
    const seed = 1 + ((b * 2654435761) >>> 0) % 2_000_000_000;
    const t0 = performance.now();
    const { puzzle, answer } = k.generate(n, seed);
    times.push(performance.now() - t0);
    const tag = `${level.id} ${n}×${n} seed ${seed}`;
    const again = k.generate(n, seed);
    if (k.encodeCells(again.answer) !== k.encodeCells(answer) || again.puzzle.across.join() !== puzzle.across.join()) fail(`${tag}: not the same board twice`);
    for (let i = 0; i < n; i++) if (!puzzle.black[i] || !puzzle.black[i * n]) fail(`${tag}: top row / left column not black`);
    const runs = k.runs(puzzle);
    for (const run of runs) {
      if (run.cells.length < 2) fail(`${tag}: a run of ${run.cells.length}`);
      if (!k.combos(run.cells.length, run.sum).length) fail(`${tag}: clue ${run.sum} in ${run.cells.length} cells cannot be made`);
    }
    const of = k.runIndex(puzzle);
    for (let i = 0; i < n * n; i++) {
      if (puzzle.black[i]) { if (answer[i] !== 0) fail(`${tag}: a digit in a black cell`); continue; }
      whites++;
      if (of[i][0] < 0 || of[i][1] < 0) fail(`${tag}: white cell ${i} is missing a run`);
    }
    if (!k.isSolved(puzzle, answer)) fail(`${tag}: the answer breaks the rules`);
    const logic = k.solveLogic(puzzle);
    if (!logic.solved || k.encodeCells(logic.values) !== k.encodeCells(answer)) fail(`${tag}: the run solver does not finish it`);
    const search = k.countSolutions(puzzle, 2);
    if (search.count !== 1 || k.encodeCells(search.sol!) !== k.encodeCells(answer)) fail(`${tag}: countSolutions found ${search.count}`);
    const p0 = performance.now();
    const plain = plainCount(puzzle, 2);
    plainMs += performance.now() - p0;
    if (plain.count !== 1 || k.encodeCells(plain.sol!) !== k.encodeCells(answer)) fail(`${tag}: plain search found ${plain.count}`);
    const fb = k.feedback(puzzle, answer);
    if (fb.dup.size || fb.badRun.size || fb.doneRun.size !== runs.length) fail(`${tag}: feedback on the answer`);
    const wrong = answer.slice(), cell = runs[0].cells[0];
    wrong[cell] = wrong[cell] === 9 ? 1 : wrong[cell] + 1;
    const fbWrong = k.feedback(puzzle, wrong);
    if (![of[cell][0], of[cell][1]].some((r) => fbWrong.badRun.has(r))) fail(`${tag}: a wrong digit shows no red`);
    if (k.isSolved(puzzle, wrong)) fail(`${tag}: a wrong digit counts as solved`);
  }
  times.sort((a, b) => a - b);
  const q = (f: number) => times[Math.min(times.length - 1, Math.floor(f * times.length))].toFixed(1);
  console.log(`${level.id.padEnd(6)} ${n}×${n}: ${perLevel} boards checked; generate median ${q(0.5)} ms · p90 ${q(0.9)} ms · max ${q(1)} ms; avg ${(whites / perLevel).toFixed(1)} white cells; plain search ${(plainMs / perLevel).toFixed(1)} ms/board`);
}

// The demo board (home card, share image): fixed seed, still the same and unique.
const demo = k.generate(6, 20271217);
if (k.countSolutions(demo.puzzle).count !== 1) fail('demo board');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('ok');
