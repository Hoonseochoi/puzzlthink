"use client";

// 방송별 게임 on the home page (phone and web): one door per show, each in the colours of its world on /shows, in one short
// row. Plain site font here: the shows' own lettering is loaded on /shows only.
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { countPromo } from '@/lib/promoEvents';
import { MiniMark } from './showHub/MiniMark';

const DOORS = [
  { world: 'devil', hash: 'devils-plan', key: 'showDevil', skin: 'bg-[linear-gradient(180deg,#5a0f1a,#1d070b)] text-[#ffd9cc] ring-[#ff4a38]' },
  { world: 'genius', hash: 'the-genius', key: 'showGenius', skin: 'bg-[linear-gradient(180deg,#14503a,#0a2a1e)] text-[#f8e6b8] ring-[#d9ac52]' },
  { world: 'society', hash: 'society-game', key: 'showSociety', skin: 'bg-[linear-gradient(180deg,#ffcf55,#ffc22e)] text-[#16130f] ring-[#16130f]' },
] as const;

export default function HomeShowsStrip({ className = '' }: { className?: string }) {
  const t = useTranslations('HomeApp');
  return (
    <section data-home-shows aria-label={t('showsTitle')} className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <h2 className="text-[13px] font-black tracking-[-0.03em] lg:text-[17px]">{t('showsTitle')}</h2>
        <Link href="/shows" onClick={() => countPromo('banner_click', 'home-shows', false)} className="-my-2 flex min-h-9 items-center text-[11px] font-black text-black/50 hover:text-black lg:text-[12.5px]">{t('showsAll')}<ChevronRight size={12} /></Link>
      </div>
      <ul className="grid grid-cols-3 gap-2 lg:gap-3">
        {DOORS.map((d) => (
          <li key={d.hash}>
            <Link href={{ pathname: '/shows', hash: d.hash }} onClick={() => countPromo('banner_click', `home-shows-${d.world}`, false)}
              className={`flex h-[52px] items-center justify-center gap-1.5 rounded-[12px] px-1 text-[12px] font-black leading-[14px] tracking-[-0.045em] ring-[1.5px] ring-inset transition hover:-translate-y-0.5 active:scale-[.98] sm:text-[14px] lg:h-[60px] lg:gap-2.5 lg:text-[17px] ${d.skin}`}>
              <MiniMark world={d.world} size={24} /><span className="min-w-0 break-keep">{t(d.key)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
