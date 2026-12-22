"use client";

// 퍼즐띵크 큐브: what the finger does next, drawn over the cube: the 3×3 touch grid, one zone lit, and an arrow that
// moves the way the finger should. Used by the tutorial and the guide. Never takes a touch itself.
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, RotateCw, type LucideIcon } from 'lucide-react';
import type { Act } from '@/lib/cube/guide';
import { moveFace, moveQ } from '@/lib/cube/engine';

export type Dir = 'left' | 'right' | 'up' | 'down';
export type Swipe = { zone: 'top' | 'bottom' | 'left' | 'right' | 'centre'; dir: Dir; twice?: boolean } | { zone: 'front'; dir: 'cw' | 'ccw'; twice?: boolean };
const FLIP: Record<Dir, Dir> = { left: 'right', right: 'left', up: 'down', down: 'up' };

/** The swipe that makes an act (null: the back, which a finger cannot reach). */
export function swipeOf(a: Act): Swipe | null {
  if (a.kind === 'view') return { zone: 'centre', dir: a.face === 0 ? (a.q === 1 ? 'left' : 'right') : a.q === 1 ? 'up' : 'down' };
  const f = moveFace(a.move), q = moveQ(a.move), ccw = q === 3, twice = q === 2;
  if (f === 2) return { zone: 'front', dir: ccw ? 'ccw' : 'cw', twice };
  const way = ({ 0: ['top', 'left'], 3: ['bottom', 'right'], 1: ['right', 'up'], 4: ['left', 'down'] } as Record<number, ['top' | 'bottom' | 'left' | 'right', Dir]>)[f];
  return way ? { zone: way[0], dir: ccw ? FLIP[way[1]] : way[1], twice } : null;
}

const ZONE: Record<string, string> = { top: 'inset-x-0 top-0 h-1/3', bottom: 'inset-x-0 bottom-0 h-1/3', left: 'inset-y-0 left-0 w-1/3', right: 'inset-y-0 right-0 w-1/3', centre: 'left-1/3 top-1/3 h-1/3 w-1/3', front: 'left-1/3 top-1/3 h-1/3 w-1/3' };
const ICON: Record<Dir | 'cw' | 'ccw', LucideIcon> = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown, cw: RotateCw, ccw: RotateCcw };

export function ZoneLines({ faint = false }: { faint?: boolean }) {
  const line = `absolute border-current ${faint ? 'opacity-[.13]' : 'opacity-35'} border-dashed`;
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden data-cube-zones>
      <i className={`${line} inset-x-0 top-1/3 border-t-2`} /><i className={`${line} inset-x-0 top-2/3 border-t-2`} />
      <i className={`${line} inset-y-0 left-1/3 border-l-2`} /><i className={`${line} inset-y-0 left-2/3 border-l-2`} />
    </div>
  );
}

export function SwipeHint({ swipe, soft = false, foot = 0 }: { swipe: Swipe; soft?: boolean; foot?: number }) {
  const Icon = ICON[swipe.dir];
  // on the outer rim of its zone, so the cube itself stays in sight
  const spot = { top: 'items-center justify-center pt-10', bottom: 'items-center justify-center pb-6', left: 'items-center justify-start pl-3 md:justify-end', right: 'items-center justify-end pr-3 md:justify-start', centre: 'items-center justify-center', front: 'items-center justify-center' }[swipe.zone];
  // `foot`: a panel of this height covers the bottom; the arrow sits just above it
  const above = foot && swipe.zone === 'bottom' ? { alignItems: 'flex-end', bottom: foot + 4, paddingBottom: 0 } : undefined;
  return (
    <div style={above} className={`pointer-events-none absolute ${ZONE[swipe.zone]} flex ${spot} ${soft ? '' : 'pc-zone'}`} aria-hidden data-cube-hint={`${swipe.zone}-${swipe.dir}${swipe.twice ? '-2' : ''}`}>
      <span className={`pc-swipe pc-swipe-${swipe.dir} relative grid h-14 w-14 place-items-center rounded-full bg-[#e8337a] text-white shadow-[0_8px_24px_rgba(232,51,122,.45)] ring-4 ring-white/70`}>
        <Icon size={28} strokeWidth={3.2} />
        {swipe.twice && <b className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-[#1b2436] px-1 text-[12px] font-black">×2</b>}
      </span>
    </div>
  );
}
