"use client";

import { useEffect, useState, type RefObject } from 'react';

/**
 * Where a small card fixed to the screen may sit without touching an ad: AdSense wants ads at least 150px from anything
 * a player taps. Shared by the after-game install card (InstallBanner), the app's review ask and the app launch popup.
 */
const AD_CLEAR = 150;
/** Ads, the dev placeholder of one, and the directly sold 히든로그 banner. */
const AD_SELECTOR = 'ins.adsbygoogle, [data-play-hide~="ads"]:not(.ad-slot) > :last-child, [data-play-hide~="hiddenlog"]';
/** Bars fixed to the bottom of the screen a card must stay above. */
const BAR_SELECTOR = '[data-focus-dock], [data-focus-ui], [data-install-avoid]';

/** How much of the screen's bottom fixed bars cover (a game's dock, the 축소 bar, the tab bar). */
function barsCover(): number {
  const vh = window.innerHeight;
  let cover = 0;
  document.querySelectorAll<HTMLElement>(BAR_SELECTOR).forEach((bar) => {
    const r = bar.getBoundingClientRect();
    if (r.height === 0 || r.top < vh / 2 || getComputedStyle(bar).position !== 'fixed') return;
    // What pokes up out of the bar counts too (the tab bar's raised ORIGINAL button).
    let top = r.top;
    bar.querySelectorAll('*').forEach((el) => { const t = el.getBoundingClientRect(); if (t.height > 0 && t.top < top) top = t.top; });
    cover = Math.max(cover, vh - Math.max(top, vh / 2));
  });
  return Math.ceil(cover);
}

/** Whether any ad comes within 150px of the screen band from `from` to `to` (px from the top of the screen). With `card`,
 *  an ad at least 150px to its left or right (the side ads of wide windows) does not count. */
export function adNear(from: number, to: number, card?: DOMRect): boolean {
  for (const el of document.querySelectorAll<HTMLElement>(AD_SELECTOR)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (card && card.width > 0 && (r.left >= card.right + AD_CLEAR || r.right <= card.left - AD_CLEAR)) continue;
    if (r.bottom > from - AD_CLEAR && r.top < to + AD_CLEAR) return true;
  }
  return false;
}

/** Where the lowest element of this kind ends (px from the top of the screen), or null without one. */
function lowest(selector: string): number | null {
  let end: number | null = null;
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => { const r = el.getBoundingClientRect(); if (r.height > 0) end = Math.max(end ?? r.bottom, r.bottom); });
  return end;
}

/** Another dialog has the screen (a celebration, a new icon, the nickname prompt …). `besidesResult`: a game's own result
 *  (it holds ResultActions) does not count. */
export const modalOpen = (besidesResult = false) => [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')]
  .some((d) => !(besidesResult && d.querySelector('[data-result-actions]')));

/** At the bottom (above `cover`, the fixed bars), at the top when an ad is near the bottom, or nowhere (null). */
export type AdClearSpot = { cover: number; at: 'bottom' | 'top' | null };
const NOWHERE: AdClearSpot = { cover: 0, at: null };

const SETTLE_MS = 500;
const TICK_MS = 300;

/**
 * The spot for a card while `up`: checked as the page scrolls, resizes and changes (ads fill late, docks come and go).
 * `yieldToModal`: nowhere while a dialog is open, too. Starts at null: the card is measured before it is shown, and a new
 * spot has to hold for half a second (a page still drawing, or one being scrolled, moves its ads). Leaving one is at once.
 * `below`: a selector (a result's buttons); while any such element is drawn, only the bottom spot, and only once all of them
 * end above the card. The game's own result is then no dialog to wait for.
 * `sides`: an ad that is 150px or more to the left or right of the card is far enough (else only above and below count).
 */
export function useAdClearSpot(up: boolean, card: RefObject<HTMLElement | null>, yieldToModal = false, below = '', sides = false): AdClearSpot {
  const [place, setPlace] = useState<AdClearSpot>(NOWHERE);
  useEffect(() => {
    if (!up) return;
    let frame = 0;
    let shown = NOWHERE;
    let next = { ...NOWHERE, since: 0 };
    const measure = () => {
      frame = 0;
      const vh = window.innerHeight;
      const cover = barsCover();
      const height = card.current?.offsetHeight ?? 220;
      const ends = below ? lowest(below) : null;
      const span = sides ? card.current?.getBoundingClientRect() : undefined;
      // The bottom band runs to the screen's edge; the top one allows for a notch (safe area) above the card.
      const at = yieldToModal && modalOpen(!!below) ? null
        : ends !== null ? (ends <= vh - cover - 12 - height && !adNear(vh - cover - 12 - height, vh, span) ? 'bottom' : null)
        : !adNear(vh - cover - 12 - height, vh, span) ? 'bottom' : !adNear(0, 12 + 60 + height, span) ? 'top' : null;
      const now = performance.now();
      if (at !== next.at || cover !== next.cover) next = { cover, at, since: now };
      if (at === shown.at && (cover === shown.cover || !at)) return;
      shown = !at || now - next.since >= SETTLE_MS ? { cover, at } : NOWHERE;
      setPlace((p) => (p.cover === shown.cover && p.at === shown.at ? p : shown));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const tick = window.setInterval(schedule, TICK_MS);
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.clearInterval(tick);
      setPlace(NOWHERE); // measured afresh the next time it comes up
    };
  }, [up, card, yieldToModal, below, sides]);
  return place;
}

/** The fixed position for a spot (12px off the edge, the bars or the notch). */
export const spotStyle = (place: AdClearSpot) => place.at === 'top'
  ? { top: 'calc(12px + env(safe-area-inset-top))' }
  : { bottom: place.cover ? `${place.cover + 12}px` : 'calc(12px + env(safe-area-inset-bottom))' };
