// 퍼즐 스너그 대결 rooms (friend link or open room, 2–4 players). The room is an ordinary host-run Realtime room
// (seats, chat, the open-room list); the match itself runs on the server (snug_bt_*, src/lib/snugApi.ts):
//   lobby → 'start' (the host, or the open room's auto-start) → 'starting' while the host asks the server to deal →
//   'battle' (the host passes the battle id) → 'playing' → 'finished' once the server says the battle is over.
// Nothing here decides who won: the server's battle view does (every browser polls it).
import type { BattleLevel } from './snugApi';
import { type BaseRoom, type Peer, type Seat, bump, newSid, syncSeats } from './room';

export const SNUG_MAX = 4;
export type SnugRoom = BaseRoom & {
  phase: 'lobby' | 'starting' | 'playing' | 'finished';
  /** Capacity while waiting, the seated count once started. */
  playerCount: number;
  /** For the shared open-room UI; no AI seats here. */
  ai: boolean[];
  level: BattleLevel;
  /** The server's battle of this session. */
  battle: string | null;
  /** Set by the host when the server's view says it is over (for the room's phase only). */
  winner: number | null;
  /** Battles played in this room (for the 'again' count). */
  round: number;
};

export type SnugRoomAction =
  | { t: 'level'; level: BattleLevel }
  | { t: 'start' }
  | { t: 'battle'; sid: string; id: string }
  | { t: 'failed'; sid: string }
  | { t: 'over'; id: string; winner: number | null }
  | { t: 'lobby' }
  | { t: 'noop' };

export function createSnugRoom(host: Peer): SnugRoom {
  const seats: Seat[] = [{ id: host.id, name: host.name }, ...Array<Seat>(SNUG_MAX - 1).fill(null)];
  return { sid: newSid(), v: 1, seats, phase: 'lobby', deadline: 0, playerCount: SNUG_MAX, ai: Array(SNUG_MAX).fill(false), level: 'normal', battle: null, winner: null, round: 0 };
}

export const syncSnugSeats = (state: SnugRoom, peers: Peer[]) => syncSeats(state, peers);

export function reduceSnugRoom(state: SnugRoom, action: SnugRoomAction, _seat: number | null, isHost: boolean): SnugRoom | null {
  if (!isHost) return null; // guests only watch; their play goes to the server
  let next: SnugRoom | null = null;
  switch (action.t) {
    case 'level':
      if (state.phase === 'starting' || state.phase === 'playing') break;
      if (!['easy', 'normal', 'hard'].includes(action.level)) break;
      next = { ...state, level: action.level };
      break;
    case 'start': {
      if (state.phase === 'starting' || state.phase === 'playing') break;
      const seats = state.seats.filter((s): s is NonNullable<Seat> => !!s);
      if (seats.length < 2) break;
      next = { ...state, sid: newSid(), seats, playerCount: seats.length, ai: Array(seats.length).fill(false), phase: 'starting', battle: null, winner: null };
      break;
    }
    case 'battle':
      if (state.phase !== 'starting' || action.sid !== state.sid) break;
      next = { ...state, phase: 'playing', battle: action.id, round: state.round + 1 };
      break;
    case 'failed':
      if (state.phase !== 'starting' || action.sid !== state.sid) break;
      next = backToLobby(state);
      break;
    case 'over':
      if (state.phase !== 'playing' || state.battle !== action.id) break;
      next = { ...state, phase: 'finished', winner: action.winner };
      break;
    case 'lobby':
      if (state.phase !== 'finished') break;
      next = backToLobby(state);
      break;
  }
  return next ? bump(next) : null;
}

/** Back to a lobby with every seat open again (people who left free their seats). */
function backToLobby(state: SnugRoom): SnugRoom {
  const seats: Seat[] = [...state.seats, ...Array<Seat>(SNUG_MAX).fill(null)].slice(0, SNUG_MAX);
  return { ...state, seats, playerCount: SNUG_MAX, ai: Array(SNUG_MAX).fill(false), phase: 'lobby', battle: null, winner: null };
}
