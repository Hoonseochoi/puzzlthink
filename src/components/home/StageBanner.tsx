'use client';
// 퍼즐스테이지's band (owner 12/28: 「오리지널 맨 위 배너도 퍼즐스테이지」): the home's ORIGINAL section and the top of /originals.
// The picture is the home hero's own (StageHero). Off the screen the browser skips it, so its motion costs nothing there.
import { ArrowRight, Music } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import StageHero, { STAGE_BANNER, STAGE_BG, STAGE_CTA, STAGE_HREF, stageHeroText } from './StageHero';
import { homeClick } from './homeClick';

export default function StageBanner({ className = '', from }: { className?: string; /** the home's section, for its click count */ from?: Parameters<typeof homeClick>[0] }) {
  const s = stageHeroText(useLocale() === 'en');
  if (!STAGE_BANNER) return null;
  return (
    <Link href={STAGE_HREF} data-testid="stage-banner" onClick={() => { if (from) homeClick(from, 'puzzle-stage'); }}
      className={`relative isolate block h-[204px] overflow-hidden rounded-[22px] text-white [contain-intrinsic-size:auto_204px] [content-visibility:auto] transition active:scale-[.985] sm:h-[232px] sm:[contain-intrinsic-size:auto_232px] ${className}`} style={{ background: STAGE_BG }}>
      <StageHero band />
      <span className="relative flex h-full max-w-[60%] flex-col items-start p-[18px] sm:p-6">
        <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-black tracking-[-0.02em] text-[#ffe45c]"><Music size={12} strokeWidth={3} aria-hidden />{s.tag}</span>
        <b className="sth-title mt-2.5 block break-keep text-[27px] font-black leading-[1.1] tracking-[-0.06em] sm:text-[38px]">{s.title}</b>
        <span className="mt-1.5 block break-keep text-[12.5px] font-bold leading-[17px] text-white/90 sm:text-[14.5px] sm:leading-[20px]">{s.sub}</span>
        <span className="mt-auto inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-black tracking-[-0.03em] text-[#2a0850] shadow-[0_8px_20px_rgba(0,0,0,.28)]" style={{ background: STAGE_CTA }}>{s.cta}<ArrowRight size={15} strokeWidth={2.8} aria-hidden /></span>
      </span>
    </Link>
  );
}
