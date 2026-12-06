// 개발 이야기 「결합, 결을 외칠 때를 확률로」: exact numbers for 결! 합! boards, plus aggregates from solo challenges.
//
//   node scripts/gyulhap-odds/odds.ts                 # JSON on stdout (enumeration + DB aggregates)
//   node scripts/gyulhap-odds/odds.ts --no-db         # enumeration only
//   node scripts/gyulhap-odds/odds.ts --ts src/content/devlog/data/gyulhap-odds.ts   # also write the article's data file
//
// Part 1 (no player data): the game deals 9 of the 27 cards (src/lib/gyulhap.ts, dealGyulCards: a uniform shuffle),
// so every 9-card board is equally likely. We list all C(27,9) = 4,686,825 boards and count the haps on each one with
// the game's own isHap. From that one table come the hap-count distribution, the chance that no hap is left once you
// have found k, and the value of calling 결 at that moment (+3 if right, −1 if wrong; src/components/gyulhap/GyulhapGame.tsx).
//
// Part 2 (aggregates only): solo 10-minute and 5-minute challenges in game_results. Only counts and percentiles are
// selected — no user id, nickname or single game leaves the database. Read-only (default_transaction_read_only=on).
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { GYUL_DECK, isHap } from '../../src/lib/gyulhap.ts';

const args = process.argv.slice(2);
const argOf = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const NO_DB = args.includes('--no-db');
const TS_OUT = argOf('--ts');

// ── Part 1: every board ─────────────────────────────────────────────────────────────────────────────────────────────
const N = 27, K = 9;
// third[a][b]: the one card that makes a hap with cards a and b (it always exists and is unique).
const third: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(-1));
let lines = 0;
for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let c = b + 1; c < N; c++) {
  if (!isHap([GYUL_DECK[a], GYUL_DECK[b], GYUL_DECK[c]])) continue;
  lines++;
  third[a][b] = third[b][a] = c; third[a][c] = third[c][a] = b; third[b][c] = third[c][b] = a;
}
for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b && third[a][b] < 0) throw new Error('pair without a third card');

const dist = new Array<number>(13).fill(0); // boards by number of haps (0..12)
// How the haps of a board share cards: boards where some card is in 4+ haps, and the most haps through one card.
const maxThroughCard = new Array<number>(13).fill(0);
let boards = 0;
let zeroExample: number[] | null = null, twelveExample: number[] | null = null, twelveOneAttr = 0, eightOneLoner = 0;
const pick = new Array<number>(K).fill(0);
const inBoard = new Uint8Array(N);
const rec = (start: number, depth: number) => {
  if (depth === K) {
    boards++;
    let haps = 0;
    const through = new Array<number>(K).fill(0);
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) {
      const t = third[pick[i]][pick[j]];
      if (t > pick[j] && inBoard[t]) { haps++; through[i]++; through[j]++; through[pick.indexOf(t)]++; }
    }
    dist[haps]++;
    if (haps === 0 && !zeroExample) zeroExample = pick.slice();
    if (haps === 12) {
      const fixed = (['shape', 'color', 'background'] as const).some((k) => new Set(pick.map((c) => GYUL_DECK[c][k])).size === 1);
      if (fixed) twelveOneAttr++; else if (!twelveExample) twelveExample = pick.slice();
    }
    // 8-hap boards: exactly one card in no hap (the card swapped in from outside a plane)?
    if (haps === 8 && through.filter((t) => t === 0).length === 1) eightOneLoner++;
    const m = Math.max(...through);
    if (m > maxThroughCard[haps]) maxThroughCard[haps] = m;
    return;
  }
  for (let c = start; c <= N - (K - depth); c++) {
    pick[depth] = c; inBoard[c] = 1;
    rec(c + 1, depth + 1);
    inBoard[c] = 0;
  }
};
rec(0, 0);

// No 10 cards are free of haps (so 9 is the most a hap-free hand can hold): count 10-card sets with no hap.
let tenNoHap = 0, tenSets = 0;
{
  const p10 = new Array<number>(10).fill(0);
  const has = new Uint8Array(N);
  const r10 = (start: number, depth: number): void => {
    if (depth === 10) { tenSets++; tenNoHap++; return; }
    for (let c = start; c <= N - (10 - depth); c++) {
      // adding c must not complete a hap with two cards already chosen
      let ok = true;
      for (let i = 0; i < depth && ok; i++) { const t = third[p10[i]][c]; if (t < c && has[t]) ok = false; }
      if (!ok) { tenSets += binom(N - c - 1, 10 - depth - 1); continue; }
      p10[depth] = c; has[c] = 1;
      r10(c + 1, depth + 1);
      has[c] = 0;
    }
  };
  r10(0, 0);
}
function binom(n: number, k: number) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); }

const mean = dist.reduce((s, n, k) => s + n * k, 0) / boards;
const pct = (n: number) => (100 * n) / boards;
// After finding k haps: chance none is left = P(N = k) / P(N ≥ k). Calling 결 is worth 3p − (1 − p) = 4p − 1.
const atLeast = (k: number) => dist.slice(k).reduce((s, n) => s + n, 0);
const after = dist.map((_, k) => {
  const rest = atLeast(k);
  const p = rest ? dist[k] / rest : 0;
  // haps still on the board, on average, among boards that have at least k
  const left = rest ? dist.reduce((s, n, j) => s + (j >= k ? n * (j - k) : 0), 0) / rest : 0;
  return { found: k, boardsAtLeast: rest, noMoreBoards: dist[k], pNoMore: p, evCall: 4 * p - 1, expLeft: left };
}).filter((r) => r.boardsAtLeast > 0);

const enumeration = {
  cards: N, boardSize: K, boards, lines, pairsPerBoard: (K * (K - 1)) / 2, triplesPerBoard: (K * (K - 1) * (K - 2)) / 6,
  meanHaps: mean, meanHapsExact: '84/25',
  distribution: dist.map((n, k) => ({ haps: k, boards: n, pct: pct(n) })).filter((r) => r.boards > 0),
  impossible: dist.map((n, k) => (n === 0 ? k : -1)).filter((k) => k >= 0),
  maxThroughCard: maxThroughCard.map((m, k) => ({ haps: k, max: m })).filter((r) => dist[r.haps] > 0),
  afterFinding: after,
  perfectBoardValue: mean + 3,
  // Examples for the figures (card ids 0..26, as in GYUL_DECK): the first 0-hap board in enumeration order, and the
  // first 12-hap board in which no attribute is the same on all nine cards. twelveOneAttr: 12-hap boards with one
  // attribute fixed (all circles, all red, …).
  zeroExample, twelveExample, twelveOneAttr,
  // every 10-card set (C(27,10)) checked: tenSets should equal 8,436,285 and tenNoHap should be 0
  tenSets, tenNoHap,
  // 8-hap boards in which exactly one card is in no hap; equals the 8-hap count when every such board is a plane with
  // one card swapped (39 planes × 9 cards out × 18 cards in = 6,318).
  eightOneLoner, planeSwaps: 39 * 9 * 18,
};

// ── Part 2: solo challenges (aggregates only) ─────────────────────────────────────────────────────────────────────
function psql(sql: string) {
  const out = spawnSync('docker', ['exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
    'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (out.status !== 0) throw new Error(out.stderr || 'psql failed');
  return out.stdout.trim();
}
const CHALLENGES = `
with g as (
  select detail->>'mode' as mode, (detail->>'score')::int as score, (detail->>'rounds')::int as rounds,
         (detail->>'durationMs')::numeric as ms
    from public.game_results
   where game = 'gyulhap' and mode = 'solo' and detail->>'mode' in ('challenge10', 'challenge5')
     and coalesce((detail->>'exits')::int, 0) = 0 and (detail->>'rounds') is not null
)
select json_agg(json_build_object(
  'mode', mode, 'games', n, 'from', d0, 'to', d1,
  'scoreP25', s25, 'scoreMedian', s50, 'scoreP75', s75, 'scoreP90', s90,
  'boardsMedian', r50, 'boardsP90', r90,
  'perBoardMedian', pb50, 'perBoardP90', pb90,
  'secPerBoardMedian', spb50, 'secPerBoardP10', spb10, 'pointsPerMinMedian', ppm50,
  'negative', neg) order by mode desc)
from (
  select mode, count(*) as n,
         percentile_cont(0.25) within group (order by score) as s25,
         percentile_cont(0.5) within group (order by score) as s50,
         percentile_cont(0.75) within group (order by score) as s75,
         percentile_cont(0.9) within group (order by score) as s90,
         percentile_cont(0.5) within group (order by rounds) as r50,
         percentile_cont(0.9) within group (order by rounds) as r90,
         percentile_cont(0.5) within group (order by score::numeric / rounds) as pb50,
         percentile_cont(0.9) within group (order by score::numeric / rounds) as pb90,
         percentile_cont(0.5) within group (order by ms / 1000 / rounds) as spb50,
         percentile_cont(0.1) within group (order by ms / 1000 / rounds) as spb10,
         percentile_cont(0.5) within group (order by score::numeric / (ms / 60000)) as ppm50,
         count(*) filter (where score < 0) as neg,
         null::text as d0, null::text as d1
    from g group by mode
) s`;
const RANGE = `select json_build_object('from', to_char(min(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'))
  from public.game_results where game = 'gyulhap' and mode = 'solo' and detail->>'mode' in ('challenge10', 'challenge5')`;

let records: unknown = null;
if (!NO_DB) {
  const rows = JSON.parse(psql(CHALLENGES)) as Record<string, number | string | null>[];
  const range = JSON.parse(psql(RANGE)) as { from: string; to: string };
  const round = (v: unknown, d = 2) => (typeof v === 'number' ? Number(v.toFixed(d)) : v);
  records = { range, modes: rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'from' && k !== 'to').map(([k, v]) => [k, round(v)]))) };
}

// Calling 결 without a last full check: right (chance p) saves the check's T seconds, wrong costs 1 point and the search
// goes on anyway. Worth it when p · T · rate > 1 − p, i.e. p > 1 / (1 + rate · T). rate = the 10-minute median points/sec.
let breakEven: unknown = null;
if (records) {
  const ten = (records as { modes: { mode: string; pointsPerMinMedian: number }[] }).modes.find((m) => m.mode === 'challenge10')!;
  const rate = ten.pointsPerMinMedian / 60;
  breakEven = { ratePerSec: rate, rows: [5, 10, 20, 30].map((T) => ({ checkSec: T, pStar: 1 / (1 + rate * T) })) };
}

const out = { enumeration, records, breakEven };
console.log(JSON.stringify(out, null, 2));

if (TS_OUT) {
  const header = `// GENERATED by scripts/gyulhap-odds/odds.ts — do not edit by hand. Regenerate with:\n//   node scripts/gyulhap-odds/odds.ts --ts ${TS_OUT}\n// Part 1 enumerates all C(27,9) boards; part 2 is aggregate solo-challenge numbers from game_results.\n`;
  writeFileSync(TS_OUT, `${header}export const GYULHAP_ODDS = ${JSON.stringify(out, null, 2)} as const;\n`);
}
