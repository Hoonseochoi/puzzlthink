'use client';
// 아래 탭: STAGE · 인기차트 · 홈(가운데, 취업띵크와 같은 빨간 퍼즐띵 단추) · 기록실 · 작업실 (오너 12/28).
import { useTranslations } from 'next-intl';
import { ChartNoAxesColumn, Disc3, Palette, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { RANK_ON } from '@/lib/stage/rank';

export type Tab = 'stage' | 'popular' | 'records' | 'studio';
export default function StageTabs({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const t = useTranslations('PuzzleStage');
  const item = (id: Tab, label: string, icon: React.ReactNode, wide = '') => (
    <button type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)} className={`relative flex flex-col items-center gap-0.5 pt-2 text-[10.5px] font-black transition active:scale-95 ${wide} ${tab === id ? 'text-[#6a22b8]' : 'text-[#2a1740]/55'}`}>
      {tab === id && <i className="absolute top-0 h-[3px] w-6 rounded-full bg-[#7b2cc9]" />}{icon}{label}
    </button>
  );
  return (
    <nav data-install-avoid aria-label={t('tabs')} className="fixed inset-x-0 bottom-0 z-30 border-t border-[#5a1a9c]/12 bg-white/95 pb-[max(env(safe-area-inset-bottom),6px)] backdrop-blur [@media(min-width:1180px)_and_(pointer:fine)]:right-[324px]">
      <div className="mx-auto grid max-w-[560px] grid-cols-5 items-end px-1">
        {item('stage', 'STAGE', <Disc3 size={20} />, RANK_ON ? '' : 'col-span-2')}
        {RANK_ON && item('popular', t('popular'), <ChartNoAxesColumn size={20} />)}
        <Link href="/" aria-label={t('homeLabel')} className="group relative flex flex-col items-center gap-[5px]">
          <span className="relative -mt-6 flex h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-full bg-white shadow-[0_8px_20px_rgba(224,40,58,.38)] ring-4 ring-white transition duration-200 group-active:scale-95">
            {/* eslint-disable-next-line @next/next/no-img-element -- the brand mark */}
            <img src="/icons/icon-192.png" alt="" width={56} height={56} className="h-14 w-14" />
          </span>
          <span className="text-[10.5px] font-black leading-none text-[#c9202f]">{t('home')}</span>
        </Link>
        {item('records', t('records'), <Trophy size={20} />)}
        {item('studio', t('studio'), <Palette size={20} />)}
      </div>
    </nav>
  );
}
