// 퍼즐의 게임이론 「인디언 포커의 균형」: an equilibrium of one hand of our 인디언 포커, and match records.
//
//   node scripts/game-theory/indian-poker.ts              # JSON on stdout (solver + match simulation + DB aggregates)
//   node scripts/game-theory/indian-poker.ts --no-db      # without the records
//   node scripts/game-theory/indian-poker.ts --ts src/content/game-theory/data/indian-poker.ts
//
// Part 1 (no player data). One hand under the rules of src/lib/indianPoker.ts and src/lib/indianPokerRoom.ts: a fresh
// 20-card deck (1–10 twice), each player sees only the other's card, both ante 1, the opener must raise past the antes
// and cannot fold, the other side folds, calls or raises, a raise passes the turn back, a call shows the cards, the
// higher card takes the pot, and folding a 10 pays min(10, chips left) more. Two simplifications, stated in the text:
//   • bet sizes: a bet is a total from the ladder 2, 3, 5, 8, 13, 20 (capped at the shorter stack, which is always on
//     the ladder as the all-in), instead of any whole number;
//   • a tie (same card) splits the pot here; in the game the pot carries to the next hand, which is worth the same
//     on average to both sides.
// Payoff = chips won. We solve with CFR+ (exact expectations over all 190 card pairs) and check the result with an exact
// best response (exploitability, in chips per hand). The same solve runs with the 10-fold penalty switched off, to see
// what the penalty changes, and for every effective stack 2–20 for a full-match simulation (part 2).
//
// Part 2 (no player data). Whole matches (20 chips each, a deck reshuffled every 10 hands, tied pots carried, the first
// player alternating) where both sides play the equilibrium for the current shorter stack: how many hands a match lasts.
//
// Part 3 (aggregates only): game_results for indian_poker by mode, AI level and persona. No user id, nickname or single
// game leaves the database. Read-only (default_transaction_read_only=on).
import { argOf, psqlJson, writeData } from './db.ts';

const NO_DB = process.argv.includes('--no-db');
const TS_OUT = argOf('--ts');
const ITERS = Number(argOf('--iters') ?? 4000);

const LADDER = [2, 3, 5, 8, 13, 20];
const CARDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// Chance: ordered card pairs (mine, theirs) from a fresh deck of two each.
const PAIRS: { c: [number, number]; p: number }[] = [];
for (const a of CARDS) for (const b of CARDS) PAIRS.push({ c: [a, b], p: a === b ? (2 / 20) * (1 / 19) : (2 / 20) * (2 / 19) });

type Hist = { bets: [number, number]; turn: 0 | 1; opened: boolean; key: string };
type Node = { acts: string[]; regret: Float64Array; sum: Float64Array };

function solveHand(stack: number, penaltyOn: boolean, iters: number) {
  const ladder = [...new Set([...LADDER.filter((t) => t < stack), stack])].filter((t) => t >= 2);
  const table = new Map<string, Node>();
  // Actions at a history: 'f' fold, 'c' call, or a total from the ladder.
  const actionsAt = (h: Hist) => {
    const cur = Math.max(h.bets[0], h.bets[1]);
    const acts: string[] = [];
    if (h.opened) { acts.push('f', 'c'); }
    for (const t of ladder) if (t > cur) acts.push(String(t));
    return acts;
  };
  const nodeAt = (player: number, seen: number, h: Hist) => {
    const k = `${player}|${seen}|${h.key}`;
    let n = table.get(k);
    if (!n) { const acts = actionsAt(h); n = { acts, regret: new Float64Array(acts.length), sum: new Float64Array(acts.length) }; table.set(k, n); }
    return n;
  };
  const strat = (n: Node) => { let s = 0; for (const r of n.regret) s += r; return n.acts.map((_, i) => (s > 0 ? n.regret[i] / s : 1 / n.acts.length)); };
  const avg = (n: Node) => { let s = 0; for (const r of n.sum) s += r; return n.acts.map((_, i) => (s > 0 ? n.sum[i] / s : 1 / n.acts.length)); };
  // Terminal payoff for player 0 (the opener). cards[i] = player i's own card.
  const term = (cards: [number, number], bets: [number, number], folder: number | null) => {
    if (folder !== null) {
      const pen = penaltyOn && cards[folder] === 10 ? Math.min(10, stack - bets[folder]) : 0;
      const loss = bets[folder] + pen;
      return folder === 0 ? -loss : loss;
    }
    if (cards[0] === cards[1]) return 0;
    return cards[0] > cards[1] ? bets[1] : -bets[0];
  };
  const child = (h: Hist, a: string): { h?: Hist; fold?: boolean; call?: boolean } => {
    if (a === 'f') return { fold: true };
    if (a === 'c') return { call: true };
    const bets: [number, number] = [...h.bets] as [number, number];
    bets[h.turn] = Number(a);
    return { h: { bets, turn: (1 - h.turn) as 0 | 1, opened: true, key: `${h.key}${a},` } };
  };
  const ROOT: Hist = { bets: [1, 1], turn: 0, opened: false, key: '' };

  // CFR+ over all card pairs at once: vectors indexed by pair.
  let T = 0, W = 1;
  function cfr(h: Hist, reach: Float64Array[]): Float64Array {
    const P = PAIRS.length;
    const p = h.turn, o = 1 - p;
    // group pairs by what p sees (the other's card)
    const v = new Float64Array(P);
    const acts = actionsAt(h);
    const sigma: number[][] = PAIRS.map((pr) => strat(nodeAt(p, pr.c[o], h)));
    const av = acts.map(() => new Float64Array(P));
    for (let ai = 0; ai < acts.length; ai++) {
      const a = acts[ai];
      const ch = child(h, a);
      if (ch.fold) { for (let i = 0; i < P; i++) av[ai][i] = term(PAIRS[i].c, h.bets, p); continue; }
      if (ch.call) { const bets: [number, number] = [h.bets[o], h.bets[o]]; for (let i = 0; i < P; i++) av[ai][i] = term(PAIRS[i].c, bets, null); continue; }
      const nr = [Float64Array.from(reach[0]), Float64Array.from(reach[1])];
      for (let i = 0; i < P; i++) nr[p][i] *= sigma[i][ai];
      av[ai] = cfr(ch.h!, nr);
    }
    for (let i = 0; i < P; i++) for (let ai = 0; ai < acts.length; ai++) v[i] += sigma[i][ai] * av[ai][i];
    // updates, aggregated per info set
    const sign = p === 0 ? 1 : -1;
    for (let i = 0; i < P; i++) {
      const node = nodeAt(p, PAIRS[i].c[o], h);
      if (T === p) {
        const cf = reach[o][i] * PAIRS[i].p;
        for (let ai = 0; ai < acts.length; ai++) node.regret[ai] += cf * sign * (av[ai][i] - v[i]);
      } else {
        for (let ai = 0; ai < acts.length; ai++) node.sum[ai] += W * reach[p][i] * PAIRS[i].p * sigma[i][ai];
      }
    }
    if (T === p) for (const seen of CARDS) { const node = nodeAt(p, seen, h); for (let ai = 0; ai < node.regret.length; ai++) if (node.regret[ai] < 0) node.regret[ai] = 0; }
    return v;
  }
  const ones = () => new Float64Array(PAIRS.length).fill(1);
  for (let it = 1; it <= iters; it++) { W = it; for (T = 0; T < 2; T++) cfr(ROOT, [ones(), ones()]); }

  // Exact best response of player b against the average strategy: info sets of b are (seen card, history); the tree
  // is small, so for each b info set we sum over pairs directly (b's choices below are fixed first: deepest first).
  function brValue(b: number) {
    const choice = new Map<string, number>();
    const sign = b === 0 ? 1 : -1;
    // Value for player 0 at history h for card pair i: b plays `choice`, the other side its average strategy.
    function val0(h: Hist, i: number): number {
      const p = h.turn, acts = actionsAt(h);
      const probs = p === b ? acts.map((_, ai) => (ai === choice.get(`${PAIRS[i].c[1 - b]}|${h.key}`) ? 1 : 0)) : avg(nodeAt(p, PAIRS[i].c[1 - p], h));
      let v = 0;
      for (let ai = 0; ai < acts.length; ai++) {
        if (!probs[ai]) continue;
        const ch = child(h, acts[ai]);
        const x = ch.fold ? term(PAIRS[i].c, h.bets, p) : ch.call ? term(PAIRS[i].c, [h.bets[1 - p], h.bets[1 - p]], null) : val0(ch.h!, i);
        v += probs[ai] * x;
      }
      return v;
    }
    // The other side's reach to h for pair i (b's own moves are not counted: counterfactual weights).
    const reachTo = (h: Hist, i: number) => {
      let reach = PAIRS[i].p, hh = ROOT;
      for (const st of h.key.split(',').filter(Boolean)) {
        if (hh.turn !== b) { const n = nodeAt(hh.turn, PAIRS[i].c[1 - hh.turn], hh); reach *= avg(n)[n.acts.indexOf(st)]; }
        hh = child(hh, st).h!;
      }
      return reach;
    };
    const hists: Hist[] = [];
    const gather = (h: Hist) => { if (h.turn === b) hists.push(h); for (const a of actionsAt(h)) { const ch = child(h, a); if (ch.h) gather(ch.h); } };
    gather(ROOT);
    hists.sort((x, y) => y.key.length - x.key.length); // deepest first
    for (const h of hists) for (const seen of CARDS) {
      const acts = actionsAt(h);
      const pairs = PAIRS.map((_, i) => i).filter((i) => PAIRS[i].c[1 - b] === seen).map((i) => ({ i, w: reachTo(h, i) })).filter((x) => x.w > 0);
      let best = -Infinity, bestA = 0;
      for (let ai = 0; ai < acts.length; ai++) {
        choice.set(`${seen}|${h.key}`, ai);
        let s = 0; for (const { i, w } of pairs) s += w * sign * val0(h, i);
        if (s > best + 1e-12) { best = s; bestA = ai; }
      }
      choice.set(`${seen}|${h.key}`, bestA);
    }
    let total = 0; for (let i = 0; i < PAIRS.length; i++) total += PAIRS[i].p * sign * val0(ROOT, i);
    return total;
  }
  // Value of the average profile for the opener
  function profileValue() { let s = 0; const walk = (h: Hist, i: number, pr: number) => { const n = nodeAt(h.turn, PAIRS[i].c[1 - h.turn], h); const a = avg(n); n.acts.forEach((act, ai) => { if (!a[ai]) return; const ch = child(h, act); const q = pr * a[ai]; if (ch.fold) s += q * term(PAIRS[i].c, h.bets, h.turn); else if (ch.call) s += q * term(PAIRS[i].c, [h.bets[1 - h.turn], h.bets[1 - h.turn]], null); else walk(ch.h!, i, q); }); }; PAIRS.forEach((pr, i) => walk(ROOT, i, pr.p)); return s; }
  const v0 = profileValue();
  const exploit = (brValue(0) - v0 + brValue(1) + v0) / 2;
  return { stack, ladder, table, avg, nodeAt, actionsAt, child, ROOT, value: v0, exploit, term };
}

// ── Solve the full-stack hand (20 chips each), with and without the 10 penalty ──────────────────────────────────────
const t0 = Date.now();
const main = solveHand(20, true, ITERS);
const noPen = solveHand(20, false, ITERS);
console.error(`hand solved in ${((Date.now() - t0) / 1000).toFixed(1)} s; exploitability ${main.exploit.toFixed(4)} / ${noPen.exploit.toFixed(4)}`);
const r4 = (x: number) => Number(x.toFixed(4));

type Solved = ReturnType<typeof solveHand>;
// Behaviour summaries, by the card the acting player SEES (the other's card).
function summarize(s: Solved) {
  const open = CARDS.map((seen) => { const n = s.nodeAt(0, seen, s.ROOT); const a = s.avg(n); return { seen, sizes: Object.fromEntries(n.acts.map((act, i) => [act, r4(a[i])])), mean: r4(n.acts.reduce((m, act, i) => m + Number(act) * a[i], 0)) }; });
  // The responder's answer to each opening size, by the card it sees (averaged over the opener's strategy is not needed: it is its own strategy).
  const reply = (total: string) => CARDS.map((seen) => { const h = s.child(s.ROOT, total).h!; const n = s.nodeAt(1, seen, h); const a = s.avg(n); const fold = a[n.acts.indexOf('f')], call = a[n.acts.indexOf('c')]; return { seen, fold: r4(fold), call: r4(call), raise: r4(1 - fold - call) }; });
  // Whole-hand frequencies under the profile, and the opener's "bluff" share: bets above the minimum made while the
  // opener's chance to win at showdown (from the card it sees, fresh deck) is below one half.
  let showdown = 0, fold = 0, fold10 = 0, pot = 0, absSwing = 0;
  const swing = new Map<number, number>();
  const walk = (h: Hist, i: number, pr: number) => {
    const n = s.nodeAt(h.turn, PAIRS[i].c[1 - h.turn], h); const a = s.avg(n);
    n.acts.forEach((act, ai) => {
      if (!a[ai]) return; const q = pr * a[ai]; const ch = s.child(h, act);
      if (ch.fold) { fold += q; if (PAIRS[i].c[h.turn] === 10) fold10 += q; const x = s.term(PAIRS[i].c, h.bets, h.turn); absSwing += q * Math.abs(x); swing.set(x, (swing.get(x) ?? 0) + q); pot += q * (h.bets[0] + h.bets[1]); }
      else if (ch.call) { showdown += q; const b = h.bets[1 - h.turn]; const x = s.term(PAIRS[i].c, [b, b], null); absSwing += q * Math.abs(x); swing.set(x, (swing.get(x) ?? 0) + q); pot += q * 2 * b; }
      else walk(ch.h!, i, q);
    });
  };
  PAIRS.forEach((pr, i) => walk(s.ROOT, i, pr.p));
  const winChance = (seen: number) => { let w = 0, t = 0; for (const c of CARDS) { const p = c === seen ? 1 : 2; t += p; if (c > seen) w += p; else if (c === seen) w += p / 2; } return w / t; };
  return { open, replyMin: reply('2'), replyBig: reply('8'), showdown: r4(showdown), fold: r4(fold), fold10: r4(fold10), meanPot: r4(pot), meanAbsSwing: r4(absSwing), winChance: CARDS.map((c) => r4(winChance(c))) };
}
const hand = { stack: 20, ladder: main.ladder, iterations: ITERS, value: r4(main.value), exploitability: r4(main.exploit), ...summarize(main) };
const handNoPenalty = { value: r4(noPen.value), exploitability: r4(noPen.exploit), ...summarize(noPen) };

// ── Part 2: whole matches with the equilibrium for the current shorter stack ──────────────────────────────────────
const byStack = new Map<number, Solved>();
for (let s = 2; s <= 20; s++) byStack.set(s, s === 20 ? main : solveHand(s, true, Math.round(ITERS / 2)));
const rand = mulberry32(12345);
/** mulberry32: a small seeded generator with good statistical quality (a plain LCG's low bits are correlated). */
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickIdx = (probs: number[]) => { let r = rand(); for (let i = 0; i < probs.length; i++) { r -= probs[i]; if (r <= 0) return i; } return probs.length - 1; };
const MATCHES = 20000;
const lengths: number[] = [];
for (let m = 0; m < MATCHES; m++) {
  const chips = [20, 20]; let carry = 0; let deck: number[] = []; let first = rand() < 0.5 ? 0 : 1; let hands = 0;
  while (chips[0] > 0 && chips[1] > 0 && hands < 500) {
    if (deck.length < 2) { deck = CARDS.flatMap((c) => [c, c]); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } }
    const cards = [deck.pop()!, deck.pop()!];
    hands++;
    const S = Math.min(chips[0], chips[1]);
    const op = first, ot = 1 - first;
    const oc: [number, number] = [cards[op], cards[ot]]; // own cards, opener first
    // Play the hand with the equilibrium for effective stack S; bets are totals (ante included).
    let bets: [number, number] = [1, 1], folder: number | null = null;
    if (S >= 2) {
      const s = byStack.get(S)!;
      let h = s.ROOT;
      for (;;) {
        const n = s.nodeAt(h.turn, oc[1 - h.turn], h); const act = n.acts[pickIdx(s.avg(n))]; const ch = s.child(h, act);
        if (ch.fold) { folder = h.turn; bets = h.bets; break; }
        if (ch.call) { const b = h.bets[1 - h.turn]; bets = [b, b]; break; }
        h = ch.h!;
      }
    }
    const seat = [op, ot];
    if (folder !== null) {
      const f = seat[folder], w = seat[1 - folder];
      const pen = oc[folder] === 10 ? Math.min(10, chips[f] - bets[folder]) : 0;
      chips[f] -= bets[folder] + pen; chips[w] += bets[folder] + pen + carry; carry = 0;
    } else if (oc[0] === oc[1]) {
      const b = bets[0];
      if (chips[op] - b === 0 || chips[ot] - b === 0) { chips[op] += carry / 2; chips[ot] += carry / 2; carry = 0; }
      else { chips[op] -= b; chips[ot] -= b; carry += 2 * b; }
    } else {
      const w = oc[0] > oc[1] ? 0 : 1;
      chips[seat[1 - w]] -= bets[0]; chips[seat[w]] += bets[0] + carry; carry = 0;
    }
    first = 1 - first;
  }
  lengths.push(hands);
}
lengths.sort((a, b) => a - b);
const q = (p: number) => lengths[Math.min(lengths.length - 1, Math.floor(p * lengths.length))];
const matchSim = { matches: MATCHES, handsP25: q(0.25), handsMedian: q(0.5), handsP75: q(0.75), handsP90: q(0.9), mean: r4(lengths.reduce((a, b) => a + b, 0) / MATCHES), within10: r4(lengths.filter((l) => l <= 10).length / MATCHES) };
console.error(`match sim: median ${matchSim.handsMedian} hands`);

// ── Part 3: records (aggregates only) ─────────────────────────────────────────────────────────────────────────────
const agg = (where: string, by: string) => `
select coalesce(json_agg(json_build_object('key', k, 'games', n, 'win', w, 'handsP25', h25, 'handsMedian', h50, 'handsP75', h75, 'within10', w10) order by n desc), '[]')
  from (select ${by} as k, count(*) as n, round(avg((result = 'win')::int)::numeric, 4) as w,
               percentile_cont(0.25) within group (order by (detail->>'hands')::int) as h25,
               percentile_cont(0.5) within group (order by (detail->>'hands')::int) as h50,
               percentile_cont(0.75) within group (order by (detail->>'hands')::int) as h75,
               round(avg(((detail->>'hands')::int <= 10)::int)::numeric, 4) as w10
          from public.game_results
         where game = 'indian_poker' and ${where}
           and ((detail->>'chips')::int = 0 or (detail->>'against')::int = 0)   -- matches played to the end
         group by 1 having count(*) >= 30) s`;
let records: unknown = null;
if (!NO_DB) {
  records = {
    range: psqlJson(`select json_build_object('from', to_char(min(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD')) from public.game_results where game = 'indian_poker'`),
    finished: psqlJson(`select json_build_object('all', count(*), 'toEnd', count(*) filter (where (detail->>'chips')::int = 0 or (detail->>'against')::int = 0)) from public.game_results where game = 'indian_poker'`),
    byMode: psqlJson(agg('true', 'mode')),
    byLevel: psqlJson(agg(`mode = 'ai'`, `detail->>'difficulty'`)),
    byPersona: psqlJson(agg(`mode = 'ai' and detail ? 'persona'`, `detail->>'persona'`)),
  };
}

const out = { hand, handNoPenalty, matchSim, records };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/indian-poker.ts', 'IP_GT', out, `Part 1 solves one hand by CFR+ (bet ladder 2/3/5/8/13/20); part 2 simulates matches; part 3 is aggregate game_results.`);
