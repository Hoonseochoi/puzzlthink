"use client";

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, Timer } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

// GameHeader's pieces that change when the game is played as a 퍼즐의 탑 floor (useTowerPlay): the back link goes to the
// tower, the title gets the floor number, and the header's own actions (new game, level, updates …) give way to the
// floor's clock. Outside the tower each renders its children unchanged.

export function TowerBackLink({ children }: { children: ReactNode }) {
  const tower = useTowerPlay();
  const en = useLocale() === 'en';
  if (!tower) return <>{children}</>;
  return (
    <Link href="/puzzle-tower" className="flex shrink-0 items-center gap-2 text-sm font-bold text-white/70 hover:text-white">
      <ArrowLeft size={17} /><span className="hidden sm:inline">{en ? 'Puzzle Tower' : '퍼즐의 탑'}</span>
    </Link>
  );
}

export function TowerTitle() {
  const tower = useTowerPlay();
  if (!tower) return null;
  return <span className="mr-2 rounded-md bg-[linear-gradient(135deg,#ffe9a8,#f5b83d)] px-1.5 py-0.5 align-[3px] font-mono text-[11px] font-black text-[#3b2604]">{tower.floor}F</span>;
}

/** The floor's countdown (mm:ss), red in the last 30 seconds. None for a game that shows its own clock: two clocks
 *  with different times left players unsure which one counts. */
export function TowerClock({ className = '' }: { className?: string }) {
  const tower = useTowerPlay();
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!tower) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [tower]);
  if (!tower || !now || tower.ownClock) return null;
  const left = Math.max(0, tower.deadlineAt - now);
  const s = Math.ceil(left / 1000);
  const low = s <= 30;
  return (
    <span data-testid="tower-clock" className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[13px] font-black tabular-nums ${low ? 'animate-pulse bg-[#ff3b4f] text-white' : 'bg-white/10 text-[#ffe9a8]'} ${className}`}>
      <Timer size={13} />{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
    </span>
  );
}

export function TowerActions({ children }: { children: ReactNode }) {
  const tower = useTowerPlay();
  if (!tower) return <>{children}</>;
  return <div className="flex shrink-0 items-center gap-1.5"><TowerClock /></div>;
}
