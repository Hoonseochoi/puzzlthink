// 퍼즐의 게임이론 「초이스 홀덤 — 나누는 사람과 고르는 사람」: the split (one cuts, the other chooses) in real rooms,
// next to the split game solved exactly.
//
//   node scripts/game-theory/choice-holdem-split.ts                 # JSON on stdout
//   node scripts/game-theory/choice-holdem-split.ts --ts src/content/game-theory/data/choice-holdem-split.ts
//
// Part 1 (no player data): the split as a game of its own. Deck 1–5 × 4 (src/lib/choiceHoldem.ts). Three shared cards,
// one private card each, then the cutter (선) is dealt two cards and lays one face up, one face down; the chooser sees
// the face-up number and takes one; the cutter keeps the other. Payoff = the showdown with the game's own chHand
// (win 1, carried pot ½, loss 0), betting left out. Every ordered deal of the 7 cards is enumerated with its weight;
// the cutter decides per (own card, shared cards, the two split numbers), the chooser per (own card, shared cards,
// face-up number). Fictitious play (both players best-respond to the other's average strategy) gives the
// equilibrium; baselines: both random, chooser always takes the face-up card, chooser plays the equilibrium vs a
// random cutter.
//
// Part 2 (aggregates only): 2-seat friend rooms / 오픈 대전 rounds in ch_rounds + ch_cards whose split was laid and
// taken. Read-only (default_transaction_read_only=on). Nothing that names a player or a match leaves this script.
// Rooms are deleted two days after they are made, so the sample is whatever is still in the table on the run date.
import { chHand, chCompare } from '../../src/lib/choiceHoldem.ts';
import { psqlJson, pct, round, wilson, writeData, argOf } from './db.ts';

const TS_OUT = argOf('--ts');
const V = [1, 2, 3, 4, 5];
const key = (...xs: (number | string)[]) => xs.join(',');
const sortS = (s: number[]) => [...s].sort((a, b) => a - b).join('');

// ── Part 1: the split game ────────────────────────────────────────────────────────────────────────────────────────
type Deal = { w: number; S: number[]; c: number; p: number; x: number; y: number };
const deals: Deal[] = [];
{
  const left = [0, 4, 4, 4, 4, 4];
  const seq: number[] = [];
  const rec = (w: number) => {
    if (seq.length === 7) { deals.push({ w, S: seq.slice(0, 3), c: seq[3], p: seq[4], x: seq[5], y: seq[6] }); return; }
    for (const v of V) { if (!left[v]) continue; const k = left[v]; left[v]--; seq.push(v); rec(w * k); seq.pop(); left[v]++; }
  };
  rec(1);
}
const totalW = deals.reduce((a, d) => a + d.w, 0);
const payoff = (p: number, take: number, c: number, keep: number, S: number[]) => {
  const r = chCompare(chHand([p, take], S), chHand([c, keep], S));
  return r > 0 ? 1 : r === 0 ? 0.5 : 0;
};
// Precompute, per deal: chooser payoff if (cutter shows x / shows y) × (chooser takes up / down).
const pre = deals.map((d) => {
  const sk = sortS(d.S);
  return {
    ...d, sk,
    cutKey: key(d.c, sk, Math.min(d.x, d.y), Math.max(d.x, d.y)),
    // show x: up = x, down = y
    showX: { chKey: key(d.p, sk, d.x), up: payoff(d.p, d.x, d.c, d.y, d.S), down: payoff(d.p, d.y, d.c, d.x, d.S) },
    showY: { chKey: key(d.p, sk, d.y), up: payoff(d.p, d.y, d.c, d.x, d.S), down: payoff(d.p, d.x, d.c, d.y, d.S) },
  };
});
// Strategies: cutter q[cutKey] = P(show the higher number) (only matters when x ≠ y); chooser t[chKey] = P(take up).
type Strat = { q: Map<string, number>; t: Map<string, number> };
const showHigherProb = (s: Strat, d: (typeof pre)[number]) => s.q.get(d.cutKey) ?? 0.5;
function value(s: Strat) {
  let v = 0;
  for (const d of pre) {
    const hi = d.x >= d.y ? d.showX : d.showY, lo = d.x >= d.y ? d.showY : d.showX;
    const qh = d.x === d.y ? 1 : showHigherProb(s, d);
    const th = s.t.get(hi.chKey) ?? 0.5, tl = s.t.get(lo.chKey) ?? 0.5;
    v += d.w * (qh * (th * hi.up + (1 - th) * hi.down) + (1 - qh) * (tl * lo.up + (1 - tl) * lo.down));
  }
  return v / totalW;
}
function chooserBR(s: Strat) {
  const acc = new Map<string, [number, number]>(); // [value of up, value of down]
  for (const d of pre) {
    const hi = d.x >= d.y ? d.showX : d.showY, lo = d.x >= d.y ? d.showY : d.showX;
    const qh = d.x === d.y ? 1 : showHigherProb(s, d);
    for (const [o, prob] of [[hi, qh], [lo, d.x === d.y ? 0 : 1 - qh]] as const) {
      if (!prob) continue;
      const a = acc.get(o.chKey) ?? [0, 0];
      a[0] += d.w * prob * o.up; a[1] += d.w * prob * o.down; acc.set(o.chKey, a);
    }
  }
  const t = new Map<string, number>();
  for (const [k, [u, dn]] of acc) t.set(k, u > dn + 1e-12 ? 1 : dn > u + 1e-12 ? 0 : 0.5);
  return t;
}
function cutterBR(s: Strat) {
  const acc = new Map<string, [number, number]>(); // chooser's value when the cutter shows [higher, lower]
  for (const d of pre) {
    if (d.x === d.y) continue;
    const hi = d.x > d.y ? d.showX : d.showY, lo = d.x > d.y ? d.showY : d.showX;
    const th = s.t.get(hi.chKey) ?? 0.5, tl = s.t.get(lo.chKey) ?? 0.5;
    const a = acc.get(d.cutKey) ?? [0, 0];
    a[0] += d.w * (th * hi.up + (1 - th) * hi.down); a[1] += d.w * (tl * lo.up + (1 - tl) * lo.down); acc.set(d.cutKey, a);
  }
  const q = new Map<string, number>();
  for (const [k, [h, l]] of acc) q.set(k, h < l - 1e-12 ? 1 : l < h - 1e-12 ? 0 : 0.5); // the cutter minimises
  return q;
}
// Fictitious play with averaged strategies.
const avg: Strat = { q: new Map(), t: new Map() };
const ITER = 400;
let lower = 0, upper = 1;
for (let i = 1; i <= ITER; i++) {
  const t = chooserBR(avg), q = cutterBR(avg);
  // bounds: chooser's best response to the cutter's average = upper bound; cutter's BR to chooser's average = lower
  upper = value({ q: avg.q, t }); lower = value({ q, t: avg.t });
  for (const [k, v] of t) avg.t.set(k, ((avg.t.get(k) ?? v) * (i - 1) + v) / i);
  for (const [k, v] of q) avg.q.set(k, ((avg.q.get(k) ?? v) * (i - 1) + v) / i);
}
const eqValue = value(avg);
const random: Strat = { q: new Map(), t: new Map() };
const randomValue = value(random);
const alwaysUp: Strat = { q: new Map(), t: new Map([...chooserBR(random).keys()].map((k) => [k, 1])) };
// against an always-take-up chooser the best cutter shows the card it wants to give away
const vsAlwaysUp = value({ q: cutterBR(alwaysUp), t: alwaysUp.t });
const brVsRandomCutter = value({ q: random.q, t: chooserBR(random) });
// Equilibrium behaviour, summed over deals: how often the cutter shows the higher number, how often the chooser takes up.
let wDiff = 0, wShowHi = 0, wTakeUp = 0, wTakeUpHi = 0, wTakeUpLo = 0, wHiShown = 0, wLoShown = 0;
for (const d of pre) {
  const hi = d.x >= d.y ? d.showX : d.showY, lo = d.x >= d.y ? d.showY : d.showX;
  const qh = d.x === d.y ? 1 : showHigherProb(avg, d);
  const th = avg.t.get(hi.chKey) ?? 0.5, tl = avg.t.get(lo.chKey) ?? 0.5;
  if (d.x !== d.y) {
    wDiff += d.w; wShowHi += d.w * qh;
    wHiShown += d.w * qh; wLoShown += d.w * (1 - qh);
    wTakeUpHi += d.w * qh * th; wTakeUpLo += d.w * (1 - qh) * tl;
  }
  wTakeUp += d.w * (qh * th + (1 - qh) * tl);
}
// How strongly the chooser's equilibrium move follows the face-up number: P(take up | face-up = v), summed over deals.
const eqTakeByUp = V.map((v) => {
  let w = 0, up = 0;
  for (const d of pre) {
    for (const [o, prob] of [[d.x >= d.y ? d.showX : d.showY, d.x === d.y ? 1 : showHigherProb(avg, d)], [d.x >= d.y ? d.showY : d.showX, d.x === d.y ? 0 : 1 - showHigherProb(avg, d)]] as const) {
      const upNum = o === d.showX ? d.x : d.y;
      if (upNum !== v || !prob) continue;
      w += d.w * prob; up += d.w * prob * (avg.t.get(o.chKey) ?? 0.5);
    }
  }
  return { up: v, takeUpPct: pct(up, w) };
});

const model = {
  deals: deals.length,
  chooserValue: round(100 * eqValue), bounds: [round(100 * lower), round(100 * upper)],
  cutterValue: round(100 * (1 - eqValue)),
  randomValue: round(100 * randomValue),
  brVsRandomCutter: round(100 * brVsRandomCutter),
  alwaysUpVsBestCutter: round(100 * vsAlwaysUp),
  showHigherPct: pct(wShowHi, wDiff),
  takeUpPct: pct(wTakeUp, totalW),
  takeUpWhenHigherShownPct: pct(wTakeUpHi, wHiShown),
  takeUpWhenLowerShownPct: pct(wTakeUpLo, wLoShown),
  takeByUp: eqTakeByUp,
  iterations: ITER,
};

// ── Part 2: real rooms ────────────────────────────────────────────────────────────────────────────────────────────
type Row = { seats: number; cutter: number; split: number[]; up: boolean[]; took: number[]; shared: number[]; cards: [number, number, number | null, boolean][]; at: string };
const rows = psqlJson<Row[]>(`
  select coalesce(json_agg(json_build_object('seats', m.seats, 'cutter', r.cutter, 'split', r.split, 'up', r.up, 'took', r.took,
    'shared', r.shared, 'at', r.created_at,
    'cards', (select json_agg(json_build_array(c.seat, c.first_card, c.second_card, c.shown) order by c.seat)
              from public.ch_cards c where c.match_id = r.match_id and c.round = r.round))), '[]')
  from public.ch_rounds r join public.ch_matches m on m.id = r.match_id
  where r.up is not null`) ?? [];
const allRounds = psqlJson<{ n: number; twoSeat: number; matches: number; splits: number; from: string; to: string; bySeats: Record<string, number> }>(`
  select json_build_object('n', count(*), 'twoSeat', count(*) filter (where m.seats = 2), 'matches', count(distinct r.match_id), 'splits', count(r.split),
    'from', min(m.created_at), 'to', max(m.created_at),
    'bySeats', (select json_object_agg(s, k) from (select m2.seats s, count(distinct m2.id) k from public.ch_matches m2 group by 1) z))
  from public.ch_rounds r join public.ch_matches m on m.id = r.match_id`);

const two = rows.filter((r) => r.seats === 2 && r.split.length === 2 && r.took.every((t) => t >= 0));
let hiShown = 0, loShown = 0, pairSplit = 0, firstUp = 0;
let takeUp = 0, takeUpHi = 0, nHi = 0, takeUpLo = 0, nLo = 0;
let chooserBetter = 0, chooserTie = 0, hindsightRight = 0, hindsightBoth = 0, showdowns = 0, showdownChooser = 0, showdownTie = 0;
const takeByUp = V.map(() => ({ n: 0, up: 0 }));
// Per deal under the equilibrium: what the solved chooser would have got from the same cards.
let eqChooser = 0, eqHindsight = 0;
for (const r of two) {
  const [a, b] = r.split;
  const upIdx = r.up[0] ? 0 : 1, downIdx = 1 - upIdx;
  const chooser = r.cards.find((c) => c[0] !== r.cutter)!, cutter = r.cards.find((c) => c[0] === r.cutter)!;
  const takenIdx = r.took[0] === chooser[0] ? 0 : 1;
  if (r.up[0]) firstUp++;
  const upV = r.split[upIdx], downV = r.split[downIdx];
  if (a === b) pairSplit++; else if (upV > downV) hiShown++; else loShown++;
  const tookUp = takenIdx === upIdx;
  if (tookUp) takeUp++;
  takeByUp[upV - 1].n++; if (tookUp) takeByUp[upV - 1].up++;
  if (upV > downV) { nHi++; if (tookUp) takeUpHi++; } else if (upV < downV) { nLo++; if (tookUp) takeUpLo++; }
  const p = chooser[1], c = cutter[1], S = r.shared;
  const res = payoff(p, r.split[takenIdx], c, r.split[1 - takenIdx], S);
  if (res === 1) chooserBetter++; else if (res === 0.5) chooserTie++;
  // with hindsight: the take that would have done better for the chooser
  const alt = payoff(p, r.split[1 - takenIdx], c, r.split[takenIdx], S);
  if (alt !== res) { hindsightBoth++; if (res > alt) hindsightRight++; }
  if (chooser[3] && cutter[3]) { showdowns++; if (res === 1) showdownChooser++; else if (res === 0.5) showdownTie++; }
  // the equilibrium chooser with the same cards and the same layout
  const t = avg.t.get(key(p, sortS(S), upV)) ?? 0.5;
  const vUp = payoff(p, upV, c, downV, S), vDown = payoff(p, downV, c, upV, S);
  eqChooser += t * vUp + (1 - t) * vDown;
  if (vUp !== vDown) eqHindsight += (vUp > vDown ? t : 1 - t);
}
const n2 = two.length;
const chooserScore = chooserBetter + chooserTie / 2;
const data = {
  model,
  rooms: {
    period: { from: allRounds.from, to: allRounds.to },
    matchesBySeats: allRounds.bySeats, rounds: allRounds.n, roundsTwoSeat: allRounds.twoSeat, splitsDealt: allRounds.splits,
    laidAll: rows.length, threePlus: rows.filter((r) => r.seats > 2).length,
    n: n2,
    pairSplit, hiShown, loShown, firstUpPct: pct(firstUp, n2),
    showHigherPct: pct(hiShown, hiShown + loShown), showHigherCI: wilson(hiShown, hiShown + loShown),
    takeUp, takeUpPct: pct(takeUp, n2),
    takeUpWhenHigherShown: { n: nHi, up: takeUpHi, pct: pct(takeUpHi, nHi) },
    takeUpWhenLowerShown: { n: nLo, up: takeUpLo, pct: pct(takeUpLo, nLo) },
    takeByUp: takeByUp.map((t, i) => ({ up: i + 1, n: t.n, takeUpPct: pct(t.up, t.n) })),
    chooserWin: chooserBetter, chooserTie, chooserScorePct: pct(chooserScore, n2), chooserScoreCI: wilson(Math.round(chooserScore), n2),
    hindsight: { decisive: hindsightBoth, right: hindsightRight, pct: pct(hindsightRight, hindsightBoth) },
    eqSameCards: { chooserScorePct: pct(eqChooser, n2), hindsightPct: pct(eqHindsight, hindsightBoth) },
    showdowns, showdownChooser, showdownTie,
  },
};

if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/choice-holdem-split.ts', 'CH_SPLIT', data,
  'Part 1 solves the split game over every deal; part 2 is aggregate counts from 2-seat ch_rounds/ch_cards (no ids).');
console.log(JSON.stringify(data, null, 2));
