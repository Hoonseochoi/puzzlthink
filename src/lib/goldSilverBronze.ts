// 금은동 (Gold, Silver, Bronze): the rules engine. Ported from the owner's prototype (games/geumeundong in the dev repo,
// docs/PLAN.md) and kept a pure, immutable state machine: `apply` returns a new state, illegal moves throw RuleError.
// The AI, the room host, the same-device table and the checks in scripts/gold-silver-bronze all run on it.
//
// Rules, [show] = as in 『더 타임 호텔』's 금·은·동 게임 (its 3-player final), [site] = set here:
//   [show] each player has 3 gold (3 g), 10 silver (2 g) and 20 bronze (1 g) stones — 49 g — and 40 chips.
//   [show] the first player (선) puts stones on the scale; only the weight is shown. [site] 3–12 g (the show: up to 12).
//   [show] everyone else, in seat order, puts stones within ±2 g of that weight (never less than 1 g).
//   [show] everyone pays the 3-chip ante, then bets from the first player. [site] 힛 / 스테이 / 다이: a raise of +3, +6
//          or everything, a check or call, or a fold; at most 2 raises a round; no raise beyond what every other
//          player still in can call (no side pots).
//   [show] showdown: more gold wins, then more silver, then more bronze; the weight does not matter.
//   [show] a fold keeps your stones hidden; stones put on the scale are used up either way.
//   [site] a tie at the top carries the pot to the next round's winner. When it leaves nobody able to pay the next
//   ante, the tied players share it at once and the game goes on.
//   [show] a player who cannot pay the ante is out; the rest play on.
//   [show] the game ends when someone cannot make the weight: [site] the first player has under 3 g at the start of a
//          round, or a follower cannot make any weight in the ±2 g range (that round does not count; the first
//          player takes the stones back). Leftover stones are not turned into chips (the 3-player final).
//   [site] the first player moves one seat on every round (knocked-out seats are skipped).
//
// Blind mode (rooms, `newGame(..., blind = true)`): the stones live on the server (gold_silver_bronze_rooms.sql) and this
// state never holds anyone's pouch or hand. A placement is just its public weight ('placeW', with the follower the server
// found stuck, for kill weight); when betting ends with two or more still in, the round waits in 'reveal' until the
// owners' reveals come back from the server ('reveal'); a seat that does not reveal is mucked (counts as folded).

export type GsbColor = 'gold' | 'silver' | 'bronze';
export const GSB_COLORS: readonly GsbColor[] = ['gold', 'silver', 'bronze'];
export type Stones = { gold: number; silver: number; bronze: number };
export const GSB_WEIGHT: Record<GsbColor, number> = { gold: 3, silver: 2, bronze: 1 };
export const ZERO: Stones = Object.freeze({ gold: 0, silver: 0, bronze: 0 }) as Stones;

export const stones = (gold = 0, silver = 0, bronze = 0): Stones => ({ gold, silver, bronze });
export const weightOf = (s: Stones) => s.gold * 3 + s.silver * 2 + s.bronze;
export const countOf = (s: Stones) => s.gold + s.silver + s.bronze;
export const addStones = (a: Stones, b: Stones): Stones => ({ gold: a.gold + b.gold, silver: a.silver + b.silver, bronze: a.bronze + b.bronze });
export const subStones = (a: Stones, b: Stones): Stones => ({ gold: a.gold - b.gold, silver: a.silver - b.silver, bronze: a.bronze - b.bronze });
export const sameStones = (a: Stones, b: Stones) => a.gold === b.gold && a.silver === b.silver && a.bronze === b.bronze;
export const fits = (hand: Stones, inv: Stones) =>
  hand.gold >= 0 && hand.silver >= 0 && hand.bronze >= 0 && hand.gold <= inv.gold && hand.silver <= inv.silver && hand.bronze <= inv.bronze;

/** The ranking: gold count, then silver, then bronze. Positive when `a` wins. The weight does not matter. */
export function compareHands(a: Stones, b: Stones): number {
  if (a.gold !== b.gold) return a.gold - b.gold;
  if (a.silver !== b.silver) return a.silver - b.silver;
  return a.bronze - b.bronze;
}
export const handKey = (s: Stones) => s.gold * 10000 + s.silver * 100 + s.bronze;
export const stonesKey = (s: Stones) => `${s.gold},${s.silver},${s.bronze}`;

/** Every hand out of `inv` that weighs exactly `w` (most gold first). */
export function combosOfWeight(w: number, inv: Stones): Stones[] {
  const out: Stones[] = [];
  if (w <= 0) return out;
  for (let g = Math.min(inv.gold, Math.floor(w / 3)); g >= 0; g--) {
    const r1 = w - 3 * g;
    for (let s = Math.min(inv.silver, Math.floor(r1 / 2)); s >= 0; s--) {
      const b = r1 - 2 * s;
      if (b <= inv.bronze) out.push({ gold: g, silver: s, bronze: b });
    }
  }
  return out;
}
export function combosInRange(lo: number, hi: number, inv: Stones): Stones[] {
  const out: Stones[] = [];
  for (let w = Math.max(1, lo); w <= hi; w++) out.push(...combosOfWeight(w, inv));
  return out;
}
export const canForm = (w: number, inv: Stones) => combosOfWeight(w, inv).length > 0;
export function canFormInRange(lo: number, hi: number, inv: Stones) {
  for (let w = Math.max(1, lo); w <= hi; w++) if (canForm(w, inv)) return true;
  return false;
}
/** The weights in [lo, hi] that `inv` can make. */
export const formableWeights = (lo: number, hi: number, inv: Stones) => {
  const out: number[] = [];
  for (let w = Math.max(1, lo); w <= hi; w++) if (canForm(w, inv)) out.push(w);
  return out;
};

export type Rules = {
  startStones: Stones;
  startChips: number;
  ante: number;
  /** The first player's minimum weight (the show had none, i.e. 1). */
  leaderMin: number;
  leaderMax: number;
  tolerance: number;
  maxRaises: number;
  /** At the end, 1 g of leftover stones = 1 chip (the show's 1:1 checkout game; off like its final). */
  convertLeftover: boolean;
};
export const GSB_RULES: Rules = { startStones: stones(3, 10, 20), startChips: 40, ante: 3, leaderMin: 3, leaderMax: 12, tolerance: 2, maxRaises: 2, convertLeftover: false };
export const GSB_START_WEIGHT = weightOf(GSB_RULES.startStones);
/** 힛 sizes on the buttons; 'all' = as much as can be called. */
export const GSB_HIT_SIZES: readonly (number | 'all')[] = [3, 6, 'all'];
export const GSB_MIN_PLAYERS = 2;
export const GSB_MAX_PLAYERS = 4;

export type Phase = 'place' | 'betting' | 'reveal' | 'roundEnd' | 'gameOver';
export type PlayerState = {
  name: string;
  chips: number;
  /** Stones left in the pouch (hidden from the others in a room). */
  stones: Stones;
  /** Stones on the scale this round (hidden from the others until a showdown). */
  placed: Stones | null;
  /** The weight on the scale this round: public. */
  placedWeight: number | null;
  /** Knocked out (could not pay the ante). */
  out: boolean;
  /** Folded this round. */
  folded: boolean;
};
export type BetState = {
  toAct: number;
  /** Chips each seat put in this round's betting (the ante not counted). */
  put: number[];
  raises: number;
  /** Seats that still have to act. */
  pending: number[];
  lastAggressor: number | null;
  /** Chips carried into this round's pot from earlier ties. */
  carried: number;
};
export type BetActionType = 'check' | 'bet' | 'call' | 'raise' | 'fold';
export type BetLog = { player: number; type: BetActionType; amount: number };
export type RoundOutcome = 'showdown' | 'fold' | 'void';
export type RoundRecord = {
  round: number;
  leader: number;
  /** 0 for seats not in the round. */
  weights: number[];
  seats: number[];
  /** Hands shown at the showdown (null: folded, not in, or no showdown). */
  hands: (Stones | null)[];
  outcome: RoundOutcome;
  /** null: a tie (carried over) or a void round. */
  winner: number | null;
  folders: number[];
  pot: number;
  /** Chips that came from the previous rounds' ties. */
  carried: number;
  bets: BetLog[];
  /** A tie that left nobody able to pay the next ante: who shared the pot, and the chips each got back. */
  shared?: { seats: number[]; each: number };
};
export type EndReason = 'leaderWeight' | 'followerWeight' | 'lastStanding' | 'forfeit';
export type GameState = {
  rules: Rules;
  players: PlayerState[];
  round: number;
  leader: number;
  phase: Phase;
  /** Seats putting stones this round, first player first. */
  order: number[];
  placeIdx: number;
  pot: number;
  carry: number;
  bet: BetState | null;
  betLog: BetLog[];
  history: RoundRecord[];
  /** Several when tied at the top. */
  winners: number[] | null;
  endReason: EndReason | null;
  finalScore: number[] | null;
  /** Weight each seat has put on the scale in finished rounds (public). */
  usedWeight: number[];
  /** Every hand, folds included, in history order (private: each seat sees its own column). */
  handLog: (Stones | null)[][];
  /** The seat that could not make the weight when the game ended on weight. */
  stuck: number | null;
  /** Blind mode: the stones are on the server; only weights and revealed hands are here. */
  blind?: boolean;
};

export type GsbAction =
  | { type: 'place'; player: number; hand: Stones }
  | { type: 'check'; player: number }
  | { type: 'bet'; player: number; amount: number }
  | { type: 'raise'; player: number; amount: number }
  | { type: 'call'; player: number }
  | { type: 'fold'; player: number }
  | { type: 'next' }
  | { type: 'forfeit'; player: number }
  /** Blind mode: a placement's public weight; `stuck` = the follower who cannot make the range (the server checked). */
  | { type: 'placeW'; player: number; weight: number; stuck: number | null }
  /** Blind mode: the hands their owners revealed at a showdown, and the seats that did not reveal in time. */
  | { type: 'reveal'; hands: Record<number, Stones>; muck: number[] };

export class RuleError extends Error {}

export function newGame(names: string[], rules: Rules = GSB_RULES, firstLeader = 0, blind = false): GameState {
  if (names.length < GSB_MIN_PLAYERS || names.length > GSB_MAX_PLAYERS) throw new RuleError('2~4명이 필요합니다');
  const s: GameState = {
    rules,
    players: names.map((name) => ({ name, chips: rules.startChips, stones: { ...rules.startStones }, placed: null, placedWeight: null, out: false, folded: false })),
    round: 1, leader: firstLeader, phase: 'place', order: [], placeIdx: 0, pot: 0, carry: 0, bet: null, betLog: [], history: [],
    winners: null, endReason: null, finalScore: null, usedWeight: names.map(() => 0), handLog: [], stuck: null,
    ...(blind ? { blind: true } : {}),
  };
  if (blind) s.players.forEach((p) => { p.stones = { ...ZERO }; });
  startRound(s);
  return s;
}

const clone = (s: GameState): GameState => structuredClone(s);
const seatCount = (s: GameState) => s.players.length;
export const alive = (s: GameState) => s.players.map((_, i) => i).filter((i) => !s.players[i].out);

/** Seats in table order starting after (or at) `from`. */
function seatsFrom(s: GameState, from: number, includeFrom: boolean) {
  const out: number[] = [];
  for (let k = includeFrom ? 0 : 1; k < seatCount(s); k++) out.push((from + k) % seatCount(s));
  return out;
}

/** Weight left in a seat's pouch, from public information only (works on a room's redacted state too). */
export const publicRemaining = (s: GameState, p: number) =>
  weightOf(s.rules.startStones) - s.usedWeight[p] - (s.phase === 'place' || s.phase === 'betting' || s.phase === 'reveal' ? s.players[p].placedWeight ?? 0 : 0);
export const leaderWeight = (s: GameState) => s.players[s.leader].placedWeight;
/** The weights a follower may put, given the first player's weight. */
export const followerRange = (s: GameState, lw: number): [number, number] => [Math.max(1, lw - s.rules.tolerance), lw + s.rules.tolerance];
/** Seat whose move it is, if any. */
export function actor(s: GameState): number | null {
  if (s.phase === 'place') return s.order[s.placeIdx] ?? null;
  if (s.phase === 'betting' && s.bet) return s.bet.toAct;
  return null;
}
/** Seats still in this round's hand (not folded). */
export const inHand = (s: GameState) => s.order.filter((p) => !s.players[p].folded);

/** The legal weight range for whoever places next, or null when nobody is placing. */
export function placeRange(s: GameState): [number, number] | null {
  if (s.phase !== 'place') return null;
  const who = actor(s);
  if (who === null) return null;
  if (who === s.leader) return [s.rules.leaderMin, s.rules.leaderMax];
  const lw = leaderWeight(s);
  return lw === null ? null : followerRange(s, lw);
}

export type LegalBet = {
  canCheck: boolean; canBet: boolean; canCall: boolean; canRaise: boolean; canFold: boolean;
  toCall: number; minAmount: number; maxAmount: number;
};

export function legalBet(s: GameState, p: number): LegalBet | null {
  if (s.phase !== 'betting' || !s.bet || s.bet.toAct !== p) return null;
  const b = s.bet;
  const live = inHand(s);
  const cur = Math.max(...live.map((i) => b.put[i]));
  const toCall = cur - b.put[p];
  // No more than every other player still in can call (no side pots).
  let cap = s.players[p].chips - toCall;
  for (const j of live) if (j !== p) cap = Math.min(cap, s.players[j].chips + b.put[j] - cur);
  const maxAmount = Math.max(0, cap);
  const canAggress = b.raises < s.rules.maxRaises && maxAmount >= 1;
  return { canCheck: toCall === 0, canBet: toCall === 0 && canAggress, canCall: toCall > 0, canRaise: toCall > 0 && canAggress, canFold: toCall > 0, toCall, minAmount: 1, maxAmount };
}

export function apply(prev: GameState, a: GsbAction): GameState {
  const s = clone(prev);
  if (s.phase === 'gameOver') throw new RuleError('게임이 이미 끝났습니다');
  if (a.type === 'forfeit') { forfeit(s, a.player); return s; }
  switch (s.phase) {
    case 'place': {
      if (s.blind) return placeBlind(s, a);
      if (a.type !== 'place' || a.player !== actor(s)) throw new RuleError('바둑알을 올릴 차례가 아닙니다');
      const p = s.players[a.player];
      const w = weightOf(a.hand);
      if (countOf(a.hand) < 1) throw new RuleError('바둑알을 1개 이상 올려야 합니다');
      if (!fits(a.hand, p.stones)) throw new RuleError('가진 바둑알보다 많이 올릴 수 없습니다');
      const isLeader = a.player === s.leader;
      const [lo, hi] = placeRange(s) ?? [1, 0];
      if (w < lo || w > hi) throw new RuleError(`${lo}~${hi}g 사이로 올려야 합니다`);
      p.placed = { ...a.hand };
      p.placedWeight = w;
      p.stones = subStones(p.stones, a.hand);
      if (isLeader) {
        // A follower who cannot make any weight in the range ends the game (the round does not count).
        const [flo, fhi] = followerRange(s, w);
        const stuck = s.order.slice(1).find((f) => !canFormInRange(flo, fhi, s.players[f].stones));
        if (stuck !== undefined) {
          p.stones = addStones(p.stones, p.placed);
          p.placed = null;
          p.placedWeight = null;
          const weights = s.players.map(() => 0);
          weights[s.leader] = w;
          s.history.push({ round: s.round, leader: s.leader, weights, seats: s.order.slice(), hands: s.players.map(() => null), outcome: 'void', winner: null, folders: [], pot: 0, carried: s.carry, bets: [] });
          s.handLog.push(s.players.map(() => null));
          s.stuck = stuck;
          endGame(s, 'followerWeight');
          return s;
        }
      }
      s.placeIdx++;
      if (s.placeIdx >= s.order.length) startBetting(s);
      return s;
    }
    case 'betting': {
      if (a.type !== 'check' && a.type !== 'bet' && a.type !== 'raise' && a.type !== 'call' && a.type !== 'fold') throw new RuleError('베팅 중입니다');
      const lb = legalBet(s, a.player);
      const b = s.bet;
      if (!lb || !b) throw new RuleError('당신의 차례가 아닙니다');
      const me = s.players[a.player];
      const log = (type: BetActionType, amount: number) => s.betLog.push({ player: a.player, type, amount });
      b.pending = b.pending.filter((x) => x !== a.player);
      switch (a.type) {
        case 'check':
          if (!lb.canCheck) throw new RuleError('체크할 수 없습니다');
          log('check', 0);
          break;
        case 'bet':
        case 'raise': {
          if (!(a.type === 'bet' ? lb.canBet : lb.canRaise)) throw new RuleError(a.type === 'bet' ? '베팅할 수 없습니다' : '레이즈할 수 없습니다');
          const amt = Math.floor(a.amount);
          if (!(amt >= lb.minAmount && amt <= lb.maxAmount)) throw new RuleError(`${lb.minAmount}~${lb.maxAmount}개 사이로 걸어야 합니다`);
          const pay = lb.toCall + amt;
          me.chips -= pay;
          b.put[a.player] += pay;
          s.pot += pay;
          b.raises++;
          b.lastAggressor = a.player;
          log(a.type, amt);
          // Everyone else still in acts again.
          b.pending = seatsFrom(s, a.player, false).filter((x) => inHand(s).includes(x));
          break;
        }
        case 'call': {
          if (!lb.canCall) throw new RuleError('콜할 수 없습니다');
          const pay = Math.min(lb.toCall, me.chips);
          me.chips -= pay;
          b.put[a.player] += pay;
          s.pot += pay;
          log('call', pay);
          break;
        }
        case 'fold':
          if (!lb.canFold) throw new RuleError('지금은 다이할 수 없습니다 (스테이 가능)');
          log('fold', 0);
          me.folded = true;
          break;
      }
      advanceBetting(s, a.player);
      return s;
    }
    case 'reveal': {
      if (a.type !== 'reveal') throw new RuleError('공개를 기다리는 중입니다');
      revealBlind(s, a.hands, a.muck);
      return s;
    }
    case 'roundEnd': {
      if (a.type !== 'next') throw new RuleError('다음 라운드로 넘어가야 합니다');
      s.round++;
      s.leader = (s.leader + 1) % seatCount(s);
      startRound(s);
      return s;
    }
  }
  throw new RuleError('알 수 없는 행동');
}

function startRound(s: GameState) {
  s.players.forEach((p) => { p.placed = null; p.placedWeight = null; p.folded = false; });
  s.bet = null;
  s.betLog = [];
  s.pot = 0;
  s.placeIdx = 0;
  for (const p of s.players) if (!p.out && p.chips < s.rules.ante) p.out = true;
  if (alive(s).length <= 1) { endGame(s, 'lastStanding'); return; }
  while (s.players[s.leader].out) s.leader = (s.leader + 1) % seatCount(s);
  s.order = seatsFrom(s, s.leader, true).filter((p) => !s.players[p].out);
  s.phase = 'place';
  const left = s.blind ? weightOf(s.rules.startStones) - s.usedWeight[s.leader] : weightOf(s.players[s.leader].stones);
  if (left < s.rules.leaderMin) { s.stuck = s.leader; endGame(s, 'leaderWeight'); }
}

function startBetting(s: GameState) {
  for (const p of s.order) s.players[p].chips -= s.rules.ante;
  s.pot = s.carry + s.rules.ante * s.order.length;
  s.bet = { toAct: s.leader, put: s.players.map(() => 0), raises: 0, pending: s.order.slice(), lastAggressor: null, carried: s.carry };
  s.carry = 0;
  s.betLog = [];
  s.phase = 'betting';
  advanceBetting(s, null);
}

function advanceBetting(s: GameState, last: number | null) {
  const b = s.bet;
  if (!b) return;
  const live = inHand(s);
  if (live.length === 1) { finishFold(s, live[0]); return; }
  // Someone with no chips left and nothing to call just waits for the showdown.
  const cur = Math.max(...live.map((i) => b.put[i]));
  b.pending = b.pending.filter((p) => live.includes(p) && !(s.players[p].chips === 0 && b.put[p] === cur));
  // Nobody can bet any more (everyone else is all in): straight to the showdown.
  if (b.pending.length === 1 && b.put[b.pending[0]] === cur && live.filter((p) => s.players[p].chips > 0).length <= 1) b.pending = [];
  if (b.pending.length === 0) { if (s.blind) s.phase = 'reveal'; else showdown(s); return; }
  const ring = seatsFrom(s, last === null ? s.leader : last, last === null);
  b.toAct = ring.find((p) => b.pending.includes(p)) ?? b.pending[0];
}

/**
 * A round nobody won: the pot waits for the next round's winner. If nobody could pay the next ante, there would be no
 * next round, so the tied `seats` share it now (an odd chip stays in the pot).
 */
function carryTie(s: GameState, seats: number[], pot: number): Pick<RoundRecord, 'shared'> {
  s.carry = pot;
  if (alive(s).some((p) => s.players[p].chips >= s.rules.ante)) return {};
  const each = Math.floor(pot / seats.length);
  for (const p of seats) s.players[p].chips += each;
  s.carry = pot - each * seats.length;
  return { shared: { seats: seats.slice(), each } };
}

function recordRound(s: GameState, rec: Pick<RoundRecord, 'hands' | 'outcome' | 'winner' | 'pot' | 'shared'>, carried: number) {
  const weights = s.players.map((p) => p.placedWeight ?? 0);
  weights.forEach((w, i) => { s.usedWeight[i] += w; });
  s.history.push({ round: s.round, leader: s.leader, weights, seats: s.order.slice(), folders: s.order.filter((p) => s.players[p].folded), bets: s.betLog.slice(), carried, ...rec });
  s.handLog.push(s.players.map((p) => (p.placed ? { ...p.placed } : null)));
}

/** The best hands among `seats` (several on a tie). */
export function bestOf(seats: number[], handOf: (seat: number) => Stones): number[] {
  let best: number[] = [];
  for (const p of seats) {
    if (!best.length) { best = [p]; continue; }
    const c = compareHands(handOf(p), handOf(best[0]));
    if (c > 0) best = [p];
    else if (c === 0) best.push(p);
  }
  return best;
}

/** Blind mode: a weight goes up (the server already checked the stones and, for the first player, every follower). */
function placeBlind(s: GameState, a: GsbAction): GameState {
  if (a.type !== 'placeW' || a.player !== actor(s)) throw new RuleError('바둑알을 올릴 차례가 아닙니다');
  const w = Math.floor(a.weight);
  const [lo, hi] = placeRange(s) ?? [1, 0];
  if (!(w >= lo && w <= hi)) throw new RuleError(`${lo}~${hi}g 사이로 올려야 합니다`);
  const p = s.players[a.player];
  if (a.player === s.leader && a.stuck !== null) {
    if (!s.order.slice(1).includes(a.stuck)) throw new RuleError('범위를 못 맞추는 사람이 이번 라운드에 없습니다');
    const weights = s.players.map(() => 0);
    weights[s.leader] = w;
    s.history.push({ round: s.round, leader: s.leader, weights, seats: s.order.slice(), hands: s.players.map(() => null), outcome: 'void', winner: null, folders: [], pot: 0, carried: s.carry, bets: [] });
    s.handLog.push(s.players.map(() => null));
    s.stuck = a.stuck;
    endGame(s, 'followerWeight');
    return s;
  }
  p.placedWeight = w;
  s.placeIdx++;
  if (s.placeIdx >= s.order.length) startBetting(s);
  return s;
}

/** Blind mode: the owners' reveals are in; anyone who did not reveal is mucked, the rest go to the showdown. */
function revealBlind(s: GameState, hands: Record<number, Stones>, muck: number[]) {
  const live = inHand(s);
  for (const seat of live) {
    const hand = hands[seat];
    if (hand) {
      if (!fits(hand, s.rules.startStones) || weightOf(hand) !== s.players[seat].placedWeight) throw new RuleError('공개한 알의 무게가 올린 무게와 다릅니다');
      s.players[seat].placed = { ...hand };
    } else if (muck.includes(seat)) s.players[seat].folded = true;
    else throw new RuleError('공개를 기다리는 사람이 있습니다');
  }
  const still = inHand(s);
  if (still.length === 1) { finishFold(s, still[0]); return; }
  if (still.length === 0) {
    // Nobody showed: the pot waits for the next round's winner, like a tie. (Whoever folded before has no share in it.)
    const pot = s.pot;
    const carried = s.bet?.carried ?? 0;
    const tie = carryTie(s, live, pot);
    recordRound(s, { hands: s.players.map(() => null), outcome: 'showdown', winner: null, pot, ...tie }, carried);
    s.pot = 0;
    s.bet = null;
    s.phase = 'roundEnd';
    return;
  }
  showdown(s);
}

function showdown(s: GameState) {
  const live = inHand(s);
  const best = bestOf(live, (p) => s.players[p].placed ?? ZERO);
  const pot = s.pot;
  const carried = s.bet?.carried ?? 0;
  const hands = s.players.map((p, i) => (live.includes(i) && p.placed ? { ...p.placed } : null));
  if (best.length > 1) {
    const tie = carryTie(s, best, pot);
    recordRound(s, { hands, outcome: 'showdown', winner: null, pot, ...tie }, carried);
  } else {
    s.players[best[0]].chips += pot;
    recordRound(s, { hands, outcome: 'showdown', winner: best[0], pot }, carried);
  }
  s.pot = 0;
  s.bet = null;
  s.phase = 'roundEnd';
}

function finishFold(s: GameState, w: number) {
  const pot = s.pot;
  const carried = s.bet?.carried ?? 0;
  s.players[w].chips += pot;
  recordRound(s, { hands: s.players.map(() => null), outcome: 'fold', winner: w, pot }, carried);
  s.pot = 0;
  s.bet = null;
  s.phase = 'roundEnd';
}

function forfeit(s: GameState, p: number) {
  s.players[p].out = true;
  s.players[p].chips = 0;
  if (alive(s).length <= 1) { endGame(s, 'forfeit'); return; }
  if (s.phase === 'betting' && s.bet) {
    s.players[p].folded = true;
    s.bet.pending = s.bet.pending.filter((x) => x !== p);
    advanceBetting(s, p);
  } else if (s.phase === 'place') {
    // Stones on the scale go back and the round starts over with the same first player.
    for (const pl of s.players) if (pl.placed) { pl.stones = addStones(pl.stones, pl.placed); pl.placed = null; pl.placedWeight = null; }
    startRound(s);
  }
}

export const scoreOf = (s: GameState, p: number) => s.players[p].chips + (s.rules.convertLeftover ? weightOf(s.players[p].stones) : 0);

function endGame(s: GameState, reason: EndReason) {
  // A pot still on the table (a carried tie) goes back in equal shares to the players still in.
  const back = s.carry + s.pot;
  const al = alive(s);
  if (back > 0 && al.length) {
    const share = Math.floor(back / al.length);
    for (const p of al) s.players[p].chips += share;
  }
  s.carry = 0;
  s.pot = 0;
  s.phase = 'gameOver';
  s.endReason = reason;
  s.bet = null;
  const sc = s.players.map((_, i) => scoreOf(s, i));
  s.finalScore = sc;
  if (reason === 'lastStanding' || reason === 'forfeit') {
    // Nobody left at all (a game saved before ties were shared): the top scores draw.
    const top = Math.max(...sc);
    s.winners = al.length ? al : sc.map((_, i) => i).filter((i) => sc[i] === top);
  } else {
    const top = Math.max(...s.players.map((p, i) => (p.out ? -Infinity : sc[i])));
    s.winners = s.players.map((_, i) => i).filter((i) => !s.players[i].out && sc[i] === top);
  }
}

/** Final standings: score high to low, knocked-out seats last. */
export function ranking(s: GameState): number[] {
  const sc = s.finalScore ?? s.players.map((_, i) => scoreOf(s, i));
  return s.players.map((_, i) => i).sort((a, b) => (s.players[a].out ? 1 : 0) - (s.players[b].out ? 1 : 0) || sc[b] - sc[a]);
}

/** 1-based place of each seat (ties share a place). */
export function places(s: GameState): number[] {
  const order = ranking(s);
  const sc = s.finalScore ?? s.players.map((_, i) => scoreOf(s, i));
  const out: number[] = Array(s.players.length).fill(0);
  order.forEach((seat, i) => {
    const prev = order[i - 1];
    out[seat] = i > 0 && !s.players[seat].out && !s.players[prev].out && sc[prev] === sc[seat] ? out[prev] : i + 1;
  });
  return out;
}

// ── What a seat may know (the AI's input) ───────────────────────────────────────────────────────────────────────

export type PlayerView = {
  seat: number; name: string; chips: number; remainingWeight: number; usedWeight: number;
  out: boolean; folded: boolean; inRound: boolean;
  /** Mine only. */
  stones: Stones | null;
  placedWeight: number | null;
  /** Mine, or shown at this round's showdown. */
  placed: Stones | null;
  put: number;
};
export type View = {
  me: number; rules: Rules; round: number; leader: number; phase: Phase; actor: number | null; order: number[];
  pot: number; carry: number; raises: number; players: PlayerView[]; history: RoundRecord[];
  /** My hands, folds included. */
  myHands: (Stones | null)[];
  betLog: BetLog[]; legal: LegalBet | null; followRange: [number, number] | null;
};

/** One seat's view: other seats' stones and hands hidden (the AI never sees more than a person would). */
export function viewFor(s: GameState, me: number): View {
  const last = s.history[s.history.length - 1];
  const ended = s.phase === 'roundEnd' || s.phase === 'gameOver';
  const revealed = ended && last && last.round === s.round && last.outcome === 'showdown' ? last.hands : null;
  const lw = leaderWeight(s);
  return {
    me, rules: s.rules, round: s.round, leader: s.leader, phase: s.phase, actor: actor(s), order: s.order.slice(),
    pot: s.pot, carry: s.carry, raises: s.bet ? s.bet.raises : 0,
    players: s.players.map((pl, p) => ({
      seat: p, name: pl.name, chips: pl.chips, remainingWeight: weightOf(pl.stones), usedWeight: s.usedWeight[p],
      out: pl.out, folded: pl.folded, inRound: s.order.includes(p),
      stones: p === me ? { ...pl.stones } : null,
      placedWeight: pl.placedWeight,
      placed: pl.placed && (p === me || revealed?.[p]) ? { ...pl.placed } : null,
      put: s.bet ? s.bet.put[p] : 0,
    })),
    history: s.history,
    myHands: s.handLog.map((h) => (h[me] ? { ...h[me] } : null)),
    betLog: s.betLog.slice(),
    legal: legalBet(s, me),
    followRange: lw !== null ? followerRange(s, lw) : null,
  };
}

// ── Deduction: what an opponent can still hold, from public information ────────────────────────────────────────

export type Weighted<T> = { v: T; p: number };
type Public = { rules: Rules; history: RoundRecord[] };

/** Stones an opponent showed at showdowns, and the weights of the rounds they kept hidden. */
export function oppInfo(v: Public, o: number) {
  let known: Stones = { ...ZERO };
  const hiddenWeights: number[] = [];
  for (const h of v.history) {
    if (h.outcome === 'void' || !h.seats.includes(o)) continue;
    const hand = h.hands[o];
    if (hand) known = addStones(known, hand);
    else if (h.weights[o] > 0) hiddenWeights.push(h.weights[o]);
  }
  return { known, hiddenWeights };
}

/**
 * The opponent's pouch before this round, as a distribution: every way the hidden rounds could have been made up,
 * spread by dynamic programming and counted equally.
 */
export function oppInventoryDist(v: Public, o: number): Weighted<Stones>[] {
  const info = oppInfo(v, o);
  const cap = subStones(v.rules.startStones, info.known);
  let states = new Map<string, { used: Stones; n: number }>([['0,0,0', { used: { ...ZERO }, n: 1 }]]);
  for (const w of info.hiddenWeights) {
    const next = new Map<string, { used: Stones; n: number }>();
    for (const { used, n } of states.values()) {
      for (const c of combosOfWeight(w, subStones(cap, used))) {
        const u = addStones(used, c);
        const k = stonesKey(u);
        const e = next.get(k);
        if (e) e.n += n; else next.set(k, { used: u, n });
      }
    }
    states = next;
    if (states.size === 0) break;
  }
  let total = 0;
  for (const e of states.values()) total += e.n;
  const out: Weighted<Stones>[] = [];
  for (const e of states.values()) out.push({ v: subStones(cap, e.used), p: e.n / total });
  return out.length ? out : [{ v: cap, p: 1 }];
}

/**
 * The hand an opponent has on the scale now (weight `w`), as a distribution. `tracking` false: from the starting
 * pouch only (the 보통 AI does not count). `goldShy` < 1 makes gold-heavy hands less likely (people save gold).
 */
export function oppHandDist(v: Public, o: number, w: number, tracking = true, goldShy = 1): Weighted<Stones>[] {
  const invs = tracking ? oppInventoryDist(v, o) : [{ v: v.rules.startStones, p: 1 }];
  const acc = new Map<string, Weighted<Stones>>();
  for (const { v: inv, p } of invs) {
    const hands = combosOfWeight(w, inv);
    if (!hands.length) continue;
    const ws = hands.map((h) => goldShy ** h.gold);
    const sum = ws.reduce((a, b) => a + b, 0);
    hands.forEach((h, i) => {
      const k = stonesKey(h);
      const add = (p * ws[i]) / sum;
      const e = acc.get(k);
      if (e) e.p += add; else acc.set(k, { v: h, p: add });
    });
  }
  const arr = [...acc.values()];
  const t = arr.reduce((a, b) => a + b.p, 0) || 1;
  arr.forEach((e) => { e.p /= t; });
  return arr;
}

export type Range = { min: number; max: number };
/**
 * What an opponent may still have in the pouch, colour by colour (the 추리 노트). `current` is the weight they have
 * on the scale right now and not shown yet (taken out of the pouch).
 */
export function oppRemainingRange(v: Public, o: number, current: number | null): Record<GsbColor, Range> {
  let invs = oppInventoryDist(v, o).map((x) => x.v);
  if (current) {
    const after: Stones[] = [];
    for (const inv of invs) for (const h of combosOfWeight(current, inv)) after.push(subStones(inv, h));
    if (after.length) invs = after;
  }
  const r = (k: GsbColor): Range => ({ min: Math.min(...invs.map((s) => s[k])), max: Math.max(...invs.map((s) => s[k])) });
  return { gold: r('gold'), silver: r('silver'), bronze: r('bronze') };
}

/** The most gold a hand of weight in [lo, hi] can hold out of `inv`. */
export const maxGoldIn = (lo: number, hi: number, inv: Stones) => Math.max(-1, ...combosInRange(lo, hi, inv).map((h) => h.gold));
