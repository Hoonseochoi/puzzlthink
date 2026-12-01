// The AI players of 초이스 홀덤: seven personalities, five 어려움 and two 중간.
//
// Every decision starts from what the seat can see (chView) and the exact odds of choiceHoldemOdds — no AI ever
// looks at a hidden card. The 어려움 players add two things on top: a belief about the opponent's unknown cards
// from how they bet this round (raises make the cards that fit the board likelier), and a best-response model of
// the split (for each card the opponent could hold, which split card they would take). A personality is a bounded
// preference on top of that estimate: when two moves are close, it decides — which card it shows, which it reads as
// the trap, how tight, how loud and how sneaky it bets. The two 중간 players skip the belief and the split model
// and decide the split by a habit, with noisier betting.
import {
  type ChAction, type ChRoundLog, type ChSeat, type ChView, CH_CATS, catRank, chHand,
} from './choiceHoldem';
import { type OppWeight, chOdds, equityOf, unseenCounts, viewScenes } from './choiceHoldemOdds';

export type ChLevel = 'normal' | 'hard';
export type ChPersonaId = 'sem' | 'bawi' | 'bulssi' | 'yeou' | 'geomi' | 'kong' | 'bangul';
export const CH_HARD: readonly ChPersonaId[] = ['sem', 'bawi', 'bulssi', 'yeou', 'geomi'];
export const CH_NORMAL: readonly ChPersonaId[] = ['kong', 'bangul'];
export const CH_PERSONA_IDS: readonly ChPersonaId[] = [...CH_HARD, ...CH_NORMAL];

/** How a personality bets. Equity thresholds are on [0, 1]. */
type BetStyle = {
  noise: number; // spread of its read of its own equity
  fold: number; // added to the pot-odds line before it folds (> 0: folds more)
  raiseAt: number; // equity to raise for value
  bluff: number; // chance to raise with a weak hand
  slow: number; // chance to only call with a strong hand (a trap)
  size: number; // raise size, × the pot
  read: number; // how much the opponent's raises shift its belief (0 = none)
  push: number; // extra aggression while it has more chips
};

export type ChCutStyle = 'best' | 'honest' | 'dare' | 'reverse' | 'bait' | 'coin' | 'low';
export type ChTakeStyle = 'best' | 'inHand' | 'upside' | 'suspect' | 'deny' | 'pairs' | 'safe';

export type ChPersonaDef = { id: ChPersonaId; level: ChLevel; color: string; name: string; nameEn: string; bet: BetStyle; cut: ChCutStyle; take: ChTakeStyle };

export const CH_PERSONAS: Record<ChPersonaId, ChPersonaDef> = {
  sem: { id: 'sem', level: 'hard', color: '#7fb4ff', name: '셈', nameEn: 'SEM', cut: 'best', take: 'best',
    bet: { noise: 0.01, fold: 0, raiseAt: 0.63, bluff: 0.08, slow: 0.08, size: 0.9, read: 1, push: 0 } },
  bawi: { id: 'bawi', level: 'hard', color: '#a3acbd', name: '바위', nameEn: 'BAWI', cut: 'honest', take: 'inHand',
    bet: { noise: 0.015, fold: 0.05, raiseAt: 0.68, bluff: 0.03, slow: 0.05, size: 1.1, read: 0.9, push: 0 } },
  bulssi: { id: 'bulssi', level: 'hard', color: '#ff7a45', name: '불씨', nameEn: 'BULSSI', cut: 'dare', take: 'upside',
    bet: { noise: 0.025, fold: -0.04, raiseAt: 0.56, bluff: 0.18, slow: 0, size: 1.35, read: 0.7, push: 0.06 } },
  yeou: { id: 'yeou', level: 'hard', color: '#ffb347', name: '여우', nameEn: 'YEOU', cut: 'reverse', take: 'suspect',
    bet: { noise: 0.025, fold: -0.01, raiseAt: 0.6, bluff: 0.24, slow: 0.15, size: 1, read: 0.8, push: 0 } },
  geomi: { id: 'geomi', level: 'hard', color: '#b48cff', name: '거미', nameEn: 'GEOMI', cut: 'bait', take: 'deny',
    bet: { noise: 0.015, fold: 0, raiseAt: 0.6, bluff: 0.07, slow: 0.45, size: 1.25, read: 1, push: 0 } },
  kong: { id: 'kong', level: 'normal', color: '#7fd67a', name: '콩', nameEn: 'KONG', cut: 'coin', take: 'pairs',
    bet: { noise: 0.08, fold: -0.14, raiseAt: 0.8, bluff: 0.03, slow: 0.3, size: 0.55, read: 0, push: 0 } },
  bangul: { id: 'bangul', level: 'normal', color: '#7fe0e6', name: '방울', nameEn: 'BANGUL', cut: 'low', take: 'safe',
    bet: { noise: 0.08, fold: 0.12, raiseAt: 0.74, bluff: 0.02, slow: 0.1, size: 0.7, read: 0, push: 0 } },
};

export const isChPersona = (v: unknown): v is ChPersonaId => typeof v === 'string' && (CH_PERSONA_IDS as readonly string[]).includes(v);
export const personasOf = (level: ChLevel) => (level === 'hard' ? CH_HARD : CH_NORMAL);

export type Rand = () => number;

// ── what the AI has learned about the opponent this match (public information only) ──────────────────────────

export type ChNotes = {
  /** Raises the opponent made in rounds that reached a showdown, and how many of them were with a one-pair hand. */
  shownRaises: number;
  weakRaises: number;
  /** As the second player: how often the opponent took the face-up card. */
  tookUp: number;
  took: number;
  /** As the 선, at showdowns: how often the opponent hid the card that was better for them. */
  hidBetter: number;
  cutsShown: number;
  /** How often the opponent folded when facing a raise (folds are public; nothing is shown). */
  facedRaise: number;
  foldedToRaise: number;
};

/** Reads the opponent's habits from rounds whose cards were shown (a fold shows nothing). */
export function chNotes(log: readonly ChRoundLog[], me: ChSeat): ChNotes {
  const opp: ChSeat = me === 0 ? 1 : 0;
  const n: ChNotes = { shownRaises: 0, weakRaises: 0, tookUp: 0, took: 0, hidBetter: 0, cutsShown: 0, facedRaise: 0, foldedToRaise: 0 };
  for (const r of log) {
    // Each of my raises the opponent answered: a fold, or anything else.
    r.events.forEach((e, i) => {
      if (e.t !== 'bet' || e.seat !== me || (e.act !== 'raise' && e.act !== 'allin')) return;
      const reply = r.events.slice(i + 1).find((x) => x.t === 'bet' && x.seat === opp);
      if (!reply || reply.t !== 'bet') return;
      n.facedRaise += 1;
      if (reply.act === 'fold') n.foldedToRaise += 1;
    });
    if (r.took && r.first === me) { n.took += 1; if (r.took === 'up') n.tookUp += 1; }
    if (r.end === 'fold' || !r.hands) continue;
    const raises = r.events.filter((e) => e.t === 'bet' && e.seat === opp && (e.act === 'raise' || e.act === 'allin')).length;
    n.shownRaises += raises;
    if (r.hands[opp].cat === 'pair') n.weakRaises += raises;
    if (r.first === opp && r.split) {
      const base = r.priv[opp][0];
      const withUp = chHand([base, r.split.up], r.shared).score, withDown = chHand([base, r.split.down], r.shared).score;
      if (withUp !== withDown) { n.cutsShown += 1; if (withDown > withUp) n.hidBetter += 1; }
    }
  }
  return n;
}

const rate = (k: number, n: number, prior = 0.5, weight = 3) => (k + prior * weight) / (n + weight);

// ── beliefs ──────────────────────────────────────────────────────────────────────────────────────────────────

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const TAU = 0.07;

/**
 * The opponent's equity as they saw it when they bet, for each card they could hold: on the first street from their
 * private card alone, on the second from both their cards (plus the split card of mine they know, if any).
 */
function theirEquity(v: ChView) {
  const cache = new Map<string, number>();
  const oppFirst = !v.first;
  // My split card, as the opponent knows it: the 선 saw both; the second player saw only the face-up one.
  const mySplit = v.mine.length > 1 ? v.mine[1] : null;
  return (cards: readonly number[]) => {
    const key = cards.join(',');
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    let eq: number;
    if (cards.length === 1) {
      eq = equityOf(chOdds({ shared: v.shared, mine: cards, mineMore: 1, oppKnown: [], oppMore: 2, unseen: unseenCounts([...v.shared, ...cards]) }));
    } else {
      const theyKnowMine = mySplit !== null && (oppFirst || v.took === 'down');
      const known = theyKnowMine ? [mySplit] : [];
      const seenByThem = [...v.shared, ...cards, ...known, ...(v.up !== null && !known.includes(v.up) && !cards.includes(v.up) ? [v.up] : [])];
      eq = equityOf(chOdds({ shared: v.shared, mine: cards, mineMore: 0, oppKnown: known, oppMore: 2 - known.length, unseen: unseenCounts(seenByThem) }));
    }
    cache.set(key, eq);
    return eq;
  };
}

/** How readily this opponent raises (public: their bets so far), as an equity line, and how often they bluff. */
function oppProfile(v: ChView, notes: ChNotes) {
  let raises = 0, acts = 0;
  for (const r of v.log) for (const e of r.events) if (e.t === 'bet' && e.seat !== v.seat) { acts += 1; if (e.act === 'raise' || e.act === 'allin') raises += 1; }
  const freq = rate(raises, acts, 0.25, 8);
  const line = Math.min(0.8, Math.max(0.45, 0.66 - 0.5 * (freq - 0.25)));
  const bluff = rate(notes.weakRaises, notes.shownRaises, 0.25, 4);
  return { line, bluff };
}

/**
 * A belief about the opponent's unknown cards (slot 0 = their first private card, slot 1 = their split card): how
 * likely each would have made the bets they made this round. `extra` adds one more call of a raise (the range that
 * would call me). 중간 players use none: every unseen card is equally likely to them.
 */
export function oppBelief(v: ChView, persona: ChPersonaDef, notes: ChNotes, extra = 0): OppWeight | undefined {
  const read = persona.bet.read;
  if (!read) return undefined;
  const eqOf = theirEquity(v);
  const { line, bluff } = oppProfile(v, notes);
  const acts = v.events.filter((e): e is Extract<typeof e, { t: 'bet' }> => e.t === 'bet' && e.seat !== v.seat);
  return (opp) => {
    const c = opp[0] ?? v.oppKnown[0];
    const second = opp.length > 1 ? opp[1] : v.oppKnown.length && opp.length === 1 && v.mine.length > 1 ? v.oppKnown[0] : null;
    const e1 = c === undefined ? 0.5 : eqOf([c]);
    let e2c: number | null = null;
    const e2 = () => (e2c ??= second !== null && c !== undefined ? eqOf([c, second]) : e1);
    let like = 1;
    const step = (eq: number, act: string, amount: number) => {
      if (act === 'raise' || act === 'allin') like *= (1 - bluff) * sigmoid((eq - line) / TAU) + bluff * 0.4;
      else if (act === 'call' && amount > 0) like *= sigmoid((eq - (line - 0.16)) / TAU);
      else if (act === 'check' || act === 'call') like *= 1 - 0.55 * sigmoid((eq - line) / TAU);
    };
    for (const e of acts) step(e.street === 1 ? e1 : e2(), e.act, e.amount);
    if (extra) step(v.phase === 'bet2' ? e2() : e1, 'call', 1);
    return Math.pow(like, read);
  };
}

// ── betting ──────────────────────────────────────────────────────────────────────────────────────────────────

export type ChDecision = { action: ChAction; equity: number; bluff?: boolean; trap?: boolean };

function gauss(rand: Rand) { return (rand() + rand() + rand() - 1.5) * 0.8; }

/** The equity this seat works from now (with its belief), as a share of the pot. */
export function seatEquity(v: ChView, persona: ChPersonaDef, notes: ChNotes, extra = 0): number {
  const scenes = viewScenes(v, oppBelief(v, persona, notes, extra));
  return scenes.length ? equityOf(scenes[0].odds) : 0.5;
}

/** Per-personality lean on how often it expects a raise to make the opponent fold. */
const FOLD_LEAN: Partial<Record<ChPersonaId, number>> = { yeou: 0.1, bulssi: 0.05, bawi: -0.05 };

/**
 * 어려움 betting: the move with the best expected chips from here. A call wins its share of the final pot; a raise
 * also wins the pot outright when the opponent folds (how often this opponent folds to raises, learned this match),
 * and when called it faces the stronger part of the opponent's range.
 */
function decideBetHard(v: ChView, p: ChPersonaDef, notes: ChNotes, rand: Rand): ChDecision {
  const b = p.bet;
  const noise = gauss(rand) * b.noise * 2;
  const eq = Math.min(1, Math.max(0, seatEquity(v, p, notes) + noise));
  const eqCalled = Math.min(1, Math.max(0, seatEquity(v, p, notes, 1.2) + noise));
  const pot = v.pot, call = v.toCall;
  const lead = v.chips[0] + v.bet[0] > v.chips[1] + v.bet[1] + 4 ? b.push : 0;
  const foldP = Math.min(0.85, Math.max(0, rate(notes.foldedToRaise, notes.facedRaise, 0.3, 4) + (FOLD_LEAN[p.id] ?? 0) + lead - 0.08 * v.raises));
  const evCall = eq * (pot + call) - call;
  const options: { action: ChAction; ev: number; bluff?: boolean; trap?: boolean }[] = [{ action: { t: 'call' }, ev: evCall }];
  if (call > 0) options.push({ action: { t: 'fold' }, ev: -b.fold * pot });
  const range = v.raise;
  if (range && v.raises < 4) {
    const sizes = new Set<number>();
    // First street: the second card is still to come, so it keeps the pot small; all in only when far ahead.
    const street2 = v.phase === 'bet2';
    const fracs = street2 ? [0.4, 0.8, 1.2] : [0.3, 0.6];
    for (const frac of fracs) sizes.add(Math.min(range[1], Math.max(range[0], v.bet[1] + Math.round(frac * (pot + call) * b.size))));
    if (eqCalled > (street2 ? 0.7 : 0.8)) sizes.add(range[1]);
    for (const to of sizes) {
      const delta = to - v.bet[0], r = to - v.bet[1];
      const ev = foldP * pot + (1 - foldP) * (eqCalled * (pot + delta + r) - delta) + b.size * 0.01 * delta * (p.id === 'bulssi' ? 1 : 0);
      options.push({ action: { t: 'raise', to }, ev, bluff: eq < 0.45 });
    }
  }
  options.sort((x, y) => y.ev - x.ev);
  let best = options[0];
  // A trap: strong on the first street, it only calls and raises later.
  if (best.action.t === 'raise' && v.phase === 'bet1' && eq > 0.62 && rand() < b.slow) best = { action: { t: 'call' }, ev: evCall, trap: true };
  return { action: best.action, equity: eq, bluff: best.bluff, trap: best.trap };
}

function decideBet(v: ChView, p: ChPersonaDef, notes: ChNotes, rand: Rand): ChDecision {
  if (p.level === 'hard') return decideBetHard(v, p, notes, rand);
  const eq = seatEquity(v, p, notes);
  const b = p.bet;
  const lead = v.chips[0] + v.bet[0] > v.chips[1] + v.bet[1] + 4 ? b.push : 0;
  const e = eq + gauss(rand) * b.noise * 2 + lead;
  const pot = v.pot;
  const call = v.toCall;
  const odds = call > 0 ? call / (pot + call) : 0;
  const range = v.raise;
  const street2 = v.phase === 'bet2';
  // Re-raising needs more: each raise this round says the other side is strong too.
  const raiseLine = b.raiseAt + 0.06 * v.raises + (street2 ? 0 : 0.02);
  const raiseTo = (frac: number) => {
    if (!range) return null;
    const want = v.bet[1] + Math.max(1, Math.round(frac * (pot + call) * b.size));
    let to = Math.min(range[1], Math.max(range[0], want));
    // Close to everything anyway: go all in.
    if (range[1] - to <= Math.max(2, v.ante)) to = range[1];
    return to;
  };
  const can = !!range && v.raises < 4;
  if (call > 0 && e < odds + b.fold) {
    if (can && v.raises < 2 && rand() < b.bluff * 0.6) {
      const to = raiseTo(0.8);
      if (to !== null) return { action: { t: 'raise', to }, equity: eq, bluff: true };
    }
    return { action: { t: 'fold' }, equity: eq };
  }
  if (can && e > raiseLine) {
    // A trap: strong, but only calls on the first street (or checks), raising later.
    if (!street2 && rand() < b.slow) return { action: { t: 'call' }, equity: eq, trap: true };
    const strength = (e - raiseLine) / Math.max(0.05, 1 - raiseLine);
    const frac = e > 0.9 ? 1.6 : 0.45 + strength * 0.9;
    const to = raiseTo(frac);
    if (to !== null) return { action: { t: 'raise', to }, equity: eq };
  }
  if (can && call === 0 && v.raises === 0 && rand() < b.bluff) {
    const to = raiseTo(0.55);
    if (to !== null) return { action: { t: 'raise', to }, equity: eq, bluff: true };
  }
  return { action: { t: 'call' }, equity: eq };
}

// ── the split (the AI is the 선) ─────────────────────────────────────────────────────────────────────────────

const CLOSE = 0.04;

/** For the layout "show `up`, hide `down`": the AI's expected share of the pot, given how the opponent would take. */
function layoutValue(v: ChView, up: number, down: number, belief: OppWeight | undefined, notes: ChNotes): number {
  const mine = v.mine[0];
  const unseen = unseenCounts(v.seen); // both split cards are seen by the 선
  const habit = notes.took >= 3 ? rate(notes.tookUp, notes.took) : null;
  let total = 0, value = 0;
  for (let c = 1; c <= 5; c += 1) {
    if (unseen[c] <= 0) continue;
    const w = unseen[c] * (belief ? belief([c]) : 1);
    if (w <= 0) continue;
    // The opponent's view: their card c, the face-up card; everything else unseen to them.
    const theirUnseen = unseenCounts([...v.shared, c, up]);
    const eqUp = equityOf(chOdds({ shared: v.shared, mine: [c, up], mineMore: 0, oppKnown: [], oppMore: 2, unseen: theirUnseen }));
    const eqDown = equityOf(chOdds({ shared: v.shared, mine: [c], mineMore: 1, oppKnown: [up], oppMore: 1, unseen: theirUnseen }));
    let pUp = 1 / (1 + Math.exp(-(eqUp - eqDown) / 0.035));
    if (habit !== null) pUp = 0.75 * pUp + 0.25 * habit;
    const me = (card: number, theirs: number) => {
      const a = chHand([mine, card], v.shared).score, b = chHand([c, theirs], v.shared).score;
      return a > b ? 1 : a < b ? 0 : 0.5;
    };
    value += w * (pUp * me(down, up) + (1 - pUp) * me(up, down));
    total += w;
  }
  return total ? value / total : 0.5;
}

function decideSplit(v: ChView, p: ChPersonaDef, notes: ChNotes, rand: Rand): ChDecision {
  const [a, b] = v.splitCards!;
  const mine = v.mine[0];
  const better = chHand([mine, a], v.shared).score >= chHand([mine, b], v.shared).score ? 0 : 1; // the card it wants
  const fits = (x: number) => v.shared.filter((s) => s === x).length * 2 + x / 5;
  const byStyle = (): 0 | 1 => {
    switch (p.cut) {
      case 'honest': return (1 - better) as 0 | 1; // shows the card it wants less, keeps the good one hidden
      case 'dare': return a >= b ? 0 : 1; // shows the bigger number
      case 'reverse': return rand() < 0.7 ? (better as 0 | 1) : ((1 - better) as 0 | 1); // shows the one it wants
      case 'bait': return fits(a) >= fits(b) ? 0 : 1; // shows the card that looks best for the opponent's board
      case 'low': return a <= b ? 0 : 1;
      case 'coin': return rand() < 0.5 ? 0 : 1;
      default: return better as 0 | 1;
    }
  };
  if (p.level === 'normal') {
    const up = byStyle();
    return { action: { t: 'split', up }, equity: 0.5 };
  }
  const belief = oppBelief(v, p, notes);
  const v0 = layoutValue(v, a, b, belief, notes); // show a
  const v1 = layoutValue(v, b, a, belief, notes); // show b
  const up: 0 | 1 = Math.abs(v0 - v1) < CLOSE && p.cut !== 'best' ? byStyle() : v0 >= v1 ? 0 : 1;
  return { action: { t: 'split', up }, equity: Math.max(v0, v1) };
}

// ── the take (the AI is the second player) ──────────────────────────────────────────────────────────────────

function decideTake(v: ChView, p: ChPersonaDef, notes: ChNotes, rand: Rand): ChDecision {
  const up = v.up!;
  const belief = oppBelief(v, p, notes);
  const scenes = viewScenes(v, belief);
  const sUp = scenes.find((s) => s.key === 'takeUp')!.odds, sDown = scenes.find((s) => s.key === 'takeDown')!.odds;
  const eUp = equityOf(sUp);
  let eDown = equityOf(sDown);
  const strong = (dist: number[]) => dist.slice(0, CH_CATS.indexOf('triple') + 1).reduce((x, y) => x + y, 0);
  if (p.level === 'normal') {
    if (p.take === 'pairs') {
      const pairs = v.mine.includes(up) || v.shared.includes(up);
      return { action: { t: 'take', which: pairs ? 'up' : rand() < 0.5 ? 'down' : 'up' }, equity: pairs ? eUp : eDown };
    }
    // safe: the known card, unless the hidden one is clearly better on the odds
    return { action: { t: 'take', which: eDown > eUp + 0.08 ? 'down' : 'up' }, equity: Math.max(eUp, eDown) };
  }
  if (p.take === 'best') {
    // The face-down card is the one the 선 chose to hide: lean on how this opponent has hidden cards before.
    const hid = notes.cutsShown >= 2 ? rate(notes.hidBetter, notes.cutsShown) : 0.5;
    eDown += (hid - 0.5) * 0.08;
  }
  const close = Math.abs(eUp - eDown) < CLOSE;
  let which: 'up' | 'down' = eUp >= eDown ? 'up' : 'down';
  if (close) {
    switch (p.take) {
      case 'inHand': which = 'up'; break;
      case 'suspect': which = 'down'; break;
      case 'upside': which = strong(sUp.mine) >= strong(sDown.mine) ? 'up' : 'down'; break;
      case 'deny': which = strong(sUp.opp) <= strong(sDown.opp) ? 'up' : 'down'; break;
      default: break;
    }
  }
  return { action: { t: 'take', which }, equity: which === 'up' ? eUp : eDown };
}

// ── entry point ──────────────────────────────────────────────────────────────────────────────────────────────

/** The AI's move for the seat this view belongs to (it must be that seat's turn). */
export function chAiDecide(v: ChView, persona: ChPersonaId, rand: Rand = Math.random): ChDecision {
  const p = CH_PERSONAS[persona];
  const notes = chNotes(v.log, v.seat);
  if (v.phase === 'split') return decideSplit(v, p, notes, rand);
  if (v.phase === 'choose') return decideTake(v, p, notes, rand);
  return decideBet(v, p, notes, rand);
}

/** A random legal move (for the arena's baseline and the rules checks). */
export function chRandomMove(v: ChView, rand: Rand = Math.random): ChAction {
  if (v.phase === 'split') return { t: 'split', up: rand() < 0.5 ? 0 : 1 };
  if (v.phase === 'choose') return { t: 'take', which: rand() < 0.5 ? 'up' : 'down' };
  const r = rand();
  if (v.toCall > 0 && r < 0.25) return { t: 'fold' };
  if (v.raise && r > 0.7) return { t: 'raise', to: v.raise[0] + Math.floor(rand() * (v.raise[1] - v.raise[0] + 1)) };
  return { t: 'call' };
}

/** The category a hand would reach — for talk and tells (how strong the AI feels). */
export const strengthOf = (equity: number) => (equity > 0.75 ? 'strong' : equity < 0.4 ? 'weak' : 'mid');
export { catRank };
