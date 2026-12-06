// Every number in the data tables of 스도쿠 연구소, recomputed from scratch.
//
//   node scripts/sudoku-lab/stats.ts            # writes src/content/sudoku-lab/data/stats.ts (a few minutes)
//
// Exact counts (no sampling): killer cage combinations, sandwich sums over all 9! rows, all 4×4 grids and the fewest
// givens a unique 4×4 puzzle can have, all 6×6 grids.
// Sampled with a fixed seed (rerunning gives the same numbers): 1,000 random minimal 9×9 puzzles graded by technique,
// 500 minimal 6×6 puzzles, minimal givens per variant, random jigsaw layouts, dot and bar counts in random grids,
// windoku's hidden regions.
// "Minimal" = givens removed one at a time in random order while the solution stays unique, until none can go.
import { writeFileSync } from 'node:fs';
import { rng, solve, minimiseGivens, randomGrid, cageCombos, classicGroups, digitsOf, solvesWithoutGuessing, type Spec } from './engine.ts';
import { grade, TECHNIQUES } from './grader.ts';
import { BUILDERS, buildClassic, buildWindoku, randomRegions, type VariantId } from './variants.ts';
import { rowsCols, regionGroups } from './engine.ts';

const OUT = 'src/content/sudoku-lab/data/stats.ts';
const log = (...a: unknown[]) => console.error(...a);
const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

// ─── 1. Killer cage combinations (exact) ───
const killer = { byCells: [] as { cells: number; sums: { sum: number; combos: number; only?: number[] }[] }[] };
for (let k = 2; k <= 9; k++) {
  const sums: { sum: number; combos: number; only?: number[] }[] = [];
  const lo = (k * (k + 1)) / 2, hi = (k * (19 - k)) / 2;
  for (let s = lo; s <= hi; s++) {
    const c = cageCombos(k, s, 9);
    sums.push(c.length === 1 ? { sum: s, combos: 1, only: digitsOf(c[0]) } : { sum: s, combos: c.length });
  }
  killer.byCells.push({ cells: k, sums });
}
log('killer combos done');

// ─── 2. Sandwich sums over every arrangement of 1–9 in a line (exact) ───
const sandwichCount = Array(36).fill(0);
const perm = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const heap = (n: number) => {
  if (n === 1) {
    const a = perm.indexOf(1), b = perm.indexOf(9);
    let s = 0;
    for (let t = Math.min(a, b) + 1; t < Math.max(a, b); t++) s += perm[t];
    sandwichCount[s]++;
    return;
  }
  for (let i = 0; i < n - 1; i++) { heap(n - 1); const j = n % 2 ? 0 : i; [perm[j], perm[n - 1]] = [perm[n - 1], perm[j]]; }
  heap(n - 1);
};
heap(9);
// For each sum: how many cells can be between 1 and 9 (sets of distinct digits from 2–8 with that sum)
const sandwichSets = Array.from({ length: 36 }, (_, s) => {
  const lens: number[] = [];
  for (let k = 0; k <= 7; k++) {
    let n = 0;
    const rec = (start: number, left: number, acc: number) => { if (!left) { if (acc === s) n++; return; } for (let d = start; d <= 8; d++) rec(d + 1, left - 1, acc + d); };
    rec(2, k, 0);
    if (n) lens.push(k);
  }
  return lens;
});
const sandwich = { total: 362880, counts: sandwichCount as number[], lengths: sandwichSets };
log('sandwich done');

// ─── 3. Small grids (exact) ───
const spec4: Spec = { rows: 4, cols: 4, n: 4, active: Array(16).fill(true), groups: classicGroups(4, 2, 2), givens: Array(16).fill(0) };
const all4: number[][] = [];
{
  const cells = Array.from({ length: 16 }, (_, i) => i);
  const v = Array(16).fill(0);
  const ok = (i: number, d: number) => spec4.groups.every((g) => !g.includes(i) || g.every((c) => c === i || v[c] !== d));
  const rec = (k: number) => { if (k === 16) { all4.push(v.slice()); return; } for (let d = 1; d <= 4; d++) if (ok(cells[k], d)) { v[k] = d; rec(k + 1); v[k] = 0; } };
  rec(0);
}
// fewest givens for a unique 4×4 puzzle: try every set of k cells on every grid
const fewest4 = (() => {
  for (let k = 1; k <= 6; k++) {
    let found = 0;
    const subsets: number[][] = [];
    const rec = (start: number, acc: number[]) => { if (acc.length === k) { subsets.push(acc.slice()); return; } for (let i = start; i < 16; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); } };
    rec(0, []);
    for (const grid of all4) for (const sub of subsets) {
      const givens = Array(16).fill(0);
      for (const i of sub) givens[i] = grid[i];
      if (solve({ ...spec4, givens }, { limit: 2 }).count === 1) found++;
    }
    if (found) return { givens: k, puzzles: found };
  }
  return null;
})();
// 6×6: fix the first row as 1 2 3 4 5 6, count completions, multiply by 6! (relabelling digits)
const spec6: Spec = { rows: 6, cols: 6, n: 6, active: Array(36).fill(true), groups: classicGroups(6, 2, 3), givens: [1, 2, 3, 4, 5, 6, ...Array(30).fill(0)] };
const completions6 = solve(spec6, { limit: 1e7 }).count;
const small = { grids4: all4.length, fewest4, completions6, grids6: completions6 * 720 };
log('small grids', small);

// ─── 4. Classic 9×9: 1,000 minimal puzzles, graded ───
const N9 = 1000;
const r9 = rng(9001);
const spec9: Spec = { rows: 9, cols: 9, n: 9, active: Array(81).fill(true), groups: classicGroups(9, 3, 3), givens: Array(81).fill(0) };
const classicRows: { clues: number; level: number }[] = [];
const techniqueUse = Object.fromEntries(TECHNIQUES.map((t) => [t, 0])) as Record<string, number>;
for (let k = 0; k < N9; k++) {
  const sol = randomGrid(spec9, r9)!;
  const g = minimiseGivens(spec9, sol, r9);
  const gr = grade(g, 9, 3, 3);
  classicRows.push({ clues: g.filter(Boolean).length, level: gr.level });
  for (const t of TECHNIQUES) if (gr.uses[t]) techniqueUse[t]++;
  if (k % 100 === 99) log('classic', k + 1);
}
const clueHist: Record<number, number[]> = {}; // clues → count per level 1..7
for (const row of classicRows) { (clueHist[row.clues] ??= Array(7).fill(0))[row.level - 1]++; }
const levelCount = Array(7).fill(0);
for (const row of classicRows) levelCount[row.level - 1]++;
const classic = {
  puzzles: N9,
  clues: { min: Math.min(...classicRows.map((x) => x.clues)), max: Math.max(...classicRows.map((x) => x.clues)), mean: round(mean(classicRows.map((x) => x.clues))) },
  /** Puzzles whose hardest technique is each level (index 0 = naked single … 6 = beyond). */
  hardest: levelCount,
  /** Puzzles that used each technique at least once. */
  used: TECHNIQUES.map((t) => techniqueUse[t]),
  /** clue count → puzzles per hardest level. */
  byClues: Object.entries(clueHist).map(([c, lv]) => ({ clues: Number(c), levels: lv })).sort((a, b) => a.clues - b.clues),
  /** Mean clue count per hardest level (null when no puzzle). */
  meanCluesByLevel: Array.from({ length: 7 }, (_, l) => { const xs = classicRows.filter((x) => x.level === l + 1).map((x) => x.clues); return xs.length ? round(mean(xs)) : null; }),
};
log('classic done', classic.hardest);

// ─── 5. 6×6: 500 minimal puzzles ───
const r6 = rng(6006);
const six: number[] = [];
const sixLevels = Array(7).fill(0);
const spec6e: Spec = { ...spec6, givens: Array(36).fill(0) };
for (let k = 0; k < 500; k++) {
  const sol = randomGrid(spec6e, r6)!;
  const g = minimiseGivens(spec6e, sol, r6);
  six.push(g.filter(Boolean).length);
  sixLevels[grade(g, 6, 2, 3).level - 1]++;
}
const mini6 = { puzzles: 500, min: Math.min(...six), max: Math.max(...six), mean: round(mean(six)), hardest: sixLevels };
log('6x6 done', mini6);

// ─── 6. Minimal givens per variant ───
const SAMPLES: Partial<Record<VariantId, number>> = { samurai: 8, sandwich: 12, jigsaw: 30 };
const variantGivens: Record<string, { samples: number; min: number; max: number; mean: number; zero: number; noGuess: number }> = {};
for (const id of ['classic', 'x', 'windoku', 'jigsaw', 'odd-even', 'thermo', 'arrow', 'sandwich', 'consecutive', 'kropki', 'inequality', 'killer', 'samurai'] as VariantId[]) {
  const t = Date.now();
  const r = rng(1234 + id.length * 17 + id.charCodeAt(0));
  const counts: number[] = [];
  let noGuess = 0;
  const want = SAMPLES[id] ?? 40;
  for (let tries = 0; counts.length < want && tries < want * 5; tries++) {
    const b = BUILDERS[id](r);
    if (!b) continue;
    const g = minimiseGivens(b.spec, b.solution, r);
    counts.push(g.filter(Boolean).length);
    if (solvesWithoutGuessing({ ...b.spec, givens: g })) noGuess++;
  }
  variantGivens[id] = { samples: counts.length, min: Math.min(...counts), max: Math.max(...counts), mean: round(mean(counts)), zero: counts.filter((x) => x === 0).length, noGuess };
  log(id, variantGivens[id], `${Date.now() - t} ms`);
}

// ─── 7. Jigsaw: how many random region layouts can be filled at all ───
const jig: { swaps: number; layouts: number; fillable: number; impossible: number; undecided: number }[] = [];
for (const swaps of [5, 20, 40, 80]) {
  const r = rng(4040 + swaps);
  let fillable = 0, impossible = 0, undecided = 0;
  const L = 200;
  for (let k = 0; k < L; k++) {
    const regions = randomRegions(r, swaps);
    const spec: Spec = { rows: 9, cols: 9, n: 9, active: Array(81).fill(true), groups: [...rowsCols(9), ...regionGroups(regions)], givens: Array(81).fill(0) };
    const res = solve(spec, { limit: 1, maxNodes: 2_000_000 });
    if (res.count) fillable++; else if (res.aborted) undecided++; else impossible++;
  }
  jig.push({ swaps, layouts: L, fillable, impossible, undecided });
  log('jigsaw', swaps, fillable, impossible);
}

// ─── 8. Dots and bars in random grids ───
const rDots = rng(777);
let white = 0, black = 0, ratio12 = 0;
const G = 1000;
for (let k = 0; k < G; k++) {
  const b = buildClassic(rDots)!;
  const v = b.solution;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    if (r + dr > 8 || c + dc > 8) continue;
    const x = v[r * 9 + c], y = v[(r + dr) * 9 + c + dc];
    const isRatio = x === 2 * y || y === 2 * x, isCons = Math.abs(x - y) === 1;
    if (isRatio && isCons) ratio12++;
    if (isRatio) black++; else if (isCons) white++;
  }
}
const dots = { grids: G, pairs: 144, white: round(white / G), black: round(black / G), oneTwo: round(ratio12 / G), bars: round((white + ratio12) / G) };
log('dots', dots);

// ─── 9. Windoku: the five hidden regions hold 1–9 in every grid ───
const rWin = rng(55);
const hidden = [
  [[1, 2, 3], [0, 4, 8]], [[5, 6, 7], [0, 4, 8]], [[0, 4, 8], [1, 2, 3]], [[0, 4, 8], [5, 6, 7]], [[0, 4, 8], [0, 4, 8]],
].map(([rs, cs]) => rs.flatMap((r) => cs.map((c) => r * 9 + c)));
let winGrids = 0, winOk = 0;
for (let k = 0; k < 300; k++) {
  const b = buildWindoku(rWin)!;
  winGrids++;
  if (hidden.every((g) => new Set(g.map((c) => b.solution[c])).size === 9)) winOk++;
}
const windoku = { grids: winGrids, allHiddenRegionsComplete: winOk };
log('windoku', windoku);

const data = { generated: '2026-12-07', killer, sandwich, small, classic, mini6, variantGivens, jigsaw: jig, dots, windoku };
writeFileSync(OUT, `// GENERATED by scripts/sudoku-lab/stats.ts — do not edit by hand. Regenerate with:
//   node scripts/sudoku-lab/stats.ts
// Exact counts and fixed-seed samples; see the script header for what each block measures.
export const STATS = ${JSON.stringify(data)} as const;
`);
log(`wrote ${OUT}`);
