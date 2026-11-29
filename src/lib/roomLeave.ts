// Players who leave a running friend / open room game that has no AI to stand in for them (히든 워드 확장판 party,
// 벽바둑, 결합). Rooms with AI seats use roomAway.ts instead (the AI plays the seat).
//
// "Left" = off the room's presence for LEFT_AFTER_MS while the game runs (closed tab or app, locked phone, lost signal),
// or 나가기 inside the site (useRealtimeRoom sends 'bye' when the room page goes away): then out after BYE_MS unless the
// same browser is back in the room by then (a page change within the room flow). The host's browser watches presence and
// applies it, so it is never only the leaver's own browser that decides. A seat back on presence before the limit keeps
// playing; once out, the player only watches until the next game (a rematch deals everyone in again).
import type { BaseRoom, Peer } from './room';

export const LEFT_AFTER_MS = 20_000;
export const BYE_MS = 3_000;

export type LeaveFields = {
  out?: number[]; // seats that left this game
  offSince?: (number | null)[]; // when a seat in play dropped off presence (running games only)
  outEvent?: { seat: number; at: number; turn: boolean } | null; // the latest one out, for the "○○님이 나갔어요" line
};
type Room = BaseRoom & LeaveFields;

export const isOut = (state: LeaveFields, seat: number | null | undefined) => seat != null && !!state.out?.includes(seat);
/** Fresh bookkeeping for a new game. */
export const resetLeave = (): Required<LeaveFields> => ({ out: [], offSince: [], outEvent: null });

/** Presence changed: note when each seat in play went offline (cleared when it is back). `inPlay` null = not running. */
export function trackOff<S extends Room>(state: S, peers: Peer[], inPlay: number[] | null): S {
  const prev = state.offSince ?? [];
  if (!inPlay) return prev.some((v) => v != null) ? { ...state, offSince: [] } : state;
  const online = new Set(peers.map((p) => p.id));
  const now = Date.now();
  const next = state.seats.map((seat, i) => (!seat || !inPlay.includes(i) || isOut(state, i) || online.has(seat.id) ? null : prev[i] ?? now));
  return next.every((v, i) => v === (prev[i] ?? null)) ? state : { ...state, offSince: next, v: state.v + 1 };
}

/** A seat in play that has been offline long enough to be out, if any. */
export function dueOut(state: Room): number | null {
  const now = Date.now();
  const i = (state.offSince ?? []).findIndex((since, s) => since != null && !isOut(state, s) && now - since >= LEFT_AFTER_MS);
  return i < 0 ? null : i;
}

/** 나가기 from a seat in play: out in BYE_MS unless the same browser is back on presence (that clears it). */
export function byeOff<S extends Room>(state: S, seat: number): S | null {
  if (isOut(state, seat) || !state.seats[seat]) return null;
  const at = Date.now() - LEFT_AFTER_MS + BYE_MS;
  const offSince = state.seats.map((_, i) => (i === seat ? Math.min(at, state.offSince?.[i] ?? at) : state.offSince?.[i] ?? null));
  return { ...state, offSince, v: state.v + 1 };
}

/** The seat is out of this game (the caller then skips it in its own way). */
export function markOut<S extends Room>(state: S, seat: number, turn: boolean): S {
  return {
    ...state, out: [...(state.out ?? []), seat],
    offSince: state.seats.map((_, i) => (i === seat ? null : state.offSince?.[i] ?? null)),
    outEvent: { seat, at: Date.now(), turn },
  };
}

/**
 * Room pages that hand a running room to the next page (the open-room panel moves everyone to the room page once the
 * host starts): the hook there must not send 'bye' as it goes. Marked just before the move, taken by that hook's cleanup.
 */
const handoffs = new Set<string>();
export const markRoomHandoff = (code: string) => { handoffs.add(code); window.setTimeout(() => handoffs.delete(code), 10_000); };
export const takeRoomHandoff = (code: string) => handoffs.delete(code);

/** How long the "○○님이 나갔어요" line stays up. */
export const OUT_NOTICE_MS = 6_000;
