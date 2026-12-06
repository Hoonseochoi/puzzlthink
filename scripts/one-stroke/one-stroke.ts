// 개발 이야기 「한붓길은 왜 한붓그리기보다 어려울까」: Euler paths vs Hamiltonian paths, how many routes a bare grid
// allows, how many numbers the generator needs to leave exactly one, and how people draw the 7×7 challenge boards.
//
//   node scripts/one-stroke/one-stroke.ts                 # JSON on stdout (≈1–2 min)
//   node scripts/one-stroke/one-stroke.ts --seven scripts/one-stroke/hampath-7.json --ts src/content/devlog/data/one-stroke.ts
//
// Part 1 (no player data): Hamiltonian paths of the bare n×n grid, n = 2–6 counted here by
// scripts/one-stroke/hampath-count.ts (the same search), 7 read from scripts/one-stroke/hampath-7.json (saved output of `hampath-count.ts 7`, about 2 minutes).
// Part 2 (no player data): boards 1–300 of each size built by generate() in src/lib/onestroke.ts — how many numbers
// it leaves, and how many of them a search needs before the route is unique. These are not the live challenge boards.
// Part 3 (aggregates only): logic_runs of 한붓길 (7×7 challenge): every finished run (most clears take under a
// minute, so no minimum length here), clears, time, and the edit
// log (`steps`) of cleared runs — lines drawn, erased and ✕ marks. Read-only; no id or single run leaves the database.
import { spawnSync } from 'node:child_process';
import { psqlJson, pct, round, writeData, argOf } from '../game-theory/db.ts';
import { generate, countSolutions, ONESTROKE_SIZES } from '../../src/lib/onestroke.ts';

const TS_OUT = argOf('--ts');
const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); if (!s.length) return 0; const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };

// ── Part 1 ───────────────────────────────────────────────────────────────────────────────────────────────────────
const SEVEN = { n: 7, directed: 0, undirected: 0 }; // filled below from hampath-count.ts 7 output
const grid = [2, 3, 4, 5, 6].map((n) => JSON.parse(spawnSync('node', ['scripts/one-stroke/hampath-count.ts', String(n)], { encoding: 'utf8' }).stdout) as { n: number; directed: number; undirected: number });
const SEVEN_OUT = argOf('--seven'); // path to a saved `hampath-count.ts 7` line, so the long count is not rerun every time
if (SEVEN_OUT) Object.assign(SEVEN, JSON.parse((await import('node:fs')).readFileSync(SEVEN_OUT, 'utf8').split('\n').find((l) => l.startsWith('{'))!));
const paths = [...grid.map(({ n, directed, undirected }) => ({ n, directed, undirected })), ...(SEVEN.directed ? [{ n: 7, directed: SEVEN.directed, undirected: SEVEN.undirected }] : [])];

// ── Part 2 ───────────────────────────────────────────────────────────────────────────────────────────────────────
const BOARDS = 300;
const gen = ONESTROKE_SIZES.map((n) => {
  const counts: number[] = [], endsOnly: number[] = [];
  const t0 = Date.now();
  for (let seed = 1; seed <= BOARDS; seed++) {
    const { numbers } = generate(n, seed);
    counts.push(numbers.filter((x) => x > 0).length);
    // with only 1 and the last number left: how many routes (capped)
    const last = Math.max(...numbers), bare = numbers.map((x) => (x === 1 ? 1 : x === last ? 2 : 0));
    endsOnly.push(countSolutions(n, bare, 1000, 2_000_000).count);
  }
  console.error(`size ${n}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return { n, cells: n * n, boards: BOARDS, numbersMedian: quant(counts, 0.5), numbersMin: Math.min(...counts), numbersMax: Math.max(...counts),
    densityPct: round((100 * quant(counts, 0.5)) / (n * n)), endsOnlyMedian: quant(endsOnly, 0.5), endsOnlyCapped: pct(endsOnly.filter((x) => x >= 1000).length, BOARDS) };
});

// ── Part 3 ───────────────────────────────────────────────────────────────────────────────────────────────────────
type Run = { clear: boolean; ms: number; add: number | null; erase: number | null; cross: number | null };
const runs = psqlJson<Run[]>(`
  select coalesce(json_agg(json_build_object('clear', result = 'clear', 'ms', ms,
    'add', x.add, 'erase', x.erase, 'cross', x.cross)), '[]')
  from public.logic_runs r
  left join lateral (
    select count(*) filter (where (c->>1)::int = 1) add, count(*) filter (where (c->>1)::int = 0) erase, count(*) filter (where (c->>1)::int = 2) cross
    from jsonb_array_elements(case when r.result = 'clear' and jsonb_typeof(r.steps) = 'array' then r.steps else '[]'::jsonb end) s,
         jsonb_array_elements(s->'c') c) x on true
  where r.game = 'onestroke' and r.result in ('clear', 'fail') and r.flag is null`) ?? [];
const meta = psqlJson<{ from: string; to: string; players: number; boards: number }>(`
  select json_build_object('from', (min(started_at) at time zone 'Asia/Seoul')::date, 'to', (max(started_at) at time zone 'Asia/Seoul')::date,
    'players', count(distinct user_id), 'boards', count(distinct board_id))
  from public.logic_runs where game = 'onestroke' and result in ('clear', 'fail') and flag is null`);
// Short runs (all finished runs), for the clear rate of quick solves
const all = psqlJson<{ clears: number; runs: number; under60: number; clearsUnder60: number }>(`
  select json_build_object('runs', count(*), 'clears', count(*) filter (where result = 'clear'),
    'under60', count(*) filter (where ms < 60000), 'clearsUnder60', count(*) filter (where ms < 60000 and result = 'clear'))
  from public.logic_runs where game = 'onestroke' and result in ('clear', 'fail') and flag is null`);
const clears = runs.filter((r) => r.clear);
const logged = clears.filter((r) => r.add !== null && r.add > 0);
const lines = 7 * 7 - 1;
const human = {
  period: { from: meta.from, to: meta.to }, players: meta.players, boards: meta.boards,
  attempts: runs.length, clears: clears.length, clearPct: pct(clears.length, runs.length),
  allRuns: all.runs, allClears: all.clears, under60: all.under60, clearsUnder60: all.clearsUnder60,
  medianClearSec: Math.round(quant(clears.map((r) => r.ms), 0.5) / 1000), p25ClearSec: Math.round(quant(clears.map((r) => r.ms), 0.25) / 1000), p75ClearSec: Math.round(quant(clears.map((r) => r.ms), 0.75) / 1000),
  p90ClearSec: Math.round(quant(clears.map((r) => r.ms), 0.9) / 1000), medianFailSec: Math.round(quant(runs.filter((r) => !r.clear).map((r) => r.ms), 0.5) / 1000),
  logged: logged.length, lines,
  addMedian: quant(logged.map((r) => r.add!), 0.5), eraseMedian: quant(logged.map((r) => r.erase!), 0.5),
  noErasePct: pct(logged.filter((r) => r.erase === 0).length, logged.length),
  crossUsersPct: pct(logged.filter((r) => (r.cross ?? 0) > 0).length, logged.length),
  extraDist: [[0, 0], [1, 5], [6, 15], [16, 1e9]].map(([a, b]) => ({ from: a, to: b >= 1e9 ? null : b, pct: pct(logged.filter((r) => r.add! - lines >= a && r.add! - lines <= b).length, logged.length) })),
};

const data = { taken: new Date().toISOString().slice(0, 10), paths, gen, human };
if (TS_OUT) writeData(TS_OUT, 'scripts/one-stroke/one-stroke.ts', 'ONE_STROKE', data, `Grid path counts, generator boards 1–${BOARDS} per size, and 한붓길 challenge aggregates (logic_runs), taken ${data.taken}.`);
else console.log(JSON.stringify(data));
