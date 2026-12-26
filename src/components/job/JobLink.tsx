"use client";

import { useLocale } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import JobMark from './JobMark';

/**
 * A shortcut card to 취업띵크 (/job), the same size and shape as LabLink and placed right under it on the home page.
 * Korean home only: the section has no English pages. Hidden in the Play app together with the other article sections.
 */
export default function JobLink({ uid = 'job-card', className = '' }: { uid?: string; className?: string }) {
  if (useLocale() === 'en') return null;
  return (
    <Link href="/job" data-play-hide="articles" className={`group relative flex items-center gap-3 overflow-hidden rounded-[22px] bg-[#17306f] px-4 py-3.5 text-white transition active:scale-[.985] ${className}`}>
      <span className="pointer-events-none absolute -left-6 -top-10 h-28 w-40 rounded-full bg-[#8fb2ff]/25 blur-2xl" />
      <span className="relative flex h-11 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/[0.07]">
        <JobMark size={40} uid={uid} tone="dark" className="transition-transform duration-300 group-hover:-translate-y-0.5" />
      </span>
      <span className="relative min-w-0 flex-1">
        <b className="block text-[15px] font-black tracking-[-0.02em]">취업띵크</b>
        <span className="block truncate text-[11.5px] font-bold text-white/55">GSAT · NCS 유형별 연습 · 모의고사 · 랭킹</span>
      </span>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8fb2ff] text-[#14203a] transition-transform duration-300 group-hover:translate-x-0.5"><ArrowRight size={16} strokeWidth={2.6} /></span>
    </Link>
  );
}
