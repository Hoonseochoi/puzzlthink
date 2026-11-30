// Pictures the server keeps for some cards (ms_art): asked for once per run and card, kept in memory and in this tab's
// session storage, so opening a card again (or reloading) does not ask again.
import { createContext } from 'react';
import { msArt } from './client';

/** Gives a card's picture as a data URL, or null (not held, none, offline). Provided by the game; absent elsewhere. */
export type CardArtLoader = (card: string) => Promise<string | null>;
export const CardArtContext = createContext<CardArtLoader | null>(null);

const memory = new Map<string, Promise<string | null>>();
const KEY = (run: string, card: string) => `puzzlthink:crime-art:${run}:${card}`;

export function cardArtLoader(run: string): CardArtLoader {
  return (card) => {
    const k = KEY(run, card);
    const hit = memory.get(k);
    if (hit) return hit;
    const p = (async () => {
      try { const saved = sessionStorage.getItem(k); if (saved) return saved; } catch { /* storage off */ }
      const { data } = await msArt(run, card);
      if (!data?.ok || !data.data) { memory.delete(k); return null; }
      const url = `data:${data.mime ?? 'image/webp'};base64,${data.data}`;
      try { sessionStorage.setItem(k, url); } catch { /* full: memory only */ }
      return url;
    })();
    memory.set(k, p);
    return p;
  };
}
