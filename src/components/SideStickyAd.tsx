"use client";

import { useEffect, useRef, useState } from 'react';
import AdSlot from '@/components/AdSlot';

/** 300x600, or 300x250 when the window is short; AdSense sticky units must be 300px wide or less. */
export const STICKY_AD_SIZE = 'w-[300px] h-[250px] [@media(min-height:780px)]:h-[600px]';

/** Fixed sizes for the margins: `cls` is what AdSlot gets, `w` × `h` what has to fit. */
const SIZES = {
  wide: { w: 300, h: 600, cls: 'w-[300px] h-[600px]' },
  slim: { w: 160, h: 600, cls: 'w-[160px] h-[600px]' },
  box: { w: 300, h: 250, cls: 'w-[300px] h-[250px]' },
} as const;
type Size = { w: number; cls: string };

/** Clear px on each side: from the page column (`clear` pages: from anything a player taps), and to the window's edge. */
const GAP = { near: 48, clear: 150 } as const;
const EDGE = { near: 24, clear: 12 } as const;
/** The 광고 label over the unit. */
const LABEL_H = 18;
/** The lounge button and the online count sit fixed in the window's bottom right corner (higher over a game entry
 *  screen's start bar). They hide while an ad is under them, so an ad that stays put must never reach them. */
const CORNER_W = 190, CORNER_H = 100, CORNER_H_GATE = 170;

/**
 * A desktop-only ad that sticks in the empty right margin of a page while the reader scrolls it.
 * Put it as the first child of the page's centred column (max-w-3xl …) and give that column `relative`.
 *
 * Follows AdSense's sticky-ad rules (Ad formats FAQ → Sticky ads, support.google.com/adsense/answer/10734935):
 * 300px wide or less; desktop only (1280px+ windows with a mouse, so never phones or tablets); it overlaps nothing; it
 * sits below the 64px header with a 32px gap and only moves vertically; it scrolls in with the page top and out with
 * the column's end; one per page. Shown only when the margin really holds it (some pages put the column off-centre,
 * e.g. the devlog's left menu); otherwise display:none, so it is never requested and never widens the page. It is out
 * of the page's flow: showing or hiding it moves nothing.
 *
 * - Article and list pages: 48px from the column; 300px wide where it fits (about 1530px+ windows), else 160x600.
 * - `clear`: pages with buttons (a game's entry screen, a puzzle's lobby, the tower, the records): 150px from the column,
 *   so from every control in it. 300x600, else 160x600, else 300x250. Never while a game is being played.
 * - `top`: the sticky offset. `clear` pages hold it lower (148px), about 100px from the buttons of a game's header; a
 *   game's entry screen has no header at all (24).
 */
export default function SideStickyAd({ tone = 'dark', clear = false, top = clear ? 148 : 96 }: { tone?: 'light' | 'dark'; clear?: boolean; top?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [fits, setFits] = useState(false);
  const [size, setSize] = useState<Size | null>(null); // picked once: the unit stays mounted (hidden) after that
  const picked = useRef<Size | null>(null);
  const mode = clear ? 'clear' : 'near';

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    const check = () => {
      const column = ref.current?.parentElement;
      if (!column) return;
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const left = column.getBoundingClientRect().right + GAP[mode];
      const wide = (w: number) => desktop.matches && left + w <= vw - EDGE[mode];
      const corner = vh - (document.querySelector('[data-gate-bar]') ? CORNER_H_GATE : CORNER_H);
      const room = (s: { w: number; h: number }) => wide(s.w) && (left + s.w <= vw - CORNER_W || top + LABEL_H + s.h <= corner) && top + LABEL_H + s.h <= vh;
      if (!picked.current) {
        picked.current = !clear && wide(300) ? { w: 300, cls: STICKY_AD_SIZE }
          : clear ? [SIZES.wide, SIZES.slim, SIZES.box].find(room) ?? null
            : room(SIZES.slim) ? SIZES.slim : null;
        if (picked.current) setSize(picked.current);
      }
      setFits(!!picked.current && wide(picked.current.w));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [clear, mode, top]);

  return (
    <aside ref={ref} data-side-ad className={`absolute inset-y-0 left-full ${clear ? 'ml-[150px]' : 'ml-12'} ${fits ? 'block' : 'hidden'}`}>
      {/* Mounted once it fits; kept mounted (hidden) after that, so a resize never re-requests the ad. */}
      <div className="sticky" style={{ top }}>{size && <AdSlot placement="stickySide" tone={tone} size={size.cls} />}</div>
    </aside>
  );
}

/** Windows driven by a mouse: AdSense allows sticky ads on desktop only, never phones or tablets. */
const DESKTOP = '(min-width: 1280px) and (hover: hover) and (pointer: fine)';
