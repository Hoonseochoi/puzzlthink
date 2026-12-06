// 퍼즐의 게임이론 「시간 경매의 균형」: the equilibrium of one auction of 시간 경매 under our rules, a whole-match
// simulation with the game's own engine, and aggregate records.
//
//   node scripts/game-theory/time-auction.ts             # JSON on stdout (model + simulation + DB aggregates)
//   node scripts/game-theory/time-auction.ts --no-db     # without the records
//   node scripts/game-theory/time-auction.ts --ts src/content/game-theory/data/time-auction.ts
//
// Part 1 (no player data). One auction, as in src/lib/timeAuction.ts: n players, a piece worth v points, every bidder
// pays their own hold, the longest hold wins, and with two or more bidders the single shortest hold takes a −1 stone;
// letting go in the countdown costs nothing. Nobody can see who is still holding (the board runs while anyone holds,
// you included), so a hold is a sealed bid: an all-pay auction, not a war of attrition. Model: a player values points
// linearly and a second of time at c points (c = the "price of time"). The symmetric equilibrium (derived in the
// article) is: sit out with probability q = (m / (v + m))^(1/(n−1)) (m = 1, the minus stone), otherwise hold for a time
// drawn from G on [0, v/c], where  v·(q + (1−q)G)^(n−1) − m·[(1 − (1−q)G)^(n−1) − q^(n−1)] = c·x.
// Everyone's expected gain is 0: the whole piece is paid for in time. The price c is set so that, over a match, the
// table's expected spending equals its total time (unspent time only breaks ties).
//
// Part 2 (no player data). Whole matches with the game's engine (newTimeAuction / taSettle / taStandings): six players,
// five playing the model, one seat trying a different plan; mean place, wins, eliminations. Bids are floored to 0.1 s
// and capped at the time left, as in the game.
//
// Part 3 (aggregates only): game_results for time_auction. No user id, nickname or single game leaves the database.
// Read-only (default_transaction_read_only=on).
import { argOf, psqlJson, writeData } from './db.ts';
import { TA_FORMATS, TA_UNIT, type TaFormatId, type TimeAuction, newTimeAuction, taLotValue, taNextRound, taSettle, taStandings } from '../../src/lib/timeAuction.ts';

const NO_DB = process.argv.includes('--no-db');
const TS_OUT = argOf('--ts');
const SIMS = Number(argOf('--sims') ?? 20000);
const M = 1; // the minus stone
const r4 = (x: number) => Number(x.toFixed(4));

// ── Part 1: one auction ───────────────────────────────────────────────────────────────────────────────────────────
const sitOut = (n: number, v: number) => (M / (v + M)) ** (1 / (n - 1));
/** c·x as a function of G (the share of bidders who hold shorter than x). */
const costAt = (n: number, v: number, G: number) => { const q = sitOut(n, v); return v * (q + (1 - q) * G) ** (n - 1) - M * ((1 - (1 - q) * G) ** (n - 1) - q ** (n - 1)); };
/** Expected points paid in time per auction by the whole table (= v·P(sold) − m·P(minus stone given)). */
const tableSpend = (n: number, v: number) => { const q = sitOut(n, v); const sold = 1 - q ** n; const minus = 1 - q ** n - n * (1 - q) * q ** (n - 1); return v * sold - M * minus; };
const lotValues = (format: TaFormatId) => Array.from({ length: TA_FORMATS[format].rounds }, (_, i) => taLotValue(i + 1, TA_FORMATS[format].rounds));
/** Price of time (points per second) at which the table spends, on average, exactly its time. */
const priceOf = (format: TaFormatId, n: number) => lotValues(format).reduce((s, v) => s + tableSpend(n, v), 0) / (n * TA_FORMATS[format].bank / 1000);
/** Hold time (s) at quantile G of the bidders' distribution. */
const holdAt = (n: number, v: number, c: number, G: number) => costAt(n, v, G) / c;

const one = [2, 3, 4, 5, 6].map((n) => ({
  n,
  lots: [1, 2, 3].map((v) => {
    const q = sitOut(n, v);
    return { v, sitOut: r4(q), nobody: r4(q ** n), lone: r4(n * (1 - q) * q ** (n - 1)), minusGiven: r4(1 - q ** n - n * (1 - q) * q ** (n - 1)), tableSpendPoints: r4(tableSpend(n, v)) };
  }),
}));
const formats = (['quick', 'standard', 'broadcast'] as TaFormatId[]).map((f) => {
  const c = priceOf(f, 6);
  return {
    format: f, bankSec: TA_FORMATS[f].bank / 1000, rounds: TA_FORMATS[f].rounds, values: lotValues(f), pointsOnTable: lotValues(f).reduce((a, b) => a + b, 0),
    pricePerPoint: r4(c), secondsPerPoint: r4(1 / c),
    holds: [1, 2, 3].map((v) => ({ v, max: r4(v / c), p25: r4(holdAt(6, v, c, 0.25)), median: r4(holdAt(6, v, c, 0.5)), p75: r4(holdAt(6, v, c, 0.75)), p90: r4(holdAt(6, v, c, 0.9)) })),
  };
});
// A check of the closed form on the 0.1 s grid: the best pure hold against five model players gains at most this much.
function gridCheck(format: TaFormatId, v: number) {
  const n = 6, c = priceOf(format, n), q = sitOut(n, v);
  const Gof = (x: number) => { let lo = 0, hi = 1; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (costAt(n, v, mid) / c < x) lo = mid; else hi = mid; } return lo; };
  let best = -Infinity;
  for (let x = 0.1; x <= v / c + 5; x += 0.1) {
    const G = x >= v / c ? 1 : Gof(x);
    const win = (q + (1 - q) * G) ** (n - 1);
    const minus = (1 - (1 - q) * G) ** (n - 1) - q ** (n - 1);
    best = Math.max(best, v * win - M * minus - c * x);
  }
  return r4(best);
}
const check = [1, 2, 3].map((v) => ({ v, bestGain: gridCheck('standard', v) }));

// ── Part 2: whole matches with the engine ────────────────────────────────────────────────────────────────────────
const rand = mulberry32(20261206);
/** mulberry32: a small seeded generator with good statistical quality (a plain LCG's low bits are correlated). */
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Backward induction: after the last auction time is worth nothing (it only breaks ties), so on the last piece a model
// player holds everything it has left. Before that it plays the one-auction equilibrium at the match's price of time.
type Plan = 'model' | 'static' | 'always' | 'bigOnly' | 'saver' | 'tiny' | 'hoard';
const PLANS: Plan[] = ['model', 'static', 'always', 'bigOnly', 'saver', 'tiny', 'hoard'];
function holdFor(plan: Plan, g: TimeAuction, seat: number, c: number): number {
  const v = taLotValue(g.round, g.rounds), n = 6, q = sitOut(n, v), bank = g.bank[seat];
  const draw = () => holdAt(n, v, c, rand()) * 1000;
  const eq = () => (rand() < q ? 0 : draw());
  const last = g.round === g.rounds;
  let ms = 0;
  if (last && plan !== 'static') ms = bank; // everything left on the last piece
  else switch (plan) {
    case 'model': case 'static': ms = eq(); break;
    case 'always': ms = draw(); break; // never sits out
    case 'bigOnly': ms = v === 1 ? 0 : eq(); break; // lets every 1-point piece go
    case 'saver': ms = eq() / 2; break; // holds half as long
    case 'tiny': ms = v === 1 ? TA_UNIT : eq(); break; // a 0.1 s poke at every 1-point piece
    case 'hoard': ms = 0; break; // sits everything out until the last piece
  }
  ms = Math.min(bank, Math.floor(ms / TA_UNIT) * TA_UNIT);
  return ms;
}
function playMatch(format: TaFormatId, focal: Plan, table: Plan[] = ['model', 'model', 'model', 'model', 'model']) {
  const c = priceOf(format, 6);
  let g = newTimeAuction([true, true, true, true, true, true], format);
  while (g.phase !== 'finished') {
    const bids = g.bank.map((_, s) => holdFor(s === 0 ? focal : table[s - 1], g, s, c));
    g = { ...g, phase: 'live', joined: bids.map((b) => b > 0), bids };
    g = taSettle(g)!;
    g = taNextRound(g)!;
  }
  const st = taStandings(g);
  return { g, st };
}
const sim = (['quick', 'standard'] as TaFormatId[]).map((format) => {
  const plans = PLANS.map((plan) => {
    let place = 0, first = 0, out = 0, score = 0, left = 0, minus = 0, tokens = 0, capped = 0;
    let unsold = 0, minusGiven = 0, rounds = 0, lowTie = 0;
    for (let i = 0; i < SIMS; i++) {
      const { g, st } = playMatch(format, plan);
      place += st.place[0]!; if (st.piece === 0) first++; if (st.eliminated.includes(0)) out++;
      score += g.points[0] - g.minus[0]; left += g.bank[0] / 1000; minus += g.minus[0]; tokens += g.tokens[0];
      if (g.bank[0] === 0) capped++;
      for (const r of g.log) { rounds++; if (r.outcome !== 'won') unsold++; if (r.minus !== null) minusGiven++; }
      // the lowest score shared by two or more players: remaining time decides who is eliminated
      const scores = g.points.map((p, k) => p - g.minus[k]); const low = Math.min(...scores); if (scores.filter((x) => x === low).length >= 2) lowTie++;
    }
    return { plan, place: r4(place / SIMS), first: r4(first / SIMS), out: r4(out / SIMS), score: r4(score / SIMS), left: r4(left / SIMS), minus: r4(minus / SIMS), tokens: r4(tokens / SIMS), ranOut: r4(capped / SIMS), unsold: r4(unsold / rounds), minusPerAuction: r4(minusGiven / rounds), lowTie: r4(lowTie / SIMS) };
  });
  return { format, sims: SIMS, plans };
});

// Which plans survive when everyone adapts? Replicator dynamics over the seven plans, at the table's stakes: the piece
// (sole first place) is +1, elimination (last place, shared or not) −1. Each step simulates every plan against five
// seats drawn from the current mix, then shifts the mix toward plans that did better than average.
function evolve(format: TaFormatId, steps: number, perStep: number) {
  let mix = PLANS.map(() => 1 / PLANS.length);
  const drawPlan = () => { let r = rand(); for (let i = 0; i < PLANS.length; i++) { r -= mix[i]; if (r <= 0) return PLANS[i]; } return PLANS.at(-1)!; };
  let last: number[] = [];
  for (let step = 0; step < steps; step++) {
    const u = PLANS.map((plan) => {
      let s = 0;
      for (let k = 0; k < perStep; k++) { const { st } = playMatch(format, plan, [drawPlan(), drawPlan(), drawPlan(), drawPlan(), drawPlan()]); s += (st.piece === 0 ? 1 : 0) - (st.eliminated.includes(0) ? 1 : 0); }
      return s / perStep;
    });
    const avgU = u.reduce((a, x, i) => a + x * mix[i], 0);
    mix = mix.map((x, i) => x * Math.exp(4 * (u[i] - avgU)));
    const z = mix.reduce((a, b) => a + b, 0); mix = mix.map((x) => x / z);
    last = u;
  }
  return { format, steps, perStep, mix: PLANS.map((plan, i) => ({ plan, share: r4(mix[i]), payoff: r4(last[i]) })) };
}
const evolution = (['quick', 'standard'] as TaFormatId[]).map((f) => evolve(f, Number(argOf('--steps') ?? 60), Number(argOf('--per-step') ?? 4000)));

// ── Part 3: records (aggregates only) ─────────────────────────────────────────────────────────────────────────────
const rowAgg = (where: string, by: string) => `
select coalesce(json_agg(json_build_object('key', k, 'rows', n, 'place', pl, 'first', f, 'out', o, 'tokens', t, 'minus', mi, 'score', sc, 'leftShare', ls, 'players', np) order by n desc), '[]')
  from (select ${by} as k, count(*) as n, round(avg((detail->>'place')::int), 2) as pl,
               round(avg(((detail->>'place')::int = 1)::int), 4) as f, round(avg((detail->>'out')::boolean::int), 4) as o,
               round(avg((detail->>'tokens')::int), 2) as t, round(avg((detail->>'minus')::int), 2) as mi, round(avg((detail->>'score')::int), 2) as sc,
               round(avg((detail->>'left')::numeric / case detail->>'format' when 'quick' then 120000 when 'standard' then 300000 else 600000 end), 4) as ls,
               round(avg((detail->>'players')::int), 2) as np
          from public.game_results where game = 'time_auction' and ${where} group by 1 having count(*) >= 20) s`;
let records: unknown = null;
if (!NO_DB) {
  records = {
    range: psqlJson(`select json_build_object('from', to_char(min(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD')) from public.game_results where game = 'time_auction'`),
    // vs the AI (one row per match, the person's), by format
    aiByFormat: psqlJson(rowAgg(`mode = 'ai'`, `detail->>'format'`)),
    // friend and open rooms (one row per person per match)
    friend: psqlJson(rowAgg(`mode = 'friend'`, `'all'`)),
    // all rows: does leftover time go with a better or a worse place? (share of the bank left, in bands)
    byLeft: psqlJson(`
      select coalesce(json_agg(json_build_object('band', b, 'rows', n, 'place', pl, 'out', o, 'minus', mi) order by b), '[]') from (
        select case when l = 0 then 0 when l < 0.05 then 1 when l < 0.15 then 2 else 3 end as b, count(*) as n,
               round(avg(place), 2) as pl, round(avg(out::int), 4) as o, round(avg(minus), 2) as mi
          from (select (detail->>'left')::numeric / case detail->>'format' when 'quick' then 120000 when 'standard' then 300000 else 600000 end as l,
                       (detail->>'place')::int as place, (detail->>'out')::boolean as out, (detail->>'minus')::int as minus
                  from public.game_results where game = 'time_auction' and (detail->>'players')::int = 6) x group by 1) s`),
  };
}

const out = { one, formats, check, sim, evolution, records };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/time-auction.ts', 'TA_GT', out, `Part 1 is the closed-form equilibrium of one auction; part 2 simulates matches with the game's engine; part 3 is aggregate game_results.`);
