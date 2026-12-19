"use client";

import { type ChRoom, type ChRoomAction, chRoomAuto, createChRoom, reduceChRoom, syncChSeats } from '@/lib/choiceHoldemRoom';
import { type RoomEngine, prepareRoom, useRealtimeRoom } from './useRealtimeRoom';

export const CHOICE_HOLDEM_ROOM: RoomEngine<ChRoom, ChRoomAction> = {
  channel: 'choice-holdem-room', storage: 'puzzlthink_choice_holdem',
  create: (value, host) => (value === 'choice-holdem' ? createChRoom(host) : null),
  // A match under way needs its server match. A match just started (nothing dealt yet) is kept too: an open room starts
  // on the waiting page and the host's relay makes the server match on the room page, so dropping it there sent
  // everyone back to an empty lobby (12/19).
  restorable: (saved) => Array.isArray(saved?.seats) && typeof saved.gid === 'string' && (saved.phase !== 'playing' || !!saved.srv?.match || !saved.game),
  reduce: reduceChRoom, syncSeats: syncChSeats,
  running: (state) => state.phase === 'playing' && !!state.game && state.turnSec > 0,
  timeoutAction: { t: 'timeout' }, autoAction: chRoomAuto, autoDelay: 0,
  // Nothing in the room is secret (the cards are on the server); `redact` only marks it as a game whose host may not be
  // replaced mid-match: the server's host key leaves with a host who goes away, so the room goes back to the lobby.
  redact: (state) => state,
  resume: () => null,
};

/** Creates a 초이스 홀덤 room code (2–4 players) and marks this browser as its host. */
export const prepareChoiceHoldemRoom = () => prepareRoom(CHOICE_HOLDEM_ROOM.channel, CHOICE_HOLDEM_ROOM.storage, 'choice-holdem');
export const useChoiceHoldemRoom = (code: string, defaultName: string) => useRealtimeRoom(CHOICE_HOLDEM_ROOM, code, defaultName);
