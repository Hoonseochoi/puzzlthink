// 개발 이야기 「노노그램, 줄 하나씩만 보고 풀 수 있는 그림」: how often a random picture can be solved line by line,
// what the others are, how many rounds of line logic our 15×15 challenge boards need, and aggregate solve times.
//
//   node scripts/nonogram-lines/lines.ts                 # JSON on stdout
//   node scripts/nonogram-lines/lines.ts --no-db         # sizes 5/10/15 from seeds 1..N only (no pool, no times)
//   node scripts/nonogram-lines/lines.ts --ts src/content/devlog/data/nonogram-lines.ts   # also write the article's data file
//
// Part 1: the game's generator (src/lib/nonogram.ts, generate) draws a mirror-symmetric picture and keeps it only when
// line logic (solveByLines) rebuilds the whole picture. We replay that loop draw for draw (checked against generate())
// and count the drawn pictures: kept vs dropped. For a sample of dropped pictures a full search (line logic + trying a
// cell both ways) says whether the clues had several answers, or one answer that line logic alone could not reach.
// Part 2: every challenge board in the pool (logic_pool, game 'nonogram', 15×15), rebuilt from its seed. Line logic is
// run in rounds: each round looks at every row and column once, using only what the board showed at the start of the
// round. Round 1 on an empty board is pure "overlap" (cells every arrangement of a line agrees on).
// Part 3 (aggregates only): clear times of 15×15 challenge runs (logic_runs, no flag) grouped by those rounds.
// Read-only (default_transaction_read_only=on); no user id, nickname or single run leaves the database.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cluesOf, generate, rng, solveByLines, solveLine, type Clues } from '../../src/lib/nonogram.ts';

const args = process.argv.slice(2);
const argOf = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const NO_DB = args.includes('--no-db');
const TS_OUT = argOf('--ts');
const SMALL_SEEDS = Number(argOf('--seeds') ?? 3000);
const SAMPLE = Number(argOf('--sample') ?? 400);

function psql(sql: string) {
  const out = spawnSync('docker', ['exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
    'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (out.status !== 0) throw new Error(out.stderr || 'psql failed');
  return out.stdout.trim();
}

// ── Part 1: the generator's loop, replayed ────────────────────────────────────────────────────────────────────────
const FILL: Record<number, number> = { 5: 0.6, 10: 0.56, 15: 0.55 }; // same as src/lib/nonogram.ts
/** Every picture generate(size, seed) draws, in order, with whether line logic solved it. Same random calls. */
function draws(size: number, seed: number) {
  const rand = rng(seed);
  const out: { grid: number[]; clues: Clues; kept: boolean }[] = [];
  for (let attempt = 0; attempt < 4000; attempt++) {
    const p = (FILL[size] ?? 0.55) + (rand() - 0.5) * 0.08;
    const half = Math.ceil(size / 2);
    const grid = new Array<number>(size * size).fill(0);
    for (let r = 0; r < size; r++) for (let c = 0; c < half; c++) {
      const v = rand() < p ? 1 : 0;
      grid[r * size + c] = v;
      grid[r * size + size - 1 - c] = v;
    }
    const flips = Math.floor(size * size * 0.04);
    for (let i = 0; i < flips; i++) { const j = Math.floor(rand() * size * size); grid[j] ^= 1; }
    if (grid.every((v) => v === 0)) continue;
    const clues = cluesOf(size, grid);
    const solved = solveByLines(size, clues);
    const kept = !!solved && solved.every((v, i) => v === grid[i]);
    out.push({ grid, clues, kept });
    if (kept) return out;
  }
  throw new Error('no nonogram');
}

/** Full search: line logic, then try the first unknown cell both ways. Counts answers up to 2; null if the cap is hit. */
function countAnswers(size: number, clues: Clues, cap = 20_000): number | null {
  let nodes = 0, count = 0;
  const lineLogic = (g: Int8Array): boolean => {
    for (let changed = true; changed;) {
      changed = false;
      for (let L = 0; L < size * 2; L++) {
        const row = L < size, idx = row ? L : L - size;
        const at = (i: number) => (row ? idx * size + i : i * size + idx);
        const line = Int8Array.from({ length: size }, (_, i) => g[at(i)]);
        const next = solveLine(line, row ? clues.rows[idx] : clues.cols[idx]);
        if (!next) return false;
        for (let i = 0; i < size; i++) if (next[i] !== line[i]) { g[at(i)] = next[i]; changed = true; }
      }
    }
    return true;
  };
  const rec = (g: Int8Array): boolean => {
    if (count >= 2) return true;
    if (++nodes > cap) return false;
    if (!lineLogic(g)) return true;
    const u = g.indexOf(-1);
    if (u < 0) { count++; return true; }
    for (const v of [1, 0]) { const next = g.slice(); next[u] = v; if (!rec(next)) return false; if (count >= 2) return true; }
    return true;
  };
  return rec(new Int8Array(size * size).fill(-1)) ? count : null;
}

function acceptance(size: number, seeds: number[]) {
  let drawn = 0, kept = 0;
  const dropped: { clues: Clues }[] = [];
  for (const seed of seeds) {
    const d = draws(size, seed);
    const last = d[d.length - 1];
    const real = generate(size, seed);
    if (!last.grid.every((v, i) => v === real.grid[i])) throw new Error(`replay differs from generate at ${size}/${seed}`);
    drawn += d.length; kept += 1;
    for (const x of d) if (!x.kept && dropped.length < SAMPLE) dropped.push({ clues: x.clues });
  }
  let several = 0, uniqueDeep = 0, unknown = 0;
  for (const x of dropped) {
    const n = countAnswers(size, x.clues);
    if (n === null) unknown++; else if (n >= 2) several++; else if (n === 1) uniqueDeep++;
  }
  return { size, seeds: seeds.length, drawn, kept, keptRate: kept / drawn, picturesPerBoard: drawn / kept, sample: dropped.length, several, uniqueDeep, unknown };
}

// ── Part 2: rounds of line logic on the pool ─────────────────────────────────────────────────────────────────────────
/** Rounds of line logic (each round: every line once, against the board at the round's start). */
function rounds(size: number, clues: Clues) {
  let g = new Int8Array(size * size).fill(-1);
  const known: number[] = []; // cells known after each round
  for (let round = 1; round <= 200; round++) {
    const next = g.slice();
    for (let L = 0; L < size * 2; L++) {
      const row = L < size, idx = row ? L : L - size;
      const at = (i: number) => (row ? idx * size + i : i * size + idx);
      const line = Int8Array.from({ length: size }, (_, i) => g[at(i)]);
      const solved = solveLine(line, row ? clues.rows[idx] : clues.cols[idx]);
      if (!solved) throw new Error('contradiction');
      for (let i = 0; i < size; i++) if (solved[i] !== -1) next[at(i)] = solved[i];
    }
    const k = next.reduce((s, v) => s + (v === -1 ? 0 : 1), 0);
    known.push(k);
    g = next;
    if (k === size * size) return { rounds: round, known, grid: g };
    if (round > 1 && known[round - 1] === known[round - 2]) throw new Error('stuck');
  }
  throw new Error('too many rounds');
}
/** Overlap on an empty line: cells fixed = Σ max(0, run − slack), slack = n − (Σ runs + gaps). */
const slack = (n: number, clue: number[]) => n - (clue.reduce((s, x) => s + x, 0) + Math.max(0, clue.length - 1));

const quant = (xs: number[], q: number) => { const s = xs.slice().sort((a, b) => a - b); const i = (s.length - 1) * q; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
const histogram = (xs: number[]) => { const h = new Map<number, number>(); for (const x of xs) h.set(x, (h.get(x) ?? 0) + 1); return [...h.entries()].sort((a, b) => a[0] - b[0]).map(([v, n]) => ({ v, n })); };

const smallSeeds = Array.from({ length: SMALL_SEEDS }, (_, i) => i + 1);
const poolSeeds = NO_DB ? Array.from({ length: SMALL_SEEDS }, (_, i) => i + 1)
  : psql(`select seed from public.logic_pool where game = 'nonogram' and size = 15 order by seed`).split('\n').map(Number);

const gen = [acceptance(5, smallSeeds), acceptance(10, smallSeeds), acceptance(15, poolSeeds)];

type PoolBoard = { seed: number; rounds: number; first: number; filled: number; zeroSlack: number; blocks: number };
const poolInfo = (seed: number): PoolBoard => {
  const { grid, clues } = generate(15, seed);
  const r = rounds(15, clues);
  const lines = [...clues.rows, ...clues.cols];
  return {
    seed, rounds: r.rounds, first: r.known[0], filled: grid.reduce((s, v) => s + v, 0),
    zeroSlack: lines.filter((c) => c.length > 0 && slack(15, c) === 0).length + lines.filter((c) => c.length === 0).length,
    blocks: lines.reduce((s, c) => s + c.length, 0),
  };
};
const pool = poolSeeds.map(poolInfo);
const poolStats = {
  boards: pool.length,
  rounds: { min: Math.min(...pool.map((x) => x.rounds)), median: quant(pool.map((x) => x.rounds), 0.5), max: Math.max(...pool.map((x) => x.rounds)), hist: histogram(pool.map((x) => x.rounds)) },
  firstRoundPct: { p10: quant(pool.map((x) => x.first / 225), 0.1) * 100, median: quant(pool.map((x) => x.first / 225), 0.5) * 100, p90: quant(pool.map((x) => x.first / 225), 0.9) * 100 },
  filledPct: quant(pool.map((x) => x.filled / 225), 0.5) * 100,
  zeroSlackLinesMedian: quant(pool.map((x) => x.zeroSlack), 0.5),
  blocksPerLine: pool.reduce((s, x) => s + x.blocks, 0) / (pool.length * 30),
};

// The same rounds on a small board for the figures: a 10×10 seed outside the pool (pool boards are 15×15).
const EXAMPLE_SEED = 7;
const ex = generate(10, EXAMPLE_SEED);
const exRounds = (() => {
  const size = 10;
  let g = new Int8Array(size * size).fill(-1);
  const snaps: number[][] = [];
  for (;;) {
    const next = g.slice();
    for (let L = 0; L < size * 2; L++) {
      const row = L < size, idx = row ? L : L - size;
      const at = (i: number) => (row ? idx * size + i : i * size + idx);
      const line = Int8Array.from({ length: size }, (_, i) => g[at(i)]);
      const s = solveLine(line, row ? ex.clues.rows[idx] : ex.clues.cols[idx])!;
      for (let i = 0; i < size; i++) if (s[i] !== -1) next[at(i)] = s[i];
    }
    g = next; snaps.push(Array.from(g));
    if (!g.includes(-1)) break;
  }
  return snaps;
})();
const example = { seed: EXAMPLE_SEED, size: 10, clues: ex.clues, answer: ex.grid, rounds: exRounds };

// ── Part 3: solve times (aggregates) ─────────────────────────────────────────────────────────────────────────────────
let times: unknown = null;
if (!NO_DB) {
  const rows = psql(`
    select b.seed, r.ms from public.logic_runs r join public.logic_boards b on b.id = r.board_id
     where r.game = 'nonogram' and b.size = 15 and r.result = 'clear' and r.flag is null and r.ms > 0`).split('\n').filter(Boolean)
    .map((l) => l.split('|').map(Number) as [number, number]);
  const range = JSON.parse(psql(`select json_build_object('from', to_char(min(r.started_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(r.started_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'))
     from public.logic_runs r join public.logic_boards b on b.id = r.board_id where r.game = 'nonogram' and b.size = 15 and r.result = 'clear' and r.flag is null`));
  const bySeed = new Map(pool.map((x) => [x.seed, x]));
  const runs = rows.map(([seed, ms]) => ({ ...(bySeed.get(seed) ?? poolInfo(seed)), ms }));
  const groupBy = (label: string, f: (x: PoolBoard) => boolean) => {
    const ms = runs.filter(f).map((x) => x.ms);
    return { label, runs: ms.length, medianMin: ms.length ? quant(ms, 0.5) / 60000 : null, p25Min: ms.length ? quant(ms, 0.25) / 60000 : null, p75Min: ms.length ? quant(ms, 0.75) / 60000 : null };
  };
  const rank = (xs: number[]) => { const idx = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r = new Array<number>(xs.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const spearman = (a: number[], b: number[]) => { const ra = rank(a), rb = rank(b); const m = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length; const ma = m(ra), mb = m(rb); let num = 0, da = 0, db = 0; for (let i = 0; i < ra.length; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; } return num / Math.sqrt(da * db); };
  times = {
    range, runs: runs.length, boards: new Set(runs.map((x) => x.seed)).size, medianMin: quant(runs.map((x) => x.ms), 0.5) / 60000,
    byRounds: [
      groupBy('≤5', (x) => x.rounds <= 5), groupBy('6', (x) => x.rounds === 6), groupBy('7', (x) => x.rounds === 7),
      groupBy('8', (x) => x.rounds === 8), groupBy('9–10', (x) => x.rounds >= 9 && x.rounds <= 10), groupBy('11+', (x) => x.rounds >= 11),
    ],
    byFirst: [
      groupBy('<15%', (x) => x.first / 225 < 0.15), groupBy('15–25%', (x) => x.first / 225 >= 0.15 && x.first / 225 < 0.25),
      groupBy('25–35%', (x) => x.first / 225 >= 0.25 && x.first / 225 < 0.35), groupBy('≥35%', (x) => x.first / 225 >= 0.35),
    ],
    spearmanRounds: spearman(runs.map((x) => x.rounds), runs.map((x) => x.ms)),
    spearmanFirst: spearman(runs.map((x) => x.first), runs.map((x) => x.ms)),
  };
}

const out = { generator: gen, pool: poolStats, times, example };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) {
  const header = `// GENERATED by scripts/nonogram-lines/lines.ts — do not edit by hand. Regenerate with:\n//   node scripts/nonogram-lines/lines.ts --ts ${TS_OUT}\n// Generator acceptance, rounds of line logic on the 15×15 pool, aggregate clear times, and a 10×10 example board.\n`;
  writeFileSync(TS_OUT, `${header}export const NONOGRAM_LINES = ${JSON.stringify(out)} as const;\n`);
}
