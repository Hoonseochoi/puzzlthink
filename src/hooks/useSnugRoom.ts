"use client";

import { type SnugRoom, type SnugRoomAction, createSnugRoom, reduceSnugRoom, syncSnugSeats } from '@/lib/snugRoom';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

export const SNUG_ROOM: RoomEngine<SnugRoom, SnugRoomAction> = {
  channel: 'puzzle-snug-room',
  storage: 'puzzlthink_puzzle_snug',
  create: (value, host) => (value === 'puzzlesnug' ? createSnugRoom(host) : null),
  restorable: (saved) => Array.isArray(saved?.seats) && typeof saved?.level === 'string' && 'battle' in (saved ?? {}),
  reduce: reduceSnugRoom,
  syncSeats: syncSnugSeats,
  running: () => false, // the server keeps the battle's clock
  timeoutAction: { t: 'noop' },
};

/** Creates a 퍼즐 스너그 대결 room code and marks this browser as its host. */
export const prepareSnugRoom = () => prepareRoom(SNUG_ROOM.channel, SNUG_ROOM.storage, 'puzzlesnug');
export const useSnugRoom = (code: string, defaultName: string) => useRealtimeRoom(SNUG_ROOM, code, defaultName);
