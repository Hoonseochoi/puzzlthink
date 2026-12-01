"use client";

// 금은동 rooms in the browser: the host's relay to the server that holds the stones, and each player's own seat (key,
// pouch, placing, showing their hand). See src/lib/goldSilverBronzeRoom.ts for the room side.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Stones, inHand } from '@/lib/goldSilverBronze';
import { type GsbRoom, type GsbRoomAction, gsbServerRoom } from '@/lib/goldSilverBronzeRoom';
import { type GsbMine, type GsbRelayMemory, GSB_API, gsbHostStep, gsbMine, gsbPlace, gsbReveal, gsbSeatKey } from '@/lib/goldSilverBronzeServer';

const TICK_MS = 900;

/**
 * Host only: makes the server match, opens each round, and turns what the server says into room actions — a weight
 * when the seat to play has put stones (with the kill-weight check after the first player), the lightest legal hand
 * when a seat's clock runs out, and the shown hands at a showdown.
 */
export function useGsbHostRelay(room: GsbRoom | null, isHost: boolean, dispatch: (a: GsbRoomAction) => void) {
  const roomRef = useRef(room);
  useEffect(() => { roomRef.current = room; }, [room]);
  const busy = useRef(false);
  const mem = useRef<GsbRelayMemory>({ dealing: null, opened: '', autoAsked: '' });
  const on = isHost && !!room && room.phase === 'playing' && gsbServerRoom(room);
  useEffect(() => {
    if (!on) return;
    const tick = () => gsbHostStep(roomRef.current, GSB_API, mem.current, dispatch);
    const id = window.setInterval(() => {
      if (busy.current) return;
      busy.current = true;
      tick().finally(() => { busy.current = false; });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [on, dispatch]);
}

export type GsbSeatProblem = 'taken' | 'offline' | 'refused' | null;

/** My seat on the server: its key, my pouch, putting stones, and showing my hand when a showdown comes. */
export function useGsbSeat(room: GsbRoom | null, mySeat: number | null) {
  const server = !!room && gsbServerRoom(room);
  const match = server ? room?.srv?.match ?? null : null;
  const [key, setKey] = useState<string | null>(null);
  const [mine, setMine] = useState<GsbMine | null>(null);
  const [problem, setProblem] = useState<GsbSeatProblem>(null);
  const [pending, setPending] = useState(false);
  const revealed = useRef('');
  const g = room?.game ?? null;

  useEffect(() => {
    if (!match || mySeat === null) return;
    let alive = true;
    gsbSeatKey(match, mySeat).then((k) => { if (!alive) return; setKey(k); setProblem(k ? null : 'taken'); });
    return () => { alive = false; };
  }, [match, mySeat]);

  const refreshKey = g ? `${g.round}-${g.phase}-${g.placeIdx}-${g.history.length}` : '';
  const refresh = useCallback(async () => {
    if (!match || mySeat === null || !key) return;
    const res = await gsbMine(match, mySeat, key);
    if (res.data) setMine(res.data);
  }, [match, mySeat, key]);
  useEffect(() => { const id = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(id); }, [refresh, refreshKey]);

  // A showdown: show my own hand (only I can), once per round.
  useEffect(() => {
    if (!match || mySeat === null || !key || !g || g.phase !== 'reveal' || !inHand(g).includes(mySeat)) return;
    const rk = `${match}-${g.round}`;
    if (revealed.current === rk) return;
    revealed.current = rk;
    void gsbReveal(match, g.round, mySeat, key);
  }, [match, mySeat, key, g]);

  const place = useCallback(async (hand: Stones) => {
    if (!match || mySeat === null || !key || !g) { setProblem(key ? 'offline' : 'taken'); return false; }
    setPending(true);
    // The host opens each round on the server a moment after it starts: a placement that comes first waits for it.
    let res = await gsbPlace(match, g.round, mySeat, key, hand);
    for (let i = 0; i < 8 && res.error?.includes('round'); i++) {
      await new Promise((ok) => window.setTimeout(ok, 700));
      res = await gsbPlace(match, g.round, mySeat, key, hand);
    }
    setPending(false);
    if (res.error) { setProblem(res.error === 'offline' || res.error === 'network' ? 'offline' : 'refused'); return false; }
    setProblem(null);
    void refresh();
    return true;
  }, [match, mySeat, key, g, refresh]);

  return { server, ready: !!key, mine, place, pending, problem };
}

/** The room as I see it: my own pouch and this round's hand put back into my seat (nobody else's). */
export function useRoomWithMine(room: GsbRoom | null, mySeat: number | null, mine: GsbMine | null) {
  return useMemo(() => {
    const g = room?.game;
    if (!room || !g || !g.blind || mySeat === null || !mine || !g.players[mySeat]) return room;
    const hand = mine.hands.find((h) => h.round === g.round);
    const live = g.phase === 'place' || g.phase === 'betting' || g.phase === 'reveal';
    const players = g.players.map((p, i) => (i === mySeat
      ? { ...p, stones: { gold: mine.gold, silver: mine.silver, bronze: mine.bronze }, placed: live && hand && p.placedWeight !== null ? { gold: hand.gold, silver: hand.silver, bronze: hand.bronze } : p.placed }
      : p));
    return { ...room, game: { ...g, players } };
  }, [room, mySeat, mine]);
}
