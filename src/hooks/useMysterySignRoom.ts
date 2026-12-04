"use client";

import { type MsnRoom, type MsnRoomAction, createMsnRoom, redactMsnRoom, reduceMsnRoom, syncMsnSeats } from '@/lib/mysterySignRoom';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

const TIMED: MsnRoom['phase'][] = ['deal', 'items', 'pick', 'fetch', 'buzz', 'answer', 'judge', 'reveal'];

export const MYSTERY_SIGN_ROOM: RoomEngine<MsnRoom, MsnRoomAction> = {
  channel: 'mystery-sign-room',
  storage: 'puzzlthink_mystery_sign',
  create: (value, host) => (value === 'mystery-sign' ? createMsnRoom(host) : null),
  restorable: (saved) => Array.isArray(saved?.seats) && Array.isArray(saved.scores) && Array.isArray(saved.log) && (saved.phase === 'lobby' || saved.phase === 'deal' || !!saved.match),
  reduce: reduceMsnRoom,
  syncSeats: syncMsnSeats,
  running: (state) => TIMED.includes(state.phase),
  timeoutAction: { t: 'timeout' },
  // Guests see who picked but not what, and not the numbers SECRET hides. The match itself is on the server, so a guest
  // who takes over from a host who left carries on with the view it has (picks of the step in progress are redone).
  redact: redactMsnRoom,
  resume: (view) => (view.phase === 'pick' || view.phase === 'fetch' ? { ...view, phase: 'pick', picks: view.picks.map(() => null), deadline: Date.now() + 20_000, phaseEnd: Date.now() + 20_000 } : view),
};

/** Creates a 미스터리 사인 room code (2–6 players) and marks this browser as its host. */
export const prepareMysterySignRoom = () => prepareRoom(MYSTERY_SIGN_ROOM.channel, MYSTERY_SIGN_ROOM.storage, 'mystery-sign');
export const useMysterySignRoom = (code: string, defaultName: string) => useRealtimeRoom(MYSTERY_SIGN_ROOM, code, defaultName);
export type MsnRoomHook = ReturnType<typeof useMysterySignRoom>;
