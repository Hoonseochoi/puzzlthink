"use client";

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import AdSlot from '@/components/AdSlot';
import { DESKTOP } from '@/components/SideStickyAd';
import { useResultAdShown } from '@/components/ResultAd';

/**
 * The ad beside a game while it is played (owner, 12/27): desktop, the window's empty right margin. PlayAreaAd and
 * DockGameAd render it, so every game that has a play-area ad has it too; a game page never places it by hand.
 * It steps aside while a result shows its own ad (ResultAd).
 *
 * Phones have no ad around the board. Small banners above and below it ran 12/27 to 12/30 and were taken out: they added
 * nothing to a phone player's income and pushed the board down (owner, 12/30: "돈 안 되면 빼든지, 게임이라도 쾌적하게").
 */
export default function PlayExtraAds({ tone = 'dark' }: { tone?: 'light' | 'dark' }) {
  return useResultAdShown() ? null : <PlaySideAd tone={tone} />;
}

const SIZES = [{ w: 300, h: 600, cls: 'w-[300px] h-[600px]' }, { w: 160, h: 600, cls: 'w-[160px] h-[600px]' }, { w: 300, h: 250, cls: 'w-[300px] h-[250px]' }] as const;
/** Clear px from everything a player taps, and to the window's edge. */
const CLEAR = 150, EDGE = 12;
/** Below the game's header, about 85px from its buttons. */
const TOP = 148, LABEL_H = 18, BOTTOM = 12;

/** The right edge of the game: its furthest visible control or board. Null when it cannot be told. */
function gameRight(): number | null {
  const vw = document.documentElement.clientWidth;
  let right = 0;
  document.querySelectorAll<HTMLElement>('button, a, input, textarea, select, canvas, svg, [data-focus-board], main > *, main [class*="border"]').forEach((el) => {
    if (el.closest('header, footer, [data-play-side-ad], [data-side-ad], [data-ad-box], .focus-bar')) return;
    const r = el.getBoundingClientRect();
    // Skipped: hidden, wholly under the ad's rows, and full-width layers (backgrounds, a shell).
    if (r.width < 2 || r.height < 2 || r.top > TOP + LABEL_H + 600 + CLEAR || r.width > vw * 0.9) return;
    if (el.matches('svg') && el.closest('[aria-hidden="true"]') && !el.closest('main')) return;
    if (r.right <= right) return;
    // Only the part that shows: a board that pans has cells far outside its frame.
    let edge = Math.min(r.right, vw), from = r.left;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX === 'visible') continue;
      const c = p.getBoundingClientRect();
      edge = Math.min(edge, c.right); from = Math.max(from, c.left);
    }
    if (edge > from) right = Math.max(right, edge);
  });
  return right || null;
}

/** Whether something fixed to the screen lies over this point. */
function covered(x: number, y: number): boolean {
  for (let p = document.elementFromPoint(x, y); p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).position === 'fixed') return true;
  }
  return false;
}

/**
 * Desktop, during play: one unit fixed in the empty right margin, 150px clear of the board and every control, in a mouse
 * window of 1280px or more. The biggest size that fits, else nothing. AdSense's sticky rules: 300px wide or less, desktop
 * only, over nothing, one per page (it stays out while a SideStickyAd is on screen). Measured again whenever the layout
 * changes (전체 모드, a room chat, a panel opening); it hides if the room is gone and is never requested while hidden.
 */
function PlaySideAd({ tone }: { tone: 'light' | 'dark' }) {
  const [size, setSize] = useState<(typeof SIZES)[number] | null>(null); // picked once: a resize never re-requests
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    let picked: (typeof SIZES)[number] | null = null;
    let timer = 0;
    const check = () => {
      timer = 0;
      const other = [...document.querySelectorAll('[data-side-ad]')].some((el) => el.getClientRects().length > 0);
      const right = desktop.matches && !other && !document.documentElement.hasAttribute('data-exam') ? gameRight() : null;
      if (right === null) { setLeft(null); return; }
      const x = right + CLEAR;
      // A room chat docked at the side pads the body.
      const edge = document.documentElement.clientWidth - (parseFloat(getComputedStyle(document.body).paddingRight) || 0) - EDGE;
      const room = (s: { w: number; h: number }) => x + s.w <= edge && TOP + LABEL_H + s.h + BOTTOM <= window.innerHeight;
      if (!picked) {
        const fit = SIZES.find(room);
        // Not while a full-screen layer (a tutorial, rules) covers the spot: closing it changes the page, so this runs again.
        if (!fit || covered(x + fit.w / 2, TOP + fit.h / 2)) { setLeft(null); return; }
        picked = fit; setSize(fit);
      }
      setLeft(picked && room(picked) ? Math.round(x) : null);
    };
    const schedule = () => { if (!timer) timer = window.setTimeout(check, 700); };
    schedule();
    window.addEventListener('resize', schedule);
    desktop.addEventListener('change', schedule);
    const tree = new MutationObserver(schedule);
    tree.observe(document.body, { childList: true, subtree: true });
    const html = new MutationObserver(schedule);
    html.observe(document.documentElement, { attributes: true, attributeFilter: ['data-focus', 'data-room-chat', 'data-exam'] });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', schedule);
      desktop.removeEventListener('change', schedule);
      tree.disconnect(); html.disconnect();
    };
  }, []);

  if (!size) return null;
  return createPortal(
    <aside data-play-side-ad className="fixed z-[5]" style={{ top: TOP, left: left ?? 0, display: left === null ? 'none' : undefined }}>
      <AdSlot placement="stickySide" tone={tone} size={size.cls} keepInFocus />
    </aside>, document.body);
}
