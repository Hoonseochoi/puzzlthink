// Exact odds for 초이스 홀덤, from the cards one seat can see.
//
// The deck is tiny (four each of 1–5), so every unseen card can be enumerated: the cards still to be placed (my
// card still to come, the opponent's unknown cards) are drawn in order from the unseen ones, each draw weighted by
// how many copies of that number are left. At most three cards are ever unknown, so this is at most 5³ = 125
// sequences — exact fractions, not simulation. The odds assume every unseen card is equally likely: they ignore what
// the betting or the split choice suggests, which is exactly what a player could count at the table.
import { CH_CATS, CH_COPIES, CH_VALUES, type ChCat, type ChSeat, type ChState, type ChView, catRank, chHand, chView } from './choiceHoldem';
import { type CmState, cmInHand } from './choiceHoldemMulti';

/** How many of each number (index 1–5) a seat has not seen. */
export function unseenCounts(seen: readonly number[]): number[] {
  const c = [0, CH_COPIES, CH_COPIES, CH_COPIES, CH_COPIES, CH_COPIES];
  for (const v of seen) c[v] -= 1;
  return c;
}

export type OppWeight = (oppCards: readonly number[]) => number;

export type ChOdds = {
  /** Chance of each final hand, in CH_CATS order (four … pair). */
  mine: number[];
  opp: number[];
  win: number;
  tie: number; // the pot carries over
  lose: number;
  /** Number of equally likely deals behind these odds (with copies counted): the denominator. */
  deals: number;
};

export type OddsInput = {
  shared: readonly number[];
  mine: readonly number[];
  /** My private cards still unknown to me (my second card before the split). */
  mineMore: number;
  oppKnown: readonly number[];
  /** The opponent's private cards I do not know (held or still to come). */
  oppMore: number;
  unseen: readonly number[];
  /**
   * Optional belief about the opponent's unknown cards: a weight for their numbers, in slot order (their first
   * private card, then their second). Without it every unseen card is equally likely.
   */
  oppWeight?: OppWeight;
};

/** Enumerates every ordered draw of `n` cards from `counts`, with its weight (copies left at each draw). */
export function forEachDraw(counts: readonly number[], n: number, cb: (seq: number[], w: number) => void) {
  const c = [...counts];
  const seq: number[] = [];
  const rec = (w: number) => {
    if (seq.length === n) { cb(seq, w); return; }
    for (const v of CH_VALUES) {
      if (c[v] <= 0) continue;
      const k = c[v];
      c[v] -= 1; seq.push(v);
      rec(w * k);
      seq.pop(); c[v] += 1;
    }
  };
  rec(1);
}

const catIndex = (cat: ChCat) => CH_CATS.indexOf(cat);

export function chOdds(input: OddsInput): ChOdds {
  const { shared, mine, mineMore, oppKnown, oppMore, unseen, oppWeight } = input;
  const out: ChOdds = { mine: CH_CATS.map(() => 0), opp: CH_CATS.map(() => 0), win: 0, tie: 0, lose: 0, deals: 0 };
  let total = 0;
  forEachDraw(unseen, mineMore + oppMore, (seq, w0) => {
    const w = oppWeight ? w0 * oppWeight(seq.slice(mineMore)) : w0;
    if (w <= 0) return;
    const a = chHand([...mine, ...seq.slice(0, mineMore)], shared);
    const b = chHand([...oppKnown, ...seq.slice(mineMore)], shared);
    out.mine[catIndex(a.cat)] += w;
    out.opp[catIndex(b.cat)] += w;
    if (a.score > b.score) out.win += w; else if (a.score < b.score) out.lose += w; else out.tie += w;
    total += w;
    out.deals += w0;
  });
  if (total > 0) {
    out.mine = out.mine.map((x) => x / total);
    out.opp = out.opp.map((x) => x / total);
    out.win /= total; out.tie /= total; out.lose /= total;
  }
  return out;
}

/** My share of the pot on average: a win, or half of a carried-over pot (it is replayed with the same odds). */
export const equityOf = (o: ChOdds) => o.win + o.tie / 2;

// ── what the table's odds panel shows ───────────────────────────────────────────────────────────────────────

/**
 * One line of the panel: the odds now, or for each way the split can go.
 * - now: one situation (betting, waiting).
 * - keep: (the 선 at the split) if I end up with this card — the opponent gets the other.
 * - takeUp / takeDown: (the second player) if I take the face-up / face-down card.
 * - theyUp / theyDown: (the 선 waiting for the take) if they take the face-up / face-down card.
 */
export type OddsScene = { key: 'now' | 'keep' | 'takeUp' | 'takeDown' | 'theyUp' | 'theyDown'; card: number | null; odds: ChOdds };

export function viewScenes(v: ChView, oppWeight?: OppWeight): OddsScene[] {
  const unseen = unseenCounts(v.seen);
  const base = { shared: v.shared, unseen, oppWeight };
  const opp1 = v.oppUnknown; // the opponent's private card(s) I do not know, held now
  if (v.phase === 'split' && v.first && v.splitCards) {
    // I see both split cards: whichever I keep, the other goes to the opponent.
    const [a, b] = v.splitCards;
    const scenes: OddsScene[] = [{ key: 'keep', card: a, odds: chOdds({ ...base, mine: [...v.mine, a], mineMore: 0, oppKnown: [b], oppMore: opp1 }) }];
    scenes.push({ key: 'keep', card: b, odds: chOdds({ ...base, mine: [...v.mine, b], mineMore: 0, oppKnown: [a], oppMore: opp1 }) });
    return scenes;
  }
  if (v.phase === 'choose' && v.up !== null && !v.took) {
    if (!v.first) {
      // The face-down card is unseen to me: it is mine if I take it, the opponent's if I take the face-up one.
      return [
        { key: 'takeUp', card: v.up, odds: chOdds({ ...base, mine: [...v.mine, v.up], mineMore: 0, oppKnown: [], oppMore: opp1 + 1 }) },
        { key: 'takeDown', card: null, odds: chOdds({ ...base, mine: v.mine, mineMore: 1, oppKnown: [v.up], oppMore: opp1 }) },
      ];
    }
    if (v.splitCards && v.upIndex !== null) {
      // I laid the split: if they take the face-up card I keep the face-down one, and the other way round.
      const up = v.splitCards[v.upIndex], down = v.splitCards[1 - v.upIndex];
      return [
        { key: 'theyUp', card: down, odds: chOdds({ ...base, mine: [...v.mine, down], mineMore: 0, oppKnown: [up], oppMore: opp1 }) },
        { key: 'theyDown', card: up, odds: chOdds({ ...base, mine: [...v.mine, up], mineMore: 0, oppKnown: [down], oppMore: opp1 }) },
      ];
    }
  }
  if (v.mine.length < 2) {
    // Before the split: my second card and both of the opponent's are still to come.
    return [{ key: 'now', card: null, odds: chOdds({ ...base, mine: v.mine, mineMore: 1, oppKnown: v.oppKnown, oppMore: opp1 + 1 }) }];
  }
  return [{ key: 'now', card: null, odds: chOdds({ ...base, mine: v.mine, mineMore: 0, oppKnown: v.oppKnown, oppMore: opp1 }) }];
}

// ── only what is face up on my screen ───────────────────────────────────────────────────────────────────────
//
// The table turns the deal over one card at a time. Until a shared card is face up on the screen it is not counted:
// no odds and no hand name may be drawn from it (owner 12/02: the panel showed a win chance while the three shared
// cards were still backs). Everything the table shows as a number goes through these.

/**
 * My view, once every card it uses is face up on my screen; null while the deal is still being turned over
 * (`sharedShown` = how many shared cards are face up now) or between rounds.
 */
export function chCountableView(s: ChState, seat: ChSeat, sharedShown: number): ChView | null {
  if (s.phase !== 'bet1' && s.phase !== 'split' && s.phase !== 'choose' && s.phase !== 'bet2') return null;
  if (sharedShown < s.shared.length) return null;
  return chView(s, seat);
}

/** The odds panel's scenes for what is on my screen now (null: nothing to count yet). */
export function chShownScenes(s: ChState, seat: ChSeat, sharedShown: number, oppWeight?: OppWeight): OddsScene[] | null {
  const v = chCountableView(s, seat, sharedShown);
  return v ? viewScenes(v, oppWeight) : null;
}

// ── rooms (2–4 people) ───────────────────────────────────────────────────────────────────────────────────────

/** What I know of `seat`'s second card in a room: a face-up split card they took; any split card when I cut. */
export function cmKnownSecond(g: CmState, me: number | null, seat: number, splitCards: readonly number[] | null): number | null {
  const sp = g.split;
  if (!sp?.up) return null;
  const idx = sp.took.findIndex((s) => s === seat);
  if (idx < 0) return null;
  if (sp.up[idx] !== null) return sp.up[idx];
  if (me !== null && sp.cutter === me && splitCards) return splitCards[idx] ?? null;
  return null;
}

/** Every card number I have seen in a room (each card once): shared, mine, face-up split cards, and — when I cut — the split. */
export function cmSeen(g: CmState, me: number, cards: readonly number[], splitCards: readonly number[] | null): number[] {
  const sp = g.split;
  const seen = [...(g.shared ?? []), ...cards];
  const mineIdx = sp ? sp.took.findIndex((s) => s === me) : -1; // the split card I hold is already in `cards`
  if (sp?.up) sp.up.forEach((v, i) => { if (v !== null && i !== mineIdx) seen.push(v); });
  if (sp && sp.cutter === me && splitCards) splitCards.forEach((v, i) => { if (i !== mineIdx && !(sp.up && sp.up[i] !== null)) seen.push(v); });
  return seen;
}

export type FieldOdds = { win: number; tie: number; lose: number; mine: number[]; exact: boolean };

/** My chances against everyone still in: exact when at most five cards are unknown, else a fixed-seed sample. */
export function fieldOdds(shared: readonly number[], mine: readonly number[], opps: { known: number[]; unknown: number }[], seen: readonly number[]): FieldOdds | null {
  if (shared.length !== 3 || !mine.length || !opps.length) return null;
  const mineMore = 2 - mine.length;
  const unknown = mineMore + opps.reduce((x, o) => x + o.unknown, 0);
  const counts = unseenCounts(seen);
  if (counts.some((c, v) => v > 0 && c < 0)) return null; // a card counted twice: never show numbers from it
  const out: FieldOdds = { win: 0, tie: 0, lose: 0, mine: CH_CATS.map(() => 0), exact: unknown <= 5 };
  let total = 0;
  const score = (seq: number[], w: number) => {
    let k = mineMore;
    const my = chHand([...mine, ...seq.slice(0, mineMore)], shared);
    out.mine[CH_CATS.indexOf(my.cat)] += w;
    let beat = false, tie = false;
    for (const o of opps) {
      const sc = chHand([...o.known, ...seq.slice(k, k + o.unknown)], shared).score;
      k += o.unknown;
      if (sc > my.score) beat = true; else if (sc === my.score) tie = true;
    }
    if (beat) out.lose += w; else if (tie) out.tie += w; else out.win += w;
    total += w;
  };
  if (out.exact) forEachDraw(counts, unknown, score);
  else {
    let s = 1234567;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const pool: number[] = [];
    for (let v = 1; v <= 5; v += 1) for (let c = 0; c < counts[v]; c += 1) pool.push(v);
    for (let t = 0; t < 1500; t += 1) {
      const p = [...pool];
      const seq: number[] = [];
      for (let i = 0; i < unknown; i += 1) seq.push(p.splice(Math.floor(rnd() * p.length), 1)[0]);
      score(seq, 1);
    }
  }
  if (!total) return null;
  return { win: out.win / total, tie: out.tie / total, lose: out.lose / total, mine: out.mine.map((x) => x / total), exact: out.exact };
}

/**
 * My odds in a room, from what I may see: the public game, my own cards (from the server, with my key) and the split
 * cards only when I cut. Null until the shared cards are face up on my screen, when I am out of the hand, or between rounds.
 */
export function cmMyOdds(g: CmState, me: number | null, cards: readonly number[], splitCards: readonly number[] | null, sharedShown: boolean): FieldOdds | null {
  if (me === null || !g.shared || !sharedShown || !cards.length) return null;
  if (g.players[me].folded || g.players[me].out || g.phase === 'roundEnd' || g.phase === 'over' || g.phase === 'deal') return null;
  const split = g.split && g.split.cutter === me ? splitCards : null; // only the cutter ever saw the split
  const opps = cmInHand(g).filter((i) => i !== me).map((i) => {
    const k = cmKnownSecond(g, me, i, split);
    return { known: k !== null ? [k] : [], unknown: k !== null ? 1 : 2 };
  });
  return fieldOdds(g.shared, cards, opps, cmSeen(g, me, cards, split));
}

/** The best hand still possible with these odds (the first category with a chance above zero). */
export const bestPossible = (dist: readonly number[]) => CH_CATS[dist.findIndex((p) => p > 0)] ?? 'pair';
export { catRank };
