"use client";

import { useState } from 'react';
import AdSlot from '@/components/AdSlot';
import SideStickyAd from '@/components/SideStickyAd';

/**
 * The one ad on a solo puzzle's lobby (슬리더링크, the logic puzzles, 안개 슬리더): where a signed-in player reads the map
 * ranking and decides on the next map. Before this the lobby had none; PlayAreaAd takes over under the board, and
 * exactly one of the two is ever on the page.
 *
 * - Render it only while no board is open and the player is signed in, as a direct child of the lobby's `relative`
 *   column (its grid), between the main column and the ranking: it unmounts when a run starts, so it is never near a
 *   board or in a timed run. Both forms are hidden in 전체 모드.
 * - Phones (`mobile`, the 새로운 맵 tab only): a small 320x100 banner, 150px+ under the start button, and clear of the
 *   ranking's 도전 buttons below. The 맵 뺏기 tab gets none there: under its long list of maps it would not be seen.
 * - Desktop: nothing in the page; a 160x600 in the window's empty right margin, where it fits (SideStickyAd `clear`).
 * - `starting`: a map is being fetched. Opened from the lobby, the ad just stays until the board is up. Opened from a
 *   result (다음 맵), the lobby only flashes by, so an ad that would first appear then is left out.
 * - Units: `lobby` (an existing unit that had no place since 12/21) and `stickySide`. No new AdSense unit.
 */
export default function PuzzleLobbyAd({ mobile, tone = 'dark', starting = false }: { mobile: boolean; tone?: 'light' | 'dark'; starting?: boolean }) {
  const [on, setOn] = useState(!starting);
  if (!on && !starting) setOn(true);
  if (!on) return null;
  return <>
    {mobile && <AdSlot placement="lobby" tone={tone} thin size="mx-auto w-[320px] max-w-full h-[100px]" className="pb-[90px] pt-[100px] lg:hidden" />}
    <SideStickyAd clear tone={tone} />
  </>;
}
