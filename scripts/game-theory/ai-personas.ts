// 퍼즐의 게임이론 「AI 성격 열 가지, 정말 세기가 같을까」: the ten AI personalities of the betting games are styles
// that choose only between moves the full-strength estimate rates as close (src/lib/aiPersona.ts). If that holds, a
// human's win rate should not depend on the persona. This counts real AI matches and tests it.
//
//   node scripts/game-theory/ai-personas.ts                 # JSON on stdout
//   node scripts/game-theory/ai-personas.ts --ts src/content/game-theory/data/ai-personas.ts
//
// Data: game_results (mode 'ai', detail.persona and detail.difficulty) of 흑과 백, 흑과 백 II, 인디언 포커 and 양면 포커,
// read-only, aggregates only. Players are numbered inside the query; no id leaves the database. A draw counts as half
// a win. The test: each match's expected win chance is the overall win rate at its difficulty in that game, so a
// persona that met more hard matches is not blamed for it; Pearson's χ² over the ten personas (9 degrees of freedom)
// compares observed wins with those expectations.
import { psqlJson, pct, round, wilson, writeData, argOf } from './db.ts';

const TS_OUT = argOf('--ts');
const GAMES = ['black_white', 'black_white_2', 'indian_poker', 'two_sided_poker'] as const;
const PERSONAS = ['calc', 'aggro', 'careful', 'bluffer', 'trap', 'chaser', 'whim', 'grinder', 'opener', 'closer'] as const;
type Row = { g: string; persona: string; diff: string; w: number; kSame: number; kAll: number };
const rows = psqlJson<Row[]>(`
  with r as (
    select game g, detail->>'persona' persona, coalesce(detail->>'difficulty', 'normal') diff,
      case result when 'win' then 1 when 'draw' then 0.5 else 0 end w,
      row_number() over (partition by user_id, game, detail->>'persona' order by played_at) - 1 "kSame",
      row_number() over (partition by user_id, game order by played_at) - 1 "kAll"
    from public.game_results
    where mode = 'ai' and game in (${GAMES.map((g) => `'${g}'`).join(',')}) and detail ? 'persona')
  select coalesce(json_agg(r), '[]') from r`) ?? [];
const meta = psqlJson<{ from: string; to: string; players: number }>(`
  select json_build_object('from', (min(played_at) at time zone 'Asia/Seoul')::date, 'to', (max(played_at) at time zone 'Asia/Seoul')::date, 'players', count(distinct user_id))
  from public.game_results where mode = 'ai' and game in (${GAMES.map((g) => `'${g}'`).join(',')}) and detail ? 'persona'`);

// χ² upper tail for k degrees of freedom (regularized upper incomplete gamma, series / continued fraction).
function lgamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x; const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5); let s = 1.000000000190015;
  for (const v of c) s += v / ++y;
  return -t + Math.log((2.5066282746310005 * s) / x);
}
function gammaQ(a: number, x: number): number {
  if (x < a + 1) { let sum = 1 / a, del = sum, ap = a; for (let i = 0; i < 500; i++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; } return 1 - sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break; }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}
const chiP = (x: number, k: number) => gammaQ(k / 2, x / 2);

const games = GAMES.map((g) => {
  const rs = rows.filter((r) => r.g === g);
  const diffs = [...new Set(rs.map((r) => r.diff))].sort();
  const pDiff = Object.fromEntries(diffs.map((d) => { const xs = rs.filter((r) => r.diff === d); return [d, xs.reduce((a, r) => a + r.w, 0) / xs.length]; }));
  let chi = 0;
  const personas = PERSONAS.map((p) => {
    const xs = rs.filter((r) => r.persona === p);
    const obs = xs.reduce((a, r) => a + r.w, 0);
    const exp = xs.reduce((a, r) => a + pDiff[r.diff], 0);
    const v = xs.reduce((a, r) => a + pDiff[r.diff] * (1 - pDiff[r.diff]), 0);
    chi += (obs - exp) ** 2 / v;
    return { persona: p, n: xs.length, winPct: pct(obs, xs.length), ci: wilson(Math.round(obs), xs.length), expPct: pct(exp, xs.length), z: round((obs - exp) / Math.sqrt(v), 2) };
  });
  const all = rs.reduce((a, r) => a + r.w, 0);
  return { game: g, n: rs.length, winPct: pct(all, rs.length), byDiff: diffs.map((d) => ({ diff: d, n: rs.filter((r) => r.diff === d).length, winPct: round(100 * pDiff[d]) })),
    personas, chi2: round(chi, 2), df: PERSONAS.length - 1, p: round(chiP(chi, PERSONAS.length - 1), 3),
    spread: round(Math.max(...personas.map((x) => x.winPct)) - Math.min(...personas.map((x) => x.winPct)), 1) };
});

// The spread pure chance makes: simulate the same games with every persona at its expected win chance.
function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = mulberry(20261206);
const chance = GAMES.map((g) => {
  const rs = rows.filter((r) => r.g === g);
  const pDiff: Record<string, number> = {};
  for (const d of new Set(rs.map((r) => r.diff))) { const xs = rs.filter((r) => r.diff === d); pDiff[d] = xs.reduce((a, r) => a + r.w, 0) / xs.length; }
  const spreads: number[] = [];
  for (let t = 0; t < 2000; t++) {
    const rates = PERSONAS.map((p) => { const xs = rs.filter((r) => r.persona === p); let w = 0; for (const r of xs) w += rand() < pDiff[r.diff] ? 1 : 0; return (100 * w) / xs.length; });
    spreads.push(Math.max(...rates) - Math.min(...rates));
  }
  spreads.sort((a, b) => a - b);
  return { game: g, medianSpread: round(spreads[1000], 1), p95Spread: round(spreads[1900], 1) };
});

// Pooled over the four games: each persona's z (observed − expected over sd), summed with Stouffer's method.
const pooled = PERSONAS.map((p) => {
  const zs = games.map((g) => g.personas.find((x) => x.persona === p)!);
  const n = zs.reduce((a, x) => a + x.n, 0);
  return { persona: p, n, z: round(zs.reduce((a, x) => a + x.z, 0) / Math.sqrt(zs.length), 2), meanDiffPct: round(zs.reduce((a, x) => a + (x.winPct - x.expPct) * x.n, 0) / n, 1) };
});

// Do people learn a persona? Matches by players with at least 5 earlier matches in that game: first meeting with this
// persona against the third or later meeting. Win rates relative to the difficulty's average (so the mix cancels).
const exp = (g: string, d: string) => { const xs = rows.filter((r) => r.g === g && r.diff === d); return xs.reduce((a, r) => a + r.w, 0) / xs.length; };
const learn = (test: (r: Row) => boolean, lo = 5, hi = 1e9) => { const xs = rows.filter((r) => r.kAll >= lo && r.kAll <= hi && test(r)); const o = xs.reduce((a, r) => a + r.w, 0), e = xs.reduce((a, r) => a + exp(r.g, r.diff), 0); return { n: xs.length, winPct: pct(o, xs.length), expPct: pct(e, xs.length), diffPct: round((100 * (o - e)) / xs.length, 1) }; };
const learning = { first: learn((r) => r.kSame === 0), second: learn((r) => r.kSame === 1), thirdPlus: learn((r) => r.kSame >= 2),
  // the same split inside two experience bands (6th–20th match in the game, 21st on), so experience is held level
  mid: { first: learn((r) => r.kSame === 0, 5, 19), thirdPlus: learn((r) => r.kSame >= 2, 5, 19) },
  late: { first: learn((r) => r.kSame === 0, 20), thirdPlus: learn((r) => r.kSame >= 2, 20) } };
// and overall experience in the game, persona aside
const expCurve = [[0, 0], [1, 4], [5, 19], [20, 1e9]].map(([a, b]) => { const xs = rows.filter((r) => r.kAll >= a && r.kAll <= b); const o = xs.reduce((s, r) => s + r.w, 0), e = xs.reduce((s, r) => s + exp(r.g, r.diff), 0); return { from: a + 1, to: b >= 1e9 ? null : b + 1, n: xs.length, winPct: pct(o, xs.length), expPct: pct(e, xs.length), diffPct: round((100 * (o - e)) / xs.length, 1) }; });

const data = { taken: new Date().toISOString().slice(0, 10), period: { from: meta.from, to: meta.to }, players: meta.players, matches: rows.length, games, chance, pooled, learning, expCurve };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/ai-personas.ts', 'AI_PERSONAS', data, `Aggregates of AI matches with a persona (game_results), taken ${data.taken}.`);
else console.log(JSON.stringify(data));
