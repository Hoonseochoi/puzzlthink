// 개발 이야기 「비나이로 정답판은 몇 가지일까」: counts for 비나이로 (Binairo) under the site's rules, the clue makeup of
// the challenge pool, which rule fills each cell, and aggregate solve times.
//
//   node scripts/binairo-count/count.ts                 # JSON on stdout
//   node scripts/binairo-count/count.ts --no-db         # counting only (no pool, no solve times)
//   node scripts/binairo-count/count.ts --ts src/content/devlog/data/binairo-count.ts   # also write the article's data file
//
// Rules (src/lib/binairo.ts): no three of one colour in a row across or down; every row and column half black, half
// white; "=" / "×" signs between neighbours. There is no "all rows different" rule on this site, so it is not counted.
//
// Part 1: valid lines of length n, and full n×n grids, counted exactly by dynamic programming row by row (state: for
// each column, its last two colours and how many blacks so far). 6×6 and 8×8 are also checked by brute force over rows.
// Part 2: every 8×8 board in the challenge pool (logic_pool, game 'binairo'), rebuilt from its seed with the game's own
// generate(): how many givens and signs it keeps, and, while the game's propagation solves it, which rule fills each cell.
// Part 3 (aggregates only): clear times of 8×8 challenge runs (logic_runs, no flag) by the board's clue count.
// Read-only (default_transaction_read_only=on); no user id, nickname or single run leaves the database.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { generate, type BinairoPuzzle } from '../../src/lib/binairo.ts';

const args = process.argv.slice(2);
const argOf = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const NO_DB = args.includes('--no-db');
const TS_OUT = argOf('--ts');

// ── Part 1: counting ───────────────────────────────────────────────────────────────────────────────────────────────
/** Every line of length n (bit 1 = black) with no three in a row and n/2 of each colour. */
function validLines(n: number): number[] {
  const out: number[] = [];
  for (let m = 0; m < 1 << n; m++) {
    let ones = 0;
    for (let i = 0; i < n; i++) if (m >> i & 1) ones++;
    if (ones !== n / 2) continue;
    let ok = true;
    for (let i = 0; i + 2 < n && ok; i++) { const t = (m >> i) & 7; if (t === 0 || t === 7) ok = false; }
    if (ok) out.push(m);
  }
  return out;
}
/** Lines of length n with no three in a row, any colour balance (for the "balance rule removes" comparison). */
function noTripleLines(n: number): number {
  let c = 0;
  for (let m = 0; m < 1 << n; m++) {
    let ok = true;
    for (let i = 0; i + 2 < n && ok; i++) { const t = (m >> i) & 7; if (t === 0 || t === 7) ok = false; }
    if (ok) c++;
  }
  return c;
}

/** Full grids: rows from validLines, columns checked through a per-column state (prev2, prev1, blacks). BigInt counts. */
function countGrids(n: number): bigint {
  const rows = validLines(n), half = n / 2;
  // State: rows placed so far r; per column the previous two bits and the black count. Key = string of those.
  let layer = new Map<string, bigint>();
  const enc = (p2: number, p1: number, cnt: number[]) => `${p2}.${p1}.${cnt.join(',')}`;
  layer.set(enc(0, 0, new Array(n).fill(0)), 1n);
  // p2/p1 store the previous rows as bitmasks; with fewer than 2 rows placed the triple check is skipped.
  for (let r = 0; r < n; r++) {
    const next = new Map<string, bigint>();
    for (const [key, ways] of layer) {
      const [a, b, c] = key.split('.');
      const p2 = Number(a), p1 = Number(b), cnt = c.split(',').map(Number);
      for (const row of rows) {
        if (r >= 2) {
          const allBlack = p2 & p1 & row, allWhite = ~p2 & ~p1 & ~row & ((1 << n) - 1);
          if (allBlack || allWhite) continue;
        }
        let ok = true;
        const nc = cnt.slice();
        for (let i = 0; i < n && ok; i++) {
          if (row >> i & 1) nc[i]++;
          // column i still has to reach half black and half white in the rows left
          const left = n - 1 - r;
          if (nc[i] > half || nc[i] + left < half) ok = false;
        }
        if (!ok) continue;
        const k = enc(p1, row, nc);
        next.set(k, (next.get(k) ?? 0n) + ways);
      }
    }
    layer = next;
  }
  let total = 0n;
  for (const w of layer.values()) total += w;
  return total;
}
/** Brute force over rows (independent check for small n): every sequence of valid rows whose columns are valid lines. */
function bruteGrids(n: number): number {
  const rows = validLines(n), colOk = new Set(validLines(n));
  let count = 0;
  const pick: number[] = [];
  const rec = (r: number) => {
    if (r === n) {
      for (let c = 0; c < n; c++) { let m = 0; for (let i = 0; i < n; i++) if (pick[i] >> c & 1) m |= 1 << i; if (!colOk.has(m)) return; }
      count++; return;
    }
    for (const row of rows) {
      if (r >= 2) { const full = (1 << n) - 1; if ((pick[r - 2] & pick[r - 1] & row) || (~pick[r - 2] & ~pick[r - 1] & ~row & full)) continue; }
      pick[r] = row; rec(r + 1);
    }
  };
  rec(0);
  return count;
}

// 10×10 is left out: its per-column state space passes 16 million keys in this DP (a JS Map limit).
const sizes = [4, 6, 8];
const lineCounts = [4, 6, 8, 10, 12].map((n) => ({ n, lines: validLines(n).length, noTripleLines: noTripleLines(n), anyLines: 2 ** n }));
const counting = sizes.map((n) => {
  const lines = validLines(n).length;
  const grids = countGrids(n);
  const cells = n * n;
  return {
    n, lines, noTripleLines: noTripleLines(n), anyLines: 2 ** n,
    grids: grids.toString(), gridsApprox: Number(grids),
    // how many of all 2^(n²) colourings are grids: log10 of both
    log10All: cells * Math.log10(2), log10Grids: Math.log10(Number(grids)),
    // bits of information in one answer: log2(grids), versus n² cells
    bits: Math.log2(Number(grids)),
  };
});
const brute = { 6: bruteGrids(6), 8: bruteGrids(8) };
for (const n of [6, 8] as const) if (String(brute[n]) !== counting.find((c) => c.n === n)!.grids) throw new Error(`count mismatch at ${n}`);

// ── Part 2: the challenge pool ───────────────────────────────────────────────────────────────────────────────────────
function psql(sql: string) {
  const out = spawnSync('docker', ['exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
    'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (out.status !== 0) throw new Error(out.stderr || 'psql failed');
  return out.stdout.trim();
}

type Rule = 'given' | 'pair' | 'gap' | 'count' | 'sign';
/**
 * The game's propagation (countSolutions in src/lib/binairo.ts, logic-only branch), rewritten to say which rule set
 * each cell. Rules are tried in the same order the game uses inside one sweep: count (half reached), then the triple
 * rules per window (pair → the cell after, pair → the cell before, gap between two equal stones), then signs.
 * Returns how many cells each rule filled, the number of sweeps, and whether the whole board was filled.
 */
function explain(p: BinairoPuzzle) {
  const n = p.size, half = n / 2;
  const g = p.givens.slice();
  const by: Record<Rule, number> = { given: g.filter(Boolean).length, pair: 0, gap: 0, count: 0, sign: 0 };
  const cellRule: (Rule | null)[] = g.map((v) => (v ? 'given' : null));
  const cellSweep: number[] = g.map(() => 0);
  const lines: number[][] = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  const other = (v: number) => (v === 1 ? 2 : 1);
  let sweeps = 0;
  const firstSweep: Record<Rule, number> = { given: 0, pair: 0, gap: 0, count: 0, sign: 0 };
  for (let changed = true; changed;) {
    changed = false; sweeps++;
    const set = (i: number, v: number, rule: Rule) => {
      if (g[i]) return;
      g[i] = v; by[rule]++; cellRule[i] = rule; cellSweep[i] = sweeps; if (sweeps === 1) firstSweep[rule]++; changed = true;
    };
    for (const idx of lines) {
      let b = 0, w = 0;
      for (const i of idx) { if (g[i] === 1) b++; else if (g[i] === 2) w++; }
      if (b === half || w === half) { const fill = b === half ? 2 : 1; for (const i of idx) set(i, fill, 'count'); }
      for (let k = 0; k + 2 < n; k++) {
        const [x, y, z] = [g[idx[k]], g[idx[k + 1]], g[idx[k + 2]]];
        if (x && x === y && !z) set(idx[k + 2], other(x), 'pair');
        if (y && y === z && !x) set(idx[k], other(y), 'pair');
        if (x && x === z && !y) set(idx[k + 1], other(x), 'gap');
      }
    }
    for (const s of p.signs) {
      const x = g[s.a], y = g[s.b];
      if (x && !y) set(s.b, s.same ? x : other(x), 'sign');
      if (y && !x) set(s.a, s.same ? y : other(y), 'sign');
    }
  }
  return { by, sweeps: sweeps - 1, solved: g.every(Boolean), firstSweep, cellRule, cellSweep };
}

const quant = (xs: number[], q: number) => { const s = xs.slice().sort((a, b) => a - b); const i = (s.length - 1) * q; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
const histogram = (xs: number[]) => { const h = new Map<number, number>(); for (const x of xs) h.set(x, (h.get(x) ?? 0) + 1); return [...h.entries()].sort((a, b) => a[0] - b[0]).map(([v, n]) => ({ v, n })); };

let pool: unknown = null, times: unknown = null;
if (!NO_DB) {
  const seeds = psql(`select seed from public.logic_pool where game = 'binairo' and size = 8 order by seed`).split('\n').map(Number);
  const per: { seed: number; givens: number; signs: number; clues: number; sweeps: number; by: Record<Rule, number>; first: Record<Rule, number> }[] = [];
  for (const seed of seeds) {
    const { givens, signs } = generate(8, seed);
    const p = { size: 8, givens, signs };
    const e = explain(p);
    if (!e.solved) throw new Error(`seed ${seed} not solved by propagation`);
    const gv = givens.filter(Boolean).length;
    per.push({ seed, givens: gv, signs: signs.length, clues: gv + signs.length, sweeps: e.sweeps, by: e.by, first: e.firstSweep });
  }
  const sum = (k: Rule) => per.reduce((s, x) => s + x.by[k], 0);
  const filled = (['pair', 'gap', 'count', 'sign'] as Rule[]).reduce((s, k) => s + sum(k), 0);
  const noSigns = per.filter((x) => x.signs === 0).length;
  pool = {
    boards: per.length,
    givens: { min: Math.min(...per.map((x) => x.givens)), median: quant(per.map((x) => x.givens), 0.5), max: Math.max(...per.map((x) => x.givens)), mean: per.reduce((s, x) => s + x.givens, 0) / per.length, hist: histogram(per.map((x) => x.givens)) },
    signs: { min: Math.min(...per.map((x) => x.signs)), median: quant(per.map((x) => x.signs), 0.5), max: Math.max(...per.map((x) => x.signs)), mean: per.reduce((s, x) => s + x.signs, 0) / per.length, noSigns },
    // average sign count by given-stone group (do boards with fewer stones keep more signs?)
    signsByGivens: ([['1–4', 1, 4], ['5–6', 5, 6], ['7–8', 7, 8], ['9–12', 9, 12]] as const).map(([label, lo, hi]) => {
      const xs = per.filter((x) => x.givens >= lo && x.givens <= hi);
      return { label, boards: xs.length, meanSigns: xs.reduce((s, x) => s + x.signs, 0) / xs.length };
    }),
    clues: { min: Math.min(...per.map((x) => x.clues)), median: quant(per.map((x) => x.clues), 0.5), max: Math.max(...per.map((x) => x.clues)), mean: per.reduce((s, x) => s + x.clues, 0) / per.length },
    sweeps: { min: Math.min(...per.map((x) => x.sweeps)), median: quant(per.map((x) => x.sweeps), 0.5), max: Math.max(...per.map((x) => x.sweeps)), hist: histogram(per.map((x) => x.sweeps)) },
    rules: { filled, pair: sum('pair'), gap: sum('gap'), count: sum('count'), sign: sum('sign'), givens: sum('given') },
    firstSweep: { pair: per.reduce((s, x) => s + x.first.pair, 0), gap: per.reduce((s, x) => s + x.first.gap, 0), count: per.reduce((s, x) => s + x.first.count, 0), sign: per.reduce((s, x) => s + x.first.sign, 0) },
  };

  // Part 3: clear times by clue count. Board seeds come from logic_boards; only seeds and times are selected.
  const rows = psql(`
    select b.seed, r.ms from public.logic_runs r join public.logic_boards b on b.id = r.board_id
     where r.game = 'binairo' and b.size = 8 and r.result = 'clear' and r.flag is null and r.ms > 0`).split('\n').filter(Boolean)
    .map((l) => l.split('|').map(Number) as [number, number]);
  const range = JSON.parse(psql(`select json_build_object('from', to_char(min(r.started_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(r.started_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'))
     from public.logic_runs r join public.logic_boards b on b.id = r.board_id where r.game = 'binairo' and b.size = 8 and r.result = 'clear' and r.flag is null`));
  const bySeed = new Map(per.map((x) => [x.seed, x]));
  const info = (seed: number) => {
    const hit = bySeed.get(seed);
    if (hit) return hit;
    const { givens, signs } = generate(8, seed);
    const e = explain({ size: 8, givens, signs });
    const gv = givens.filter(Boolean).length;
    return { seed, givens: gv, signs: signs.length, clues: gv + signs.length, sweeps: e.sweeps, by: e.by, first: e.firstSweep };
  };
  const runs = rows.map(([seed, ms]) => ({ ...info(seed), ms }));
  const bucket = (x: { givens: number }) => (x.givens <= 4 ? '1–4' : x.givens <= 6 ? '5–6' : x.givens <= 8 ? '7–8' : '9–12');
  const groups = ['1–4', '5–6', '7–8', '9–12'].map((label) => {
    const ms = runs.filter((x) => bucket(x) === label).map((x) => x.ms);
    return { label, runs: ms.length, medianSec: ms.length ? quant(ms, 0.5) / 1000 : null, p25Sec: ms.length ? quant(ms, 0.25) / 1000 : null, p75Sec: ms.length ? quant(ms, 0.75) / 1000 : null };
  });
  const sweepGroups = ([['5–8', 5, 8], ['9–10', 9, 10], ['11–12', 11, 12], ['13–14', 13, 14], ['15+', 15, 99]] as const).map(([label, lo, hi]) => {
    const ms = runs.filter((x) => x.sweeps >= lo && x.sweeps <= hi).map((x) => x.ms);
    return { label, runs: ms.length, medianSec: quant(ms, 0.5) / 1000, p25Sec: quant(ms, 0.25) / 1000, p75Sec: quant(ms, 0.75) / 1000 };
  });
  // Rank correlation between givens and time (Spearman), to say how much clue count alone explains.
  const rank = (xs: number[]) => { const idx = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r = new Array<number>(xs.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const spearman = (a: number[], b: number[]) => { const ra = rank(a), rb = rank(b); const m = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length; const ma = m(ra), mb = m(rb); let num = 0, da = 0, db = 0; for (let i = 0; i < ra.length; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; } return num / Math.sqrt(da * db); };
  times = {
    range, runs: runs.length, boards: new Set(runs.map((x) => x.seed)).size, medianSec: quant(runs.map((x) => x.ms), 0.5) / 1000,
    byGivens: groups, bySweeps: sweepGroups,
    spearmanGivens: spearman(runs.map((x) => x.givens), runs.map((x) => x.ms)),
    spearmanSweeps: spearman(runs.map((x) => x.sweeps), runs.map((x) => x.ms)),
  };
}

// ── An example board for the figure: a seed outside the challenge pool (so no challenge answer is shown), the first
// one from 1 upward whose board keeps the fewest givens among seeds 1..2000.
let example: { seed: number; givens: number[]; signs: { a: number; b: number; same: boolean }[]; answer: number[]; by: Record<Rule, number>; sweeps: number; cellRule: (Rule | null)[]; cellSweep: number[] } | null = null;
{
  const poolSeeds = NO_DB ? new Set<number>() : new Set(psql(`select seed from public.logic_pool where game = 'binairo'`).split('\n').map(Number));
  for (let seed = 1; seed <= 2000; seed++) {
    if (poolSeeds.has(seed)) continue;
    const b = generate(8, seed);
    const gv = b.givens.filter(Boolean).length;
    if (!example || gv < example.givens.filter(Boolean).length) {
      const e = explain({ size: 8, givens: b.givens, signs: b.signs });
      example = { seed, givens: b.givens, signs: b.signs, answer: b.answer, by: e.by, sweeps: e.sweeps, cellRule: e.cellRule, cellSweep: e.cellSweep };
    }
  }
}

const out = { lineCounts, counting, brute, pool, times, example };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) {
  const header = `// GENERATED by scripts/binairo-count/count.ts — do not edit by hand. Regenerate with:\n//   node scripts/binairo-count/count.ts --ts ${TS_OUT}\n// Exact grid counts, the 8×8 challenge pool rebuilt from its seeds, and aggregate clear times.\n`;
  writeFileSync(TS_OUT, `${header}export const BINAIRO_COUNT = ${JSON.stringify(out, null, 2)} as const;\n`);
}
