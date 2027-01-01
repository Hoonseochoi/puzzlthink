"use client";

import { type DuelAction, type DuelRoom, DUEL_CHANNEL, DUEL_HOST, DUEL_STORAGE, createDuelRoom, isSongId, reduceDuelRoom, syncDuelSeats } from '@/lib/stage/duel';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

/** The album and difficulty this browser picked last (components/puzzleStage/stageStore.ts keeps them; not imported here, it carries the charts). */
function lastPick(): { song: string; diff: 'easy' | 'normal' | 'hard' } {
  const read = (k: string) => { try { return localStorage.getItem(`puzzlthink_stage_${k}`); } catch { return null; } };
  const song = read('song'), diff = read('diff');
  return { song: isSongId(song) ? song : 'our-galaxy', diff: diff === 'easy' || diff === 'hard' ? diff : 'normal' };
}

const DUEL_ROOM: RoomEngine<DuelRoom, DuelAction> = {
  channel: DUEL_CHANNEL,
  storage: DUEL_STORAGE,
  create: (value, host) => { const p = lastPick(); return value === DUEL_HOST ? createDuelRoom(host, p.song, p.diff) : null; },
  restorable: (saved) => Array.isArray(saved?.seats) && Array.isArray(saved.ready) && Array.isArray(saved.ends) && isSongId(saved.song),
  reduce: reduceDuelRoom,
  syncSeats: syncDuelSeats,
  running: (state) => state.phase === 'playing',
  timeoutAction: { t: 'timeout' },
};

/** Creates a duel room code and marks this browser as its host. */
export const prepareStageDuelRoom = () => prepareRoom(DUEL_ROOM.channel, DUEL_ROOM.storage, DUEL_HOST);

export function useStageDuelRoom(code: string, defaultName: string) {
  return useRealtimeRoom(DUEL_ROOM, code, defaultName);
}
