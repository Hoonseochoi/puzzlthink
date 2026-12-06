"use client";

import { useTranslations } from 'next-intl';
import { Sparkles, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';

/**
 * The two pages behind the 기록실 tab: 기록 (/records) and 아이콘 컬렉션 (/icons). The bottom tab bar has one 기록실 tab for
 * both (the old 아이콘 tab became 연구소), so this switch at the top of each page keeps the icons one tap away.
 */
export default function RecordsNav({ current }: { current: 'records' | 'icons' }) {
  const t = useTranslations('Lab');
  const item = (key: 'records' | 'icons', href: '/records' | '/icons', label: string, icon: React.ReactNode) => {
    const on = key === current;
    return (
      <Link href={href} aria-current={on ? 'page' : undefined}
        className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-black transition sm:flex-none ${on ? 'bg-[#17201e] text-white shadow-[0_4px_12px_rgba(23,32,30,.2)]' : 'text-black/50 hover:text-black'}`}>
        {icon}{label}
      </Link>
    );
  };
  return (
    <nav aria-label={t('recordsNav')} className="mb-6 flex w-full gap-1 rounded-full bg-white/80 p-1 ring-1 ring-black/[0.07] sm:w-fit">
      {item('records', '/records', t('recordsTab'), <Trophy size={14} />)}
      {item('icons', '/icons', t('iconsTab'), <Sparkles size={14} />)}
    </nav>
  );
}
