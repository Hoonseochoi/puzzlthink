"use client";

import { lazy, Suspense } from 'react';
import type { GameId } from '@/lib/gameCatalog';

const GameIconArt = lazy(() => import('./GameIconArt'));

/** A game's home-card picture as a 48px rounded icon (the same art as the home and game list cards). */
export default function GamePlayIcon({ id, title }: { id: GameId; title: string }) {
  return (
    <span aria-hidden className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[13px] bg-[#17201e] ring-1 ring-white/15 shadow-[0_3px_10px_rgba(0,0,0,.35)]">
      <Suspense fallback={null}><GameIconArt id={id} title={title} /></Suspense>
    </span>
  );
}
