"use client";

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Palette } from 'lucide-react';

/**
 * How 벽바둑 and 벽바둑 II are drawn, the player's choice, kept per browser: `new` is the raised land, `old` the flat dark
 * boards from before 12/30 (players asked to have them back). Looks only: the play, the walls' reach and the sounds are
 * the same. The colours are in wallgoTheme.ts, the rest in the last part of wallgo.css ([data-look="old"]).
 */
export type WallLook = 'new' | 'old';
const KEY = 'puzzlthink_wallgo_look';
const listeners = new Set<() => void>();
let picked: WallLook | null = null; // this tab's choice, also where storage is blocked
const read = (): WallLook => { if (picked) return picked; try { return localStorage.getItem(KEY) === 'old' ? 'old' : 'new'; } catch { return 'new'; } };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const useWallLook = () => useSyncExternalStore(subscribe, read, () => 'new' as WallLook);
function setWallLook(look: WallLook) { picked = look; try { localStorage.setItem(KEY, look); } catch { /* this tab only */ } listeners.forEach((f) => f()); }

/** In the header: one tap to the other look, at any moment of a game. */
export function LookSwitch() {
  const t = useTranslations('WallGo'), look = useWallLook(), label = t(look === 'old' ? 'lookToNew' : 'lookToOld');
  return <button type="button" onClick={() => setWallLook(look === 'old' ? 'new' : 'old')} aria-label={label} title={label} data-testid="look-switch"><Palette /></button>;
}

/** The same choice spelled out, among the cards beside the board. */
export function LookCard() {
  const t = useTranslations('WallGo'), look = useWallLook();
  return (
    <section className="wgl-card" data-testid="look-card">
      <h2>{t('look')}</h2>
      <div className="wgl-picks">{(['new', 'old'] as WallLook[]).map((id) => <button key={id} type="button" aria-pressed={look === id} onClick={() => setWallLook(id)}>{t(id === 'old' ? 'lookOld' : 'lookNew')}<small>{t(id === 'old' ? 'lookOldDesc' : 'lookNewDesc')}</small></button>)}</div>
    </section>
  );
}
