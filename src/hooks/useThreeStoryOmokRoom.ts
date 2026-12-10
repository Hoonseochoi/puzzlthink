"use client";

import { type TsoRoom, type TsoRoomAction, createTsoRoom, reduceTsoRoom, syncTsoSeats, tsoAutoAction } from '@/lib/threeStoryOmokRoom';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

export const THREE_STORY_OMOK_ROOM: RoomEngine<TsoRoom, TsoRoomAction> = {
  channel: 'three-story-omok-room', storage: 'puzzlthink_three_story_omok',
  create: (value, host) => (value === 'three-story-omok' ? createTsoRoom(host) : null),
  restorable: (saved) => Array.isArray(saved?.seats) && saved.seats.length === 2 && !!saved.match?.round && Array.isArray(saved.match.round.stacks),
  reduce: reduceTsoRoom, syncSeats: syncTsoSeats,
  running: (state) => state.phase === 'playing' && !state.solo, timeoutAction: { t: 'timeout' }, autoAction: tsoAutoAction, autoDelay: 0,
};

/** Creates a 1:1 3층 오목 room code and marks this browser as its host. */
export const prepareThreeStoryOmokRoom = () => prepareRoom(THREE_STORY_OMOK_ROOM.channel, THREE_STORY_OMOK_ROOM.storage, 'three-story-omok');
export const useThreeStoryOmokRoom = (code: string, defaultName: string) => useRealtimeRoom(THREE_STORY_OMOK_ROOM, code, defaultName);
