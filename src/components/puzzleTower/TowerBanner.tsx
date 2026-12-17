'use client';

// 퍼즐의 탑 on the home page and the ORIGINAL pages: the event card's skin and side picture (in the home's event
// banners), and a full-width banner (the ORIGINAL tab, /originals). Fixed colours: the tower's galaxy night (deep navy,
// a violet nebula) with gold and silver starlight.
import { useTranslations } from 'next-intl';
import { ChevronRight, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { Skin } from '@/lib/bannerSkins';
import KeyArtStage from '@/components/titleScreen/KeyArtStage';
import TowerArt from './TowerArt';

export const TOWER_SKIN: Skin = {
  week: 0, look: { name: 'tower', angle: 160, pattern: 'stars', glow: 'tr', motif: 'none', sweep: true },
  from: '#2b2a8a', to: '#060a24', accent: '#f5c451', ink: '#2a1903',
  bg: 'radial-gradient(70% 110% at 88% 8%, rgba(245,196,81,.22) 0%, transparent 50%), radial-gradient(80% 120% at 8% 100%, rgba(120,80,255,.38) 0%, transparent 60%), linear-gradient(160deg, #1d2470 0%, #0b1038 55%, #060a24 100%)',
};

/** The event card's picture: the tower, small. */
export function TowerSide({ size = 112 }: { size?: number }) {
  return (
    <span className="relative block overflow-hidden rounded-xl ring-1 ring-[#f5c451]/45 shadow-[0_8px_22px_rgba(0,0,0,.5)]" style={{ width: size * 0.78, height: size }}>
      <span className="absolute inset-0 flex items-center justify-center bg-[#060a24]"><span className="block aspect-square w-[140%] shrink-0"><TowerArt still id="side" /></span></span>
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-[3px] font-mono text-[8.5px] font-black tracking-[0.12em] text-[#2a1903]">100F</span>
    </span>
  );
}

/** A full-width banner (ORIGINAL tab, /originals): the animated tower, the pitch, the way in. */
export default function TowerBanner({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  const th = useTranslations('HomeApp');
  return (
    <Link href="/puzzle-tower" data-testid="tower-banner"
      className={`group relative flex items-center gap-3 overflow-hidden rounded-[22px] p-3.5 text-white transition active:scale-[.985] lg:rounded-[26px] lg:p-5 ${dark ? 'ring-1 ring-[#f5c451]/30' : ''} ${className}`} style={{ background: TOWER_SKIN.bg }}>
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(1px_1px_at_20px_30px,#fff,transparent),radial-gradient(1.4px_1.4px_at_120px_70px,#fff3c4,transparent),radial-gradient(1px_1px_at_200px_20px,#dfe8ff,transparent),radial-gradient(1px_1px_at_260px_90px,#fff,transparent)] [background-size:300px_110px] [mask-image:linear-gradient(115deg,transparent_25%,#000_90%)]" />
      <KeyArtStage loop={9} className="h-[92px] w-[92px] shrink-0 overflow-hidden rounded-2xl ring-1 ring-[#f5c451]/40 lg:h-[120px] lg:w-[120px]"><TowerArt id="banner" /></KeyArtStage>
      <span className="relative min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[9.5px] font-black tracking-[0.16em] text-[#c9d4ff] lg:text-[10.5px]">PUZZLTHINK ORIGINAL<span className="rounded-full bg-[#ff4d5e] px-1.5 py-0.5 text-[8.5px] tracking-[0.08em] text-white">NEW</span></span>
        <b className="mt-0.5 block bg-[linear-gradient(180deg,#fffbe8,#f5c451_60%,#d08f22)] bg-clip-text text-[22px] font-black leading-[1.1] tracking-[-0.04em] text-transparent lg:text-[28px]">{th('evTowerTitle')}</b>
        <span className="mt-0.5 line-clamp-2 block break-keep text-[11px] font-bold leading-[14px] text-white/75 lg:text-[13px] lg:leading-[17px]">{th('evTowerSub')}</span>
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] px-3 py-1.5 text-[11.5px] font-black text-[#2a1903] transition group-hover:gap-1.5"><Play size={11} className="fill-current" />{th('evTowerCta')}<ChevronRight size={12} /></span>
      </span>
    </Link>
  );
}
