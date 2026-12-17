// 퍼즐의 게임이론 「켄켄은 제약 전파 퍼즐이다」: what the Latin-square rule and the cage arithmetic each take away, on the
// boards our 켄켄 serves (src/lib/kenken.ts generate(), the function the practice page calls).
//
//   node scripts/game-theory/kenken-propagation.ts                 # JSON on stdout
//   node scripts/game-theory/kenken-propagation.ts --ts src/content/game-theory/data/kenken-propagation.ts
//
// No player data.
// Part 1: how many Latin squares (grids with every number once per row and column) exist for N = 4, 5, 6, by search:
//   4 and 5 counted whole; 6 counted as reduced squares (first row and column 1…N in order) × N!·(N−1)!.
// Part 2: two-cell cages on a 6×6 board — for each operation and target, the unordered pairs that make it.
// Part 3: boards from fixed seeds, candidates per cell after
//   cage   — each cage on its own (every cell keeps the numbers some filling of its cage uses), no rows or columns;
//   line   — rows and columns on their own: nothing (every number fits an empty line), so we skip it;
//   both   — cages, placed numbers struck from their lines, and "a number with one place left in a line", repeated to a
//            fixed point (no what-ifs);
// and the site's step solver (solveSteps) for its decisions by rule and its what-ifs.
import { KENKEN_SIZES, cageHolds, generate, lines, solveSteps, type Cage, type KenRule } from '../../src/lib/kenken.ts';
import { argOf, writeData } from './db.ts';

const TS_OUT = argOf('--ts');
const BOARDS = 200;
const r4 = (x: number) => Number(x.toFixed(4));
const bit = (v: number) => 1 << v;
const popcount = (m: number) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
const vals = (m: number, n: number) => { const o: number[] = []; for (let v = 1; v <= n; v++) if (m & bit(v)) o.push(v); return o; };

// ── Part 1: Latin squares ──
function countLatin(n: number, reduced: boolean): number {
  const g = new Int8Array(n * n), rowUsed = new Int32Array(n), colUsed = new Int32Array(n);
  let count = 0;
  const put = (i: number, v: number, on: boolean) => { const r = Math.floor(i / n), c = i % n; if (on) { rowUsed[r] |= bit(v); colUsed[c] |= bit(v); g[i] = v; } else { rowUsed[r] &= ~bit(v); colUsed[c] &= ~bit(v); g[i] = 0; } };
  let start = 0;
  if (reduced) { for (let k = 0; k < n; k++) { put(k, k + 1, true); if (k) put(k * n, k + 1, true); } start = n + 1; }
  const go = (i: number) => {
    if (i === n * n) { count++; return; }
    const r = Math.floor(i / n), c = i % n;
    if (reduced && c === 0) { go(i + 1); return; }
    for (let v = 1; v <= n; v++) {
      if ((rowUsed[r] | colUsed[c]) & bit(v)) continue;
      put(i, v, true); go(i + 1); put(i, v, false);
    }
  };
  go(start);
  return count;
}
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const latin = [4, 5, 6].map((n) => {
  const red = countLatin(n, true);
  const total = red * fact(n) * fact(n - 1);
  if (n <= 5 && countLatin(n, false) !== total) throw new Error('latin count mismatch');
  return { n, reduced: red, total };
});

// ── Part 2: two-cell cages on 6×6 ──
const N6 = 6;
const twoCell: { op: string; target: number; pairs: string[] }[] = [];
for (const op of ['+', '-', '×', '÷'] as const) {
  const by = new Map<number, string[]>();
  for (let a = 1; a <= N6; a++) for (let b = a + 1; b <= N6; b++) {
    const t = op === '+' ? a + b : op === '-' ? b - a : op === '×' ? a * b : b % a === 0 ? b / a : -1;
    if (t < 0) continue;
    by.set(t, [...(by.get(t) ?? []), `${a}·${b}`]);
  }
  for (const [target, pairs] of [...by.entries()].sort((x, y) => x[0] - y[0])) twoCell.push({ op, target, pairs });
}

// ── Part 3: served boards ──
function pruneCage(n: number, cage: Cage, dom: Int32Array): boolean {
  const cells = cage.cells, k = cells.length, allowed = new Array<number>(k).fill(0), v = new Array<number>(k).fill(0);
  const rows = cells.map((c) => Math.floor(c / n)), cols = cells.map((c) => c % n);
  const go = (j: number) => {
    if (j === k) { if (cageHolds(cage, v)) for (let q = 0; q < k; q++) allowed[q] |= bit(v[q]); return; }
    for (const x of vals(dom[cells[j]], n)) {
      let clash = false;
      for (let q = 0; q < j; q++) if (v[q] === x && (rows[q] === rows[j] || cols[q] === cols[j])) { clash = true; break; }
      if (clash) continue;
      v[j] = x; go(j + 1);
    }
  };
  go(0);
  let changed = false;
  for (let q = 0; q < k; q++) { const next = dom[cells[q]] & allowed[q]; if (next !== dom[cells[q]]) { dom[cells[q]] = next; changed = true; } }
  return changed;
}
function fixedPoint(n: number, cages: Cage[], dom: Int32Array): boolean {
  const L = lines(n);
  for (let changed = true; changed;) {
    changed = false;
    for (const cage of cages) if (pruneCage(n, cage, dom)) changed = true;
    for (const line of L) {
      for (const i of line) {
        if (!dom[i]) return false;
        if (popcount(dom[i]) !== 1) continue;
        for (const j of line) if (j !== i && dom[j] & dom[i]) { dom[j] &= ~dom[i]; changed = true; }
      }
      for (let x = 1; x <= n; x++) {
        const at = line.filter((i) => dom[i] & bit(x));
        if (!at.length) return false;
        if (at.length === 1 && dom[at[0]] !== bit(x)) { dom[at[0]] = bit(x); changed = true; }
      }
    }
  }
  return true;
}

const RULES: KenRule[] = ['given', 'cage', 'single', 'hidden', 'probe'];
const sizes = KENKEN_SIZES.map((n) => {
  const N = n * n, full = (bit(n + 1) - 1) & ~1;
  let candCage = 0, candBoth = 0, singleCage = 0, solvedBoth = 0, cages = 0, probes = 0, needProbe = 0;
  const cageSize: Record<number, number> = {}, ops: Record<string, number> = {};
  const rule: Record<KenRule, number> = { given: 0, cage: 0, single: 0, hidden: 0, probe: 0 };
  for (let s = 0; s < BOARDS; s++) {
    const { cages: cs, answer } = generate(n, 5000 + s);
    cages += cs.length;
    for (const c of cs) { cageSize[c.cells.length] = (cageSize[c.cells.length] ?? 0) + 1; ops[c.op] = (ops[c.op] ?? 0) + 1; }
    const a = new Int32Array(N).fill(full);
    for (const c of cs) pruneCage(n, c, a);
    for (let i = 0; i < N; i++) { candCage += popcount(a[i]); if (popcount(a[i]) === 1) singleCage++; }
    const b = new Int32Array(N).fill(full);
    if (!fixedPoint(n, cs, b)) throw new Error('contradiction');
    for (let i = 0; i < N; i++) { candBoth += popcount(b[i]); if (popcount(b[i]) === 1 && !(b[i] & bit(answer[i]))) throw new Error('unsound'); }
    if (b.every((m) => popcount(m) === 1)) solvedBoth++; else needProbe++;
    const r = solveSteps({ size: n, cages: cs });
    if (!r.solved) throw new Error('site solver failed');
    probes += r.probes;
    for (const st of r.steps) rule[st.rule]++;
  }
  const cells = N * BOARDS;
  return {
    n, boards: BOARDS, cagesPerBoard: r4(cages / BOARDS),
    cageSize: Object.fromEntries(Object.entries(cageSize).map(([k, v]) => [k, r4(v / cages)])),
    ops: Object.fromEntries(Object.entries(ops).map(([k, v]) => [k, r4(v / cages)])),
    candidates: { start: n, cage: r4(candCage / cells), both: r4(candBoth / cells) },
    singleAfterCage: r4(singleCage / cells),
    solvedWithoutWhatIf: r4(solvedBoth / BOARDS), needWhatIf: r4(needProbe / BOARDS),
    siteProbesMean: r4(probes / BOARDS),
    ruleShare: Object.fromEntries(RULES.map((k) => [k, r4(rule[k] / cells)])) as Record<KenRule, number>,
  };
});

const data = { latin, twoCell, seeds: '5000 + i', sizes };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/kenken-propagation.ts', 'KENKEN_GT', data, 'Latin squares counted by search; boards from src/lib/kenken.ts generate(); no player data.');
else console.log(JSON.stringify({ latin, twoCellUnique: twoCell.filter((t) => t.pairs.length === 1).map((t) => `${t.target}${t.op}`), sizes }, null, 2));
