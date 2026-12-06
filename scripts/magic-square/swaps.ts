// 개발 이야기 「마방진 스왑의 수학」: how many magic squares there are, what a scrambled board shows in its line sums,
// and how people actually repair one — the generator of src/lib/magicswap.ts run over many seeds, plus aggregates of
// real 마방진 스왑 challenge runs.
//
//   node scripts/magic-square/swaps.ts                 # JSON on stdout (≈1 min: the 4×4 count)
//   node scripts/magic-square/swaps.ts --ts src/content/devlog/data/magic-square-swaps.ts
//
// Part 1 (no player data): every 3×3 and 4×4 magic square counted by backtracking (rows, then columns and diagonals
// pruned by their sums). Part 2 (no player data): boards 1–2000 of each size from generate(): wrong lines at the
// start, cells that sit in a wrong row and a wrong column, and swaps a line sum cannot see. Part 3 (aggregates
// only): logic_runs of 마방진 스왑 (7×7 challenge boards): attempts of 60 s or more, clears, time, and the swap log
// (`steps`, one entry per swap) of cleared runs. Read-only; no id or single run leaves the database.
import { psqlJson, pct, round, writeData, argOf } from '../game-theory/db.ts';
import { generate, lineSums, magicSum, SCRAMBLE, MAGIC_SIZES } from '../../src/lib/magicswap.ts';

const TS_OUT = argOf('--ts');
const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); if (!s.length) return 0; const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };

// ── Part 1: count magic squares ──────────────────────────────────────────────────────────────────────────────────
function countMagic(n: number): number {
  const N = n * n, S = magicSum(n), used = new Uint8Array(N + 1), g = new Int32Array(N);
  let count = 0;
  const rowOk = (r: number) => { let s = 0; for (let c = 0; c < n; c++) s += g[r * n + c]; return s === S; };
  function fill(i: number, partial: number) {
    if (i === N) {
      for (let c = 0; c < n; c++) { let s = 0; for (let r = 0; r < n; r++) s += g[r * n + c]; if (s !== S) return; }
      let d = 0, u = 0; for (let k = 0; k < n; k++) { d += g[k * n + k]; u += g[k * n + n - 1 - k]; }
      if (d === S && u === S) count++;
      return;
    }
    const r = Math.floor(i / n), c = i % n;
    if (c === n - 1) { const v = S - partial; if (v >= 1 && v <= N && !used[v]) { used[v] = 1; g[i] = v; if (r < n - 1 || colsAndDiagsOk()) fill(i + 1, 0); used[v] = 0; } return; }
    // last row: each cell is forced by its column
    if (r === n - 1) { let s = 0; for (let k = 0; k < r; k++) s += g[k * n + c]; const v = S - s; if (v >= 1 && v <= N && !used[v]) { used[v] = 1; g[i] = v; fill(i + 1, partial + v); used[v] = 0; } return; }
    for (let v = 1; v <= N; v++) { if (used[v] || partial + v >= S) continue; used[v] = 1; g[i] = v; fill(i + 1, partial + v); used[v] = 0; }
  }
  function colsAndDiagsOk() { for (let c = 0; c < n; c++) { let s = 0; for (let r = 0; r < n; r++) s += g[r * n + c]; if (s !== S) return false; } return rowOk(n - 1); }
  fill(0, 0);
  return count;
}
const t0 = Date.now();
const counts = [3, 4].map((n) => ({ n, all: countMagic(n), distinct: 0 })).map((x) => ({ ...x, distinct: x.all / 8 }));
console.error(`magic squares counted in ${((Date.now() - t0) / 1000).toFixed(1)} s`, counts);

// ── Part 2: what a scrambled board shows ─────────────────────────────────────────────────────────────────────────
const SEEDS = 2000;
const boards = MAGIC_SIZES.map((n) => {
  const S = magicSum(n);
  const wrongLines: number[] = [], suspects: number[] = [], hiddenSwaps: number[] = [], sameRowOrCol: number[] = [], diffs: number[] = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const p = generate(n, seed);
    const { rows, cols, down, up } = lineSums(n, p.start);
    const wr = rows.map((s, i) => (s !== S ? i : -1)).filter((i) => i >= 0), wc = cols.map((s, i) => (s !== S ? i : -1)).filter((i) => i >= 0);
    wrongLines.push(wr.length + wc.length + (down !== S ? 1 : 0) + (up !== S ? 1 : 0));
    // cells in a wrong row and a wrong column, not fixed: where a moved tile must be if both its lines show
    suspects.push(wr.length * wc.length - p.fixed.filter((f) => wr.includes(Math.floor(f / n)) && wc.includes(f % n)).length);
    let hidden = 0, same = 0;
    for (const [a, b] of p.swaps) {
      const ra = Math.floor(a / n), rb = Math.floor(b / n), ca = a % n, cb = b % n;
      if (ra === rb || ca === cb) same++;
      // a moved tile whose row and column both still add up (its swap partner cancelled it out, or another swap did)
      for (const x of [a, b]) if (!wr.includes(Math.floor(x / n)) && !wc.includes(x % n)) hidden++;
      diffs.push(Math.abs(p.answer[a] - p.answer[b]));
    }
    hiddenSwaps.push(hidden); sameRowOrCol.push(same);
  }
  const dist = (xs: number[]) => { const m = new Map<number, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ k, pct: pct(v, xs.length) })); };
  return { n, sum: S, swaps: SCRAMBLE[n], moved: 2 * SCRAMBLE[n], lines: 2 * n + 2, boards: SEEDS,
    wrongLinesMedian: quant(wrongLines, 0.5), wrongLinesDist: dist(wrongLines),
    suspectsMedian: quant(suspects, 0.5), suspectsP90: quant(suspects, 0.9),
    hiddenTilesPct: pct(hiddenSwaps.reduce((a, x) => a + x, 0), SEEDS * 2 * SCRAMBLE[n]),
    boardsWithHidden: pct(hiddenSwaps.filter((x) => x > 0).length, SEEDS),
    sameLinePct: pct(sameRowOrCol.reduce((a, x) => a + x, 0), SEEDS * SCRAMBLE[n]),
    diffMedian: quant(diffs, 0.5) };
});

// ── Part 3: real challenge runs ──────────────────────────────────────────────────────────────────────────────────
type Run = { clear: boolean; ms: number; steps: number[] | null };
const runs = psqlJson<Run[]>(`
  select coalesce(json_agg(json_build_object('clear', result = 'clear', 'ms', ms,
    'steps', case when result = 'clear' and jsonb_typeof(steps) = 'array' then (select json_agg((s->>'t')::int order by ord) from jsonb_array_elements(steps) with ordinality e(s, ord)) end)), '[]')
  from public.logic_runs where game = 'magicswap' and result in ('clear', 'fail') and flag is null and ms >= 60000`) ?? [];
const meta = psqlJson<{ from: string; to: string; players: number; boards: number }>(`
  select json_build_object('from', (min(started_at) at time zone 'Asia/Seoul')::date, 'to', (max(started_at) at time zone 'Asia/Seoul')::date,
    'players', count(distinct user_id), 'boards', count(distinct board_id))
  from public.logic_runs where game = 'magicswap' and result in ('clear', 'fail') and flag is null and ms >= 60000`);
const clears = runs.filter((r) => r.clear);
const withSteps = clears.filter((r) => r.steps && r.steps.length);
const swapsUsed = withSteps.map((r) => r.steps!.length);
const minimum = SCRAMBLE[7];
const firstShare = withSteps.map((r) => r.steps![0] / r.steps![r.steps!.length - 1]);
// time between swaps, by the swap's place (1st … 6th) among runs with exactly the minimum number of swaps
const exact = withSteps.filter((r) => r.steps!.length === minimum);
const gaps = Array.from({ length: minimum }, (_, i) => round(quant(exact.map((r) => (r.steps![i] - (i ? r.steps![i - 1] : 0)) / 1000), 0.5), 0));
const human = {
  period: { from: meta.from, to: meta.to }, players: meta.players, boards: meta.boards,
  attempts: runs.length, clears: clears.length, clearPct: pct(clears.length, runs.length),
  medianClearMin: round(quant(clears.map((r) => r.ms), 0.5) / 60000), p25ClearMin: round(quant(clears.map((r) => r.ms), 0.25) / 60000), p75ClearMin: round(quant(clears.map((r) => r.ms), 0.75) / 60000),
  medianFailMin: round(quant(runs.filter((r) => !r.clear).map((r) => r.ms), 0.5) / 60000),
  withSteps: withSteps.length, minimum,
  exactPct: pct(swapsUsed.filter((x) => x === minimum).length, swapsUsed.length),
  swapsDist: [minimum, minimum + 1, minimum + 2, minimum + 3].map((k, i, a) => ({ k: i === a.length - 1 ? `${k}+` : String(k), pct: pct(swapsUsed.filter((x) => (i === a.length - 1 ? x >= k : x === k)).length, swapsUsed.length) })),
  fewerPct: pct(swapsUsed.filter((x) => x < minimum).length, swapsUsed.length),
  firstSharePct: round(100 * quant(firstShare, 0.5)), gapsSec: gaps, exactRuns: exact.length,
};

const data = { taken: new Date().toISOString().slice(0, 10), counts, boards, human };
if (TS_OUT) writeData(TS_OUT, 'scripts/magic-square/swaps.ts', 'MAGIC_SWAPS', data, `Magic-square counts, generator boards 1–${SEEDS} per size, and 마방진 스왑 challenge aggregates (logic_runs), taken ${data.taken}.`);
else console.log(JSON.stringify(data));
