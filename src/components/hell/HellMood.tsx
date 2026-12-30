"use client";

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import Eclipse from './Eclipse';
import './hell.css';

// Whether a 매우 어려움 game is on screen. Each hell game says so with useHellMood; GameGate draws the frame.
let on = 0;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Call in a hell game with whether the running match is against the 매우 어려움 AI. */
export function useHellMood(active: boolean) {
  useEffect(() => {
    if (!active) return;
    on++; tell();
    return () => { on--; tell(); };
  }, [active]);
}

/** Is a 매우 어려움 game on screen? */
export const useHellOn = () => useSyncExternalStore(subscribe, () => on > 0, () => false);

/** The 매우 어려움 AI's face on the player plate: the burning stone. */
export function HellFace() {
  return <span className="grid h-9 w-9 shrink-0 place-items-center"><Eclipse size={20} /></span>;
}

/** The stone opens its eyes over the board for a moment as a 매우 어려움 game begins, then it is gone. */
function Entrance() {
  const t = useTranslations('Hell');
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div className="hx-enter" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setDone(true); }}>
      <Eclipse size="clamp(96px, 27vw, 150px)" />
      <b className="hx-title">{t('title')}</b>
    </div>
  );
}

/** While playing 매우 어려움: the entrance, then fire along the screen's edges. Takes no taps. */
export default function HellMood() {
  return useHellOn() ? <div className="hx-mood" aria-hidden><i /><i /><Entrance /></div> : null;
}
