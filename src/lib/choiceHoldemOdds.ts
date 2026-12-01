// Exact odds for 초이스 홀덤, from the cards one seat can see.
//
// The deck is tiny (four each of 1–5), so every unseen card can be enumerated: the cards still to be placed (my
// card still to come, the opponent's unknown cards) are drawn in order from the unseen ones, each draw weighted by
// how many copies of that number are left. At most three cards are ever unknown, so this is at most 5³ = 125
// sequences — exact fractions, not simulation. The odds assume every unseen card is equally likely: they ignore what
// the betting or the split choice suggests, which is exactly what a player could count at the table.
import { CH_CATS, CH_COPIES, CH_VALUES, type ChCat, type ChView, catRank, chHand } from './choiceHoldem';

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

/** The best hand still possible with these odds (the first category with a chance above zero). */
export const bestPossible = (dist: readonly number[]) => CH_CATS[dist.findIndex((p) => p > 0)] ?? 'pair';
export { catRank };
