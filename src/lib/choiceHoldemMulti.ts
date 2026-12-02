// 초이스 홀덤 for 2–4 people (friend rooms and 오픈 대전): the public game.
//
// The cards themselves are on the server (20271218700000_choice_holdem_rooms.sql, src/lib/choiceHoldemServer.ts).
// This state holds only what every player may know: chips and bets, the shared cards (face up from the deal), which
// split cards lie face up and their numbers, who took which split card, and the hands their owners showed at a
// showdown. Nobody's private card and no face-down split card is ever in it — in any browser, the host's included.
//
// Rules (2 players = the 1:1 game exactly; the 3–4 player variant is the one simulated in
// reports/choice-holdem/multiplayer-sim.md):
//  - Each player 20 chips; ante 1, +1 every 10 rounds; none after a carried pot. A player who cannot pay is out.
//  - One private card each, three shared face up. Betting from the 선, clockwise: call (a check when nothing is owed),
//    raise, or fold (only with something to call). It ends when everyone still in has acted and put in the same, or
//    cannot act (all in). Bets in a round are capped at the smallest stack still in (no side pots).
//  - The split: the 선 (or, if the 선 folded, the first player still in after it) gets one card per player still in,
//    lays at least one face up and one face down; the others take one each clockwise from the 선's left; the 선 keeps
//    the last. Second bet the same way, then the showdown: the owners show; a hand not shown in time is mucked.
//  - The best shown hand takes the pot; a tie for the top carries the pot (same 선, no ante). Last player in wins;
//    after 99 rounds the most chips win.
import { type ChHand, CH_MAX_ROUNDS, CH_START_CHIPS, anteFor, chHand } from './choiceHoldem';

export const CM_MIN = 2;
export const CM_MAX = 4;

export type CmPlayer = { chips: number; bet: number; folded: boolean; out: boolean };
export type CmPhase = 'deal' | 'bet1' | 'lay' | 'take' | 'bet2' | 'reveal' | 'roundEnd' | 'over';

export type CmSplit = {
  cutter: number;
  /** Who takes, in order: clockwise from the cutter's left, the cutter last. */
  order: number[];
  /** The number of each face-up card (null = face down), once laid. */
  up: (number | null)[] | null;
  /** Who took each card (by index), as the takes come in. */
  took: (number | null)[];
};

export type CmEvent =
  | { t: 'ante'; amount: number; carried: number }
  | { t: 'bet'; seat: number; act: 'check' | 'call' | 'raise' | 'allin' | 'fold'; amount: number; to: number; street: 1 | 2 }
  | { t: 'lay'; seat: number; up: (number | null)[] }
  | { t: 'take'; seat: number; idx: number; up: number | null };

export type CmRound = {
  round: number; first: number; shared: number[]; end: 'fold' | 'show' | 'carry'; winner: number | null; pot: number;
  shown: Record<number, number[]>; hands: Record<number, ChHand>; muck: number[]; events: CmEvent[];
  /** Split card numbers that were face up, and who took each split card. */
  split: { cutter: number; up: (number | null)[]; took: (number | null)[] } | null;
};

export type CmState = {
  n: number;
  round: number;
  first: number;
  carry: number;
  players: CmPlayer[];
  shared: number[] | null; // null until the server has dealt the round
  phase: CmPhase;
  toAct: number | null;
  acted: boolean[];
  raises: number;
  split: CmSplit | null;
  events: CmEvent[];
  log: CmRound[];
  /** Seats in the order they went out (first out first). */
  outOrder: number[];
  winner: number | null;
  lastEnd: { end: 'fold' | 'show' | 'carry'; winner: number | null; pot: number } | null;
};

export type CmAction =
  | { t: 'dealt'; shared: number[] } // host relay: the server dealt this round
  | { t: 'call' } | { t: 'raise'; to: number } | { t: 'fold' }
  | { t: 'laid'; up: (number | null)[] } // host relay: the cutter laid the split (face-up numbers)
  | { t: 'took'; seat: number; idx: number } // host relay: a take the server recorded
  | { t: 'shown'; hands: Record<number, number[]>; muck: number[] } // host relay: the showdown
  | { t: 'next' };

const live = (s: CmState) => s.players.map((p, i) => i).filter((i) => !s.players[i].out);
const clockwise = (s: CmState, from: number) => Array.from({ length: s.n }, (_, k) => (from + k) % s.n);
/** Players still in this hand (not folded, not out), clockwise from the 선. */
export const cmInHand = (s: CmState) => clockwise(s, s.first).filter((i) => !s.players[i].out && !s.players[i].folded);
export const cmPot = (s: CmState) => s.carry + s.players.reduce((x, p) => x + p.bet, 0);
export const cmCap = (s: CmState) => Math.min(...cmInHand(s).map((i) => s.players[i].chips + s.players[i].bet));
export const cmTop = (s: CmState) => Math.max(0, ...cmInHand(s).map((i) => s.players[i].bet));
export const cmToCall = (s: CmState, seat: number) => Math.max(0, Math.min(cmTop(s) - s.players[seat].bet, s.players[seat].chips));

export function newCm(n: number, first: number): CmState {
  const base: CmState = {
    n, round: 0, first: (first - 1 + n) % n, carry: 0,
    players: Array.from({ length: n }, () => ({ chips: CH_START_CHIPS, bet: 0, folded: false, out: false })),
    shared: null, phase: 'deal', toAct: null, acted: Array(n).fill(false), raises: 0, split: null, events: [], log: [],
    outOrder: [], winner: null, lastEnd: null,
  };
  return startRound(base, false);
}

function finishMatch(s: CmState): CmState {
  const left = live(s);
  const winner = left.length === 1 ? left[0] : left.sort((a, b) => s.players[b].chips - s.players[a].chips)[0] ?? null;
  return { ...s, phase: 'over', toAct: null, winner };
}

/** A new round: the 선 moves on (unless the pot carried), antes are paid, and the server is to deal. */
function startRound(prev: CmState, carried: boolean): CmState {
  const round = prev.round + 1;
  if (round > CH_MAX_ROUNDS) return finishMatch(prev);
  const ante = carried ? 0 : anteFor(round);
  const players = prev.players.map((p) => ({ ...p, bet: 0, folded: false }));
  const outOrder = [...prev.outOrder];
  // Who cannot pay is out (clockwise from the next 선, so the order of going out is fixed).
  for (const i of clockwise(prev, (prev.first + 1) % prev.n)) {
    if (!players[i].out && (players[i].chips < ante || (players[i].chips === 0 && !carried))) { players[i].out = true; outOrder.push(i); }
  }
  const state: CmState = { ...prev, round, players, outOrder, split: null, shared: null, events: [], raises: 0, acted: Array(prev.n).fill(false), toAct: null };
  if (live(state).length < 2) return finishMatch(state);
  let first = prev.first;
  if (!carried || players[first].out) first = clockwise(prev, (prev.first + 1) % prev.n).find((i) => !players[i].out)!;
  for (const i of live(state)) { players[i].chips -= ante; players[i].bet = ante; }
  return { ...state, first, phase: 'deal', events: [{ t: 'ante', amount: ante, carried: prev.carry }] };
}

/** The next seat to bet, clockwise from `from` (inclusive), or null when the street is over. */
function nextToAct(s: CmState, from: number): number | null {
  const still = cmInHand(s);
  if (still.length < 2) return null;
  const top = cmTop(s);
  const canAct = still.filter((i) => s.players[i].chips > 0);
  const pending = canAct.filter((i) => !s.acted[i] || s.players[i].bet < top);
  if (!pending.length) return null;
  // The only one who can still bet has matched everyone else (all in): nothing left to decide.
  if (canAct.length === 1 && s.players[canAct[0]].bet >= top) return null;
  return clockwise(s, from).find((i) => pending.includes(i)) ?? null;
}

function beginStreet(s: CmState, phase: 'bet1' | 'bet2'): CmState {
  const next: CmState = { ...s, phase, acted: Array(s.n).fill(false), raises: 0 };
  const who = nextToAct(next, s.first);
  if (who === null) return phase === 'bet1' ? beginSplit(next) : { ...next, phase: 'reveal', toAct: null };
  return { ...next, toAct: who };
}

function beginSplit(s: CmState): CmState {
  const still = cmInHand(s);
  const cutter = still[0];
  const order = [...clockwise(s, (cutter + 1) % s.n).filter((i) => still.includes(i) && i !== cutter), cutter];
  return { ...s, phase: 'lay', toAct: cutter, split: { cutter, order, up: null, took: Array(still.length).fill(null) } };
}

function endRound(s: CmState, end: 'fold' | 'show' | 'carry', winner: number | null, shown: Record<number, number[]> = {}, muck: number[] = []): CmState {
  const pot = cmPot(s);
  const players = s.players.map((p) => ({ ...p, bet: 0 }));
  if (winner !== null) players[winner].chips += pot;
  const hands: Record<number, ChHand> = {};
  for (const [seat, cards] of Object.entries(shown)) if (s.shared) hands[Number(seat)] = chHand(cards, s.shared);
  const row: CmRound = {
    round: s.round, first: s.first, shared: s.shared ?? [], end, winner, pot, shown, hands, muck, events: s.events,
    split: s.split && s.split.up ? { cutter: s.split.cutter, up: s.split.up, took: s.split.took } : null,
  };
  return { ...s, players, carry: end === 'carry' ? pot : 0, phase: 'roundEnd', toAct: null, log: [...s.log, row], lastEnd: { end, winner, pot } };
}

/** The raise targets for `seat` now: [min, max] of its new total bet, or null. */
export function cmRaiseRange(s: CmState, seat: number): [number, number] | null {
  if ((s.phase !== 'bet1' && s.phase !== 'bet2') || s.toAct !== seat || s.raises >= 6) return null;
  const min = cmTop(s) + 1, max = cmCap(s);
  return max >= min ? [min, max] : null;
}

/** Applies a player's move (`seat` = who sends it) or a host relay fact (`seat` ignored); null if not allowed. */
export function cmStep(s: CmState, seat: number | null, a: CmAction): CmState | null {
  switch (a.t) {
    case 'dealt': {
      if (s.phase !== 'deal' || a.shared.length !== 3 || a.shared.some((v) => !Number.isInteger(v) || v < 1 || v > 5)) return null;
      return beginStreet({ ...s, shared: a.shared }, 'bet1');
    }
    case 'call': case 'raise': case 'fold': {
      if ((s.phase !== 'bet1' && s.phase !== 'bet2') || seat === null || s.toAct !== seat) return null;
      const street: 1 | 2 = s.phase === 'bet1' ? 1 : 2;
      const p = s.players[seat];
      const toCall = cmToCall(s, seat);
      const players = s.players.map((q) => ({ ...q }));
      const acted = [...s.acted];
      let ev: CmEvent;
      let raises = s.raises;
      if (a.t === 'fold') {
        if (toCall <= 0) return null;
        players[seat].folded = true;
        ev = { t: 'bet', seat, act: 'fold', amount: 0, to: p.bet, street };
      } else if (a.t === 'call') {
        players[seat].chips -= toCall; players[seat].bet += toCall; acted[seat] = true;
        ev = { t: 'bet', seat, act: toCall === 0 ? 'check' : players[seat].chips === 0 ? 'allin' : 'call', amount: toCall, to: players[seat].bet, street };
      } else {
        const range = cmRaiseRange(s, seat);
        if (!range || !Number.isInteger(a.to) || a.to < range[0] || a.to > range[1]) return null;
        const amount = a.to - p.bet;
        players[seat].chips -= amount; players[seat].bet = a.to; acted[seat] = true; raises += 1;
        for (const i of cmInHand(s)) if (i !== seat) acted[i] = false;
        ev = { t: 'bet', seat, act: a.to === range[1] ? 'allin' : 'raise', amount, to: a.to, street };
      }
      let next: CmState = { ...s, players, acted, raises, events: [...s.events, ev] };
      const still = cmInHand(next);
      if (still.length === 1) return endRound(next, 'fold', still[0]);
      const who = nextToAct(next, (seat + 1) % s.n);
      if (who !== null) return { ...next, toAct: who };
      next = { ...next, toAct: null };
      if (street === 1) return beginSplit(next);
      return { ...next, phase: 'reveal' };
    }
    case 'laid': {
      if (s.phase !== 'lay' || !s.split) return null;
      const k = s.split.order.length;
      if (a.up.length !== k || !a.up.some((v) => v === null) || !a.up.some((v) => v !== null)) return null;
      if (a.up.some((v) => v !== null && (!Number.isInteger(v) || v < 1 || v > 5))) return null;
      const split = { ...s.split, up: a.up };
      return { ...s, split, phase: 'take', toAct: split.order[0], events: [...s.events, { t: 'lay', seat: split.cutter, up: a.up }] };
    }
    case 'took': {
      if (s.phase !== 'take' || !s.split?.up) return null;
      const sp = s.split;
      const pos = sp.took.filter((x) => x !== null).length;
      if (sp.order[pos] !== a.seat || a.idx < 0 || a.idx >= sp.took.length || sp.took[a.idx] !== null) return null;
      const took = [...sp.took]; took[a.idx] = a.seat;
      const events: CmEvent[] = [...s.events, { t: 'take', seat: a.seat, idx: a.idx, up: sp.up![a.idx] }];
      // The cutter keeps the last card.
      if (pos + 1 === sp.order.length - 1) {
        const last = took.findIndex((x) => x === null);
        took[last] = sp.cutter;
        events.push({ t: 'take', seat: sp.cutter, idx: last, up: sp.up![last] });
      }
      const next: CmState = { ...s, split: { ...sp, took }, events };
      if (took.every((x) => x !== null)) return beginStreet(next, 'bet2');
      return { ...next, toAct: sp.order[pos + 1] };
    }
    case 'shown': {
      if (s.phase !== 'reveal' || !s.shared) return null;
      const still = cmInHand(s);
      const shown: Record<number, number[]> = {};
      for (const i of still) {
        const cards = a.hands[i];
        if (cards && cards.length === 2 && cards.every((v) => Number.isInteger(v) && v >= 1 && v <= 5)) shown[i] = cards;
      }
      const muck = still.filter((i) => !shown[i]);
      const scored = Object.keys(shown).map(Number).map((i) => ({ i, sc: chHand(shown[i], s.shared!).score }));
      if (!scored.length) return endRound(s, 'carry', null, shown, muck);
      const top = Math.max(...scored.map((x) => x.sc));
      const best = scored.filter((x) => x.sc === top);
      return best.length === 1 ? endRound(s, 'show', best[0].i, shown, muck) : endRound(s, 'carry', null, shown, muck);
    }
    case 'next': {
      if (s.phase !== 'roundEnd') return null;
      return startRound(s, s.lastEnd?.end === 'carry');
    }
  }
  return null;
}

/** A seat's late move: a check if nothing is owed, else a fold. */
export const cmLateMove = (s: CmState, seat: number): CmAction => (cmToCall(s, seat) > 0 ? { t: 'fold' } : { t: 'call' });

/** Final places, 1 = winner, by when each went out (last out = 2nd). */
export function cmPlaces(s: CmState): number[] {
  const places = Array(s.n).fill(0);
  if (s.winner !== null) places[s.winner] = 1;
  const rest = live(s).filter((i) => i !== s.winner).sort((a, b) => s.players[b].chips - s.players[a].chips);
  let p = 2;
  for (const i of rest) places[i] = p++;
  for (const i of [...s.outOrder].reverse()) places[i] = p++;
  return places;
}
