"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import AdSlot from '@/components/AdSlot';
import PlayExtraAds, { PlayEnd } from '@/components/PlayExtraAds';

/** Google asks for ads at least 150px from game content and controls. */
const CLEAR = 150;
/** Before the first measure (server HTML): a tall dock plus the 150px, so the first paint is never too tight. */
const FALLBACK = 330;

/** How much of the screen's bottom the game's fixed control bars cover beyond the body's own bottom padding. */
function dockCover(): number {
  const vh = window.innerHeight;
  let cover = 0;
  document.querySelectorAll<HTMLElement>('[data-focus-dock]').forEach((dock) => {
    const r = dock.getBoundingClientRect();
    // A bar in the lower half of the screen; in 전체 모드 it sits on the focus bar, so not flush with the bottom.
    if (r.height === 0 || r.top < vh / 2 || getComputedStyle(dock).position !== 'fixed') return;
    cover = Math.max(cover, vh - r.top);
  });
  // 전체 모드 and an open room chat sheet pad the body's bottom; that room is already below everything on the page.
  const bodyPad = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
  return Math.max(0, Math.ceil(cover - bodyPad));
}

/**
 * The play-area ad for games whose controls sit in a bar fixed to the bottom of the screen (the dock:
 * `data-focus-dock`): Hit, Stay, card janggi, choice hold'em, color link duel, gradation and sniper hold'em.
 * PlayAreaAd right under the board would scroll under that bar, so this one keeps away from it:
 * - Place it as the next sibling AFTER the game's SHELL (min-h-screen), never inside the game. It then starts at least
 *   one full screen down the page, so it is never on screen (or behind the dock) when the game opens, on any screen
 *   height, and every game control in the page is at least 150px above it (plus the table's own dock padding).
 * - Its bottom padding is the dock's height (measured live, including 전체 모드's lifted dock) + 150px, so when the page is
 *   scrolled to the end the whole ad sits at least 150px above the dock.
 * Same `inline` unit as PlayAreaAd, kept in 전체 모드. Collapses with its padding when Google sends no ad (AdSlot).
 */
export default function DockGameAd() {
  const [pad, setPad] = useState(FALLBACK);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      docks.disconnect();
      document.querySelectorAll('[data-focus-dock]').forEach((dock) => docks.observe(dock));
      setPad(dockCover() + CLEAR);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const docks = new ResizeObserver(schedule);
    // Docks mount and unmount with the game's phase (betting, picking, game over); 전체 모드 and the room chat toggle
    // attributes on <html>; the dock's height changes with its content (the ResizeObserver).
    const tree = new MutationObserver(schedule);
    tree.observe(document.body, { childList: true, subtree: true });
    const html = new MutationObserver(schedule);
    html.observe(document.documentElement, { attributes: true, attributeFilter: ['data-focus', 'data-room-chat'] });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      docks.disconnect(); tree.disconnect(); html.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return <>
    <PlayEnd kind="dock" />
    <PlayExtraAds tall={false} />
    <div style={{ '--dock-ad-pad': `${pad}px` } as CSSProperties}>
      <AdSlot placement="inline" tone="dark" keepInFocus
        className="relative z-10 w-full bg-[#0b0b0e] px-[max(12px,calc((100%-1180px)/2))] pt-[200px] pb-(--dock-ad-pad)" />
    </div>
  </>;
}
