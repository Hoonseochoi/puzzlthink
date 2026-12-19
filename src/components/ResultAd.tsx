"use client";

import { useEffect, useSyncExternalStore } from 'react';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import AdSlot from './AdSlot';

// How many ResultAds are on the page. While one is, PlayAreaAd steps aside (one ad per screen): a result panel or
// popup and the play-area unit under the board would otherwise share the screen. Same as the logic puzzles and
// 슬리더링크 already did by hand (their PlayAreaAd shows only while playing).
let shown = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** True while a ResultAd is mounted anywhere on the page. */
export function useResultAdShown(): boolean {
  return useSyncExternalStore(subscribe, () => shown > 0, () => false);
}

/**
 * ResultAd in PlayAreaAd's place (a direct child of the game's two-column play grid, after the board column): for
 * result popups that sit on the board and cannot hold an ad, and for room results. 80px on top of the band makes the
 * 200px PlayAreaAd keeps from the board; under both columns from lg.
 */
export const RESULT_AD_PLAY_SPOT = 'pt-20 lg:order-last lg:col-span-full';

/**
 * The one medium banner (300×250 class) on a game's end screen or on a popup that opens after play (result modal,
 * level clear, ranking / crown / icon celebrations). Owner, 12/19: every game end and every such popup gets a
 * medium-size ad.
 *
 * - Reuses the existing `result` (multiplayer, AI and room games) and `puzzle` (solo puzzles) units; no new unit.
 * - Fixed box (300–336px wide, 250px tall, centered), so a late fill never moves the result or its buttons, and
 *   Google can always serve a 300×250. In a modal narrower than that (a 375px phone leaves ~287px inside MODAL's
 *   padding) the box spreads evenly into the card's padding, never past its edge, so an overflow-hidden card
 *   doesn't clip it.
 * - Opens with AdSlot's empty band (120px, the result-unit gap) and the 광고 label, so the ad sits well clear of
 *   the buttons above it. Place it AFTER the last button of the screen (다시 하기 / 홈 / 공유…), never between
 *   buttons, never over the board. In a modal it goes at the end of the scrollable body, so the close button and
 *   the actions stay at the top, reachable without scrolling past the ad.
 * - 40px under it (pb-10), so at the end of a scrolled modal it never sits on the fixed 축소 bar of 전체 모드 or on
 *   the next control below.
 * - Collapses with its band when Google sends no ad, shows nothing in the Google Play app, and stays visible in
 *   전체 모드 (result units are never focus-hidden).
 * - While it is mounted, PlayAreaAd renders nothing (useResultAdShown), so a result never shows two ads at once.
 * - On a 퍼즐의 탑 floor the game's own result screen shows none: the tower's result (TowerResultView, `tower`) carries
 *   the one ad, over the game.
 */
export default function ResultAd({ placement = 'result', tone = 'dark', className = '', tower = false }: {
  placement?: 'result' | 'puzzle'; tone?: 'light' | 'dark'; className?: string;
  /** The tower's own result screen (the only ResultAd that shows on a tower floor). */
  tower?: boolean;
}) {
  const skip = !!useTowerPlay() && !tower;
  useEffect(() => {
    if (skip) return;
    shown += 1; emit();
    return () => { shown = Math.max(0, shown - 1); emit(); };
  }, [skip]);
  if (skip) return null;
  return (
    <AdSlot
      placement={placement}
      tone={tone}
      size="w-full min-w-[min(300px,calc(100vw-24px))] max-w-[336px] h-[250px] rounded-xl"
      className={`flex w-full flex-col items-center pb-10 ${className}`}
    />
  );
}
