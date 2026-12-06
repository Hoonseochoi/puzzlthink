// 퍼즐의 게임이론 「러시안 룰렛, 용감한 선택의 값」: exact odds for each decision of our 러시안 룰렛, a strategy-level
// simulation on the game's own engine, and aggregate records.
//
//   node scripts/game-theory/russian-roulette.ts           # JSON on stdout (odds + simulation + DB aggregates)
//   node scripts/game-theory/russian-roulette.ts --no-db   # without the records
//   node scripts/game-theory/russian-roulette.ts --ts src/content/game-theory/data/russian-roulette.ts
//
// Part 1 (no player data). Two of six chambers are loaded, all C(6,2) = 15 ways equally likely (src/lib/russianRoulette.ts,
// loadChambers), and chamber c fires at seat muzzle + c, so exactly two seats are hit in every game. We list the 15 ways
// and count, for each thing a player can know, the chance that their own chamber is loaded, before and after each move.
//
// Part 2 (no player data). Whole games with the engine (newRussianRoulette / applyRRAction / passEmptyPlayers): six seats,
// each playing one of a few plans written for this article (not the site's AI). A plan sees only what a player sees:
// public inspections, its own private ones, the muzzle and its own credits — never others' credits, the pool or anyone's
// private results. We measure survival for each plan against tables of other plans, then let the mix evolve
// (replicator dynamics) to see which plans hold up when everyone adapts.
//
// Part 3 (aggregates only): game_results for russian_roulette. No user id, nickname or single game leaves the database.
// Read-only (default_transaction_read_only=on).
import { argOf, psqlJson, writeData } from './db.ts';
import { RR_CHAMBERS, RR_PLAYERS, type RRAction, type RussianRoulette, applyRRAction, canAct, newRussianRoulette, passEmptyPlayers } from '../../src/lib/russianRoulette.ts';

const NO_DB = process.argv.includes('--no-db');
const TS_OUT = argOf('--ts');
const GAMES = Number(argOf('--games') ?? 20000);
const r4 = (x: number) => Number(x.toFixed(4));

// ── Part 1: the 15 loadings ───────────────────────────────────────────────────────────────────────────────────────
// Chambers are counted from the one that fires at you: 0 = yours, 1 = the one before yours (it becomes yours if the
// muzzle turns one step), 2 = two before, and so on.
const LOADS: [number, number][] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) LOADS.push([a, b]);
const loaded = (l: [number, number], c: number) => l[0] === c || l[1] === c;
const frac = (num: number, den: number) => ({ num, den, p: r4(num / den) });
const odds = {
  layouts: LOADS.length,
  prior: frac(LOADS.filter((l) => loaded(l, 0)).length, 15),
  // You privately inspect your chamber and the one before it (the pair a one-step turn would give you).
  ownPair: {
    bothEmpty: frac(LOADS.filter((l) => !loaded(l, 0) && !loaded(l, 1)).length, 15),
    mineEmptyNextLoaded: frac(LOADS.filter((l) => !loaded(l, 0) && loaded(l, 1)).length, 15),
    mineLoadedNextEmpty: frac(LOADS.filter((l) => loaded(l, 0) && !loaded(l, 1)).length, 15),
    bothLoaded: frac(LOADS.filter((l) => loaded(l, 0) && loaded(l, 1)).length, 15),
  },
  // Turning the muzzle without knowing anything: your new chamber is chamber 1 (one step) or 2 (two steps).
  blindTurn1: frac(LOADS.filter((l) => loaded(l, 1)).length, 15),
  blindTurn2: frac(LOADS.filter((l) => loaded(l, 2)).length, 15),
  // You know yours is loaded and nothing else: a one-step turn hits the other bullet with chance 1/5.
  escapeBlind: frac(LOADS.filter((l) => loaded(l, 0) && loaded(l, 1)).length, LOADS.filter((l) => loaded(l, 0)).length),
  // A pair that does not include yours is shown publicly (chambers 2 and 3, say): your chance in each case.
  otherPair: (() => {
    const cases = [[false, false], [true, false], [false, true], [true, true]].map(([x, y]) => {
      const fit = LOADS.filter((l) => loaded(l, 2) === x && loaded(l, 3) === y);
      return { shown: [x, y], ways: fit.length, mine: frac(fit.filter((l) => loaded(l, 0)).length, fit.length) };
    });
    return cases;
  })(),
  // The neighbour before you (whose chamber becomes yours after a one-step turn) inspects privately and then turns one
  // step. If they only ever turn when their own chamber is loaded, your new chamber is loaded for sure; if they turn
  // blind, it is 1/3. (Their old chamber is now yours.)
  afterNeighbourTurn: { ifTheyKnew: 1, ifBlind: frac(5, 15) },
  // Exactly two seats are hit in every game, so the six survival chances always add up to 4.
  survivorsPerGame: 4,
};

// ── Part 2: plans and simulation ─────────────────────────────────────────────────────────────────────────────────
const rand = mulberry32(6061);
/** mulberry32: a small seeded generator with good statistical quality (a plain LCG's low bits are correlated). */
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pairCells = (pair: number) => [pair, (pair + 1) % RR_CHAMBERS];
type Plan = 'casual' | 'penny' | 'scout' | 'late' | 'blind';
const PLANS: Plan[] = ['casual', 'penny', 'scout', 'late', 'blind'];

/** What seat `s` knows about chamber `c` (public or its own private look), or null. */
const known = (g: RussianRoulette, s: number, c: number) => g.publicIntel[c] ?? g.privateIntel[s][c];
function danger(g: RussianRoulette, s: number, c: number) {
  const intel = Array.from({ length: RR_CHAMBERS }, (_, i) => known(g, s, i));
  const v = intel[(c + 12) % 6];
  if (v !== null) return v ? 1 : 0;
  const unseen = intel.filter((x) => x === null).length, left = Math.max(0, 2 - intel.filter((x) => x === true).length);
  return unseen ? left / unseen : 0;
}
/** A 1-credit move that tells nobody anything about your chamber: pay into the pool on a pair away from yours. */
function filler(g: RussianRoulette, s: number, mine: number): RRAction {
  const away = [0, 1, 2, 3, 4, 5].filter((p) => !pairCells(p).some((c) => c === mine || c === (mine + 5) % 6 || c === (mine + 4) % 6));
  return { kind: 'manipulate', amount: 1, pair: away[Math.floor(rand() * away.length)] ?? (mine + 3) % 6 };
}
function choose(plan: Plan, g: RussianRoulette, s: number): RRAction {
  const credit = g.credits[s];
  const mine = (s - g.muzzle + 6) % 6; // the chamber that fires at s
  const unknownPair = () => { const ps = [0, 1, 2, 3, 4, 5].map((p) => ({ p, u: pairCells(p).filter((c) => known(g, s, c) === null).length })).sort((a, b) => b.u - a.u || rand() - 0.5); return ps[0].p; };
  switch (plan) {
    case 'casual': { // a random affordable move
      const opts: RRAction[] = [{ kind: 'publicInspect', pair: Math.floor(rand() * 6) }, { kind: 'privateInspect', pair: Math.floor(rand() * 6) }, { kind: 'rotate1' }, { kind: 'rotate2' }, { kind: 'manipulate', amount: (1 + Math.floor(rand() * 3)) as 1 | 2 | 3, pair: Math.floor(rand() * 6) }];
      const ok = opts.filter((a) => canAct(g, s, a));
      return ok[Math.floor(rand() * ok.length)];
    }
    case 'penny': return { kind: 'publicInspect', pair: unknownPair() }; // 1 credit a turn, shown to all
    case 'blind': return credit >= 3 && rand() < 0.5 ? { kind: 'rotate1' } : { kind: 'publicInspect', pair: unknownPair() };
    case 'scout': case 'late': {
      if (known(g, s, mine) === null) return credit >= 2 ? { kind: 'privateInspect', pair: (mine + 5) % 6 } : { kind: 'publicInspect', pair: (mine + 5) % 6 };
      if (known(g, s, mine)) {
        const wait = plan === 'late' && credit > 4; // 'late' keeps its turn for its last credits
        if (!wait) {
          const turns = ([[1, 'rotate1', 3], [2, 'rotate2', 4]] as const).filter(([, , cost]) => credit >= cost).map(([st, kind]) => ({ kind, risk: danger(g, s, mine - st) })).sort((a, b) => a.risk - b.risk);
          if (turns.length && turns[0].risk < 1) return { kind: turns[0].kind };
        }
      }
      return filler(g, s, mine);
    }
  }
}
function play(plans: Plan[]) {
  let g = newRussianRoulette(rand);
  for (let guard = 0; g.phase === 'playing' && guard < 400; guard++) {
    g = passEmptyPlayers(g);
    if (g.phase !== 'playing') break;
    const s = g.turn;
    const a = choose(plans[s], g, s);
    const next = applyRRAction(g, s, a) ?? applyRRAction(g, s, { kind: 'publicInspect', pair: 0 });
    if (!next) break;
    g = next;
  }
  return g;
}
// Survival of `focal` in a random seat against five seats drawn by `table()`.
function versus(focal: Plan, table: () => Plan, games: number) {
  let alive = 0, rounds = 0;
  const bySeat = new Array<number>(6).fill(0), seatN = new Array<number>(6).fill(0);
  for (let i = 0; i < games; i++) {
    const seat = Math.floor(rand() * RR_PLAYERS);
    const plans = Array.from({ length: RR_PLAYERS }, (_, k) => (k === seat ? focal : table()));
    const g = play(plans);
    const ok = !g.hits.includes(seat);
    if (ok) alive++;
    bySeat[seat] += ok ? 1 : 0; seatN[seat]++;
    rounds += g.round;
  }
  return { survival: r4(alive / games), rounds: r4(rounds / games), bySeat: bySeat.map((x, k) => r4(x / Math.max(1, seatN[k]))) };
}
const matrix = PLANS.map((focal) => ({ focal, vs: PLANS.map((t) => ({ table: t, ...versus(focal, () => t, GAMES) })) }));
// Replicator dynamics on survival.
function evolve(steps: number, perStep: number) {
  let mix = PLANS.map(() => 1 / PLANS.length);
  const draw = () => { let r = rand(); for (let i = 0; i < PLANS.length; i++) { r -= mix[i]; if (r <= 0) return PLANS[i]; } return PLANS.at(-1)!; };
  let u: number[] = [];
  for (let step = 0; step < steps; step++) {
    u = PLANS.map((p) => versus(p, draw, perStep).survival);
    const avg = u.reduce((a, x, i) => a + x * mix[i], 0);
    mix = mix.map((x, i) => x * Math.exp(6 * (u[i] - avg)));
    const z = mix.reduce((a, b) => a + b, 0); mix = mix.map((x) => x / z);
  }
  return { steps, perStep, mix: PLANS.map((p, i) => ({ plan: p, share: r4(mix[i]), survival: r4(u[i]) })) };
}
const evolution = evolve(Number(argOf('--steps') ?? 40), Number(argOf('--per-step') ?? 3000));
// Seat effect in a table of five plans mixed as evolved: none of the seats is safer by more than noise? (all 'scout')
const seatScout = versus('scout', () => 'scout', GAMES).bySeat;

// ── Part 3: records (aggregates only) ─────────────────────────────────────────────────────────────────────────────
let records: unknown = null;
if (!NO_DB) {
  const agg = (where: string, by: string) => psqlJson(`
    select coalesce(json_agg(json_build_object('key', k, 'games', n, 'survival', s, 'rounds', r) order by k), '[]')
      from (select ${by} as k, count(*) as n, round(avg((result = 'win')::int)::numeric, 4) as s, round(avg((detail->>'round')::numeric), 2) as r
              from public.game_results where game = 'russian_roulette' and ${where} group by 1 having count(*) >= 20) x`);
  records = {
    range: psqlJson(`select json_build_object('from', to_char(min(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD')) from public.game_results where game = 'russian_roulette'`),
    byMode: agg('true', 'mode'),
    byLevel: agg(`mode = 'ai'`, `detail->>'level'`),
    // how long games last (the round in which the shots came) and survival by it; only AI games record the round
    byRound: agg(`mode = 'ai' and detail ? 'round'`, `least((detail->>'round')::int, 9)`),
  };
}

const out = { games: GAMES, odds, matrix, evolution, seatScout, records };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/russian-roulette.ts', 'RR_GT', out, `Part 1 counts the 15 loadings; part 2 simulates games with the engine; part 3 is aggregate game_results.`);
