"use client";

import { type CSSProperties, useCallback, useSyncExternalStore } from 'react';
import { accentVars } from '@/components/ui/gameUi';

/**
 * The Christmas look for the logic puzzles (슬리더링크 has its own theme table in slitherTheme.ts).
 * It is on by default until the season ends, each player can switch it off (kept per browser), and it goes away by
 * itself afterwards. Looks only: a board must never show more about the answer than its everyday look does.
 */
export const XMAS_LOGIC: ReadonlySet<string> = new Set(['masyu', 'colorlink', 'onestroke', 'starbattle', 'binairo', 'nonogram', 'hexslither']);
/** The home cards wearing the candy-cane frame (catalog ids). */
const XMAS_CARDS: ReadonlySet<string> = new Set(['slitherlink', ...XMAS_LOGIC]);

const SEASON_END = Date.UTC(2026, 11, 31, 15); // 2027-01-01 00:00 KST
const KEY = 'puzzlthink_xmas';
const EVENT = 'puzzlthink-xmas';

/** Shared board colours: warm paper in a pine frame, fairy lights in turn. */
export const XMAS = {
  paper: '#fffaf0', grid: '#dbe6dc', dot: '#9dbcab', cross: '#8fa3b3', pine: '#1e6b47', pineDark: '#123f2a', red: '#d7263d', gold: '#ffc23d',
  bulbs: ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'],
} as const;
/** The pine frame round a board (a ring outside the board, so cells keep their size). */
export const XMAS_FRAME = '0 0 0 5px #1f6b47, 0 0 0 6.5px rgba(255,214,107,.75), 0 18px 50px rgba(0,0,0,.45)';

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
};
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const inSeason = () => Date.now() < SEASON_END;
const isOff = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
const yes = () => true, no = () => false;

/** The season for one logic game: `available` shows the switch, `on` draws the theme, `motion` lets it move. */
export function useXmas(game: string) {
  const season = useSyncExternalStore(subscribe, inSeason, yes);
  const off = useSyncExternalStore(subscribe, isOff, no);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, no);
  const setOn = useCallback((on: boolean) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } window.dispatchEvent(new Event(EVENT)); }, []);
  const available = season && XMAS_LOGIC.has(game);
  const on = available && !off;
  return { available, on, setOn, motion: on && !reduced };
}

/** Which home cards are in their Christmas frame now. */
export function useXmasCards() {
  const season = useSyncExternalStore(subscribe, inSeason, yes);
  return useCallback((id: string) => season && XMAS_CARDS.has(id), [season]);
}

/** The page behind a festive board: a night-green sky with a red glow. The game keeps its own accent. */
export const xmasShell = (accent: string, ink: string): CSSProperties => ({
  ...accentVars(accent, ink),
  backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 12%, rgba(255, 214, 107, .12), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 105%, rgba(226, 60, 82, .24), transparent 70%), linear-gradient(180deg, #0c1d19 0%, #0a1411 55%, #0d0f14 100%)',
});
