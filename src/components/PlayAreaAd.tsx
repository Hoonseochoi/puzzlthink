"use client";

import AdSlot from '@/components/AdSlot';
import { useResultAdShown } from '@/components/ResultAd';
import { useAdTrial } from '@/lib/adTrial';
import PlayExtraAds, { PlayBottomAd } from '@/components/PlayExtraAds';

/**
 * The one display ad under a game's play area (the board and its controls), before whatever follows it
 * (ranking, tips, chat, rules). Uses the existing `inline` unit; it stays visible in 전체 모드.
 *
 * Accidental-click guard: Google asks for ads at least 150px from game content; the unit carries 200px of empty
 * top padding (12/18: this unit drew half of all clicks at a fifth of the others' viewability, so a margin above the
 * minimum) (the 광고 label sits under it, then the ad), and 120px of empty bottom padding: in several games the side
 * panel right under it starts with buttons (mode and difficulty pickers, sound, tips), which sat 33–60px below the ad
 * on phones (12/21 audit at 375px); with the band they are 150px or more away. Put it directly after the last control
 * a player uses while playing; never between the board and its controls, never over the board, never fixed or sticky.
 *
 * Desktop rule (same everywhere): where a side panel sits beside the board (lg:grid-cols-[...]), the ad goes under
 * the whole play grid, never in the side column next to the board.
 * - `grid`: the ad is a direct child of that two-column grid, placed between the board column and the side panel.
 *   On phones the grid is one column, so the ad falls between them; from lg it moves under both columns
 *   (order-last, full width).
 * - `only="mobile"` / `only="desktop"`: when the phone position has to be inside the side panel (it starts with play
 *   controls), render one `only="mobile"` there and one `only="desktop"` after the grid. Exactly one is displayed at
 *   any width; the hidden one is display:none, so AdSlot never requests it.
 * Fixed bottom docks: a game whose play controls sit in a bar fixed to the bottom of the screen gets no unit at the
 * widths where that bar shows (the ad would scroll under the controls): Hit, Stay, card janggi, choice hold'em, color
 * link duel, gradation and sniper hold'em use DockGameAd instead (after the game's shell, clear of the dock); monorail's
 * dock is phone-only, so it shows `only="desktop"`.
 * Both bands collapse with the unit when Google sends no ad, and the Play app shows none (AdSlot).
 * With it come the ads beside and above the game (PlayExtraAds) and, on phones, a small banner 72px under the last control
 * (PlayBottomAd; owner, 12/27). This unit then starts as far from the controls as before.
 * While a result screen or popup shows its medium banner (ResultAd), this unit is not rendered: one ad per screen.
 * Room views keep it in the lobby too (the waiting room before a match): there it falls after the lobby's last control
 * (invite, nickname, 시작) with the same 200px band, and it stays in place when the match starts, so nothing moves.
 */
export default function PlayAreaAd({ tone = 'dark', grid = false, only, side = true, bottom = true, bar, className = '' }: {
  tone?: 'light' | 'dark'; grid?: boolean; only?: 'mobile' | 'desktop'; className?: string;
  /** false: a game whose scene fills the window's width, where the ad beside the game would lie on the picture. */
  side?: boolean;
  /** false: a game with a control panel fixed over the phone screen, which the small banner would pass under. */
  bottom?: boolean;
  /** The colour of the game's header, behind the banner above it (PlayExtraAds). */
  bar?: string;
}) {
  const resultAd = useResultAdShown();
  const small = !useAdTrial('noBottom') && bottom; // on trial: every other day without the small banner
  const place = [
    `w-full pb-[120px] ${only === 'desktop' || !small ? 'pt-[200px]' : 'pt-[60px] md:pt-[200px]'}`,
    grid ? 'lg:order-last lg:col-span-full' : '',
    only === 'mobile' ? 'lg:hidden' : only === 'desktop' ? 'hidden lg:block' : '',
    className,
  ].filter(Boolean).join(' ');
  // One element shape with and without a result: PlayExtraAds must stay mounted (its phone row holds the page's top).
  return <>
    {!resultAd && small && only !== 'desktop' && <PlayBottomAd tone={tone} className={className} />}
    {!resultAd && <AdSlot placement="inline" tone={tone} keepInFocus className={place} />}
    <PlayExtraAds tone={tone} side={side && only !== 'mobile'} top={only !== 'desktop'} tall={bottom} bar={bar} />
  </>;
}
