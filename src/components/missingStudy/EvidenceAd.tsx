"use client";

// 퍼즐 크라임 (all episodes): the banner shown while the player reads evidence (owner 12/19: "증거 하단이나 곳곳에").
// One thin unit (320x100-style, fixed 100px tall, so nothing jumps when it fills) of the existing 'inline' placement:
//   - under the evidence card viewer, below its 닫기 button, after a wide empty band so a tap meant for the button
//     never lands on the ad;
//   - in the evidence lists, as a full row between groups of cards (EVIDENCE_AD_EVERY), never after the last one;
//   - at the bottom of other calm reading views (EP.2 수첩, EP.3 person file).
// Never inside a lock, puzzle, combine tray, ending or result screen. The padding is on the unit itself (.ad-slot), so
// an unfilled unit collapses with its gap (globals.css).
import AdSlot from '@/components/AdSlot';

/** One list ad after every this many cards: at 375px that is more than a screen of cards apart, so at most one shows. */
export const EVIDENCE_AD_EVERY = { grid: 8, wideGrid: 12, rows: 10 } as const;

/** Whether a list ad goes right after the item at `index` (0-based) of a list of `count`. */
export const adAfter = (index: number, count: number, every: number) => (index + 1) % every === 0 && index + 1 < count;

export default function EvidenceAd({ gap = 'list', className = '' }: {
  /** 'list': a row between cards (24px above and below). 'end': under the last button of a view (a wide band above). */
  gap?: 'list' | 'end'; className?: string;
}) {
  return <AdSlot placement="inline" tone="dark" thin size="w-full h-[100px] rounded-xl" className={`${gap === 'end' ? 'pb-2 pt-16' : 'py-6'} ${className}`} />;
}
