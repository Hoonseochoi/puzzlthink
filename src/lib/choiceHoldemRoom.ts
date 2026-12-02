// 초이스 홀덤 friend rooms and 오픈 대전 (2–4 people), run by the host's browser over Realtime (useRealtimeRoom).
//
// The room's game is the public one (src/lib/choiceHoldemMulti.ts): no private card and no face-down split card is in
// it, in any browser. The cards live on the server (src/lib/choiceHoldemServer.ts): each player reads their own with
// their seat key, the cutter lays and every taker takes with theirs, and the host relays only what the server says is
// public — the dealt shared cards ('dealt'), the laid split ('laid'), each take ('took') and the shown hands
// ('shown'; a seat that does not show in time is mucked). Rooms are people only: an AI seat would put hidden cards in
// the host's browser. A seat whose clock runs out checks (or folds when it owes chips); at the split the server lays or
// takes for it.
import { type BaseRoom, type Peer, type Seat, bump, newSid, syncSeats } from './room';
import { type CmAction, type CmState, CM_MAX, CM_MIN, cmLateMove, cmStep, newCm } from './choiceHoldemMulti';

/** Seconds for a bet, for laying the split and for a take; then the late move. */
export const CH_ROOM_SEC = { bet: 30, lay: 30, take: 20 } as const;
/**
 * Pauses so everyone can follow: after a round (fold / showdown), then the host deals the next one by itself; and at
 * the end. A showdown's hands all appear at once, so it gets a little longer than a fold (owner 12/02: ~2 s beats).
 */
export const CH_ROOM_HOLD = { fold: 2000, show: 3000, end: 2600 } as const;

export type ChRoomLast = { n: number; seat: number | null; kind: string; amount?: number };

export type ChRoom = BaseRoom & {
  phase: 'lobby' | 'playing' | 'finished';
  gid: string;
  game: CmState | null;
  ai: boolean[];
  turnSec: number;
  holdUntil: number;
  /** The server match holding the cards (null until the host has made it), and when the showdown began. */
  srv: { match: string | null; revealAt?: number };
  last: ChRoomLast | null;
};

export type ChRoomAction =
  | { t: 'start' }
  | { t: 'call' } | { t: 'raise'; to: number } | { t: 'fold' }
  | { t: 'next' }
  | { t: 'timeout' }
  | { t: 'srvMatch'; match: string } // host relay: the server match is ready
  | { t: 'dealt'; shared: number[] } | { t: 'laid'; up: (number | null)[] } | { t: 'took'; seat: number; idx: number } // host relay
  | { t: 'shown'; hands: Record<number, number[]>; muck: number[] }; // host relay

export function createChRoom(host: Peer): ChRoom {
  const seats: Seat[] = Array(CM_MAX).fill(null);
  seats[0] = { id: host.id, name: host.name };
  return { sid: newSid(), v: 1, gid: newSid(), seats, phase: 'lobby', deadline: 0, holdUntil: 0, game: null, ai: Array(CM_MAX).fill(false), turnSec: CH_ROOM_SEC.bet, srv: { match: null }, last: null };
}

export const syncChSeats = (state: ChRoom, peers: Peer[]) => syncSeats(state, peers);
export const chPeople = (state: ChRoom) => state.seats.filter(Boolean).length;

/** Whose move it is, and how long they have. */
function clockFor(game: CmState) {
  if (game.phase === 'bet1' || game.phase === 'bet2') return CH_ROOM_SEC.bet;
  if (game.phase === 'lay') return CH_ROOM_SEC.lay;
  if (game.phase === 'take') return CH_ROOM_SEC.take;
  return 0;
}

function withGame(state: ChRoom, game: CmState, last: ChRoomLast | null): ChRoom {
  const now = Date.now();
  const over = game.phase === 'over';
  const roundEnd = game.phase === 'roundEnd';
  const hold = over ? CH_ROOM_HOLD.end : roundEnd ? (game.lastEnd?.end === 'fold' ? CH_ROOM_HOLD.fold : CH_ROOM_HOLD.show) : 0;
  const sec = clockFor(game);
  const srv = game.phase === 'reveal' && state.game?.phase !== 'reveal' ? { ...state.srv, revealAt: now } : state.srv;
  return {
    ...state, game, srv, last: last ?? state.last, phase: over ? 'finished' : 'playing',
    holdUntil: now + hold,
    deadline: !over && sec && game.toAct !== null ? now + sec * 1000 : Number.MAX_SAFE_INTEGER,
  };
}

const lastOf = (state: ChRoom, seat: number | null, kind: string, amount?: number): ChRoomLast => ({ n: (state.last?.n ?? 0) + 1, seat, kind, amount });

function play(state: ChRoom, seat: number | null, a: CmAction): ChRoom | null {
  const g = state.game;
  if (!g) return null;
  const next = cmStep(g, seat, a);
  if (!next) return null;
  const ev = next.events[next.events.length - 1];
  const last = a.t === 'call' || a.t === 'raise' || a.t === 'fold'
    ? lastOf(state, seat, ev && ev.t === 'bet' ? ev.act : a.t, ev && ev.t === 'bet' ? ev.amount : undefined)
    : lastOf(state, null, next.phase === 'roundEnd' ? `end-${next.lastEnd?.end}` : a.t);
  return withGame(state, next, last);
}

export function reduceChRoom(state: ChRoom, action: ChRoomAction, seat: number | null, isHost: boolean): ChRoom | null {
  let next: ChRoom | null = null;
  const g = state.game;
  const now = Date.now();
  switch (action.t) {
    case 'start': {
      if (!isHost || state.phase === 'playing') break;
      const people = state.seats.filter((s): s is NonNullable<Seat> => !!s);
      if (people.length < CM_MIN) break;
      const seats = [...people].sort(() => Math.random() - 0.5).slice(0, CM_MAX);
      // The game starts once the host has made the server match ('srvMatch').
      next = { ...state, seats, ai: Array(seats.length).fill(false), gid: newSid(), phase: 'playing', game: null, srv: { match: null }, last: null, holdUntil: 0, deadline: Number.MAX_SAFE_INTEGER };
      break;
    }
    case 'srvMatch': {
      if (!isHost || state.phase !== 'playing' || state.game || state.srv.match) break;
      const n = state.seats.length;
      next = withGame({ ...state, srv: { match: action.match } }, newCm(n, Math.floor(Math.random() * n)), null);
      break;
    }
    case 'dealt': case 'laid': case 'took': case 'shown': {
      if (!isHost || !g || state.phase !== 'playing') break;
      next = play(state, null, action);
      break;
    }
    case 'call': case 'raise': case 'fold': {
      if (!g || state.phase !== 'playing' || seat === null || g.toAct !== seat) break;
      next = play(state, seat, action);
      break;
    }
    case 'next': {
      if (!isHost || !g || state.phase !== 'playing' || g.phase !== 'roundEnd' || now < state.holdUntil) break;
      next = play(state, null, { t: 'next' });
      break;
    }
    case 'timeout': {
      if (!isHost || !g || state.phase !== 'playing' || now < state.deadline || g.toAct === null) break;
      // A late bet checks (folds when it owes chips). The split's late moves are made on the server (the relay asks).
      if (g.phase !== 'bet1' && g.phase !== 'bet2') break;
      next = play(state, g.toAct, cmLateMove(g, g.toAct));
      break;
    }
  }
  return next ? bump(next) : null;
}

/** Host-run step: the next round once the last one has been seen. */
export function chRoomAuto(state: ChRoom): ChRoomAction | null {
  if (state.phase !== 'playing' || !state.game || state.game.phase !== 'roundEnd' || Date.now() < state.holdUntil) return null;
  return { t: 'next' };
}
