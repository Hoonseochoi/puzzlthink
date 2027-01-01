"use client";

// Mounted once in the layout. In a friend room it takes this browser to the new room when everyone moves on
// (src/lib/roomNext.ts), and brings in the pop-ups of 「다른 게임 고르기」 (RoomNextLayer) once a match is over or one of them
// has something to show; every other page loads nothing. The trip itself does not wait for that code: a phone that lost
// its connection at that moment still goes as soon as it is back.
import { type ComponentType, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { type RoomNext as Snap, targetHref } from '@/lib/roomNext';
import { leaveGame } from './focus/focusStore';
import { useRoomNext } from './RoomAgain';

/** The change of page did not get through by now (a slow or broken load): load the new room outright. */
const RELOAD_MS = 6000;
const RETRY_MS = 3000;

export default function RoomNext() {
  const snap = useRoomNext();
  const router = useRouter();
  const locale = useLocale();
  const [Layer, setLayer] = useState<ComponentType<{ snap: Snap }> | null>(null);

  const waiting = !!snap?.arrived && snap.phase === 'none';
  // Kept while a friend match is over, so the picker opens at once and the notice is there when it is needed.
  const due = !!snap && (!!snap.moving || !!snap.left || waiting || (snap.on && snap.phase === 'over'));
  useEffect(() => {
    if (!due || Layer) return;
    let alive = true;
    let timer = 0;
    const load = () => { import('./RoomNextLayer').then((m) => { if (alive) setLayer(() => m.default); }, () => { if (alive) timer = window.setTimeout(load, RETRY_MS); }); };
    load();
    return () => { alive = false; window.clearTimeout(timer); };
  }, [due, Layer]);

  const href = snap?.moving?.stage === 'go' && snap.moving.target ? targetHref(snap.moving.target) : null;
  useEffect(() => {
    if (!href) return;
    let timer = 0;
    const outright = () => {
      if (window.location.pathname.endsWith(href)) return;
      if (navigator.onLine) window.location.replace(`/${locale}${href}`); else window.addEventListener('online', outright, { once: true });
    };
    const go = () => { leaveGame(() => router.replace(href)); timer = window.setTimeout(outright, RELOAD_MS); };
    if (navigator.onLine) go(); else window.addEventListener('online', go, { once: true });
    return () => { window.clearTimeout(timer); window.removeEventListener('online', go); window.removeEventListener('online', outright); };
  }, [href, router, locale]);

  return due && Layer ? <Layer snap={snap} /> : null;
}
