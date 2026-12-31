// 금은동 어려움 against the AI: one round worked out as a game, by sampling.
//
// Input is a seat's View (viewFor): its own stones, the weights on the scale, the bets, and what the showdowns so far
// showed. Every other pouch is drawn from the public count (oppInventoryDist), so nothing hidden is ever read.
//
// The round is played over and over in the head (external-sampling counterfactual regret): every seat picks stones that
// fit the weights seen so far, then checks, bets, calls or folds; each choice drifts toward what has paid. What a round
// leaves behind is valued by the chips and by what the leftover stones can still win in the rounds to come.
import { type GsbAction, type Stones, type View, GSB_HIT_SIZES, combosInRange, combosOfWeight, compareHands, countOf, oppInventoryDist, stonesKey, subStones, addStones, weightOf } from './goldSilverBronze';
import type { Rand } from './aiPersona';

/** Chips a stone is worth while rounds remain, how fast the lead settles, and the worth of answering next round. */
export const GSB_WORTH = { gold: 5.2, silver: 0.9, bronze: 0.22, scale: 9, follow: 1.5 };
const AVG_ROUND_WEIGHT = 7;
/** Pouches kept per opponent from the public count (the likeliest ones). */
const POUCHES = 8;
/** The least chance a hand is tried in one pass (see `place`). */
const TRY_LEAST = 0.15;
/** Weights a first player weighs up in one decision. */
const LEAD_WEIGHTS = 4;

type Info = { regret: Float64Array; sum: Float64Array };
type Move = { type: 'pass' | 'bet' | 'fold'; amount: number };
type BetNode = {
  chips: number[]; put: number[]; pot: number; folded: boolean[]; pending: number[]; raises: number;
  toAct: number; moves: Move[]; kids: (BetNode | null)[]; info: Map<number, Info>;
  /** Set at the end of the betting: the seats still in. */
  end: number[] | null;
};
type PlaceInfo = { hands: Stones[]; info: Info; /** Running value of each hand, and how often it was tried. */ mean: Float64Array; tries: Float64Array };

const newInfo = (n: number): Info => ({ regret: new Float64Array(n), sum: new Float64Array(n) });
const handId = (h: Stones) => h.gold * 1000 + h.silver * 40 + h.bronze;

function strategy(info: Info, out: Float64Array): Float64Array {
  let total = 0;
  const n = info.regret.length;
  for (let i = 0; i < n; i += 1) { const r = info.regret[i] > 0 ? info.regret[i] : 0; out[i] = r; total += r; }
  if (total > 0) for (let i = 0; i < n; i += 1) out[i] /= total; else out.fill(1 / n, 0, n);
  return out;
}

export type Choice<T> = { v: T; p: number };

class RoundSolver {
  readonly seats: number[]; // seats in the round, first player first
  readonly me: number; // my index in `seats`
  readonly n: number;
  private readonly pouches: { inv: Stones; p: number }[][];
  private readonly weights: (number | null)[];
  private readonly startChips: number[];
  private readonly pot: number;
  private readonly places = new Map<string, PlaceInfo>();
  private readonly roots = new Map<string, BetNode>();
  private readonly path: { seat: number; type: Move['type']; amount: number }[];
  private readonly nextLeader: number;
  private leadWeights: number[] | null = null;

  constructor(private readonly v: View, private readonly rand: Rand) {
    this.seats = v.order.slice();
    this.n = this.seats.length;
    this.me = this.seats.indexOf(v.me);
    const placing = v.phase === 'place';
    const ante = v.rules.ante;
    const put = this.seats.map((s) => v.players[s].put);
    this.startChips = this.seats.map((s, i) => v.players[s].chips + put[i] - (placing ? ante : 0));
    this.pot = placing ? v.carry + ante * this.n : v.pot - put.reduce((a, b) => a + b, 0);
    this.weights = this.seats.map((s) => v.players[s].placedWeight);
    this.pouches = this.seats.map((s) => {
      if (s === v.me) {
        const mine = v.players[s];
        return [{ inv: mine.placed ? addStones(mine.stones!, mine.placed) : mine.stones!, p: 1 }];
      }
      const all = oppInventoryDist(v, s).sort((a, b) => b.p - a.p).slice(0, POUCHES);
      const t = all.reduce((a, b) => a + b.p, 0);
      return all.map((x) => ({ inv: x.v, p: x.p / t }));
    });
    this.path = v.betLog.map((b) => ({ seat: this.seats.indexOf(b.player), type: b.type === 'fold' ? 'fold' : b.type === 'check' || b.type === 'call' ? 'pass' : 'bet', amount: b.amount }));
    this.nextLeader = 1 % this.n;
  }

  private pick(p: Float64Array, n: number): number {
    let r = this.rand();
    for (let i = 0; i < n; i += 1) { r -= p[i]; if (r <= 0) return i; }
    return n - 1;
  }

  // ── What the end of a round is worth ──
  private worth(inv: Stones, r: number) {
    return GSB_WORTH.gold * Math.min(inv.gold, r) + GSB_WORTH.silver * Math.min(inv.silver, 2.5 * r) + GSB_WORTH.bronze * Math.min(inv.bronze, 5 * r);
  }
  /** Chance-like share of the match for seat `who`, from everyone's chips and pouches after this round. */
  private value(who: number, chips: number[], invs: Stones[]): number {
    const { rules } = this.v;
    const alive = chips.map((c) => c >= rules.ante);
    const count = alive.filter(Boolean).length;
    if (count === 0) return 1 / this.n; // cannot happen: a tie nobody could follow is shared (endValue)
    if (!alive[who]) return 0;
    if (count === 1) return 1;
    let lead = this.nextLeader;
    while (!alive[lead]) lead = (lead + 1) % this.n;
    const w = invs.map(weightOf);
    let least = Infinity;
    for (let i = 0; i < this.n; i += 1) if (alive[i]) least = Math.min(least, w[i]);
    let best = -Infinity, second = -Infinity;
    for (let i = 0; i < this.n; i += 1) if (alive[i]) { if (chips[i] > best) { second = best; best = chips[i]; } else if (chips[i] > second) second = chips[i]; }
    // The game stops here when the next first player has too little weight, or is ahead and can outweigh somebody.
    let othersLeast = Infinity;
    for (let i = 0; i < this.n; i += 1) if (alive[i] && i !== lead) othersLeast = Math.min(othersLeast, w[i]);
    const over = w[lead] < rules.leaderMin
      || (chips[lead] === best && best > second && Math.min(w[lead], rules.leaderMax) > othersLeast + rules.tolerance);
    if (over) {
      if (chips[who] < best) return 0;
      return 1 / chips.filter((c, i) => alive[i] && c === best).length;
    }
    const r = Math.max(0.3, least / AVG_ROUND_WEIGHT - 0.3);
    const scale = GSB_WORTH.scale * Math.sqrt(r + 0.2);
    let mine = 0, sum = 0;
    const base = best;
    for (let i = 0; i < this.n; i += 1) {
      if (!alive[i]) continue;
      const x = Math.exp((chips[i] - base + this.worth(invs[i], r) + (i === lead ? 0 : GSB_WORTH.follow)) / scale);
      sum += x; if (i === who) mine = x;
    }
    return mine / sum;
  }

  // ── The betting ──
  private betNode(chips: number[], put: number[], pot: number, folded: boolean[], pending: number[], raises: number, last: number | null): BetNode {
    const node: BetNode = { chips, put, pot, folded, pending, raises, toAct: -1, moves: [], kids: [], info: new Map(), end: null };
    const live: number[] = [];
    for (let i = 0; i < this.n; i += 1) if (!folded[i]) live.push(i);
    if (live.length === 1) { node.end = live; return node; }
    const cur = Math.max(...live.map((i) => put[i]));
    node.pending = pending.filter((p) => !folded[p] && !(chips[p] === 0 && put[p] === cur));
    if (node.pending.length === 1 && put[node.pending[0]] === cur && live.filter((p) => chips[p] > 0).length <= 1) node.pending = [];
    if (!node.pending.length) { node.end = live; return node; }
    for (let k = last === null ? 0 : 1; k < this.n + 1; k += 1) {
      const p = ((last ?? 0) + k) % this.n;
      if (node.pending.includes(p)) { node.toAct = p; break; }
    }
    const me = node.toAct;
    const toCall = cur - put[me];
    let cap = chips[me] - toCall;
    for (const j of live) if (j !== me) cap = Math.min(cap, chips[j] + put[j] - cur);
    node.moves.push({ type: 'pass', amount: 0 });
    if (toCall > 0) node.moves.push({ type: 'fold', amount: 0 });
    if (raises < this.v.rules.maxRaises && cap >= 1) {
      const sizes = new Set(GSB_HIT_SIZES.map((x) => (x === 'all' ? cap : Math.min(cap, x))));
      for (const amount of sizes) node.moves.push({ type: 'bet', amount });
    }
    node.kids = node.moves.map(() => null);
    return node;
  }
  private kid(node: BetNode, i: number): BetNode {
    const known = node.kids[i];
    if (known) return known;
    const me = node.toAct;
    const m = node.moves[i];
    const chips = node.chips.slice(), put = node.put.slice(), folded = node.folded.slice();
    let pending = node.pending.filter((p) => p !== me);
    let { pot, raises } = node;
    const cur = Math.max(...put.filter((_, j) => !folded[j]));
    if (m.type === 'fold') folded[me] = true;
    else {
      const pay = Math.min(chips[me], cur - put[me] + m.amount);
      chips[me] -= pay; put[me] += pay; pot += pay;
      if (m.type === 'bet') { raises += 1; pending = this.seats.map((_, j) => j).filter((j) => j !== me && !folded[j]); }
    }
    const next = this.betNode(chips, put, pot, folded, pending, raises, me);
    node.kids[i] = next;
    return next;
  }
  private endValue(node: BetNode, who: number, hands: Stones[], left: Stones[]): number {
    const live = node.end!;
    let best = [live[0]];
    for (const p of live.slice(1)) { const c = compareHands(hands[p], hands[best[0]]); if (c > 0) best = [p]; else if (c === 0) best.push(p); }
    const chips = node.chips.slice();
    if (best.length > 1 && chips.some((c) => c >= this.v.rules.ante)) {
      // A tie carries the pot over: any seat may take it next round.
      const can = chips.map((c, i) => (c >= this.v.rules.ante ? i : -1)).filter((i) => i >= 0);
      let sum = 0;
      for (const i of can) { const after = chips.slice(); after[i] += node.pot; sum += this.value(who, after, left); }
      return sum / can.length;
    }
    // Won, or a tie nobody could play on from: shared at once.
    for (const i of best) chips[i] += Math.floor(node.pot / best.length);
    return this.value(who, chips, left);
  }
  private infoAt(node: BetNode, id: number): Info {
    let info = node.info.get(id);
    if (!info) { info = newInfo(node.moves.length); node.info.set(id, info); }
    return info;
  }
  private bet(node: BetNode, trav: number, hands: Stones[], ids: number[], left: Stones[], t: number): number {
    if (node.end) return this.endValue(node, trav, hands, left);
    const p = node.toAct;
    const info = this.infoAt(node, ids[p]);
    const n = node.moves.length;
    const s = strategy(info, new Float64Array(n));
    if (p !== trav) return this.bet(this.kid(node, this.pick(s, n)), trav, hands, ids, left, t);
    const u = new Float64Array(n);
    let avg = 0;
    for (let i = 0; i < n; i += 1) { u[i] = this.bet(this.kid(node, i), trav, hands, ids, left, t); avg += s[i] * u[i]; }
    for (let i = 0; i < n; i += 1) { info.regret[i] += t * (u[i] - avg); info.sum[i] += t * s[i]; }
    return avg;
  }

  // ── The stones ──
  private range(i: number, placed: number[]): [number, number] {
    const { rules } = this.v;
    const w = this.weights[i];
    if (w !== null) return [w, w];
    if (i === 0) return [rules.leaderMin, rules.leaderMax];
    return [Math.max(1, placed[0] - rules.tolerance), placed[0] + rules.tolerance];
  }
  private placeAt(i: number, inv: Stones, placed: number[]): PlaceInfo {
    const key = `${i}|${stonesKey(inv)}|${placed.join(',')}`;
    let at = this.places.get(key);
    if (!at) {
      const [lo, hi] = this.range(i, placed);
      const hands = lo === hi ? combosOfWeight(lo, inv) : i === 0 ? this.openers(inv, lo, hi) : combosInRange(lo, hi, inv);
      at = { hands, info: newInfo(hands.length), mean: new Float64Array(hands.length), tries: new Float64Array(hands.length) };
      this.places.set(key, at);
    }
    return at;
  }
  /** First player: a few weights drawn for this round, each with its plainest, middle and richest hands (up to 4). */
  private openers(inv: Stones, lo: number, hi: number): Stones[] {
    if (!this.leadWeights) {
      const all = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).filter((w) => combosOfWeight(w, inv).length > 0);
      while (all.length > LEAD_WEIGHTS) all.splice(Math.floor(this.rand() * all.length), 1);
      // The heaviest it can reach stays in when it could end the match (a follower with too little left).
      const top = Math.min(hi, weightOf(inv));
      if (!all.includes(top) && combosOfWeight(top, inv).length > 0 && this.pouches.some((list, i) => i > 0 && list.some((x) => weightOf(x.inv) < top - this.v.rules.tolerance))) all.push(top);
      this.leadWeights = all;
    }
    return this.leadWeights.flatMap((w) => {
      const hands = combosOfWeight(w, inv);
      if (hands.length <= 4) return hands;
      const last = hands.length - 1;
      return [hands[0], hands[Math.round(last / 3)], hands[Math.round((2 * last) / 3)], hands[last]];
    });
  }
  private rootFor(placed: number[]): BetNode {
    const key = placed.join(',');
    let root = this.roots.get(key);
    if (!root) {
      root = this.betNode(this.startChips.slice(), this.seats.map(() => 0), this.pot, this.seats.map(() => false), this.seats.map((_, i) => i), 0, null);
      this.roots.set(key, root);
    }
    return root;
  }
  private place(i: number, trav: number, invs: Stones[], hands: Stones[], left: Stones[], placed: number[], t: number): number {
    if (i === this.n) return this.bet(this.rootFor(placed), trav, hands, hands.map(handId), left, t);
    const at = this.placeAt(i, invs[i], placed);
    const n = at.hands.length;
    if (!n) return 0.5; // a drawn pouch that cannot make the weight seen: says nothing
    const s = strategy(at.info, new Float64Array(n));
    const go = (k: number) => {
      const h = at.hands[k];
      const w = weightOf(h);
      if (i === 0 && this.weights[0] === null && this.stuck(w, invs)) return this.overNow(trav);
      const hs = hands.slice(), ls = left.slice();
      hs[i] = h; ls[i] = subStones(invs[i], h);
      return this.place(i + 1, trav, invs, hs, ls, [...placed, w], t);
    };
    if (i !== trav) return go(this.pick(s, n));
    const u = new Float64Array(n);
    let avg = 0;
    // With many hands to choose from, each pass tries the promising ones and a few of the rest; the running value
    // stands in for the others and keeps the estimate unbiased.
    const { mean, tries } = at;
    for (let k = 0; k < n; k += 1) {
      const chance = n <= 16 || tries[k] === 0 ? 1 : Math.min(1, Math.max(TRY_LEAST, 3 * s[k]));
      if (chance >= 1 || this.rand() < chance) {
        const x = go(k);
        u[k] = mean[k] + (x - mean[k]) / chance;
        tries[k] += 1; mean[k] += (x - mean[k]) / Math.min(tries[k], 60);
      } else u[k] = mean[k];
      avg += s[k] * u[k];
    }
    for (let k = 0; k < n; k += 1) { at.info.regret[k] += t * (u[k] - avg); at.info.sum[k] += t * s[k]; }
    return avg;
  }
  private stuck(w: number, invs: Stones[]): boolean {
    for (let i = 1; i < this.n; i += 1) if (weightOf(invs[i]) < w - this.v.rules.tolerance) return true;
    return false;
  }
  /** The match ends before this round's antes: the most chips win. */
  private overNow(who: number): number {
    const chips = this.startChips;
    const best = Math.max(...chips);
    return chips[who] < best ? 0 : 1 / chips.filter((c) => c === best).length;
  }

  private drawPouches(): Stones[] {
    return this.pouches.map((list) => {
      let r = this.rand();
      for (const x of list) { r -= x.p; if (r <= 0) return x.inv; }
      return list[list.length - 1].inv;
    });
  }

  /** One pass down the bets actually made, weighted by how likely the others' hands are to have made them. */
  private follow(t: number) {
    const invs = this.drawPouches();
    const hands: Stones[] = [], left: Stones[] = [], placed: number[] = [];
    for (let i = 0; i < this.n; i += 1) {
      const at = this.placeAt(i, invs[i], placed);
      if (!at.hands.length) return;
      let h: Stones;
      if (i === this.me) h = this.v.players[this.v.me].placed!;
      else { const n = at.hands.length; h = at.hands[this.pick(strategy(at.info, new Float64Array(n)), n)]; }
      hands.push(h); left.push(subStones(invs[i], h)); placed.push(weightOf(h));
    }
    const ids = hands.map(handId);
    let node = this.rootFor(placed);
    let weight = 1;
    for (const step of this.path) {
      const i = this.moveIndex(node, step);
      if (i < 0 || node.end) return;
      if (node.toAct !== this.me) {
        const n = node.moves.length;
        // Nobody plays a plan perfectly: every hand keeps a small chance of any move.
        weight *= 0.04 + 0.96 * strategy(this.infoAt(node, ids[node.toAct]), new Float64Array(n))[i];
      }
      node = this.kid(node, i);
    }
    if (!node.end && node.toAct === this.me) this.bet(node, this.me, hands, ids, left, t * weight);
  }
  private moveIndex(node: BetNode, step: { type: Move['type']; amount: number }): number {
    let best = -1, gap = Infinity;
    node.moves.forEach((m, i) => { if (m.type === step.type) { const d = Math.abs(m.amount - step.amount); if (d < gap) { gap = d; best = i; } } });
    return best;
  }

  solve(iterations: number) {
    const betting = this.v.phase === 'betting';
    for (let t = 1; t <= iterations; t += 1) {
      for (let trav = 0; trav < this.n; trav += 1) {
        const invs = this.drawPouches();
        this.place(0, trav, invs, [], [], [], t);
      }
      if (betting) { this.follow(t); if (this.path.length) this.follow(t); }
    }
  }

  stonesPlan(): Choice<Stones>[] {
    const placed = this.weights.slice(0, this.me) as number[];
    const at = this.placeAt(this.me, this.pouches[this.me][0].inv, placed);
    return plan(at.hands, at.info);
  }
  betPlan(): Choice<Move>[] {
    const hand = this.v.players[this.v.me].placed!;
    let node = this.rootFor(this.weights as number[]);
    for (const step of this.path) { const i = this.moveIndex(node, step); if (i < 0 || node.end) return []; node = this.kid(node, i); }
    if (node.end || node.toAct !== this.me) return [];
    return plan(node.moves, this.infoAt(node, handId(hand)));
  }
}

/** The average plan, without the choices it hardly ever makes. */
function plan<T>(options: T[], info: Info): Choice<T>[] {
  const total = info.sum.reduce((a, b) => a + b, 0);
  const all = options.map((v, i) => ({ v, p: total > 0 ? info.sum[i] / total : 1 / options.length }));
  const kept = all.filter((x) => x.p >= 0.05);
  const list = kept.length ? kept : all;
  const sum = list.reduce((a, x) => a + x.p, 0);
  return list.map((x) => ({ v: x.v, p: x.p / sum })).sort((a, b) => b.p - a.p);
}

/** Rounds played in the head per decision, by table size and stage. */
export const GSB_THINK = { place: 250, follow: 200, bet: 200 };
/** Each round in the head is played once per seat, so a bigger table gets fewer: a phone must answer within a second. */
const thinkShare = (v: View) => (v.order.length > 3 ? 0.55 : v.order.length > 2 ? 0.7 : 1);

/** What to put on the scale, as a plan (choices with their chances). */
export function planStones(v: View, rand: Rand): Choice<Stones>[] {
  const solver = new RoundSolver(v, rand);
  const first = v.order[0] === v.me;
  solver.solve(Math.round((first ? GSB_THINK.place : GSB_THINK.follow) * thinkShare(v)));
  return solver.stonesPlan().filter((x) => countOf(x.v) > 0);
}

/** The bet, as a plan. */
export function planBet(v: View, rand: Rand): Choice<GsbAction>[] {
  const lb = v.legal;
  if (!lb) return [];
  const solver = new RoundSolver(v, rand);
  solver.solve(Math.round(GSB_THINK.bet * thinkShare(v)));
  const player = v.me;
  return solver.betPlan().map(({ v: m, p }) => {
    const a: GsbAction = m.type === 'fold' ? { type: 'fold', player }
      : m.type === 'bet' ? { type: lb.canCheck ? 'bet' : 'raise', player, amount: Math.max(1, Math.min(lb.maxAmount, m.amount)) }
        : { type: lb.canCheck ? 'check' : 'call', player };
    return { v: a, p };
  });
}
