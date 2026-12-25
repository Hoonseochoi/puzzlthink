"use client";

import { useCallback, useSyncExternalStore } from 'react';
import { BUILT_AT, GALAXY_FROM, GALAXY_UNTIL, type SeasonId, seasonAt } from './season';

// One timer for the next season's start, shared by everything on the page, so an open tab changes over by itself.
const DAY = 86_400_000;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
const tell = () => { subs.forEach((f) => f()); arm(); };
const onVisible = () => { if (document.visibilityState === 'visible') tell(); };
function arm() {
  clearTimeout(timer);
  timer = undefined;
  const next = [GALAXY_FROM, GALAXY_UNTIL].find((t) => t > Date.now());
  if (next && subs.size) timer = setTimeout(tell, Math.min(DAY, next - Date.now() + 50)); // a longer wait than ~24 days would fire at once
}
/** Calls back when a season starts (and when the tab comes back into view: timers sleep with it). */
export function subscribeSeason(cb: () => void) {
  subs.add(cb);
  if (subs.size === 1) { document.addEventListener('visibilitychange', onVisible); arm(); }
  return () => {
    subs.delete(cb);
    if (!subs.size) { clearTimeout(timer); timer = undefined; document.removeEventListener('visibilitychange', onVisible); }
  };
}

const now = () => seasonAt(Date.now());
const stored = () => seasonAt(BUILT_AT);

/** The season on the player's clock; on the server and while hydrating, the one the stored page was built in. */
export const useSeason = (): SeasonId | null => useSyncExternalStore(subscribeSeason, now, stored);

/** Whether `ms` (a season's start) has come, with the same care for stored pages. */
export const useAfter = (ms: number): boolean => useSyncExternalStore(subscribeSeason, () => Date.now() >= ms, () => BUILT_AT >= ms);

/** The puzzles that dress up for a season (catalog ids). */
const SEASON_GAMES: ReadonlySet<string> = new Set(['slitherlink', 'masyu', 'colorlink', 'onestroke', 'starbattle', 'binairo', 'nonogram', 'hexslither']);

/** The season's frame of a game's home card, if it has one now. */
export function useSeasonCards() {
  const season = useSeason();
  return useCallback((id: string) => (season && SEASON_GAMES.has(id) ? season : null), [season]);
}
