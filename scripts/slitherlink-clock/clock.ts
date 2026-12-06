// 개발 이야기 「슬리더링크는 몇 시에 제일 잘 풀릴까」: when people play the challenge maps, how long a solve takes, and
// whether the hour or the weekday changes it — counted from finished 「새로운 맵」 runs (slither_runs, kind 'new').
//
//   node scripts/slitherlink-clock/clock.ts                                              # JSON on stdout
//   node scripts/slitherlink-clock/clock.ts --ts src/content/devlog/data/slitherlink-clock.ts
//
// Read-only, aggregates only: no user id, nickname or single run leaves the database. Players are numbered inside
// the query (row_number) so the same-player comparison can be done here without ids. Hours and weekdays are KST.
// A run is an "attempt" when it lasted at least 60 s (shorter ones are mostly peeks at a map and a quick way out).
// Solve times are the recorded `ms` of cleared runs (what the ranking uses).
import { psqlJson, pct, round, wilson, writeData, argOf } from '../game-theory/db.ts';

const TS_OUT = argOf('--ts');
type Run = { p: number; ms: number; clear: boolean; h: number; d: number; hints: number; erase: number | null };
const runs = psqlJson<Run[]>(`
  with u as (select user_id, row_number() over (order by min(started_at)) p from public.slither_runs group by user_id)
  select coalesce(json_agg(json_build_object('p', u.p, 'ms', r.ms, 'clear', r.result = 'clear',
    'h', extract(hour from r.started_at at time zone 'Asia/Seoul')::int,
    'd', extract(isodow from r.started_at at time zone 'Asia/Seoul')::int,
    'hints', coalesce(r.hints, 0), 'erase', r.erase_moves)), '[]')
  from public.slither_runs r join u using (user_id)
  where r.kind = 'new' and r.result in ('clear', 'fail') and r.flag is null and r.ms >= 60000`) ?? [];
const meta = psqlJson<{ from: string; to: string; allNew: number; short: number }>(`
  select json_build_object('from', (min(started_at) at time zone 'Asia/Seoul')::date, 'to', (max(started_at) at time zone 'Asia/Seoul')::date,
    'allNew', count(*) filter (where result in ('clear','fail')),
    'short', count(*) filter (where result in ('clear','fail') and ms < 60000))
  from public.slither_runs where kind = 'new' and flag is null`);

const quant = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b); if (!s.length) return 0;
  const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
const min = (ms: number) => round(ms / 60000, 1);
const clears = runs.filter((r) => r.clear);
const times = clears.map((r) => r.ms);
const logs = times.map((t) => Math.log(t));
const lm = logs.reduce((a, x) => a + x, 0) / logs.length;
const lsd = Math.sqrt(logs.reduce((a, x) => a + (x - lm) ** 2, 0) / (logs.length - 1));

// Distribution of solve times
const EDGES = [0, 3, 5, 7, 10, 15, 20, 30, 60, Infinity];
const hist = EDGES.slice(0, -1).map((lo, i) => {
  const hi = EDGES[i + 1];
  const n = times.filter((t) => t >= lo * 60000 && t < hi * 60000).length;
  return { lo, hi: Number.isFinite(hi) ? hi : null, n, pct: pct(n, times.length) };
});
// A log-normal with the same log-mean and log-sd, for comparison
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const lnCdf = (m: number) => (m <= 0 ? 0 : 0.5 * (1 + erf((Math.log(m * 60000) - lm) / (lsd * Math.SQRT2))));
const histFit = hist.map((b) => round(100 * ((b.hi === null ? 1 : lnCdf(b.hi)) - lnCdf(b.lo)), 1));

// By KST hour, then 3-hour bands
const byHour = Array.from({ length: 24 }, (_, h) => {
  const rs = runs.filter((r) => r.h === h), cs = rs.filter((r) => r.clear);
  return { h, attempts: rs.length, share: pct(rs.length, runs.length), clears: cs.length, clearPct: pct(cs.length, rs.length), medianMin: cs.length ? min(quant(cs.map((r) => r.ms), 0.5)) : null };
});
const BANDS = [[0, 3], [3, 6], [6, 9], [9, 12], [12, 15], [15, 18], [18, 21], [21, 24]] as const;
const band = (h: number) => BANDS.findIndex(([a, b]) => h >= a && h < b);
const byBand = BANDS.map(([a, b], i) => {
  const rs = runs.filter((r) => band(r.h) === i), cs = rs.filter((r) => r.clear);
  return { band: `${a}–${b}`, attempts: rs.length, share: pct(rs.length, runs.length), clears: cs.length, clearPct: pct(cs.length, rs.length), clearCI: wilson(cs.length, rs.length),
    medianMin: min(quant(cs.map((r) => r.ms), 0.5)), p25Min: min(quant(cs.map((r) => r.ms), 0.25)), p75Min: min(quant(cs.map((r) => r.ms), 0.75)) };
});
const byDay = [1, 2, 3, 4, 5, 6, 7].map((d) => {
  const rs = runs.filter((r) => r.d === d), cs = rs.filter((r) => r.clear);
  return { d, attempts: rs.length, share: pct(rs.length, runs.length), clearPct: pct(cs.length, rs.length), clearCI: wilson(cs.length, rs.length), medianMin: min(quant(cs.map((r) => r.ms), 0.5)) };
});

// Same-player comparison: a player's median in a band against their own median in the evening (18–24), for players
// with at least 3 clears in both. Reported: the median of those ratios, and how many players were faster.
const REF = (h: number) => h >= 18;
const byPlayer = new Map<number, Run[]>();
for (const r of clears) { const l = byPlayer.get(r.p) ?? []; l.push(r); byPlayer.set(r.p, l); }
const SLOTS = [
  { id: 'dawn', test: (h: number) => h < 6 },
  { id: 'morning', test: (h: number) => h >= 6 && h < 12 },
  { id: 'afternoon', test: (h: number) => h >= 12 && h < 18 },
] as const;
const samePlayer = SLOTS.map((s) => {
  const ratios: number[] = [];
  for (const [, list] of byPlayer) {
    const a = list.filter((r) => s.test(r.h)).map((r) => r.ms), b = list.filter((r) => REF(r.h)).map((r) => r.ms);
    if (a.length >= 3 && b.length >= 3) ratios.push(quant(a, 0.5) / quant(b, 0.5));
  }
  return { slot: s.id, players: ratios.length, medianRatio: round(quant(ratios, 0.5), 2), faster: ratios.filter((x) => x < 1).length };
});
const weekend = (() => {
  const ratios: number[] = [];
  for (const [, list] of byPlayer) {
    const a = list.filter((r) => r.d >= 6).map((r) => r.ms), b = list.filter((r) => r.d <= 5).map((r) => r.ms);
    if (a.length >= 3 && b.length >= 3) ratios.push(quant(a, 0.5) / quant(b, 0.5));
  }
  return { players: ratios.length, medianRatio: round(quant(ratios, 0.5), 2), faster: ratios.filter((x) => x < 1).length };
})();

// Who plays when: the share of all clears made by the players with the most clears
const perPlayer = [...byPlayer.values()].map((l) => l.length).sort((a, b) => b - a);
const top10 = Math.max(1, Math.round(perPlayer.length / 10));
// The busiest tenth of players (by clears): what share of each band's clears they made
const ranked = [...byPlayer.entries()].sort((a, b) => b[1].length - a[1].length);
const heavy = new Set(ranked.slice(0, top10).map(([p]) => p));
const heavyByBand = BANDS.map(([a, b], i) => { const cs = clears.filter((r) => band(r.h) === i); return { band: `${a}–${b}`, heavyPct: pct(cs.filter((r) => heavy.has(r.p)).length, cs.length) }; });
const concentration = { players: perPlayer.length, top10pctPlayers: top10, top10pctShare: pct(perPlayer.slice(0, top10).reduce((a, x) => a + x, 0), clears.length), medianClearsPerPlayer: quant(perPlayer, 0.5) };

// Hints and erasing
const hinted = clears.filter((r) => r.hints > 0), plain = clears.filter((r) => r.hints === 0);
const withErase = clears.filter((r) => r.erase !== null);
const eraseQ = [0.25, 0.5, 0.75].map((q) => quant(withErase.map((r) => r.erase!), q));
const eraseBands = [
  { label: `0–${Math.round(eraseQ[0])}`, test: (e: number) => e <= eraseQ[0] },
  { label: `${Math.round(eraseQ[0]) + 1}–${Math.round(eraseQ[1])}`, test: (e: number) => e > eraseQ[0] && e <= eraseQ[1] },
  { label: `${Math.round(eraseQ[1]) + 1}–${Math.round(eraseQ[2])}`, test: (e: number) => e > eraseQ[1] && e <= eraseQ[2] },
  { label: `${Math.round(eraseQ[2]) + 1}+`, test: (e: number) => e > eraseQ[2] },
].map((b) => { const xs = withErase.filter((r) => b.test(r.erase!)); return { label: b.label, n: xs.length, medianMin: min(quant(xs.map((r) => r.ms), 0.5)) }; });

const data = {
  taken: new Date().toISOString().slice(0, 10),
  period: { from: meta.from, to: meta.to },
  runsAll: meta.allNew, runsShort: meta.short, attempts: runs.length, clears: clears.length, clearPct: pct(clears.length, runs.length),
  solve: { medianMin: min(quant(times, 0.5)), p25Min: min(quant(times, 0.25)), p75Min: min(quant(times, 0.75)), p90Min: min(quant(times, 0.9)), p10Min: min(quant(times, 0.1)),
    meanMin: min(times.reduce((a, x) => a + x, 0) / times.length), geoMeanMin: min(Math.exp(lm)), logSd: round(lsd, 2) },
  hist: hist.map((b, i) => ({ ...b, fitPct: histFit[i] })),
  byHour, byBand, byDay, samePlayer, weekend, concentration, heavyByBand,
  hints: { hinted: hinted.length, hintedPct: pct(hinted.length, clears.length), hintedMedianMin: min(quant(hinted.map((r) => r.ms), 0.5)), plainMedianMin: min(quant(plain.map((r) => r.ms), 0.5)) },
  erase: eraseBands,
};
if (TS_OUT) writeData(TS_OUT, 'scripts/slitherlink-clock/clock.ts', 'SLITHER_CLOCK', data, `Aggregates of 슬리더링크 「새로운 맵」 runs (slither_runs, kind 'new'), taken ${data.taken}.`);
else console.log(JSON.stringify(data, null, 1));
