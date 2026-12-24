"use client";

import { useEffect, useState, type RefObject } from 'react';

/** How close (px) an ad may come to the floating element before it steps aside. */
const MARGIN = 12;

/**
 * True while a display ad (any element with data-ad-box: AdSlot's <ins>, or its development placeholder) lies under or
 * right next to `ref`'s element. For buttons and tabs fixed to the screen edge (the room chat tab, a game's start bar):
 * they fade out and stop taking taps while an ad scrolls under them, so they never cover an ad and a tap meant for
 * them never lands on it (AdSense: ads must not be obscured or placed where they draw accidental clicks).
 *
 * Fade with opacity only (never move the element): the check reads the element's own box, which must stay put.
 * Checked on scroll and resize, and once a second for ads that fill or pages that change without a scroll.
 */
export function useOverAd(ref: RefObject<HTMLElement | null>, active = true): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = ref.current;
      const r = el?.getBoundingClientRect();
      if (!r || !r.height) { setOver(false); return; }
      let hit = false;
      for (const ad of document.querySelectorAll<HTMLElement>('[data-ad-box]')) {
        const a = ad.getBoundingClientRect();
        if (a.height && a.right > r.left - MARGIN && a.left < r.right + MARGIN && a.bottom > r.top - MARGIN && a.top < r.bottom + MARGIN) { hit = true; break; }
      }
      setOver(hit);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const timer = window.setInterval(schedule, 1000);
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.clearInterval(timer);
      setOver(false);
    };
  }, [ref, active]);
  return over;
}
