// 퍼즐의 게임이론 「카쿠로의 합 분할표」: the table of ways to write a sum with different digits, and how much of the
// boards our 카쿠로 serves (src/lib/kakuro.ts generate(), the function the game page calls) that table settles alone.
//
//   node scripts/game-theory/kakuro-partitions.ts                  # JSON on stdout
//   node scripts/game-theory/kakuro-partitions.ts --ts src/content/game-theory/data/kakuro-partitions.ts
//
// No player data. Part 1 is pure counting: every set of 2–9 different digits 1–9, grouped by size and sum.
// Part 2 builds boards from fixed seeds for each level and measures the candidates per white cell at three stages:
//   start    — any digit 1–9;
//   table    — digits used by some way of making the across sum ∩ digits used by some way of making the down sum
//              (the 합 분할표 read once per cell, nothing else);
//   solver   — the site's run solver (src/lib/kakuro.ts solveLogic): every run keeps only the digits that still fit
//              some way of making its sum, repeated until nothing changes. It finishes every served board.
import { KAKURO_LEVELS, combos, generate, runs, solveLogic } from '../../src/lib/kakuro.ts';
import { argOf, writeData } from './db.ts';

const TS_OUT = argOf('--ts');
const BOARDS = 200;
const r4 = (x: number) => Number(x.toFixed(4));

// ── Part 1: the table ──
const table = [];
let totalSets = 0;
for (let len = 2; len <= 9; len++) {
  const min = (len * (len + 1)) / 2, max = 45 - ((9 - len) * (10 - len)) / 2;
  const rows = [];
  for (let sum = min; sum <= max; sum++) {
    const sets = combos(len, sum);
    totalSets += sets.length;
    const union = [...new Set(sets.flat())].sort((a, b) => a - b);
    const common = union.filter((d) => sets.every((s) => s.includes(d)));
    rows.push({ sum, sets: sets.length, union, common, list: sets.length <= 4 ? sets.map((s) => s.join('')) : null });
  }
  table.push({ len, min, max, sums: rows.length, unique: rows.filter((r) => r.sets === 1).map((r) => r.sum), most: Math.max(...rows.map((r) => r.sets)), rows });
}

// ── Part 2: served boards ──
const levels = KAKURO_LEVELS.map(({ id, size }) => {
  let cells = 0, runCount = 0, uniqueRuns = 0, setsSum = 0;
  const lenHist: Record<number, number> = {};
  let candTable = 0, singleTable = 0, solved = 0;
  for (let s = 0; s < BOARDS; s++) {
    const { puzzle } = generate(size, 7000 + s);
    const rs = runs(puzzle);
    const unionOf = rs.map((r) => { const sets = combos(r.cells.length, r.sum); return new Set(sets.flat()); });
    for (const r of rs) {
      runCount++;
      lenHist[r.cells.length] = (lenHist[r.cells.length] ?? 0) + 1;
      const k = combos(r.cells.length, r.sum).length;
      setsSum += k;
      if (k === 1) uniqueRuns++;
    }
    const of: number[][] = Array.from({ length: size * size }, () => []);
    rs.forEach((r, k) => { for (const c of r.cells) of[c].push(k); });
    for (let i = 0; i < size * size; i++) {
      if (puzzle.black[i]) continue;
      cells++;
      let cand = 0;
      for (let d = 1; d <= 9; d++) if (of[i].every((k) => unionOf[k].has(d))) cand++;
      candTable += cand;
      if (cand === 1) singleTable++;
    }
    if (solveLogic(puzzle).solved) solved++;
  }
  return {
    id, size, boards: BOARDS,
    whitePerBoard: r4(cells / BOARDS), runsPerBoard: r4(runCount / BOARDS),
    uniqueRunShare: r4(uniqueRuns / runCount), setsPerRun: r4(setsSum / runCount),
    runLength: Object.fromEntries(Object.entries(lenHist).map(([k, v]) => [k, r4(v / runCount)])),
    candidates: { start: 9, table: r4(candTable / cells), solver: 1 },
    singleAfterTable: r4(singleTable / cells),
    solvedShare: r4(solved / BOARDS),
  };
});

const data = { totalSets, table, seeds: '7000 + i', levels };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/kakuro-partitions.ts', 'KAKURO_GT', data, 'Part 1 counts digit sets; part 2 uses boards from src/lib/kakuro.ts generate(); no player data.');
else console.log(JSON.stringify({ totalSets, table: table.map((t) => ({ len: t.len, min: t.min, max: t.max, unique: t.unique, most: t.most })), levels }, null, 2));
