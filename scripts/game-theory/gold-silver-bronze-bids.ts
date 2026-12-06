// 퍼즐의 게임이론 「금은동 — 입찰에 숨은 심리」: what people put on the scale in real 금은동 rooms, next to a solved
// "gold race" model.
//
//   node scripts/game-theory/gold-silver-bronze-bids.ts                 # JSON on stdout
//   node scripts/game-theory/gold-silver-bronze-bids.ts --ts src/content/game-theory/data/gold-silver-bronze-bids.ts
//
// Rules (src/lib/goldSilverBronze.ts): each player has 3 gold (3 g), 10 silver (2 g), 20 bronze (1 g). The first
// player of a round puts 3–12 g on the scale, the others within ±2 g of it; only the weight is public. Stones on the
// scale are used up whether you win, lose or fold — an all-pay bid. The showdown compares gold, then silver, then bronze.
//
// Part 1 (aggregates only): gsb_hands / gsb_rounds / gsb_matches of friend rooms and 오픈 대전 (AI matches against the
// site are not stored there). Read-only. The room tables keep a match for two days only, so this is a small sample:
// every count goes out with its n, rates with a Wilson 95% interval. Voided rounds (kill weight: the first player
// takes the stones back) are left out. Betting (chips) is not stored, so payoffs here are showdown wins only.
//
// Part 2 (no player data): the gold race. Two players, 3 gold each, R rounds; each round both secretly commit
// 0–3 of their remaining gold, more gold wins the round (a tie is a coin flip, standing in for silver and bronze),
// committed gold is gone either way, and leftover gold is worth nothing. Each round is a zero-sum matrix game solved
// exactly (simplex, scripts/game-theory/zerosum.ts) with the rest of the game as its continuation value.
import { compareHands, type Stones } from '../../src/lib/goldSilverBronze.ts';
import { psqlJson, pct, round, wilson, writeData, argOf } from './db.ts';
import { solveZeroSum } from './zerosum.ts';

const TS_OUT = argOf('--ts');

// ── Part 1: real rooms ────────────────────────────────────────────────────────────────────────────────────────────
type Hand = { m: number; seats: number; round: number; seat: number; leader: number; gold: number; silver: number; bronze: number; weight: number; shown: boolean; auto: boolean };
// Matches are numbered in the query (no uuid leaves the database).
const hands = psqlJson<Hand[]>(`
  with mm as (select id, seats, row_number() over (order by created_at) m from public.gsb_matches)
  select coalesce(json_agg(json_build_object('m', mm.m, 'seats', mm.seats, 'round', h.round, 'seat', h.seat, 'leader', r.leader,
    'gold', h.gold, 'silver', h.silver, 'bronze', h.bronze, 'weight', h.weight, 'shown', h.shown, 'auto', h.auto)
    order by mm.m, h.round, h.seat), '[]')
  from public.gsb_hands h join public.gsb_rounds r using (match_id, round) join mm on mm.id = h.match_id
  where not r.voided`) ?? [];
const meta = psqlJson<{ from: string; to: string; matches: number; withHands: number; voided: number; bySeats: Record<string, number> }>(`
  select json_build_object('from', min(m.created_at), 'to', max(m.created_at), 'matches', count(*),
    'withHands', count(*) filter (where exists (select 1 from public.gsb_hands h where h.match_id = m.id)),
    'voided', (select count(*) from public.gsb_rounds where voided),
    'bySeats', (select json_object_agg(s, k) from (select seats s, count(*) k from public.gsb_matches group by 1) z))
  from public.gsb_matches m`);

const byMatch = new Map<number, Hand[]>();
for (const h of hands) { const l = byMatch.get(h.m) ?? []; l.push(h); byMatch.set(h.m, l); }

const leaderW = new Map<number, number>(), followDelta = new Map<number, number>();
const goldDist = [0, 0, 0, 0];
const band = (w: number) => (w <= 5 ? '3–5' : w <= 8 ? '6–8' : '9+');
const bands: Record<string, { n: number; gold: number; maxGold: number; atMax: number }> = {};
let feasibleGoldHands = 0, usedMax = 0, zeroWhenCould = 0;
const roundsPerMatch: number[] = [];
const byPhase: Record<string, { hands: number; gold: number }> = {};
const leftover = [0, 0, 0, 0];
let goldTotal = 0, goldNoShowdown = 0, roundsTotal = 0, roundsShowdown = 0;
// showdowns
let sd = 0, byGold = 0, bySilver = 0, byBronze = 0, sdTie = 0, moreGoldWon = 0, moreGoldCases = 0;
// after a showdown loss / win: gold in the next hand
const after = { loss: { n: 0, gold: 0, withGold: 0 }, win: { n: 0, gold: 0, withGold: 0 }, noShow: { n: 0, gold: 0, withGold: 0 } };
let autoHands = 0;

for (const [, list] of byMatch) {
  const rounds = [...new Set(list.map((h) => h.round))].sort((a, b) => a - b);
  roundsPerMatch.push(rounds.length);
  const seats = [...new Set(list.map((h) => h.seat))];
  const inv = new Map<number, Stones>(seats.map((s) => [s, { gold: 3, silver: 10, bronze: 20 }]));
  const last = new Map<number, 'loss' | 'win' | 'noShow'>();
  rounds.forEach((rd, idx) => {
    const hs = list.filter((h) => h.round === rd);
    roundsTotal++;
    const shown = hs.filter((h) => h.shown);
    const isSd = shown.length >= 2;
    if (isSd) roundsShowdown++;
    const phase = idx < 3 ? '1–3' : idx < 6 ? '4–6' : idx < 9 ? '7–9' : '10+';
    for (const h of hs) {
      if (h.auto) autoHands++;
      const iv = inv.get(h.seat)!;
      // the most gold this weight could hold out of what was left
      const maxG = Math.min(iv.gold, Math.floor(h.weight / 3));
      const b = band(h.weight);
      bands[b] ??= { n: 0, gold: 0, maxGold: 0, atMax: 0 };
      bands[b].n++; bands[b].gold += h.gold; bands[b].maxGold += maxG; if (h.gold === maxG) bands[b].atMax++;
      if (!h.auto && maxG > 0) { feasibleGoldHands++; if (h.gold === maxG) usedMax++; if (h.gold === 0) zeroWhenCould++; }
      goldDist[h.gold]++;
      if (h.seat === h.leader) leaderW.set(h.weight, (leaderW.get(h.weight) ?? 0) + 1);
      else {
        const lw = hs.find((x) => x.seat === h.leader)?.weight;
        if (lw !== undefined) followDelta.set(h.weight - lw, (followDelta.get(h.weight - lw) ?? 0) + 1);
      }
      byPhase[phase] ??= { hands: 0, gold: 0 };
      byPhase[phase].hands++; byPhase[phase].gold += h.gold;
      goldTotal += h.gold; if (!isSd) goldNoShowdown += h.gold;
      const prev = last.get(h.seat);
      if (prev && !h.auto) { const a = after[prev]; a.n++; a.gold += h.gold; if (h.gold > 0) a.withGold++; }
      iv.gold -= h.gold; iv.silver -= h.silver; iv.bronze -= h.bronze;
    }
    // showdown result among the shown hands
    if (isSd) {
      sd++;
      const sorted = [...shown].sort((a, b) => compareHands(b, a));
      const top = sorted[0], second = sorted[1];
      const winners = shown.filter((h) => compareHands(h, top) === 0);
      if (winners.length > 1) sdTie++;
      else if (top.gold !== second.gold) byGold++;
      else if (top.silver !== second.silver) bySilver++;
      else byBronze++;
      const golds = shown.map((h) => h.gold);
      if (new Set(golds).size > 1 && winners.length === 1) { moreGoldCases++; if (top.gold === Math.max(...golds)) moreGoldWon++; }
      for (const h of hs) last.set(h.seat, !h.shown ? 'noShow' : winners.length === 1 && winners[0] === h ? 'win' : 'loss');
    } else for (const h of hs) last.set(h.seat, 'noShow');
  });
  for (const s of seats) leftover[inv.get(s)!.gold]++;
}

const hist = (m: Map<number, number>) => [...m].sort((a, b) => a[0] - b[0]).map(([k, n]) => ({ k, n }));
const nHands = hands.length;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const rooms = {
  period: { from: meta.from, to: meta.to }, matches: meta.matches, matchesWithHands: byMatch.size, matchesBySeats: meta.bySeats,
  hands: nHands, autoHands, rounds: roundsTotal, voidedRounds: meta.voided, roundsPerMatch: roundsPerMatch.sort((a, b) => a - b),
  medianRounds: median(roundsPerMatch),
  leaderWeights: hist(leaderW), followerDelta: hist(followDelta),
  meanWeight: round(hands.reduce((a, h) => a + h.weight, 0) / nHands, 2),
  goldPerHand: goldDist.map((n, g) => ({ gold: g, n, pct: pct(n, nHands) })),
  bands: Object.entries(bands).map(([b, v]) => ({ band: b, n: v.n, meanGold: round(v.gold / v.n, 2), meanMaxGold: round(v.maxGold / v.n, 2), atMaxPct: pct(v.atMax, v.n) })),
  feasibleGoldHands, usedMaxPct: pct(usedMax, feasibleGoldHands), usedMaxCI: wilson(usedMax, feasibleGoldHands),
  zeroWhenCouldPct: pct(zeroWhenCould, feasibleGoldHands),
  goldByPhase: ['1–3', '4–6', '7–9', '10+'].filter((p) => byPhase[p]).map((p) => ({ phase: p, hands: byPhase[p].hands, goldPerHand: round(byPhase[p].gold / byPhase[p].hands, 2) })),
  leftoverGold: leftover.map((n, g) => ({ gold: g, seats: n })),
  seatsEnded: leftover.reduce((a, b) => a + b, 0),
  goldTotal, goldNoShowdownPct: pct(goldNoShowdown, goldTotal), roundsShowdownPct: pct(roundsShowdown, roundsTotal),
  showdowns: { n: sd, byGold, bySilver, byBronze, tie: sdTie, moreGoldWon, moreGoldCases },
  after: Object.fromEntries(Object.entries(after).map(([k, a]) => [k, { n: a.n, meanGold: a.n ? round(a.gold / a.n, 2) : 0, withGoldPct: pct(a.withGold, a.n), withGoldCI: wilson(a.withGold, a.n) }])),
};

// ── Part 2: the gold race ─────────────────────────────────────────────────────────────────────────────────────────
const G = 3, CAP = 3;
const memo = new Map<string, { value: number; row: number[]; col: number[] }>();
function race(a: number, b: number, r: number): { value: number; row: number[]; col: number[] } {
  const k = `${a},${b},${r}`;
  const hit = memo.get(k); if (hit) return hit;
  let res;
  if (r === 0) res = { value: 0, row: [1], col: [1] };
  else {
    const ma = Math.min(a, CAP), mb = Math.min(b, CAP);
    const M = Array.from({ length: ma + 1 }, (_, x) => Array.from({ length: mb + 1 }, (_, y) =>
      (x > y ? 1 : x === y ? 0.5 : 0) + race(a - x, b - y, r - 1).value));
    res = solveZeroSum(M);
  }
  memo.set(k, res);
  return res;
}
const R = Math.round(rooms.medianRounds);
// What committing x gold in the first round guarantees (the other side best-responds, then both play on optimally).
const firstRound = [0, 1, 2, 3].map((x) => ({ gold: x, guaranteed: round(Math.min(...[0, 1, 2, 3].map((y) =>
  (x > y ? 1 : x === y ? 0.5 : 0) + race(G - x, G - y, R - 1).value)), 2) }));
// Two simple fixed plans against the equilibrium player, in rounds won out of R (equilibrium = R/2).
function vsEq(plan: (r: number, a: number) => number) {
  let dist = new Map<string, number>([[`${G},${G}`, 1]]); let won = 0;
  for (let r = R; r >= 1; r--) {
    const next = new Map<string, number>();
    for (const [s, p] of dist) {
      const [a, b] = s.split(',').map(Number);
      const x = Math.min(a, plan(r, a));
      race(a, b, r).col.forEach((py, y) => {
        const q = p * py; if (q < 1e-12) return;
        won += q * (x > y ? 1 : x === y ? 0.5 : 0);
        const k = `${a - x},${b - y}`; next.set(k, (next.get(k) ?? 0) + q);
      });
    }
    dist = next;
  }
  return round(won, 2);
}
const model = {
  rounds: R, gold: G,
  value: round(race(G, G, R).value, 2),
  firstRound,
  plans: {
    equilibrium: R / 2,
    allAtOnce: vsEq((r) => (r === R ? 3 : 0)),
    oneEachFirst: vsEq((r) => (r > R - 3 ? 1 : 0)),
    oneEachLast: vsEq((r) => (r <= 3 ? 1 : 0)),
    twoThenOne: vsEq((r) => (r === R ? 2 : r === R - 1 ? 1 : 0)),
    hoardToEnd: vsEq((r, a) => (r === 1 ? a : 0)),
  },
};

const data = { rooms, model };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/gold-silver-bronze-bids.ts', 'GSB_BIDS', data,
  'Part 1 is aggregate counts from gsb_hands/gsb_rounds (matches numbered, no ids); part 2 solves the gold-race model.');
console.log(JSON.stringify(data, null, 2));
