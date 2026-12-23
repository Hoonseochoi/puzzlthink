"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Languages, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { useFocusState } from '@/components/focus/focusStore';
import { isPlayApp } from '@/lib/playApp';
import { useOverAd } from '@/lib/useOverAd';

const CLOSED_KEY = 'puzzlthink:language-hint-closed';
/** How long it stays when nobody touches it. */
const STAY_MS = 15_000;

/** An English browser with no Korean anywhere in its language list. */
function readsEnglishOnly() {
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) => l.toLowerCase());
  return !!langs[0]?.startsWith('en') && !langs.some((l) => l.startsWith('ko'));
}
const closedBefore = () => { try { return localStorage.getItem(CLOSED_KEY) !== null; } catch { return false; } };
/** Also called by the header's language button: whoever picks a language needs no hint. */
export const closeLanguageHint = () => { try { localStorage.setItem(CLOSED_KEY, String(Date.now())); } catch { /* private mode */ } };

/**
 * A small "this page is also in English" note on Korean pages, for people whose browser is set to English and not to
 * Korean (a shared Korean link is the usual way they get here). Only a suggestion: nothing redirects.
 *
 * Nothing is in the server HTML, and it appears only after the visitor's first tap, key or wheel turn, so a crawler that
 * renders the page never sees it. It floats under the header (no layout shift), fades out over ads (useOverAd), leaves
 * by itself after 15 seconds, and once closed or used it does not come back. Never in the Play app, a friend room, or
 * while a game is open.
 */
export default function LanguageHint() {
  const locale = useLocale();
  const pathname = usePathname();
  const { active } = useFocusState();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const allowed = locale === 'ko' && !active && !/\/room(\/|$)/.test(pathname);
  const shown = open && allowed;
  const overAd = useOverAd(box, shown);

  useEffect(() => {
    if (locale !== 'ko' || isPlayApp() || !readsEnglishOnly() || closedBefore()) return;
    let show = 0, hide = 0;
    const events = ['pointerup', 'keydown', 'wheel'] as const;
    const stop = () => events.forEach((e) => window.removeEventListener(e, start));
    const start = () => {
      stop();
      show = window.setTimeout(() => setOpen(true), 800);
      hide = window.setTimeout(() => setOpen(false), 800 + STAY_MS);
    };
    events.forEach((e) => window.addEventListener(e, start, { passive: true }));
    return () => { stop(); clearTimeout(show); clearTimeout(hide); };
  }, [locale]);

  if (!shown) return null;
  const done = () => { closeLanguageHint(); setOpen(false); };
  return (
    <div data-focus-hide className="pointer-events-none fixed inset-x-0 top-[72px] z-40 flex justify-center px-4">
      <div ref={box} lang="en" role="note" className={`flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-[#17201e] py-1 pl-4 pr-1 text-[13px] font-bold text-white shadow-[0_10px_30px_rgba(0,0,0,.35)] transition-opacity ${overAd ? 'pointer-events-none opacity-0' : 'pointer-events-auto'}`}>
        <Languages size={15} className="shrink-0 text-white/60" />
        <Link href={pathname} locale="en" hrefLang="en" onClick={done} className="whitespace-nowrap px-1.5 py-2 underline underline-offset-4">View this page in English</Link>
        <button type="button" onClick={done} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:text-white"><X size={16} /></button>
      </div>
    </div>
  );
}
