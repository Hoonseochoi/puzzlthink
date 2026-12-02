// 초이스 홀덤 (working title): a 1:1 hold'em with numbers 1–5 and a cut-and-choose card step.
//
// Rules as on the broadcast (a card game from the final of a Korean survival show, 2026), in our own words:
//  - Four sets of 1–5: twenty cards, no suits. Each player starts with 20 chips.
//  - Ante: 1 chip each at the start of a round, +1 every ten rounds (rounds 1–10: 1, 11–20: 2, …).
//  - One private card each, face down; three shared cards face up.
//  - Bet 1, from the first player (선): call, raise or fold until both have put in the same. A fold hands over the
//    pot and no cards are shown.
//  - The split: the first player is dealt two cards, looks, and lays one face up and one face down. The second
//    player takes one of them; the first player keeps the other. Everyone now holds two private cards.
//  - Bet 2, the same way. Then the showdown: two private + three shared cards make the hand.
//  - Ranking: four of a kind > full house > straight (1–5) > three of a kind > two pair > one pair. With only five
//    numbers, five cards always hold a pair or a straight: there is no high-card hand.
//  - Equal hands: the hand made of higher numbers wins; then the higher private card that is not part of the hand.
//    All equal: the pot stays on the table for the next round, the first player stays and nobody antes.
//  - The first player alternates every round, except after a carried-over pot.
//  - A player who cannot pay the ante loses.
//
// Choices this site makes where the broadcast rules are silent (also listed in the guide):
//  - A betting round gives both players at least one action. The first action of a round, with the bets equal, is a
//    call of 0 (a check); the second player may then call, raise or fold. Fold is not offered with nothing to call.
//  - Nobody bets more than the smaller stack can match (the effective stack); a raise is at least 1 chip.
//  - Once a player has no chips behind, the remaining betting is skipped (the split still happens).
//  - In a full house the triple compares before the pair; two pair compares the high pair, then the low pair.
//  - After 99 rounds the player with more chips wins (it never comes to that: the ante keeps rising).
//
// The engine is pure: `chStep(state, seat, action)` returns the next state or null if the action is illegal.
// Shuffles use a seeded generator kept in the state, so a match replays exactly from its seed.

export type ChSeat = 0 | 1;
export type ChCard = { id: number; v: number };
export type ChCat = 'four' | 'full' | 'straight' | 'triple' | 'twoPair' | 'pair';
/** High to low. */
export const CH_CATS: readonly ChCat[] = ['four', 'full', 'straight', 'triple', 'twoPair', 'pair'];
const CAT_RANK: Record<ChCat, number> = { pair: 1, twoPair: 2, triple: 3, straight: 4, full: 5, four: 6 };

export const CH_VALUES = [1, 2, 3, 4, 5] as const;
export const CH_COPIES = 4;
export const CH_DECK_SIZE = 20;
export const CH_START_CHIPS = 20;
export const CH_ANTE_STEP = 10;
export const CH_MAX_ROUNDS = 99;

export const anteFor = (round: number) => 1 + Math.floor((round - 1) / CH_ANTE_STEP);
/** The first round with a higher ante than `round`'s. */
export const nextAnteRound = (round: number) => (Math.floor((round - 1) / CH_ANTE_STEP) + 1) * CH_ANTE_STEP + 1;

// ── hands ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ChHand = {
  cat: ChCat;
  /** The hand's own numbers, high to low in importance (four: [q]; full: [triple, pair]; two pair: [hi, lo]). */
  nums: number[];
  /** Private cards not part of the hand, high to low: the tie-break after `nums`. */
  kick: number[];
  /** One number that orders hands: higher wins, equal = a carried-over pot. */
  score: number;
};

/** The hand of two private cards and three shared ones (all five cards always count). */
export function chHand(priv: readonly number[], shared: readonly number[]): ChHand {
  const all = [...priv, ...shared];
  const count = [0, 0, 0, 0, 0, 0];
  for (const v of all) count[v] += 1;
  const byCount = (n: number) => CH_VALUES.filter((v) => count[v] === n).sort((a, b) => b - a);
  const quads = byCount(4), trips = byCount(3), pairs = byCount(2);
  let cat: ChCat; let nums: number[];
  if (quads.length) { cat = 'four'; nums = quads; }
  else if (trips.length && pairs.length) { cat = 'full'; nums = [trips[0], pairs[0]]; }
  else if (CH_VALUES.every((v) => count[v] === 1)) { cat = 'straight'; nums = [5]; }
  else if (trips.length) { cat = 'triple'; nums = trips; }
  else if (pairs.length >= 2) { cat = 'twoPair'; nums = pairs.slice(0, 2); }
  else { cat = 'pair'; nums = pairs; }
  // Every copy of a hand's number belongs to the hand; any other private card is a kicker.
  const used = cat === 'straight' || cat === 'full' ? CH_VALUES : nums;
  const kick = priv.filter((v) => !used.includes(v as 1)).sort((a, b) => b - a);
  const score = CAT_RANK[cat] * 100000 + (nums[0] ?? 0) * 10000 + (nums[1] ?? 0) * 1000 + (kick[0] ?? 0) * 100 + (kick[1] ?? 0) * 10;
  return { cat, nums, kick, score };
}

/** 1 if a beats b, -1 if b wins, 0 for a carried-over pot. */
export const chCompare = (a: ChHand, b: ChHand) => Math.sign(a.score - b.score);
export const catRank = (cat: ChCat) => CAT_RANK[cat];

// ── seeded shuffles ──────────────────────────────────────────────────────────────────────────────────────────

/** mulberry32 step: returns [value in [0,1), next seed]. */
export function rngStep(seed: number): [number, number] {
  const a = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

export function freshDeck(): ChCard[] {
  const deck: ChCard[] = [];
  for (const v of CH_VALUES) for (let k = 0; k < CH_COPIES; k += 1) deck.push({ id: deck.length, v });
  return deck;
}

function shuffle(cards: ChCard[], seed: number): [ChCard[], number] {
  const out = [...cards];
  let s = seed;
  for (let i = out.length - 1; i > 0; i -= 1) {
    const [r, next] = rngStep(s); s = next;
    const j = Math.floor(r * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return [out, s];
}

// ── state ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ChPhase = 'bet1' | 'split' | 'choose' | 'bet2' | 'showdown' | 'folded' | 'over';
export type ChAction =
  | { t: 'call' }
  | { t: 'raise'; to: number } // my total bet this round after the raise
  | { t: 'fold' }
  | { t: 'split'; up: 0 | 1 } // the first player: which of the two dealt cards goes face up
  | { t: 'take'; which: 'up' | 'down' } // the second player
  | { t: 'next' }; // after a showdown or a fold: deal the next round

/** One thing that happened this round, for the table's log, table talk and the 패보기. */
export type ChEvent =
  | { t: 'ante'; amount: number; carried: number }
  | { t: 'bet'; seat: ChSeat; act: 'call' | 'check' | 'raise' | 'allin' | 'fold'; amount: number; to: number; street: 1 | 2 }
  | { t: 'split'; seat: ChSeat; up: number }
  | { t: 'take'; seat: ChSeat; which: 'up' | 'down'; v: number | null };

export type ChRoundLog = {
  round: number;
  first: ChSeat;
  ante: number; // what each paid (0 after a carry)
  carriedIn: number;
  shared: number[];
  priv: [number[], number[]]; // as held at the end (2 cards each after the split)
  split: { up: number; down: number } | null;
  /** Who took which split card ('up' / 'down'), null if the round ended before the split. */
  took: 'up' | 'down' | null;
  events: ChEvent[];
  end: 'fold' | 'show' | 'carry';
  winner: ChSeat | null;
  pot: number;
  hands: [ChHand, ChHand] | null; // at a showdown
  folder: ChSeat | null;
};

export type ChState = {
  seed: number; // the match's seed (for replays)
  rng: number; // the generator's current state
  round: number;
  chips: [number, number]; // behind
  bet: [number, number]; // put in this round (ante included)
  carry: number; // pot carried over from a tied round
  first: ChSeat;
  deck: ChCard[];
  shared: ChCard[];
  priv: [ChCard[], ChCard[]];
  /** The two cards dealt to the first player at the split, and which one lies face up. */
  split: { cards: [ChCard, ChCard]; up: 0 | 1 | null; took: 'up' | 'down' | null } | null;
  phase: ChPhase;
  toAct: ChSeat | null;
  acted: [boolean, boolean];
  raises: number; // this betting round
  events: ChEvent[];
  log: ChRoundLog[]; // finished rounds, oldest first
  winner: ChSeat | null;
  /** Why the match ended: the loser could not pay the ante, or the round limit. */
  endReason: 'ante' | 'limit' | null;
  /** Chips each started the round with (ante not yet paid), for the round's result line. */
  roundStart: [number, number];
  lastEnd: { end: 'fold' | 'show' | 'carry'; winner: ChSeat | null; pot: number } | null;
};

const other = (s: ChSeat): ChSeat => (s === 0 ? 1 : 0);
export const chOther = other;
export const chPot = (s: ChState) => s.carry + s.bet[0] + s.bet[1];
/** The most either player may have in this round: what the smaller stack can match. */
export const chCap = (s: ChState) => Math.min(s.chips[0] + s.bet[0], s.chips[1] + s.bet[1]);
export const chToCall = (s: ChState, seat: ChSeat) => Math.max(0, s.bet[other(seat)] - s.bet[seat]);
export const chStreet = (s: ChState): 1 | 2 => (s.phase === 'bet2' ? 2 : 1);
const allInNow = (s: ChState) => s.chips[0] === 0 || s.chips[1] === 0 || chCap(s) <= Math.max(s.bet[0], s.bet[1]);

/** A new match. `first` = the player who starts as 선 (the higher seed: on this site, the player picks or it is drawn). */
export function newChoiceHoldem(seed: number, first: ChSeat = 0): ChState {
  const base: ChState = {
    seed, rng: seed | 0, round: 0, chips: [CH_START_CHIPS, CH_START_CHIPS], bet: [0, 0], carry: 0, first: other(first),
    deck: [], shared: [], priv: [[], []], split: null, phase: 'folded', toAct: null, acted: [false, false], raises: 0,
    events: [], log: [], winner: null, endReason: null, roundStart: [CH_START_CHIPS, CH_START_CHIPS], lastEnd: null,
  };
  return startRound(base, false);
}

/** Deals the next round: rotates the first player (unless the pot carried), pays the ante, deals the cards. */
function startRound(prev: ChState, carried: boolean): ChState {
  const round = prev.round + 1;
  const first = carried ? prev.first : other(prev.first);
  const ante = carried ? 0 : anteFor(round);
  const chips: [number, number] = [...prev.chips];
  if (round > CH_MAX_ROUNDS) {
    const winner: ChSeat | null = chips[0] === chips[1] ? null : chips[0] > chips[1] ? 0 : 1;
    return { ...prev, phase: 'over', toAct: null, winner: winner ?? prev.first, endReason: 'limit' };
  }
  // Who cannot pay the ante loses (the 선 checks first; both short cannot happen with 40 chips on the table).
  for (const s of [first, other(first)] as ChSeat[]) {
    if (chips[s] < ante || (chips[s] === 0 && prev.carry === 0)) {
      return { ...prev, round, phase: 'over', toAct: null, winner: other(s), endReason: 'ante', first };
    }
  }
  const roundStart: [number, number] = [chips[0], chips[1]];
  chips[0] -= ante; chips[1] -= ante;
  const [deck, rng] = shuffle(freshDeck(), prev.rng);
  const draw = () => deck.pop()!;
  const second = other(first);
  const priv: [ChCard[], ChCard[]] = [[], []];
  priv[second].push(draw()); priv[first].push(draw());
  const shared = [draw(), draw(), draw()];
  const state: ChState = {
    ...prev, rng, round, first, chips, bet: [ante, ante], deck, shared, priv, split: null, phase: 'bet1', toAct: first,
    acted: [false, false], raises: 0, events: [{ t: 'ante', amount: ante, carried: prev.carry }], roundStart,
  };
  return allInNow(state) ? toSplit(state) : state;
}

function toSplit(s: ChState): ChState {
  const deck = [...s.deck];
  const cards: [ChCard, ChCard] = [deck.pop()!, deck.pop()!];
  return { ...s, deck, split: { cards, up: null, took: null }, phase: 'split', toAct: s.first, acted: [false, false], raises: 0 };
}

function toBet2(s: ChState): ChState {
  const next: ChState = { ...s, phase: 'bet2', toAct: s.first, acted: [false, false], raises: 0 };
  return allInNow(next) ? showdown(next) : next;
}

function finishRound(s: ChState, end: 'fold' | 'show' | 'carry', winner: ChSeat | null, folder: ChSeat | null, hands: [ChHand, ChHand] | null): ChState {
  const pot = chPot(s);
  const chips: [number, number] = [...s.chips];
  if (winner !== null) chips[winner] += pot;
  const sp = s.split;
  const log: ChRoundLog = {
    round: s.round, first: s.first, ante: (s.events.find((e) => e.t === 'ante') as { amount: number } | undefined)?.amount ?? 0,
    carriedIn: (s.events.find((e) => e.t === 'ante') as { carried: number } | undefined)?.carried ?? 0,
    shared: s.shared.map((c) => c.v), priv: [s.priv[0].map((c) => c.v), s.priv[1].map((c) => c.v)],
    split: sp && sp.up !== null ? { up: sp.cards[sp.up].v, down: sp.cards[1 - sp.up].v } : null,
    took: sp?.took ?? null, events: s.events, end, winner, pot, hands, folder,
  };
  return {
    ...s, chips, bet: [0, 0], carry: end === 'carry' ? pot : 0, phase: end === 'fold' ? 'folded' : 'showdown', toAct: null,
    log: [...s.log, log], lastEnd: { end, winner, pot },
  };
}

function showdown(s: ChState): ChState {
  const shared = s.shared.map((c) => c.v);
  const hands: [ChHand, ChHand] = [chHand(s.priv[0].map((c) => c.v), shared), chHand(s.priv[1].map((c) => c.v), shared)];
  const cmp = chCompare(hands[0], hands[1]);
  return finishRound(s, cmp === 0 ? 'carry' : 'show', cmp === 0 ? null : cmp > 0 ? 0 : 1, null, hands);
}

/** Who must act now (null between rounds or after the match). */
export const chTurn = (s: ChState): ChSeat | null => s.toAct;

/** The raise targets allowed now for `seat`: [min, max] of the new total bet, or null if no raise is possible. */
export function chRaiseRange(s: ChState, seat: ChSeat): [number, number] | null {
  if ((s.phase !== 'bet1' && s.phase !== 'bet2') || s.toAct !== seat) return null;
  const min = s.bet[other(seat)] + 1;
  const max = chCap(s);
  return max >= min ? [min, max] : null;
}

/** Whether `action` by `seat` is allowed right now. */
export function chLegal(s: ChState, seat: ChSeat, a: ChAction): boolean {
  if (s.phase === 'over') return false;
  if (a.t === 'next') return s.phase === 'showdown' || s.phase === 'folded';
  if (s.toAct !== seat) return false;
  if (s.phase === 'bet1' || s.phase === 'bet2') {
    if (a.t === 'call') return true;
    if (a.t === 'fold') return chToCall(s, seat) > 0;
    if (a.t === 'raise') { const r = chRaiseRange(s, seat); return !!r && Number.isInteger(a.to) && a.to >= r[0] && a.to <= r[1]; }
    return false;
  }
  if (s.phase === 'split') return a.t === 'split' && (a.up === 0 || a.up === 1);
  if (s.phase === 'choose') return a.t === 'take' && (a.which === 'up' || a.which === 'down');
  return false;
}

/** Applies one action; null if it is not allowed. */
export function chStep(s: ChState, seat: ChSeat, a: ChAction): ChState | null {
  if (!chLegal(s, seat, a)) return null;
  if (a.t === 'next') return startRound(s, s.lastEnd?.end === 'carry');
  const street = chStreet(s);
  if (a.t === 'fold') {
    const ev: ChEvent = { t: 'bet', seat, act: 'fold', amount: 0, to: s.bet[seat], street };
    return finishRound({ ...s, events: [...s.events, ev] }, 'fold', other(seat), seat, null);
  }
  if (a.t === 'call' || a.t === 'raise') {
    const bet: [number, number] = [...s.bet];
    const chips: [number, number] = [...s.chips];
    const to = a.t === 'call' ? s.bet[other(seat)] : a.to;
    const amount = to - bet[seat];
    bet[seat] = to; chips[seat] -= amount;
    const acted: [boolean, boolean] = [...s.acted]; acted[seat] = true;
    const act = a.t === 'call' ? (amount === 0 ? 'check' : 'call') : chips[seat] === 0 || to === chCap(s) ? 'allin' : 'raise';
    const ev: ChEvent = { t: 'bet', seat, act, amount, to, street };
    let next: ChState = { ...s, bet, chips, acted, events: [...s.events, ev], raises: s.raises + (a.t === 'raise' ? 1 : 0) };
    if (bet[0] === bet[1] && acted[0] && acted[1]) {
      next = { ...next, toAct: null };
      return s.phase === 'bet1' ? toSplit(next) : showdown(next);
    }
    // Someone is all in and the other has matched: nothing more to bet.
    return { ...next, toAct: other(seat) };
  }
  if (a.t === 'split' && s.split) {
    const up = s.split.cards[a.up].v;
    return { ...s, split: { ...s.split, up: a.up }, phase: 'choose', toAct: other(s.first), events: [...s.events, { t: 'split', seat, up }] };
  }
  if (a.t === 'take' && s.split && s.split.up !== null) {
    const upCard = s.split.cards[s.split.up];
    const downCard = s.split.cards[1 - s.split.up];
    const mine = a.which === 'up' ? upCard : downCard;
    const theirs = a.which === 'up' ? downCard : upCard;
    const priv: [ChCard[], ChCard[]] = [[...s.priv[0]], [...s.priv[1]]];
    priv[seat].push(mine); priv[other(seat)].push(theirs);
    const ev: ChEvent = { t: 'take', seat, which: a.which, v: a.which === 'up' ? upCard.v : null };
    return toBet2({ ...s, priv, split: { ...s.split, took: a.which }, events: [...s.events, ev] });
  }
  return null;
}

/** The match is over. */
export const chOver = (s: ChState) => s.phase === 'over';

// ── what a seat may know ─────────────────────────────────────────────────────────────────────────────────────

/**
 * Everything `seat` can see now, and nothing more: the shared cards, its own cards, the face-up split card, and the
 * card the opponent took when this seat dealt the split (the 선 saw both). AIs decide from this alone.
 */
export type ChView = {
  seat: ChSeat;
  phase: ChPhase;
  round: number;
  first: boolean; // this seat is the 선 this round
  shared: number[];
  mine: number[]; // own private cards (1 before the split, 2 after)
  /** At the split, the 선 sees both dealt cards (index 0/1), until they are taken. */
  splitCards: [number, number] | null;
  /** Index of the face-up card in splitCards (the 선's view), once laid. */
  upIndex: 0 | 1 | null;
  /** The face-up split card's number, once laid (both see it). */
  up: number | null;
  /** The take, once made: which card the second player took. */
  took: 'up' | 'down' | null;
  /** The opponent's private cards this seat knows (the split card it took or was left with, when known). */
  oppKnown: number[];
  /** How many of the opponent's private cards (held now) this seat does not know. */
  oppUnknown: number;
  /** Numbers of every card this seat has seen (each card once): the rest of the 20 are unseen to it. */
  seen: number[];
  chips: [number, number]; // [mine, opponent's], behind
  bet: [number, number]; // [mine, opponent's], this round
  carry: number;
  pot: number;
  toCall: number;
  raise: [number, number] | null;
  raises: number;
  ante: number;
  events: ChEvent[];
  log: ChRoundLog[];
};

/** Every card `seat` has seen this round, by id → number: shared, its own, the face-up split card, both split cards as the 선. */
function seenBy(s: ChState, seat: ChSeat): Map<number, number> {
  const sp = s.split;
  const seen = new Map<number, number>();
  for (const c of [...s.shared, ...s.priv[seat]]) seen.set(c.id, c.v);
  if (sp && s.first === seat) for (const c of sp.cards) seen.set(c.id, c.v);
  if (sp && sp.up !== null) seen.set(sp.cards[sp.up].id, sp.cards[sp.up].v);
  return seen;
}

/** Who sees a private card: 'me' only, 'both' players, or 'them' only (an opponent's card I do not know). */
export type ChSight = 'me' | 'both' | 'them';

/**
 * Who can see each private card, for the table's markers: my cards are 'me' or 'both' (the 선 saw the split card I
 * took; a face-up one everyone saw), the opponent's are 'both' (I know it) or 'them'.
 */
export function chSight(s: ChState, seat: ChSeat): { mine: ChSight[]; opp: ChSight[] } {
  const opp = other(seat);
  const mineSeen = seenBy(s, seat), theirSeen = seenBy(s, opp);
  return {
    mine: s.priv[seat].map((c) => (theirSeen.has(c.id) ? 'both' : 'me')),
    opp: s.priv[opp].map((c) => (mineSeen.has(c.id) ? 'both' : 'them')),
  };
}

export function chView(s: ChState, seat: ChSeat): ChView {
  const opp = other(seat);
  const amFirst = s.first === seat;
  const sp = s.split;
  const seen = seenBy(s, seat); // id → value
  const oppCards = s.priv[opp];
  const oppKnown = oppCards.filter((c) => seen.has(c.id)).map((c) => c.v);
  return {
    seat, phase: s.phase, round: s.round, first: amFirst, shared: s.shared.map((c) => c.v), mine: s.priv[seat].map((c) => c.v),
    splitCards: sp && amFirst && !sp.took ? [sp.cards[0].v, sp.cards[1].v] : null,
    upIndex: sp && amFirst ? sp.up : null,
    up: sp && sp.up !== null ? sp.cards[sp.up].v : null,
    took: sp?.took ?? null,
    oppKnown, oppUnknown: oppCards.length - oppKnown.length, seen: [...seen.values()],
    chips: [s.chips[seat], s.chips[opp]], bet: [s.bet[seat], s.bet[opp]], carry: s.carry, pot: chPot(s), toCall: chToCall(s, seat),
    raise: chRaiseRange(s, seat), raises: s.raises, ante: anteFor(s.round), events: s.events, log: publicLog(s.log, seat),
  };
}

/**
 * Past rounds as `seat` saw them. A fold shows no cards: the opponent's private cards are blanked, and so is the
 * face-down split card unless this seat dealt it or took it. Showdowns (and carried pots) show everything.
 */
export function publicLog(log: readonly ChRoundLog[], seat: ChSeat): ChRoundLog[] {
  return log.map((r) => {
    if (r.end !== 'fold') return r;
    const opp = other(seat);
    const priv: [number[], number[]] = [[], []];
    priv[seat] = r.priv[seat];
    const knewDown = r.first === seat || (r.took === 'down');
    const split = r.split ? { up: r.split.up, down: knewDown ? r.split.down : 0 } : null;
    return { ...r, priv: opp === 0 ? [[], priv[1]] : [priv[0], []], split };
  });
}
