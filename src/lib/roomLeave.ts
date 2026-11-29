// Presence watch for the few Realtime room steps that have no clock and wait for everyone (owner 11/29: a player who
// leaves is otherwise just a normal 시간 초과). The host's browser notes when a seat it is waiting for drops off the
// room's presence (closed tab or app, locked phone, lost signal); after LEFT_AFTER_MS the step stops waiting for it.
// A seat back on presence before then is simply waited for again.
import type { BaseRoom, Peer } from './room';

export const LEFT_AFTER_MS = 20_000; // the same limit as roomAway's AI stand-in

export type OffFields = { offSince?: (number | null)[] }; // when a seat being waited for dropped off presence
type Room = BaseRoom & OffFields;

/** Presence changed: note when each seat in `waitingOn` went offline (cleared when back). `waitingOn` null = no such step. */
export function trackOff<S extends Room>(state: S, peers: Peer[], waitingOn: number[] | null): S {
  const prev = state.offSince ?? [];
  if (!waitingOn) return prev.some((v) => v != null) ? { ...state, offSince: [] } : state;
  const online = new Set(peers.map((p) => p.id));
  const now = Date.now();
  const next = state.seats.map((seat, i) => (!seat || !waitingOn.includes(i) || online.has(seat.id) ? null : prev[i] ?? now));
  return next.every((v, i) => v === (prev[i] ?? null)) ? state : { ...state, offSince: next, v: state.v + 1 };
}

/** A seat that has been off presence long enough to stop waiting for, if any. */
export function dueOff(state: Room): number | null {
  const now = Date.now();
  const i = (state.offSince ?? []).findIndex((since) => since != null && now - since >= LEFT_AFTER_MS);
  return i < 0 ? null : i;
}
