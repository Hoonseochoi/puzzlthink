"use client";

import { type CSSProperties, useEffect, useState } from 'react';
import { type BannerKind, type HeroKind, type Look, type Skin, PATTERN_CSS, bannerSkin, heroSkin } from '@/lib/bannerSkins';
import { hellWeekOf } from '@/lib/hell';
import { piecePeriodOf } from '@/lib/pieceWallet';
import { useNow } from '@/lib/useNow';

/** '#rrggbb' at an alpha, as rgba(). */
export const alpha = (hex: string, a: number) => { const s = hex.replace('#', ''); return `rgba(${[0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)).join(', ')}, ${a})`; };

/**
 * Development only: `?skinweek=3` shows every banner 3 weeks ahead (negative goes back), to preview the coming skins
 * on the real home. Production ignores it.
 */
function useDevShift() {
  const [shift, setShift] = useState(0);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const v = Number(new URLSearchParams(window.location.search).get('skinweek'));
    if (Number.isFinite(v) && v) setShift(Math.trunc(v)); // eslint-disable-line react-hooks/set-state-in-effect -- dev preview only, read after hydration
  }, []);
  return shift;
}

/** The weeks the banners follow: 피스 경쟁전's, 블랙피스's, and the site week (Wednesday 00:00 KST, same count as the piece week). */
export function useSkinWeeks() {
  const now = useNow() || undefined;
  const shift = useDevShift();
  const piece = piecePeriodOf(now) + shift;
  return { piece, hell: hellWeekOf(now) + shift, site: piece };
}

/** This week's skin of a banner that has no race of its own. */
export function useBannerSkin(kind: BannerKind) {
  return bannerSkin(kind, useSkinWeeks().site);
}
/** This week's skin of a today's-pick hero. */
export function useHeroSkin(kind: HeroKind) {
  return heroSkin(kind, useSkinWeeks().site);
}

const MASK = 'linear-gradient(115deg, transparent 30%, #000 95%)'; // the pattern fades out over the text side
const blob = (style: CSSProperties) => <span aria-hidden className="pointer-events-none absolute rounded-full blur-2xl" style={style} />;

/** The pattern of a look, faded over the text side. Also used by the heroes. */
export function SkinPattern({ look, className = '' }: { look: Look; className?: string }) {
  return <span aria-hidden className={`pointer-events-none absolute inset-0 ${className}`} style={{ ...PATTERN_CSS[look.pattern], maskImage: MASK, WebkitMaskImage: MASK }} />;
}

/**
 * Everything a skin paints behind a banner's text: pattern, glow(s), motif and, for some looks, a light sweep.
 * Put it first inside a `relative overflow-hidden` banner whose content is `relative`. `compact` (the thin bars):
 * pattern, a small glow and the stripe motifs only.
 */
export default function SkinDecor({ skin, compact = false }: { skin: Skin; compact?: boolean }) {
  const { look, accent } = skin;
  const a = (v: number) => alpha(accent, v);
  return (
    <>
      <SkinPattern look={look} />
      {compact
        ? blob({ right: -20, top: -40, width: 110, height: 110, background: a(0.3) })
        : <>
          {(look.glow === 'tr' || look.glow === 'split') && blob({ right: -24, top: -32, width: 144, height: 144, background: a(look.glow === 'split' ? 0.3 : 0.35) })}
          {(look.glow === 'bl' || look.glow === 'split') && blob({ left: -36, bottom: -56, width: 170, height: 170, background: a(look.glow === 'split' ? 0.16 : 0.2) })}
          {look.glow === 'center' && blob({ right: '4%', top: '50%', width: 150, height: 150, transform: 'translateY(-50%)', background: a(0.26) })}
        </>}
      {look.motif === 'stripeTop' && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${accent}, transparent 80%)` }} />}
      {look.motif === 'stripeLeft' && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[3px]" style={{ background: `linear-gradient(180deg, ${accent}, transparent 85%)` }} />}
      {!compact && look.motif === 'frame' && <span aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[18px] border" style={{ borderColor: a(0.3) }} />}
      {!compact && look.motif === 'corner' && <span aria-hidden className="pointer-events-none absolute right-0 top-0 h-14 w-14" style={{ background: a(0.2), clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} />}
      {!compact && look.sweep && <span aria-hidden className="home-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent" />}
    </>
  );
}

/** A timer/leader chip in a skin's accent (background 15%, ring 40%). */
export const chipStyle = (accent: string): CSSProperties => ({ background: alpha(accent, 0.15), color: accent, ['--tw-ring-color' as string]: alpha(accent, 0.4) });
