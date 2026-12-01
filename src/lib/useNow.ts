"use client";

import { useSyncExternalStore } from 'react';

/**
 * One shared clock for the race countdowns: the time in ms, refreshed every 15 seconds (and whenever the tab comes
 * back into view), so a board or a home card follows the week over at its deadline without a reload.
 * 0 on the server and during hydration: show nothing time-dependent until it is a real time.
 */
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();
const tick = () => { now = Date.now(); subs.forEach((f) => f()); };
const onVisible = () => { if (document.visibilityState === 'visible') tick(); };

function subscribe(cb: () => void) {
  subs.add(cb);
  if (!timer) {
    now = Date.now();
    timer = setInterval(tick, 15_000);
    document.addEventListener('visibilitychange', onVisible);
  }
  return () => {
    subs.delete(cb);
    if (!subs.size && timer) { clearInterval(timer); timer = undefined; document.removeEventListener('visibilitychange', onVisible); }
  };
}
const snapshot = () => now || (now = Date.now());

export function useNow(): number {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}

/** What is left until `ends` (ms), for a countdown: whole days and hours, or hours and minutes under a day. null once it has passed. */
export function timeLeft(ends: number, at: number): { d: number; h: number; m: number } | null {
  const ms = ends - at;
  if (!(ms > 0)) return null;
  if (ms >= 86_400_000) return { d: Math.floor(ms / 86_400_000), h: Math.floor((ms % 86_400_000) / 3_600_000), m: 0 };
  const min = Math.ceil(ms / 60_000);
  if (min >= 1440) return { d: 1, h: 0, m: 0 };
  return { d: 0, h: Math.floor(min / 60), m: min % 60 };
}
