import { useSyncExternalStore } from 'react';
import type { PlayOption } from '../gameModes';

/**
 * 블록쌓기's mode switch (기본 / 유리 블록), shared by the entry screen (description, ranking, start buttons) and the
 * game. The URL is the source: ?v=glass is 유리 블록, anything else 기본 (/block-stack-glass redirects to ?v=glass).
 */
export type BlockMode = 'blockstack' | 'blockglass';

const listeners = new Set<() => void>();
const read = (): BlockMode => (new URLSearchParams(window.location.search).get('v') === 'glass' ? 'blockglass' : 'blockstack');
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => { listeners.delete(fn); window.removeEventListener('popstate', fn); };
};

/** The mode picked on this page (기본 while the server renders). */
export const useBlockMode = () => useSyncExternalStore(subscribe, read, (): BlockMode => 'blockstack');
export const readBlockMode = read;

/** A switch made inside the game: the back button returns to the entry screen's older URL, which should follow it. */
let pickedInGame: BlockMode | null = null;
export const takePickedInGame = () => { const m = pickedInGame; pickedInGame = null; return m; };

/** Switch modes: the URL keeps it (so a reload or a share lands on the same mode). */
export function setBlockMode(mode: BlockMode, inGame = false) {
  pickedInGame = inGame ? mode : null;
  const url = new URL(window.location.href);
  if (mode === 'blockglass') url.searchParams.set('v', 'glass'); else url.searchParams.delete('v');
  url.searchParams.delete('board'); // a map link belongs to one mode
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  listeners.forEach((fn) => fn());
}

const BASE_START: PlayOption[] = [{ label: 'blockNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'blockBasePractice', query: 'mode=practice' }];
const GLASS_START: PlayOption[] = [{ label: 'blockGlassNew', query: 'mode=challenge&v=glass' }, { label: 'logicBeat', query: 'mode=beat&v=glass' }, { label: 'blockGlassPractice', query: 'mode=practice&v=glass' }];
export const BLOCK_BASE_START = BASE_START;

/** The entry screen's ways to start in the picked mode; the bottom bar starts the first one (a new map) at once. */
export function useBlockStackStart(): { ai: PlayOption[]; bar: string } {
  return useBlockMode() === 'blockglass' ? { ai: GLASS_START, bar: 'blockStartGlass' } : { ai: BASE_START, bar: 'blockStartBase' };
}
