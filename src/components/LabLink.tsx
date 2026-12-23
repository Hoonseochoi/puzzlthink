"use client";

import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import LabMark from './LabMark';

/**
 * A shortcut card to 게임 연구소 (/lab), the same size and shape as IconCollectionLink, placed right under it on the home
 * page. Hidden in the Play app only while PLAY_APP_HIDE.articles is on (data-play-hide="articles", and the link rule in
 * src/lib/playApp.ts hides it too). `uid` keeps the mark's SVG ids unique when the card appears twice on a page.
 */
export default function LabLink({ tone = 'dark', uid = 'lab-card', className = '' }: { tone?: 'dark' | 'light'; uid?: string; className?: string }) {
  const t = useTranslations('Lab');
  const dark = tone === 'dark';
  return (
    <Link href="/lab" data-play-hide="articles" className={`group relative flex items-center gap-3 overflow-hidden rounded-[22px] px-4 py-3.5 transition active:scale-[.985] ${dark ? 'bg-[#17201e] text-white' : 'border border-black/10 bg-white text-[#17201e] hover:border-black/25'} ${className}`}>
      {dark && <span className="pointer-events-none absolute -left-6 -top-10 h-28 w-40 rounded-full bg-[#5fe0c0]/20 blur-2xl" />}
      <span className={`relative flex h-11 w-16 shrink-0 items-center justify-center rounded-2xl ${dark ? 'bg-white/[0.07]' : 'bg-[#f3f0e8]'}`}>
        <LabMark size={42} uid={uid} tone={dark ? 'dark' : 'light'} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
      </span>
      <span className="relative min-w-0 flex-1">
        <b className="block text-[15px] font-black tracking-[-0.02em]">{t('link')}</b>
        <span className={`block truncate text-[11.5px] font-bold ${dark ? 'text-white/55' : 'text-black/45'}`}>{t('linkSub')}</span>
      </span>
      <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition group-hover:translate-x-0.5 ${dark ? 'bg-[#5fe0c0] text-[#17201e]' : 'bg-[#17201e] text-white'}`}><ArrowRight size={16} /></span>
    </Link>
  );
}
