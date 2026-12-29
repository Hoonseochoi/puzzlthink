/*
 * 3층 오목 rooms: the AI match (in this browser, `solo`) and 1:1 friend / open rooms.
 * Host-authoritative (src/hooks/useRealtimeRoom.ts). Nothing is hidden in this game, so there is no redaction:
 * a guest who takes over as host can run the match from the public state.
 */
import { type BaseRoom, type Peer, type Seat, bump, newSid, syncSeats } from './room';
import { type AwayFields, clearMiss, giveBack, humansBack, resetAway, seatDueForAway, takeOver, trackPresence } from './roomAway';
import {
  type TsoAction, type TsoMatch, type TsoSeat, chooseOrder, isLegal, legalActions, newMatch, nextRound, playInMatch, resignMatch, turnOf,
} from './threeStoryOmok';
import { type TsoLevel, chooseTsoAction, chooseTsoFirst } from './threeStoryOmokAi';

/** Seconds per action (and for the order choice) in rooms. The AI match has no clock. */
export const TSO_TURN_SEC = 40;
export const TSO_WARN_SEC = 10;
/** The AI waits this long before acting, so its move can be followed. */
export const TSO_AI_HOLD_MS = 650;
/** A finished round stays on screen this long before the next order choice (7 s since 12/29: 4.2 s was too short to see how it ended). */
export const TSO_BETWEEN_MS = 7000;

export type TsoRoom = BaseRoom & AwayFields & {
  phase: 'lobby' | 'playing' | 'finished';
  level: TsoLevel;
  solo?: boolean;
  match: TsoMatch;
  /** Host clock: no AI step (or round change) before this. */
  holdUntil: number;
  /** AI match at 매우 어려움: each finished round's moves, for the record of a win ([cell] placed, [from, to] moved). */
  logs?: { first: TsoSeat; moves: number[][] }[];
};

export type TsoRoomAction =
  | { t: 'start' }
  | { t: 'level'; level: TsoLevel }
  | { t: 'order'; first: boolean }
  | { t: 'act'; a: TsoAction }
  | { t: 'next' }
  | { t: 'resign' }
  | { t: 'ai' }
  /** The 매우 어려움 AI's action, worked out in a Web Worker for action `ply` of match `gid`. */
  | { t: 'hell'; a: TsoAction; gid: string; ply: number }
  | { t: 'timeout' }
  | { t: 'away'; seat: number }
  | { t: 'rejoin' };

const SEATS = 2;

export function createTsoRoom(host: Peer, opts: { solo?: boolean; level?: TsoLevel } = {}): TsoRoom {
  const seats: Seat[] = [{ id: host.id, name: host.name }, null];
  const room: TsoRoom = {
    sid: newSid(), v: 1, seats, phase: 'lobby', deadline: 0, ai: [false, false], level: opts.level ?? 'normal', solo: !!opts.solo,
    match: newMatch(0), holdUntil: 0,
  };
  if (!opts.solo) return room;
  return startRoom({ ...room, seats: [seats[0], { id: `ai-${room.level}`, name: 'AI' }], ai: [false, true] }, false);
}

export const syncTsoSeats = (state: TsoRoom, peers: Peer[]) => trackPresence(syncSeats(state, peers), peers);
export const tsoPeople = (state: TsoRoom) => state.seats.filter((seat, i) => seat && !state.ai[i]).length;

function startRoom(state: TsoRoom, shuffle = true): TsoRoom {
  let seats = state.seats;
  let ai = state.ai;
  if (shuffle && Math.random() < 0.5) { seats = [seats[1], seats[0]]; ai = [ai[1], ai[0]]; }
  // Round 1: a coin toss picks who chooses the order (the show used a vote).
  const chooser = (Math.random() < 0.5 ? 0 : 1) as TsoSeat;
  const fresh: TsoRoom = { ...state, seats, ai, phase: 'playing', ...resetAway(SEATS), match: newMatch(chooser, newSid()), holdUntil: Date.now() + 900, logs: undefined };
  return withMatch(fresh, fresh.match);
}

/** The seat the match waits on now (chooser or mover), or null between rounds / at the end. */
export function tsoWaitingOn(m: TsoMatch): TsoSeat | null {
  if (m.phase === 'choose') return m.chooser;
  if (m.phase === 'play') return turnOf(m.round);
  return null;
}

/** Puts a new match state in and sets the clocks. */
function withMatch(state: TsoRoom, match: TsoMatch, hold = TSO_AI_HOLD_MS): TsoRoom {
  const now = Date.now();
  const done = match.phase === 'finished';
  const holdUntil = match.phase === 'between' ? now + TSO_BETWEEN_MS : Math.max(state.holdUntil, now + hold);
  const deadline = done || state.solo || match.phase === 'between' ? Number.MAX_SAFE_INTEGER : holdUntil + TSO_TURN_SEC * 1000;
  const logs = state.solo && state.level === 'hell' && match.rounds.length > state.match.rounds.length
    ? [...(state.logs ?? []), { first: match.round.first, moves: match.round.log.flatMap((s) => (s.k === 'pass' ? [] : [s.k === 'move' ? [s.from, s.to] : [s.to]])) }]
    : state.logs;
  return { ...state, ...(logs ? { logs } : {}), match, phase: done ? 'finished' : 'playing', holdUntil, deadline };
}

/** The AI (or the AI standing in for a seat) plays that seat's pending decision. */
function aiStep(state: TsoRoom, seat: TsoSeat): TsoMatch | null {
  const m = state.match;
  if (m.phase === 'choose' && m.chooser === seat) return chooseOrder(m, seat, chooseTsoFirst(state.level));
  if (m.phase === 'play' && turnOf(m.round) === seat) {
    const a = chooseTsoAction(m.round, state.level) ?? legalActions(m.round)[0];
    return a ? playInMatch(m, seat, a) : null;
  }
  return null;
}

export function reduceTsoRoom(state: TsoRoom, action: TsoRoomAction, seat: number | null, isHost: boolean): TsoRoom | null {
  let next: TsoRoom | null = null;
  const m = state.match;
  const now = Date.now();
  const mine = seat === 0 || seat === 1 ? (seat as TsoSeat) : null;
  const human = mine !== null && !state.ai[mine] && state.phase === 'playing';
  switch (action.t) {
    case 'level':
      if (isHost && state.phase !== 'playing' && ['easy', 'normal', 'hard'].includes(action.level)) next = { ...state, level: action.level };
      break;
    case 'start': {
      if (!isHost || state.phase === 'playing') break;
      const base = humansBack(state);
      if (!state.solo && tsoPeople(base) < 2) break;
      next = startRoom(base, !state.solo);
      break;
    }
    case 'order': {
      if (!human) break;
      const match = chooseOrder(m, mine, !!action.first);
      if (match) next = withMatch(clearMiss(state, mine), match, 400);
      break;
    }
    case 'act': {
      if (!human || m.phase !== 'play' || !action.a || !isLegal(m.round, mine, action.a)) break;
      const match = playInMatch(m, mine, action.a);
      if (match) next = withMatch(clearMiss(state, mine), match);
      break;
    }
    case 'next': {
      if (m.phase !== 'between') break;
      // The host moves on when the pause is over; in the AI match the player may skip it.
      if (!(isHost && now >= state.holdUntil) && !(state.solo && human)) break;
      const match = nextRound(m);
      if (match) next = withMatch({ ...state, holdUntil: 0 }, match, 600);
      break;
    }
    case 'resign': {
      if (!human) break;
      const match = resignMatch(m, mine);
      if (match) next = withMatch(state, match);
      break;
    }
    case 'ai': {
      if (!isHost || state.phase !== 'playing' || now < state.holdUntil) break;
      const s = tsoWaitingOn(m);
      if (s === null || !state.ai[s]) break;
      const match = aiStep(state, s);
      if (match) next = withMatch(state, match);
      break;
    }
    case 'hell': {
      if (!isHost || !tsoHellTurn(state) || m.gid !== action.gid || m.round.ply !== action.ply) break;
      const match = playInMatch(m, turnOf(m.round), action.a);
      if (match) next = withMatch(state, match);
      break;
    }
    case 'timeout': {
      if (!isHost || state.phase !== 'playing' || state.solo || now < state.deadline) break;
      const s = tsoWaitingOn(m);
      if (s === null || state.ai[s]) break;
      // A missed turn hands the seat to the AI until the player comes back ("rejoin").
      const taken = takeOver(state, s);
      const match = aiStep(taken, s);
      next = match ? withMatch(taken, match) : taken;
      break;
    }
    case 'away':
      if (isHost && state.phase === 'playing' && seatDueForAway(state) === action.seat) next = takeOver(state, action.seat);
      break;
    case 'rejoin':
      if (seat !== null && state.phase === 'playing') next = giveBack(state, seat);
      break;
  }
  return next ? bump(next) : null;
}

/** The AI match at 매우 어려움, with the AI to place or move: its action comes from a Web Worker ('hell'), not from the reducer. */
export const tsoHellTurn = (state: TsoRoom) =>
  !!state.solo && state.level === 'hell' && state.phase === 'playing' && state.match.phase === 'play' && state.ai[turnOf(state.match.round)];

/** Host-run steps: away seats to the AI, AI choices and actions, the next round. */
export function tsoAutoAction(state: TsoRoom): TsoRoomAction | null {
  if (state.phase !== 'playing') return null;
  const gone = seatDueForAway(state);
  if (gone !== null) return { t: 'away', seat: gone };
  if (Date.now() < state.holdUntil) return null;
  if (state.match.phase === 'between') return { t: 'next' };
  if (tsoHellTurn(state)) return null;
  const s = tsoWaitingOn(state.match);
  return s !== null && state.ai[s] ? { t: 'ai' } : null;
}
