"use client";

// The top row of the phone home (owner 12/19: it replaces the 이어하기 circles): PUZZLTHINK's originals as story-style
// circles. 퍼즐 크라임 EP.1 and EP.2 first, then 퍼즐의 탑, then the original games, newest first.
// Seen and tapped are counted (count_promo: row_shown home-originals, banner_click home-orig-<item>).
import { type ComponentType, type ReactNode, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame, GameId } from '@/lib/gameCatalog';
import { PUZZLE_CRIME_EPISODES } from '@/lib/puzzleCrime';
import { countPromo } from '@/lib/promoEvents';
import { FitTile } from './OpenMatchCard';
import { TOWER_SKIN } from './puzzleTower/TowerBanner';
import TowerArt from './puzzleTower/TowerArt';

const EP_SHORT: Record<number, { ko: string; en: string }> = { 1: { ko: '서재', en: 'Study' }, 2: { ko: '저택', en: 'Mansion' } };

type Item = { key: string; href: string; label: string; ring: string; face: ReactNode; isNew?: boolean };

export default function HomeOriginalsStrip({ games, newIds, Preview, onOpen, className = '' }: {
  /** The games this home shows (the Play app's list without its hidden games). */
  games: readonly CatalogGame[];
  /** NEW's order, newest first. */
  newIds: readonly GameId[];
  Preview: ComponentType<{ id: GameId }>;
  onOpen?: (href: string) => void;
  className?: string;
}) {
  const locale = useLocale();
  const en = locale === 'en';
  const tc = useTranslations('Common');
  const th = useTranslations('HomeApp');
  const t = useTranslations('Home');

  const crime: Item[] = PUZZLE_CRIME_EPISODES.filter((e) => e.no <= 2 && !!e.href).map((e) => ({
    key: `ep${e.no}`, href: e.href as string, ring: 'conic-gradient(#e8c77a, #7a5a1e, #e8c77a)',
    label: `EP.${e.no} ${EP_SHORT[e.no]?.[en ? 'en' : 'ko'] ?? ''}`.trim(),
    // eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp
    face: <img src={e.cover.src} alt={e[en ? 'en' : 'ko'].title} width={e.cover.w} height={e.cover.h} loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: e.cover.focus ?? '50% 35%' }} />,
  }));
  const tower: Item = {
    key: 'tower', href: '/puzzle-tower', label: th('evTowerTitle'), ring: 'conic-gradient(#f5c451, #6b4bd8, #f5c451)', isNew: true,
    face: <span className="flex h-full w-full items-center justify-center" style={{ background: TOWER_SKIN.bg }}><span className="block aspect-square w-[150%] shrink-0"><TowerArt still id="home-orig" /></span></span>,
  };
  const crimeHrefs = new Set(PUZZLE_CRIME_EPISODES.map((e) => e.href as string | null));
  const originals = games.filter((g) => g.original && !crimeHrefs.has(g.href as string));
  const rank = (g: CatalogGame) => { const i = newIds.indexOf(g.id); return i < 0 ? newIds.length : i; };
  const gameItems: Item[] = [...originals].sort((a, b) => rank(a) - rank(b)).map((g) => ({
    key: g.href.replace(/^\//, ''), href: g.href, label: tc(g.id), isNew: newIds.slice(0, 6).includes(g.id),
    ring: `conic-gradient(${g.color}, #2c1470, ${g.color})`,
    face: <FitTile title={tc(g.id)} className="h-full w-full"><Preview id={g.id} /></FitTile>,
  }));
  const items = [...crime, tower, ...gameItems];

  const seen = useCallback((el: HTMLElement | null) => {
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { countPromo('row_shown', 'home-originals'); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
  }, []);

  return (
    <section ref={seen} data-home-originals className={`px-4 pt-3 ${className}`}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="bg-[linear-gradient(90deg,#5b37c9,#b0852a)] bg-clip-text text-[10px] font-black tracking-[0.16em] text-transparent">PUZZLTHINK ORIGINAL</span>
        <Link href="/originals" className="flex items-center text-[10.5px] font-black text-black/40">{t('originalsAll')}<ChevronRight size={11} /></Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
        {items.map((it) => (
          <li key={it.key} className="shrink-0">
            <Link href={it.href as '/'} onClick={() => { countPromo('banner_click', `home-orig-${it.key}`.slice(0, 40), false); onOpen?.(it.href); }} className="flex w-[58px] flex-col items-center gap-1 active:scale-95">
              <span className="relative h-[58px] w-[58px] rounded-full p-[2.5px]" style={{ background: it.ring }}>
                <span className="block h-full w-full overflow-hidden rounded-full bg-[#17201e] ring-2 ring-[#f3f0e8]">{it.face}</span>
                {it.isNew && <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-[#ff4d5e] px-1 text-[8px] font-black leading-[13px] tracking-[0.06em] text-white ring-2 ring-[#f3f0e8]">NEW</span>}
              </span>
              <span className="w-full truncate text-center text-[10.5px] font-bold text-black/60">{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
