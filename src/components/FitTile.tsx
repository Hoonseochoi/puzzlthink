"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A square tile that shows a home-card picture at whatever size the tile has: the picture is laid out
 * in a 300px box, measured, then scaled so it fills about 90% of the tile, centred.
 * The picture is drawn only once the tile comes near the screen. It could not show before the page's script ran anyway
 * (scale 0 until measured), so the server HTML leaves it out: the home and game list carry ~150 drawn pictures otherwise.
 */
export function FitTile({ title, children, className = 'rounded-lg bg-white/[.06] ring-1 ring-white/10 sm:rounded-xl' }: { title: string; children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const o = outer.current;
    if (!o) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; } // eslint-disable-line react-hooks/set-state-in-effect -- no observer (very old browsers): draw at once
    // Within ~1.5 screens below (or beside, in a sideways row), so the picture is ready before it scrolls in.
    // A tile in a hidden block (display: none) never intersects: it draws when the block is shown.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); }
    }, { rootMargin: '150% 50%', scrollMargin: '50%' } as IntersectionObserverInit);
    io.observe(o);
    return () => io.disconnect();
  }, []);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!near || !o || !i) return;
    const fit = () => {
      const art = i.firstElementChild as HTMLElement | null;
      if (!art || !art.offsetWidth || !art.offsetHeight) return;
      setScale(Math.min((o.clientWidth * 0.9) / art.offsetWidth, (o.clientHeight * 0.9) / art.offsetHeight));
    };
    fit();
    // Re-fit when the card or the art changes size: art that lays out late (a card painted only once it scrolls into
    // view, fonts, images) would otherwise keep scale 0 and stay invisible.
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    const art = i.firstElementChild;
    if (art) ro.observe(art);
    return () => ro.disconnect();
  }, [near]);
  return (
    <div ref={outer} className={`relative aspect-square overflow-hidden ${className}`} title={title}>
      <div ref={inner} className="absolute left-1/2 top-1/2 flex w-[300px] items-center justify-center" style={{ transform: `translate(-50%, -50%) scale(${scale})`, opacity: scale ? 1 : 0 }}>
        {near && children}
      </div>
    </div>
  );
}
