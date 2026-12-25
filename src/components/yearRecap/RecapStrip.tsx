"use client";

import { useLocale } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useNow } from '@/lib/useNow';
import { RECAP_PATH, recapPhase } from '@/lib/yearRecap';
import { RECAP_COPY } from './copy';

/** The one-line door to 나의 퍼즐 결산 on the home and records pages. It is there only while the recap is open (12/30 to 1/3 KST). */
export default function RecapStrip({ className = '' }: { className?: string }) {
  const c = RECAP_COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const now = useNow();
  if (!now || recapPhase(now) !== 'open') return null;
  return (
    <Link href={RECAP_PATH} className={`group relative flex min-h-[60px] items-center gap-3 overflow-hidden rounded-[18px] border-2 border-[#1c0d2b] bg-[linear-gradient(100deg,#0c0730,#35169a_48%,#9a45e8_78%,#ffb27a)] py-2 pl-3 pr-3.5 text-white transition active:scale-[.985] ${className}`}>
      <svg viewBox="-110 -110 220 220" className="h-11 w-11 shrink-0" aria-hidden="true">
        <circle r="96" fill="#ffc53a" stroke="#1c0d2b" strokeWidth="12" /><path d="M-70 -28 Q-54 -66 -18 -76" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        <path d="M-50 4 Q-34 -22 -18 4 M18 4 Q34 -22 50 4" fill="none" stroke="#1c0d2b" strokeWidth="13" strokeLinecap="round" />
        <ellipse cx="-58" cy="28" rx="13" ry="8" fill="#ff5a4d" opacity=".55" /><ellipse cx="58" cy="28" rx="13" ry="8" fill="#ff5a4d" opacity=".55" />
      </svg>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[15px] font-black leading-5 tracking-[-0.03em]">{c.strip}</b>
        <span className="block truncate text-[12px] font-bold leading-4 text-white/85">{c.stripSub}</span>
      </span>
      <span className="hidden shrink-0 text-[12px] font-black text-[#1c0d2b] sm:block">{c.stripUntil}</span>
      <ChevronRight size={18} className="shrink-0 text-[#1c0d2b] transition group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
