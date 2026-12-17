// 퍼즐의 게임이론 「라이트업은 NP-완전인데 왜 손으로 풀릴까」: how far each family of human rules carries the boards our
// 라이트업 actually serves (src/lib/lightup.ts generate(), the same function the game page calls).
//
//   node scripts/game-theory/lightup-logic.ts                      # JSON on stdout
//   node scripts/game-theory/lightup-logic.ts --ts src/content/game-theory/data/lightup-logic.ts
//
// No player data. For each size (7, 10, 14) we build boards from fixed seeds and solve each one four ways:
//   numbers  — a bulb lights its row and column (no bulb in view of another), plus the numbered-cell rules
//              (a full number empties its other neighbours; a number with just enough free neighbours fills them all);
//   only     — the same, plus "a dark cell that only one free cell can still light gets a bulb there";
//   probe    — the site's step solver (src/lib/lightup.ts solve) with what-ifs, as the game's replay does;
// and we record the share of white cells each one settles. The first two run to a full fixed point (every rule re-tried
// until nothing changes); needProbeShare = boards the full "only" pass does not finish. We also count the site solver's
// decisions by rule (its replay order).
import { WHITE, generate, solve, solveSteps, type LightRule } from '../../src/lib/lightup.ts';
import { argOf, writeData } from './db.ts';

const TS_OUT = argOf('--ts');
const BOARDS: Record<number, number> = { 7: 300, 10: 200, 14: 100 };
const r4 = (x: number) => Number(x.toFixed(4));

type Geo = { N: number; white: Uint8Array; vis: number[][]; adj: number[][] };
function geometry(n: number, cells: ArrayLike<number>): Geo {
  const N = n * n, white = new Uint8Array(N), vis: number[][] = [], adj: number[][] = [];
  for (let i = 0; i < N; i++) white[i] = cells[i] === WHITE ? 1 : 0;
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n, a: number[] = [], v: number[] = [];
    if (r > 0) a.push(i - n);
    if (r < n - 1) a.push(i + n);
    if (c > 0) a.push(i - 1);
    if (c < n - 1) a.push(i + 1);
    if (white[i]) {
      for (let cc = c - 1; cc >= 0 && white[r * n + cc]; cc--) v.push(r * n + cc);
      for (let cc = c + 1; cc < n && white[r * n + cc]; cc++) v.push(r * n + cc);
      for (let rr = r - 1; rr >= 0 && white[rr * n + c]; rr--) v.push(rr * n + c);
      for (let rr = r + 1; rr < n && white[rr * n + c]; rr++) v.push(rr * n + c);
    }
    adj.push(a); vis.push(v);
  }
  return { N, white, vis, adj };
}

/** Plain propagation with an optional "only one cell can light this" rule. Returns settled white cells (or -1 on a contradiction). */
function propagate(g: Geo, cells: ArrayLike<number>, useOnly: boolean): number {
  const U = 0, B = 1, E = 2;
  const st = new Int8Array(g.N), lit = new Int16Array(g.N);
  const bulb = (c: number): boolean => {
    if (st[c] === B) return true;
    if (st[c] === E) return false;
    st[c] = B; lit[c]++;
    for (const v of g.vis[c]) { lit[v]++; if (st[v] === B) return false; if (st[v] === U) st[v] = E; }
    return true;
  };
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < g.N; i++) {
      if (!g.white[i]) {
        const k = cells[i];
        if (k < 0) continue;
        let b = 0, u = 0;
        for (const j of g.adj[i]) if (g.white[j]) { if (st[j] === B) b++; else if (st[j] === U) u++; }
        if (b > k || b + u < k) return -1;
        if (!u) continue;
        if (b === k) { for (const j of g.adj[i]) if (g.white[j] && st[j] === U) { st[j] = E; changed = true; } }
        else if (b + u === k) { for (const j of g.adj[i]) if (g.white[j] && st[j] === U) { if (!bulb(j)) return -1; changed = true; } }
        continue;
      }
      if (!useOnly || lit[i]) continue;
      let only = -1, count = 0;
      if (st[i] === U) { only = i; count++; }
      for (const v of g.vis[i]) if (st[v] === U) { only = v; count++; }
      if (!count) return -1;
      if (count === 1) { if (!bulb(only)) return -1; changed = true; }
    }
  }
  let settled = 0;
  for (let i = 0; i < g.N; i++) if (g.white[i] && st[i] !== U) settled++;
  return settled;
}

const RULES: LightRule[] = ['lit', 'full', 'need', 'only', 'probe'];
const sizes = Object.keys(BOARDS).map(Number);
const out = sizes.map((n) => {
  let whiteSum = 0, blackSum = 0, numbered = 0, zeros = 0;
  const settled = { numbers: 0, only: 0 };
  const solvedBy = { numbers: 0, only: 0, probe: 0 };
  const rule: Record<LightRule, number> = { lit: 0, full: 0, need: 0, only: 0, probe: 0 };
  let probes = 0, maxProbes = 0, needProbe = 0, sitePlain = 0;
  const firstStepRule: Record<string, number> = {};
  for (let s = 0; s < BOARDS[n]; s++) {
    const { cells } = generate(n, 9000 + s);
    const g = geometry(n, cells);
    let whites = 0;
    for (let i = 0; i < g.N; i++) { if (g.white[i]) whites++; else { blackSum++; if (cells[i] >= 0) { numbered++; if (cells[i] === 0) zeros++; } } }
    whiteSum += whites;
    const a = propagate(g, cells, false), b = propagate(g, cells, true);
    if (a < 0 || b < 0) throw new Error('contradiction on a generated board');
    settled.numbers += a; settled.only += b;
    if (a === whites) solvedBy.numbers++;
    if (b === whites) solvedBy.only++;
    // The site solver re-checks only cells near the latest change, so it can stop short of this full fixed point;
    // whatever it finishes without what-ifs, the full pass must finish too.
    const plain = solve(n, cells, 0).solved;
    if (plain && b !== whites) throw new Error(`stage "only" weaker than the site solver on ${n}/${s}`);
    if (plain) sitePlain++;
    const r = solveSteps(n, cells, 200);
    if (!r.solved) throw new Error('site solver failed');
    solvedBy.probe++;
    probes += r.probes; maxProbes = Math.max(maxProbes, r.probes); if (b !== whites) needProbe++;
    for (const st of r.steps) rule[st.rule] += st.cells.length;
    const f = r.steps[0]?.rule ?? 'none';
    firstStepRule[f] = (firstStepRule[f] ?? 0) + 1;
  }
  const B = BOARDS[n];
  const decided = RULES.reduce((s, k) => s + rule[k], 0);
  return {
    n, boards: B,
    whitePerBoard: r4(whiteSum / B), blackPerBoard: r4(blackSum / B), numberedShare: r4(numbered / blackSum), zeroShareOfNumbers: r4(zeros / numbered),
    settledShare: { numbers: r4(settled.numbers / whiteSum), only: r4(settled.only / whiteSum), probe: 1 },
    solvedShare: { numbers: r4(solvedBy.numbers / B), only: r4(solvedBy.only / B), probe: r4(solvedBy.probe / B) },
    ruleShare: Object.fromEntries(RULES.map((k) => [k, r4(rule[k] / decided)])) as Record<LightRule, number>,
    siteProbesMean: r4(probes / B), siteProbesMax: maxProbes, sitePlainShare: r4(sitePlain / B), needProbeShare: r4(needProbe / B),
    firstStepRule: Object.fromEntries(Object.entries(firstStepRule).map(([k, v]) => [k, r4(v / B)])),
  };
});

const data = { seeds: '9000 + i', sizes: out };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/lightup-logic.ts', 'LIGHTUP_GT', data, 'Boards from src/lib/lightup.ts generate(); no player data.');
else console.log(JSON.stringify(data, null, 2));
