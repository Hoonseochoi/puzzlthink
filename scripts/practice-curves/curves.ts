// 개발 이야기 「연습하면 얼마나 빨라질까」: the k-th clear of the same player, across six logic puzzles, against the
// power law of practice (time ≈ a · k^−b).
//
//   node scripts/practice-curves/curves.ts                 # JSON on stdout
//   node scripts/practice-curves/curves.ts --ts src/content/devlog/data/practice-curves.ts
//
// Data (aggregates only, read-only): cleared 「새로운 맵」 runs — slither_runs (kind 'new') for 슬리더링크 and
// logic_runs (kind 'new') for the challenge boards of 스타배틀, 노노그램, 컬러 링크, 한붓길 and 비나이로. Each
// player's clears are ordered by start time and numbered k = 1, 2, …; no id or single run leaves the database.
// To keep the same people on every k, only players with at least K = 10 clears in that game count, and each of
// their times is divided by their own median over k = 1…10 (so a fast player and a slow one weigh the same).
// Reported per k: the median of those ratios. The slope b is a least-squares fit of log(ratio) on log(k).
import { psqlJson, round, writeData, argOf } from '../game-theory/db.ts';

const TS_OUT = argOf('--ts');
const K = 10;
const GAMES = [
  { id: 'slitherlink', sql: `select user_id, started_at, ms from public.slither_runs where kind = 'new' and result = 'clear'` },
  ...['starbattle', 'nonogram', 'colorlink', 'onestroke', 'binairo'].map((g) => ({ id: g, sql: `select user_id, started_at, ms from public.logic_runs where game = '${g}' and kind = 'new' and result = 'clear'` })),
];
const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); if (!s.length) return 0; const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };

const games = GAMES.map(({ id, sql }) => {
  // one row per player: their first K clear times in order (players numbered in the query; no id leaves)
  const lists = psqlJson<number[][]>(`
    with c as (select user_id, ms, row_number() over (partition by user_id order by started_at) k from (${sql}) x),
         ok as (select user_id from c group by user_id having count(*) >= ${K})
    select coalesce(json_agg(t.ts), '[]') from (select json_agg(ms order by k) ts from c join ok using (user_id) where k <= ${K} group by user_id) t`) ?? [];
  const totals = psqlJson<{ players: number; clears: number }>(`select json_build_object('players', count(distinct user_id), 'clears', count(*)) from (${sql}) x`);
  const ratios = lists.map((ts) => { const m = quant(ts, 0.5); return ts.map((t) => t / m); });
  const curve = Array.from({ length: K }, (_, i) => round(quant(ratios.map((r) => r[i]), 0.5), 2));
  const medFirst = round(quant(lists.map((ts) => ts[0]), 0.5) / 60000, 1), medTenth = round(quant(lists.map((ts) => ts[K - 1]), 0.5) / 60000, 1);
  // least squares on log-log
  const xs = curve.map((_, i) => Math.log(i + 1)), ys = curve.map((v) => Math.log(v));
  const mx = xs.reduce((a, x) => a + x, 0) / K, my = ys.reduce((a, y) => a + y, 0) / K;
  const b = -xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const r2 = (() => { const a = my + b * mx; const ssr = ys.reduce((s, y, i) => s + (y - (a - b * xs[i])) ** 2, 0), sst = ys.reduce((s, y) => s + (y - my) ** 2, 0); return 1 - ssr / sst; })();
  // share of players whose 10th clear was faster than their 1st
  const faster = lists.filter((ts) => ts[K - 1] < ts[0]).length;
  // The long run: players with at least 50 clears, their median time per block of ten clears, against their first block.
  const long = psqlJson<number[][]>(`
    with c as (select user_id, ms, row_number() over (partition by user_id order by started_at) k from (${sql}) x),
         ok as (select user_id from c group by user_id having count(*) >= 50)
    select coalesce(json_agg(t.ts), '[]') from (select json_agg(ms order by k) ts from c join ok using (user_id) where k <= 50 group by user_id) t`) ?? [];
  const blocks = long.length >= 5 ? Array.from({ length: 5 }, (_, b) => round(quant(long.map((ts) => quant(ts.slice(b * 10, b * 10 + 10), 0.5) / quant(ts.slice(0, 10), 0.5)), 0.5), 2)) : null;
  return { id, longPlayers: long.length, blocks, players: totals.players, clears: totals.clears, regulars: lists.length, curve, b: round(b, 2), r2: round(r2, 2),
    firstMin: medFirst, tenthMin: medTenth, fasterPct: round((100 * faster) / Math.max(1, lists.length)), speedup: round(curve[0] / curve[K - 1], 2) };
});
const period = psqlJson<{ from: string; to: string }>(`select json_build_object('from', least((select min(started_at) from public.slither_runs), (select min(started_at) from public.logic_runs))::date, 'to', greatest((select max(started_at) from public.slither_runs), (select max(started_at) from public.logic_runs))::date)`);
const data = { taken: new Date().toISOString().slice(0, 10), period, K, games };
if (TS_OUT) writeData(TS_OUT, 'scripts/practice-curves/curves.ts', 'PRACTICE_CURVES', data, `Aggregates of cleared 「새로운 맵」 runs (slither_runs, logic_runs), taken ${data.taken}.`);
else console.log(JSON.stringify(data));
