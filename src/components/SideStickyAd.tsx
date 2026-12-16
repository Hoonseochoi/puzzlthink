"use client";

import { useEffect, useRef, useState } from 'react';
import AdSlot from '@/components/AdSlot';

/** 300x600, or 300x250 when the window is short; AdSense sticky units must be 300px wide or less. */
export const STICKY_AD_SIZE = 'w-[300px] h-[250px] [@media(min-height:780px)]:h-[600px]';

/**
 * A desktop-only ad that sticks in the empty right margin of an article or list page while the reader scrolls it.
 * Put it as the first child of the page's centred 768px column (max-w-3xl) and give that column `relative`.
 *
 * Follows AdSense's sticky-ad rules (Ad formats FAQ → Sticky ads, support.google.com/adsense/answer/10734935):
 * 300px wide; desktop only (1536px+ windows with a mouse, so never phones or tablets); it overlaps
 * nothing (48px from the column, ~28px from the scrollbar at 1536px); it sits below the 64px header with a 32px gap
 * and only moves vertically; it scrolls in with the page top and out with the column's end; one per page.
 * Shown only on such windows and only when the margin really holds it with 24px to spare (some pages put the column
 * off-centre, e.g. the devlog's left menu); otherwise display:none, so it is never requested and never widens the page.
 */
export default function SideStickyAd({ tone = 'dark' }: { tone?: 'light' | 'dark' }) {
  const ref = useRef<HTMLElement>(null);
  const [fits, setFits] = useState(false);
  const [shown, setShown] = useState(false); // fitted once: the unit stays mounted (hidden) after that
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    const check = () => {
      const column = ref.current?.parentElement;
      if (!column) return;
      // 48px gap + 300px ad, and 24px to spare before the window edge (scrollbar).
      const ok = desktop.matches && column.getBoundingClientRect().right + 48 + 300 <= document.documentElement.clientWidth - 24;
      setFits(ok);
      if (ok) setShown(true);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return (
    <aside ref={ref} className={`absolute inset-y-0 left-full ml-12 w-[300px] ${fits ? 'block' : 'hidden'}`}>
      {/* Mounted once it fits; kept mounted (hidden) after that, so a resize never re-requests the ad. */}
      <div className="sticky top-24">{shown && <AdSlot placement="stickySide" tone={tone} size={STICKY_AD_SIZE} />}</div>
    </aside>
  );
}

/** Wide windows driven by a mouse: AdSense allows sticky ads on desktop only, never phones or tablets. */
const DESKTOP = '(min-width: 1536px) and (hover: hover) and (pointer: fine)';
