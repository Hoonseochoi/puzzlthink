"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';

/** Real screens of EP.2 from its first minutes, nothing solved in them (public/puzzle-mansion/hero, 600×516). */
const FRAMES = ['front', 'door', 'map', 'hall', 'lockers', 'garage'] as const;
/** The three with words in the picture have an English copy (hero/en), taken from the English game. */
const WORDED: ReadonlySet<string> = new Set(['door', 'map', 'hall']);
const STAY = 2800;

/**
 * The pictures of the 퍼즐 크라임 EP.2 hero card: they cross-fade by themselves like a short film. Only the first one comes
 * with the page; each next one is fetched while the one before it shows, once the page has loaded, and only while the
 * card is on screen in a tab in front. With reduced motion or data saving the first picture stays still.
 * It takes no taps: the card around it is the link, and the row around that is the one thing to swipe.
 */
export default function HomeMansionSlides() {
  const t = useTranslations('HomeToday');
  const en = useLocale() === 'en';
  const box = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(false);
  const [asked, setAsked] = useState(1);
  const [ready, setReady] = useState<ReadonlySet<number>>(() => new Set([0]));

  // on: the page has loaded and is idle, the card is mostly in view, the tab is in front, and motion is welcome
  useEffect(() => {
    const el = box.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!el || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let idle = false, seen = false, timer = 0;
    const sync = () => {
      setOn(idle && seen && !document.hidden && !still.matches);
      if (still.matches) setAt(0);
    };
    const settle = () => { timer = window.setTimeout(() => { idle = true; sync(); }, 1200); };
    if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
    const io = new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= 0.5; sync(); }, { threshold: [0, 0.5] });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', settle);
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      still.removeEventListener('change', sync);
    };
  }, []);

  const next = (at + 1) % FRAMES.length;
  const nextReady = ready.has(next);
  // fetch the next picture, and turn to it once it is here and this one has had its time
  useEffect(() => {
    if (!on) return;
    const id = window.setTimeout(() => {
      if (nextReady) setAt(next); else setAsked((n) => Math.max(n, next + 1));
    }, nextReady ? STAY : 0);
    return () => window.clearTimeout(id);
  }, [on, next, nextReady]);

  return (
    <span ref={box} aria-hidden className="absolute inset-y-0 right-0 block w-[62%] overflow-hidden lg:w-[58%]">
      <span className="absolute inset-0 [mask-image:linear-gradient(90deg,transparent,rgba(0,0,0,.55)_26%,#000_52%)]">
        {FRAMES.slice(0, asked).map((f, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- fixed, pre-sized webps (11 to 30 KB)
          <img key={f} src={`/puzzle-mansion/hero/${en && WORDED.has(f) ? 'en/' : ''}${f}.webp`} alt="" width={600} height={516} decoding="async" fetchPriority={i === 0 ? 'high' : 'low'}
            onLoad={() => setReady((s) => (s.has(i) ? s : new Set(s).add(i)))}
            className={`absolute inset-0 h-full w-full object-cover object-[50%_12%] transition-opacity duration-700 motion-reduce:transition-none ${i === at ? 'opacity-100' : 'opacity-0'}`} />
        ))}
      </span>
      <span className="absolute bottom-[18px] right-[14px] rounded-full bg-black/60 px-2.5 py-[5px] text-[10.5px] font-black leading-none text-white lg:bottom-9 lg:right-7 lg:px-3.5 lg:py-2 lg:text-[13px]">{t(`mansion_${FRAMES[at]}`)}</span>
    </span>
  );
}
