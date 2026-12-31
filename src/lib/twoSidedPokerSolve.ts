// 양면포커 어려움: one hand worked out as a small game.
//
// Both fronts are public and each back is one of five numbers, so the whole hand — which face, how much, call, raise or
// fold — can be solved outright (counterfactual regret, every back against every back). It uses only what the seat may
// know: its own cards, the other front, the bets, and the cards seen so far in this shoe. For what the other side may
// think of its back, it counts only the cards shown to both.
import type { PersonaId } from './aiPersona';
import {
  type TspAction, type TspFace, type TspSide, type TspState,
  chooseTspAiAction, TSP_ANTE, TSP_DOUBLE_BONUS, TSP_KINDS, TSP_SETS, TSP_SHOE_SIZE, tspBackOdds, tspCommitted, tspMult, tspOther, tspShowdownWinner,
} from './twoSidedPoker';

type Move = { kind: 'fold' | 'call' | 'bet'; face: TspFace | null; level: number };
type Node = {
  turn: TspSide; faces: [TspFace | null, TspFace | null]; levels: [number, number]; answered: boolean; raises: number;
  moves: Move[]; kids: (Node | End)[]; regret: Float64Array; sum: Float64Array;
};
/** `value[side]` by [side 0's back][side 1's back]. */
type End = { value: [Float64Array, Float64Array] };
const isEnd = (x: Node | End): x is End => 'value' in x;

export type TspChoice = { action: TspAction; p: number };
/** Passes per decision, and the small chance every move keeps on the way (nobody plays a plan perfectly). */
export const TSP_THINK = { passes: 120, tremble: 0.02 };

/** The most it bets or raises by itself, in pots. */
const OWN_BET_MAX = 3;

/** What both sides know about a back: every copy not yet shown at a showdown is equally likely. */
function sharedOdds(state: TspState, front: number) {
  const seen = new Map<string, number>();
  const hands = Math.floor((TSP_SHOE_SIZE - state.shoe.length - 2) / 2);
  for (const r of hands > 0 ? state.rounds.slice(-hands) : []) if (r.reason === 'showdown') {
    for (const c of r.cards) { const k = `${c.front}/${c.back}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
  }
  return TSP_KINDS.filter((c) => c.front === front).map(({ back }) => ({ back, copies: Math.max(0, TSP_SETS - (seen.get(`${front}/${back}`) ?? 0)) }));
}

class HandSolver {
  private readonly stack: [number, number]; // chips behind plus chips bet this hand
  private readonly backs: [number[], number[]];
  private readonly prior: [Float64Array, Float64Array];
  private readonly root: Node;
  private readonly at: Node;

  constructor(private readonly state: TspState, private readonly me: TspSide) {
    const them = tspOther(me);
    this.stack = [state.chips[0] + tspCommitted(state, 0), state.chips[1] + tspCommitted(state, 1)];
    const mine = sharedOdds(state, state.cards[me].front);
    for (const x of mine) if (x.back === state.cards[me].back) x.copies = Math.max(1, x.copies);
    const theirs = tspBackOdds(state, me, state.cards[them].front);
    const byside = me === 0 ? [mine, theirs] : [theirs, mine];
    this.backs = byside.map((l) => l.map((x) => x.back)) as [number[], number[]];
    this.prior = byside.map((l) => { const t = l.reduce((a, x) => a + x.copies, 0) || 1; return Float64Array.from(l, (x) => (t ? x.copies / t : 0.2)); }) as [Float64Array, Float64Array];
    // The first bettor this hand, and the bets already made: those exact sizes are part of the tree.
    const first = state.log.length ? state.log[0].side : state.turn;
    this.root = this.node(first, [null, null], [0, 0], false, 0, state.log.slice());
    let at = this.root;
    for (const l of state.log) {
      const i = at.moves.findIndex((m) => (l.kind === 'fold' ? m.kind === 'fold' : m.kind !== 'fold' && m.face === l.face && m.level === l.level));
      const kid = at.kids[i];
      if (!kid || isEnd(kid)) break;
      at = kid;
    }
    this.at = at;
  }

  private node(turn: TspSide, faces: Node['faces'], levels: Node['levels'], answered: boolean, raises: number, log: TspState['log']): Node {
    const them = tspOther(turn);
    const own = (f: TspFace) => Math.floor(this.stack[turn] / tspMult(f));
    const theirs = Math.floor(this.stack[them] / tspMult(faces[them]));
    const callLevel = levels[them];
    const canCall = callLevel > 0;
    const moves: Move[] = [{ kind: 'fold', face: faces[turn], level: levels[turn] }];
    const choices: TspFace[] = faces[turn] ? [faces[turn]!] : ['front', 'back', 'both'];
    const add = (m: Move) => { if (!moves.some((x) => x.kind !== 'fold' && x.face === m.face && x.level === m.level)) moves.push(m); };
    for (const f of choices) {
      if ((f === 'both' && faces[them] === 'both') || own(f) < callLevel) continue;
      const max = Math.min(own(f), Math.max(theirs, callLevel));
      if (canCall) add({ kind: 'call', face: f, level: callLevel });
      else if (max === 0) { add({ kind: answered ? 'call' : 'bet', face: f, level: 0 }); continue; }
      if (max <= callLevel) continue;
      const pot = 2 * TSP_ANTE + this.state.carry + levels[turn] * tspMult(faces[turn]) + levels[them] * tspMult(faces[them]);
      const sizes = raises >= 4 ? [] : raises >= 2 ? [max] : canCall
        ? [callLevel + Math.max(1, pot), max]
        : [1, pot, Math.max(pot + 1, 3 * pot), max];
      // Its own bets stay in proportion to the pot (an all-in only when little more than that is left); the other side
      // may still go all in at any time, and the plan answers that.
      if (turn === this.me && max - callLevel > OWN_BET_MAX * pot) sizes.splice(sizes.indexOf(max), 1, callLevel + OWN_BET_MAX * pot);
      for (const x of sizes) add({ kind: 'bet', face: f, level: Math.min(max, x) });
    }
    const next = log[0];
    if (next && next.side === turn && next.kind !== 'fold' && next.face) add({ kind: next.level === callLevel && (canCall || answered) ? 'call' : 'bet', face: next.face, level: next.level });
    const cells = this.backs[turn].length * moves.length;
    const node: Node = { turn, faces, levels, answered, raises, moves, kids: [], regret: new Float64Array(cells), sum: new Float64Array(cells) };
    node.kids = moves.map((m) => {
      if (m.kind === 'fold') return this.end(faces, levels, them);
      const nf: Node['faces'] = [...faces], nl: Node['levels'] = [...levels];
      nf[turn] = m.face; nl[turn] = m.level;
      if (m.kind === 'call') return this.end(nf, nl, null);
      const same = next && next.side === turn && next.face === m.face && next.level === m.level;
      return this.node(them, nf, nl, true, raises + 1, same ? log.slice(1) : []);
    });
    return node;
  }

  /** Chips won or lost over the hand, for every pair of backs. `folded` = the winner when the other side folded. */
  private end(faces: Node['faces'], levels: Node['levels'], folded: TspSide | null): End {
    const [a, b] = [this.backs[0].length, this.backs[1].length];
    const value: End['value'] = [new Float64Array(a * b), new Float64Array(a * b)];
    const paid = [levels[0] * tspMult(faces[0]) + TSP_ANTE, levels[1] * tspMult(faces[1]) + TSP_ANTE];
    const carry = this.state.carry;
    for (let i = 0; i < a; i += 1) for (let j = 0; j < b; j += 1) {
      const cards = [{ front: this.state.cards[0].front, back: this.backs[0][i] }, { front: this.state.cards[1].front, back: this.backs[1][j] }] as TspState['cards'];
      const w = folded ?? tspShowdownWinner(cards, faces as [TspFace, TspFace]);
      const k = i * b + j;
      if (w === 'draw') {
        const half = (paid[0] + paid[1] + carry) / 2;
        value[0][k] = half - paid[0]; value[1][k] = half - paid[1];
        continue;
      }
      const l = tspOther(w);
      const bonus = faces[w] === 'both' ? Math.min(this.stack[l] - levels[l] * tspMult(faces[l]), TSP_DOUBLE_BONUS) : 0;
      value[w][k] = paid[l] + carry + bonus; value[l][k] = -paid[l] - bonus;
    }
    return { value };
  }

  private strategy(node: Node, hand: number, out: Float64Array) {
    const n = node.moves.length;
    let total = 0;
    for (let i = 0; i < n; i += 1) { const r = node.regret[hand * n + i]; out[i] = r > 0 ? r : 0; total += out[i]; }
    for (let i = 0; i < n; i += 1) out[i] = total > 0 ? out[i] / total : 1 / n;
  }

  /** Value of the node to `trav` for each of its backs, against the other side's backs weighted by `reach`. */
  private walk(node: Node | End, trav: TspSide, reach: Float64Array, mine: Float64Array, t: number): Float64Array {
    const hands = this.backs[trav].length;
    const rivals = this.backs[tspOther(trav)].length;
    const out = new Float64Array(hands);
    if (isEnd(node)) {
      const v = node.value[trav];
      for (let h = 0; h < hands; h += 1) { let s = 0; for (let o = 0; o < rivals; o += 1) s += reach[o] * (trav === 0 ? v[h * rivals + o] : v[o * hands + h]); out[h] = s; }
      return out;
    }
    const n = node.moves.length;
    const acting = node.turn === trav ? hands : rivals;
    const plans = new Float64Array(acting * n);
    const row = new Float64Array(n);
    for (let h = 0; h < acting; h += 1) { this.strategy(node, h, row); plans.set(row, h * n); }
    if (node.turn !== trav) {
      const e = TSP_THINK.tremble;
      for (let i = 0; i < n; i += 1) {
        const r = new Float64Array(rivals);
        for (let o = 0; o < rivals; o += 1) r[o] = reach[o] * ((1 - e) * plans[o * n + i] + e / n);
        const v = this.walk(node.kids[i], trav, r, mine, t);
        for (let h = 0; h < hands; h += 1) out[h] += v[h];
      }
      return out;
    }
    const values: Float64Array[] = [];
    for (let i = 0; i < n; i += 1) {
      const m = new Float64Array(hands);
      for (let h = 0; h < hands; h += 1) m[h] = mine[h] * plans[h * n + i];
      const v = this.walk(node.kids[i], trav, reach, m, t);
      values.push(v);
      for (let h = 0; h < hands; h += 1) out[h] += plans[h * n + i] * v[h];
    }
    for (let h = 0; h < hands; h += 1) for (let i = 0; i < n; i += 1) {
      const k = h * n + i;
      node.regret[k] = Math.max(0, node.regret[k] + values[i][h] - out[h]);
      node.sum[k] += t * (mine[h] + 0.001) * plans[k];
    }
    return out;
  }

  solve(passes: number) {
    const ones = [0, 1].map((s) => new Float64Array(this.backs[s].length).fill(1));
    for (let t = 1; t <= passes; t += 1) for (const trav of [0, 1] as TspSide[]) this.walk(this.root, trav, this.prior[tspOther(trav)], ones[trav], t);
  }

  plan(): TspChoice[] {
    if (this.at.turn !== this.me) return [];
    const n = this.at.moves.length;
    const h = this.backs[this.me].indexOf(this.state.cards[this.me].back);
    const raw = Array.from(this.at.sum.subarray(h * n, h * n + n));
    const total = raw.reduce((a, b) => a + b, 0) || 1;
    const all = raw.map((x, i) => ({ move: this.at.moves[i], p: x / total }));
    const kept = all.filter((x) => x.p >= 0.03);
    const sum = kept.reduce((a, x) => a + x.p, 0);
    return kept.map(({ move, p }) => ({ action: move.kind === 'fold' ? { t: 'fold' } as TspAction : { t: 'bet', face: move.face ?? undefined, level: move.level } as TspAction, p: p / sum })).sort((a, b) => b.p - a.p);
  }
}

/** The hand's plan for `me`, whose turn it is: moves with their chances. */
export function planTspHand(state: TspState, me: TspSide): TspChoice[] {
  const solver = new HandSolver(state, me);
  solver.solve(TSP_THINK.passes);
  return solver.plan();
}

/** How each persona leans on the plan: × the chance of raising or betting big, of a small bet or a call, and of a fold. */
const LEAN: Record<PersonaId, { big: number; small: number; fold: number }> = {
  calc: { big: 1, small: 1, fold: 1 },
  aggro: { big: 1.35, small: 1, fold: 0.85 },
  careful: { big: 0.8, small: 1, fold: 1.15 },
  bluffer: { big: 1.3, small: 1, fold: 0.9 },
  trap: { big: 0.8, small: 1.25, fold: 1 },
  chaser: { big: 1, small: 1, fold: 1 }, // leans by the chip gap below
  whim: { big: 1, small: 1, fold: 1 }, // leans at random below
  grinder: { big: 0.75, small: 1.2, fold: 0.9 },
  opener: { big: 1.3, small: 1, fold: 0.9 }, // the first ten hands, the other way round after that
  closer: { big: 0.8, small: 1, fold: 1.1 },
};

/** 어려움's move: drawn from the hand's plan after the persona leans on it (it never adds a move the plan does not hold). */
export function chooseTspHardAction(state: TspState, me: TspSide, rand: () => number = Math.random, persona?: PersonaId): TspAction {
  const plan = planTspHand(state, me);
  if (!plan.length) return chooseTspAiAction(state, me, rand);
  let lean = LEAN[persona ?? 'calc'];
  if ((persona === 'opener' || persona === 'closer') && state.hand > 10) lean = LEAN[persona === 'opener' ? 'closer' : 'opener'];
  if (persona === 'chaser') { const gap = state.chips[me] - state.chips[tspOther(me)]; lean = gap < -4 ? LEAN.aggro : gap > 4 ? LEAN.careful : lean; }
  if (persona === 'whim') lean = { big: 0.7 + rand() * 0.7, small: 0.8 + rand() * 0.4, fold: 0.85 + rand() * 0.3 };
  const pot = 2 * TSP_ANTE + tspCommitted(state, 0) + tspCommitted(state, 1) + state.carry;
  const w = plan.map(({ action, p }) => p * (action.t === 'fold' ? lean.fold : action.level - state.levels[tspOther(me)] >= Math.max(2, pot) ? lean.big : lean.small));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i += 1) { r -= w[i]; if (r <= 0) return plan[i].action; }
  return plan[0].action;
}
