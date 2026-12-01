"use client";

import {
  type GsbRoom, type GsbRoomAction, createGsbRoom, gsbAutoAction, gsbRoomSecret, redactGsbRoom, reduceGsbRoom, syncGsbSeats, withGsbRoomSecret,
} from '@/lib/goldSilverBronzeRoom';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

export const GOLD_SILVER_BRONZE_ROOM: RoomEngine<GsbRoom, GsbRoomAction> = {
  channel: 'gold-silver-bronze-room', storage: 'puzzlthink_gold_silver_bronze',
  create: (value, host) => (value === 'gold-silver-bronze' ? createGsbRoom(host) : null),
  // A room saved before the stones moved to the server (host-run, with AI seats) is not restored mid-game.
  restorable: (saved) => Array.isArray(saved?.seats) && typeof saved.size === 'number' && Array.isArray(saved.persona) && (saved.phase !== 'playing' || !!saved.srv),
  reduce: reduceGsbRoom, syncSeats: syncGsbSeats,
  running: (state) => state.phase === 'playing' && !state.solo && !state.local && state.turnSec > 0,
  timeoutAction: { t: 'timeout' }, autoAction: gsbAutoAction, autoDelay: 0,
  redact: redactGsbRoom, privateFor: gsbRoomSecret, withPrivate: withGsbRoomSecret,
  // A guest's stones are read by the host only.
  sealed: (action) => action.t === 'place',
  // The stones are on the server, but its host key leaves with a host who goes away mid-match: back to the lobby.
  resume: () => null,
};

/** Creates a 금은동 room code (2–4 players) and marks this browser as its host. */
export const prepareGoldSilverBronzeRoom = () => prepareRoom(GOLD_SILVER_BRONZE_ROOM.channel, GOLD_SILVER_BRONZE_ROOM.storage, 'gold-silver-bronze');
export const useGoldSilverBronzeRoom = (code: string, defaultName: string) => useRealtimeRoom(GOLD_SILVER_BRONZE_ROOM, code, defaultName);
