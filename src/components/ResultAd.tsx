"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale } from 'next-intl';
import { RESULT_EVENT, usePerkTier } from '@/lib/perks';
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

/** How long after the result opens a no-fill may still collapse the box (see .result-ad in globals.css). By then
 *  Google has nearly always answered, and the player has barely read the headline, let alone aimed at 다시 하기. */
const COLLAPSE_MS = 1200;
/** The match result (`result`) opens under a finger that was still playing: its ad comes this long after the panel, so
 *  the last tap of the game cannot land on it (owner, 12/25). */
const MATCH_DELAY_MS = 500;
/** Owner, 12/31: no match-result ad on phones for now. Set to false to bring it back. */
const PHONE_MATCH_AD_OFF = true;
const PHONE = '(max-width: 767px), (pointer: coarse)';
const onPhone = (tell: () => void) => { const m = window.matchMedia(PHONE); m.addEventListener('change', tell); return () => m.removeEventListener('change', tell); };
const usePhone = () => useSyncExternalStore(onPhone, () => window.matchMedia(PHONE).matches, () => true);
const BOX = 'w-[min(300px,calc(100vw-24px))] h-[250px] rounded-xl';

/**
 * The one medium banner (300×250 class) on a game's end screen or on a popup that opens after play (result modal,
 * level clear, ranking / crown / icon celebrations).
 *
 * Owner, 12/19: every game end and every such popup gets a medium-size ad. Owner, 12/20: it takes 다시 하기's place,
 * with 다시 하기 under it ("so people actually see the ad"). Order on every result: headline (and the result itself)
 * → this ad → 다시 하기 / next → the other buttons → records and the rest.
 *
 * - Reuses the existing `result` (multiplayer, AI and room games) and `puzzle` (solo puzzles) units; no new unit.
 * - Fixed 300×250 box (the smallest medium rectangle), centered and reserved before Google answers, so a fill never
 *   moves the buttons under it (no layout shift under a finger). In a modal narrower than that (a 375px phone leaves
 *   ~287px inside MODAL's padding) the box spreads evenly into the card's padding, never past its edge.
 * - Kept tight (owner, 12/20: a big gap puts 다시 하기 too far away and makes the game a chore): 12px and the 광고
 *   label above it, 16px under it, then the button, so on a phone 다시 하기 mostly stays on screen. A parent with its
 *   own gap (space-y, gap) trims the padding (`!pb-…`) so the total stays ~16px. Put nothing that can load late or
 *   move between this and the button under it. Never between two buttons of one row, never over the board, never
 *   during play.
 * - Collapses (padding too) only when Google says no-fill within COLLAPSE_MS of the result opening; a later no-fill
 *   keeps the empty box, so 다시 하기 never jumps up. Shows nothing in the Google Play app, stays visible in 전체 모드
 *   (result units are never focus-hidden).
 * - `delayMs`: the box is reserved at once but the ad is placed only then. The `result` unit waits MATCH_DELAY_MS by
 *   default, `puzzle` does not wait, and 명예의 전당 waits longer (its fireworks are drawn over the card for the first
 *   seconds, and nothing may be drawn over an ad).
 * - While it is mounted, PlayAreaAd renders nothing (useResultAdShown), so a result never shows two ads at once.
 * - 명예의 전당 특전 (src/lib/perks.ts): a member from 500 points sees none; it still counts as shown, so no play-area ad takes its place.
 * - PHONE_MATCH_AD_OFF: on a phone the `result` unit is not placed at all; the space is as small as for those members.
 * - On a 퍼즐의 탑 floor the game's own result screen shows none: the tower's result (TowerResultView, `tower`) carries
 *   the one ad, over the game.
 */
export default function ResultAd({ placement = 'result', tone = 'dark', className = '', tower = false, delayMs = placement === 'result' ? MATCH_DELAY_MS : 0 }: {
  placement?: 'result' | 'puzzle'; tone?: 'light' | 'dark'; className?: string;
  /** The tower's own result screen (the only ResultAd that shows on a tower floor). */
  tower?: boolean;
  /** Place the ad this long after the box appears (the box's space is held from the start). */
  delayMs?: number;
}) {
  const perk = usePerkTier() > 0, phone = usePhone();
  const skip = !!useTowerPlay() && !tower, free = perk || (PHONE_MATCH_AD_OFF && phone && placement === 'result');
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(delayMs <= 0);
  const [late, setLate] = useState(false);
  const locale = useLocale();
  useEffect(() => {
    if (skip) return;
    shown += 1; emit();
    window.dispatchEvent(new Event(RESULT_EVENT));
    return () => { shown = Math.max(0, shown - 1); emit(); };
  }, [skip]);
  useEffect(() => {
    if (skip || delayMs <= 0) return;
    const id = window.setTimeout(() => setOn(true), delayMs);
    return () => window.clearTimeout(id);
  }, [skip, delayMs]);
  useEffect(() => {
    if (skip || !on) return;
    // Past the window: a no-fill no longer collapses the box. One that already came back keeps it collapsed.
    const id = window.setTimeout(() => {
      if (!ref.current?.querySelector('ins.adsbygoogle[data-ad-status="unfilled"]')) setLate(true);
    }, COLLAPSE_MS);
    return () => window.clearTimeout(id);
  }, [skip, on]);
  if (skip) return null;
  if (free) return <div aria-hidden className={`h-3 ${className}`} />; // the ad's own space above the buttons, no more
  return (
    <div ref={ref} data-play-hide="ads" className={`result-ad relative flex w-full flex-col items-center pb-4 pt-3 ${late ? 'ad-late' : ''} ${className}`}>
      {on ? (
        <AdSlot placement={placement} tone={tone} thin size={BOX} className="flex w-full flex-col items-center" />
      ) : (
        // the same height as the label and the box, so placing the ad later moves nothing
        <div aria-hidden className="flex w-full flex-col items-center">
          <p className="invisible mb-1 text-[9px] font-bold uppercase tracking-[0.2em]">{locale === 'ko' ? '광고' : 'Advertisement'}</p>
          <div className={BOX} />
        </div>
      )}
    </div>
  );
}
