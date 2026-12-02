"use client";

// 초이스 홀덤 rooms in the browser: the host's relay to the server that holds the cards, and each player's own seat (key,
// own cards, laying the split as the cutter, taking a split card, showing the hand). See src/lib/choiceHoldemRoom.ts.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cmInHand } from '@/lib/choiceHoldemMulti';
import type { ChRoom, ChRoomAction } from '@/lib/choiceHoldemRoom';
import { type ChMine, CH_API, chHostStep, chLay, chMine, chPick, chReveal, chSeatKey, newRelayMemory } from '@/lib/choiceHoldemServer';

const TICK_MS = 900;

/** Host only: makes the server match, deals, deals the split, and turns what the server says into room actions. */
export function useChHostRelay(room: ChRoom | null, isHost: boolean, dispatch: (a: ChRoomAction) => void) {
  const roomRef = useRef(room);
  useEffect(() => { roomRef.current = room; }, [room]);
  const busy = useRef(false);
  const mem = useRef(newRelayMemory());
  const on = isHost && !!room && room.phase === 'playing';
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => {
      if (busy.current) return;
      busy.current = true;
      chHostStep(roomRef.current, CH_API, mem.current, dispatch).finally(() => { busy.current = false; });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [on, dispatch]);
}

export type ChSeatProblem = 'taken' | 'offline' | 'refused' | null;

/** My seat on the server: its key, my cards (and the split cards when I cut), laying, taking, and showing my hand. */
export function useChSeat(room: ChRoom | null, mySeat: number | null) {
  const match = room?.phase === 'playing' || room?.phase === 'finished' ? room?.srv.match ?? null : null;
  const [key, setKey] = useState<string | null>(null);
  const [mine, setMine] = useState<ChMine | null>(null);
  const [problem, setProblem] = useState<ChSeatProblem>(null);
  const [pending, setPending] = useState(false);
  const revealed = useRef('');
  const g = room?.game ?? null;

  useEffect(() => {
    if (!match || mySeat === null) return;
    let alive = true;
    chSeatKey(match, mySeat).then((k) => { if (!alive) return; setKey(k); setProblem(k ? null : 'taken'); });
    return () => { alive = false; };
  }, [match, mySeat]);

  const refreshKey = g ? `${g.round}-${g.phase}-${g.split?.took.filter((x) => x !== null).length ?? 0}` : '';
  const refresh = useCallback(async () => {
    if (!match || mySeat === null || !key) return;
    const res = await chMine(match, mySeat, key);
    if (res.data !== undefined) setMine(res.data);
  }, [match, mySeat, key]);
  useEffect(() => { const id = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(id); }, [refresh, refreshKey]);
  // The cards are dealt a moment after a round starts: ask again until this round's card is here.
  useEffect(() => {
    if (!g || !key || g.phase === 'over' || (mine && mine.round === g.round && mine.cards.length > 0)) return;
    const id = window.setInterval(() => { void refresh(); }, 1200);
    return () => window.clearInterval(id);
  }, [g, key, mine, refresh]);

  // A showdown: show my own hand (only I can), once per round.
  useEffect(() => {
    if (!match || mySeat === null || !key || !g || g.phase !== 'reveal' || !cmInHand(g).includes(mySeat)) return;
    const rk = `${match}-${g.round}`;
    if (revealed.current === rk) return;
    revealed.current = rk;
    void chReveal(match, g.round, mySeat, key);
  }, [match, mySeat, key, g]);

  const run = useCallback(async (call: () => Promise<{ error: string | null }>) => {
    setPending(true);
    const res = await call();
    setPending(false);
    if (res.error) { setProblem(res.error === 'offline' || res.error === 'network' ? 'offline' : 'refused'); return false; }
    setProblem(null);
    void refresh();
    return true;
  }, [refresh]);
  const lay = useCallback((up: boolean[]) => (match && mySeat !== null && key && g ? run(() => chLay(match, g.round, mySeat, key, up)) : Promise.resolve(false)), [match, mySeat, key, g, run]);
  const pick = useCallback((idx: number) => (match && mySeat !== null && key && g ? run(() => chPick(match, g.round, mySeat, key, idx)) : Promise.resolve(false)), [match, mySeat, key, g, run]);

  /** My cards this round (none until dealt). */
  const cards = mine && g && mine.round === g.round ? mine.cards : [];
  const splitCards = mine && g && mine.round === g.round ? mine.split : null;
  return { ready: !!key, cards, splitCards, lay, pick, pending, problem };
}
