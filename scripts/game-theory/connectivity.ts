// 퍼즐의 게임이론 「히토리와 누리카베, 연결 규칙 하나의 무게」: what the one global rule ("keep it connected") is worth,
// on the boards our 히토리 and 누리카베 serve (src/lib/hitori.ts and src/lib/nurikabe.ts generate()).
//
//   node scripts/game-theory/connectivity.ts                       # JSON on stdout
//   node scripts/game-theory/connectivity.ts --ts src/content/game-theory/data/connectivity.ts
//
// No player data. For each size we build boards from fixed seeds and
//   1. count the site step solver's decisions by rule (its replay labels);
//   2. on 6×6 and 8×8, count every answer by search with the connectivity rule switched off, and check that with
//      it switched on exactly one answer is left (the board's own).
// 히토리 without connectivity: no number twice among the kept cells of a line, stones never side by side, and every stone
// covers a number that stays elsewhere in its row or column (the site's fourth rule).
// 누리카베 without connectivity: each number gets an island of exactly that many cells holding no other number, islands
// never touch side by side, every other cell is sea, and no 2×2 block is all sea. (Islands stay connected by definition.)
import { HITORI_SIZES, generate as genHitori, solveSteps as stepsHitori, type HitoriRule } from '../../src/lib/hitori.ts';
import { NURI_SIZES, generate as genNuri, solveSteps as stepsNuri, type NuriRule } from '../../src/lib/nurikabe.ts';
import { argOf, writeData } from './db.ts';

const TS_OUT = argOf('--ts');
const BOARDS = 200, COUNT_BOARDS = 100, COUNT8 = Number(argOf('--count8') ?? 60), CAP = 2_000_000;
const r4 = (x: number) => Number(x.toFixed(4));
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const nbOf = (n: number) => Array.from({ length: n * n }, (_, i) => {
  const r = Math.floor(i / n), c = i % n, a: number[] = [];
  if (r > 0) a.push(i - n); if (r < n - 1) a.push(i + n); if (c > 0) a.push(i - 1); if (c < n - 1) a.push(i + 1);
  return a;
});
function connected(n: number, on: (i: number) => boolean): boolean {
  const nb = nbOf(n), N = n * n;
  let start = -1, total = 0;
  for (let i = 0; i < N; i++) if (on(i)) { total++; if (start < 0) start = i; }
  if (start < 0) return true;
  const seen = new Uint8Array(N), st = [start]; seen[start] = 1; let got = 1;
  while (st.length) { const c = st.pop()!; for (const j of nb[c]) if (!seen[j] && on(j)) { seen[j] = 1; got++; st.push(j); } }
  return got === total;
}

// ── 히토리: every answer without the connectivity rule ──
function hitoriAnswers(n: number, grid: number[]): { all: number; connected: number; capped: boolean } {
  const N = n * n, st = new Int8Array(N); // 1 stone, 2 kept
  let all = 0, conn = 0, capped = false;
  const go = (i: number) => {
    if (capped) return;
    if (i === N) {
      // every stone covers a number that stays in its row or column
      for (let k = 0; k < N; k++) {
        if (st[k] !== 1) continue;
        const r = Math.floor(k / n), c = k % n;
        let twin = false;
        for (let x = 0; x < n && !twin; x++) { const a = r * n + x, b = x * n + c; if ((a !== k && st[a] === 2 && grid[a] === grid[k]) || (b !== k && st[b] === 2 && grid[b] === grid[k])) twin = true; }
        if (!twin) return;
      }
      all++;
      if (connected(n, (k) => st[k] === 2)) conn++;
      if (all >= CAP) capped = true;
      return;
    }
    const r = Math.floor(i / n), c = i % n;
    // stone: not beside a stone (left / up)
    if (!(c > 0 && st[i - 1] === 1) && !(r > 0 && st[i - n] === 1)) { st[i] = 1; go(i + 1); }
    // kept: no kept twin earlier in its row or column
    let clash = false;
    for (let x = 0; x < c && !clash; x++) if (st[r * n + x] === 2 && grid[r * n + x] === grid[i]) clash = true;
    for (let y = 0; y < r && !clash; y++) if (st[y * n + c] === 2 && grid[y * n + c] === grid[i]) clash = true;
    if (!clash) { st[i] = 2; go(i + 1); }
    st[i] = 0;
  };
  go(0);
  return { all, connected: conn, capped };
}

// ── 누리카베: every answer without the sea-connectivity rule ──
function nuriAnswers(n: number, clues: number[]): { all: number; connected: number; capped: boolean } {
  const N = n * n, nb = nbOf(n);
  const clueCells = clues.map((k, i) => (k > 0 ? i : -1)).filter((i) => i >= 0).sort((a, b) => clues[a] - clues[b]);
  // every island shape for each number: connected sets of that size containing it and no other number
  const shapes = clueCells.map((c0) => {
    const k = clues[c0], seen = new Set<string>(), out: number[][] = [];
    const grow = (set: number[]) => {
      const key = [...set].sort((a, b) => a - b).join(',');
      if (seen.has(key)) return;
      seen.add(key);
      if (set.length === k) { out.push([...set]); return; }
      const front = new Set<number>();
      for (const c of set) for (const j of nb[c]) if (!set.includes(j) && clues[j] === 0) front.add(j);
      for (const j of front) grow([...set, j]);
    };
    grow([c0]);
    return out;
  });
  const owner = new Int16Array(N).fill(-1);
  let all = 0, conn = 0, capped = false;
  const go = (k: number) => {
    if (capped) return;
    if (k === clueCells.length) {
      const sea = (i: number) => owner[i] < 0;
      for (let r = 0; r + 1 < n; r++) for (let c = 0; c + 1 < n; c++) { const i = r * n + c; if (sea(i) && sea(i + 1) && sea(i + n) && sea(i + n + 1)) return; }
      all++;
      if (connected(n, sea)) conn++;
      if (all >= CAP) capped = true;
      return;
    }
    for (const shape of shapes[k]) {
      let ok = true;
      for (const c of shape) {
        if (owner[c] >= 0) { ok = false; break; }
        for (const j of nb[c]) if (owner[j] >= 0) { ok = false; break; }
        if (!ok) break;
      }
      if (!ok) continue;
      for (const c of shape) owner[c] = k;
      go(k + 1);
      for (const c of shape) owner[c] = -1;
    }
  };
  go(0);
  return { all, connected: conn, capped };
}

const HITORI_RULES: HitoriRule[] = ['alone', 'sandwich', 'pair', 'beside', 'twin', 'cut', 'probe'];
const NURI_RULES: NuriRule[] = ['one', 'between', 'full', 'far', 'exit', 'square', 'sea', 'count', 'probe'];

const hitori = HITORI_SIZES.map((n) => {
  const rule = Object.fromEntries(HITORI_RULES.map((k) => [k, 0])) as Record<HitoriRule, number>;
  let probes = 0, stones = 0;
  for (let s = 0; s < BOARDS; s++) {
    const { grid, answer } = genHitori(n, 3000 + s);
    stones += answer.filter((v) => v === 1).length;
    const r = stepsHitori(n, grid);
    if (!r.solved) throw new Error('hitori solver failed');
    probes += r.probes;
    for (const st of r.steps) rule[st.rule] += st.cells.length;
  }
  const total = HITORI_RULES.reduce((a, k) => a + rule[k], 0);
  return { n, boards: BOARDS, stoneShare: r4(stones / (BOARDS * n * n)), probesMean: r4(probes / BOARDS), ruleShare: Object.fromEntries(HITORI_RULES.map((k) => [k, r4(rule[k] / total)])) };
});

const nurikabe = NURI_SIZES.map((n) => {
  const rule = Object.fromEntries(NURI_RULES.map((k) => [k, 0])) as Record<NuriRule, number>;
  let probes = 0, sea = 0, islands = 0;
  for (let s = 0; s < BOARDS; s++) {
    const { clues, answer } = genNuri(n, 3000 + s);
    sea += answer.filter((v) => v === 1).length;
    islands += clues.filter((k) => k > 0).length;
    const r = stepsNuri(n, clues);
    if (!r.solved) throw new Error('nurikabe solver failed');
    probes += r.probes;
    for (const st of r.steps) rule[st.rule] += st.cells.length;
  }
  const total = NURI_RULES.reduce((a, k) => a + rule[k], 0);
  return { n, boards: BOARDS, seaShare: r4(sea / (BOARDS * n * n)), islandsPerBoard: r4(islands / BOARDS), probesMean: r4(probes / BOARDS), ruleShare: Object.fromEntries(NURI_RULES.map((k) => [k, r4(rule[k] / total)])) };
});

function countStudy(kind: 'hitori' | 'nurikabe', n: number, boards: number) {
  const counts: number[] = [];
  let capped = 0, unique = 0;
  for (let s = 0; s < boards; s++) {
    const r = kind === 'hitori' ? (() => { const b = genHitori(n, 3000 + s); return hitoriAnswers(n, b.grid); })() : (() => { const b = genNuri(n, 3000 + s); return nuriAnswers(n, b.clues); })();
    if (r.connected !== 1) throw new Error(`${kind} ${s}: ${r.connected} connected answers`);
    if (r.capped) capped++;
    if (r.all === 1) unique++;
    counts.push(r.all);
  }
  const sorted = [...counts].sort((a, b) => a - b);
  return { n, boards, cap: CAP, capped, stillUnique: r4(unique / boards), median: median(counts), min: sorted[0], max: sorted.at(-1), p25: sorted[Math.floor(boards * 0.25)], p75: sorted[Math.floor(boards * 0.75)], mean: r4(counts.reduce((a, b) => a + b, 0) / boards) };
}
const without = {
  hitori: [countStudy('hitori', 6, COUNT_BOARDS), countStudy('hitori', 8, COUNT8)],
  nurikabe: [countStudy('nurikabe', 6, COUNT_BOARDS), countStudy('nurikabe', 8, COUNT8)],
};

const data = { seeds: '3000 + i', hitori, nurikabe, without };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/connectivity.ts', 'CONNECT_GT', data, 'Boards from src/lib/hitori.ts and src/lib/nurikabe.ts generate(); answers counted by search; no player data.');
else console.log(JSON.stringify(data, null, 2));
