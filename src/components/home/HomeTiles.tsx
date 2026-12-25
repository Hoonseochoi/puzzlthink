"use client";

import { Suspense, lazy, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame, GameId } from '@/lib/gameCatalog';
import { useSeasonCards } from '@/lib/useSeason';
import { PlanetFace } from '../galaxy/GalaxyPieces';
import { FitTile } from '../FitTile';
import { SEASON_CARD, pushRecent, tint } from './homeData';
import { type HomeSection, homeClick } from './homeClick';

// The pictures of every game are most of the old home's script. FitTile draws one only in the browser, when its tile
// comes near, so their code loads then too and never holds up the first screen. (No Suspense in the server HTML: nothing
// inside FitTile renders there.)
const Art = lazy(() => import('../GamePreview').then((m) => ({ default: m.GamePreview })));
export const GameArt = ({ id }: { id: GameId }) => <Suspense fallback={null}><Art id={id} /></Suspense>;

/** Side room of a section's own lines: phones keep 16px, the desktop container has it already. */
export const PAD = 'px-4 sm:px-6 lg:px-0';

/** A game's picture in its frame: the game's tint (or the season's frame) round the dark board. */
export function Picture({ game, className = '', children, inset = 'inset-[7%]', radius = 'rounded-[24px]' }: { game: CatalogGame; className?: string; children?: ReactNode; inset?: string; radius?: string }) {
  const tc = useTranslations('Common');
  const season = useSeasonCards()(game.id);
  return (
    <span className={`relative block aspect-square overflow-hidden ${radius} ${className}`} style={season ? SEASON_CARD[season] : { background: `linear-gradient(160deg, ${tint(game.color, 0.5)} 0%, ${tint(game.color, 0.2)} 100%)`, boxShadow: `inset 0 0 0 1px ${tint(game.color, 0.3)}` }}>
      <span className={`absolute ${inset} overflow-hidden rounded-[22%] bg-[#17201e]`}><FitTile title={tc(game.id)} className="h-full w-full"><GameArt id={game.id} /></FitTile></span>
      {season === 'galaxy' && <PlanetFace className="absolute bottom-[1.5%] right-[1.5%] h-[25%] w-[25%]" />}
      {children}
    </span>
  );
}

export const NewBadge = ({ className = 'left-2 top-2' }: { className?: string }) => <span className={`absolute z-[1] rounded-full bg-[#e0362a] px-1.5 py-[3px] text-[9px] font-black leading-none tracking-[0.08em] text-white ${className}`}>NEW</span>;

/** A section's title line: the name, a quiet note, and the way to all of it. */
export function SectionHead({ id, title, note, action, dark = false }: { id?: string; title: ReactNode; note?: ReactNode; action?: ReactNode; dark?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 ${PAD}`}>
      <h2 id={id} className="shrink-0 text-[19px] font-black leading-6 tracking-[-0.05em] lg:text-[23px] lg:leading-7">{title}</h2>
      {note && <span className={`min-w-0 truncate text-[12px] font-extrabold tracking-[-0.02em] lg:text-[13px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{note}</span>}
      {action && <span className="ml-auto shrink-0">{action}</span>}
    </div>
  );
}
export const MORE = 'group/more -my-2.5 -mr-1 flex min-h-11 items-center gap-0.5 px-1 text-[12.5px] font-extrabold tracking-[-0.02em] transition';

/** A sideways row. Touch swipes it; with a mouse, arrows appear at its ends while there is more that way. */
export function Shelf({ children, className = '', gap = 'gap-3 lg:gap-4', label, bleed = true }: { children: ReactNode; className?: string; gap?: string; label: string; bleed?: boolean }) {
  const t = useTranslations('HomeToday');
  const ref = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ l: false, r: false });
  const look = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const l = el.scrollLeft > 8, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
    setMore((v) => (v.l === l && v.r === r ? v : { l, r }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => ro.disconnect();
  }, [look]);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = 'absolute top-[38%] z-[2] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#17201e] shadow-[0_8px_24px_rgba(23,32,30,.22)] ring-1 ring-black/10 transition hover:scale-105 [@media(hover:hover)_and_(pointer:fine)]:flex';
  return (
    <div className={`relative ${className}`}>
      <ul ref={ref} aria-label={label} onScroll={look} className={`flex snap-x overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] ${gap} ${bleed ? 'scroll-px-4 px-4 sm:scroll-px-6 sm:px-6 lg:scroll-px-0 lg:px-0' : ''}`}>{children}</ul>
      {more.l && <button type="button" aria-label={t('prev')} onClick={() => go(-1)} className={`${arrow} left-1 lg:-left-3`}><ChevronLeft size={20} /></button>}
      {more.r && <button type="button" aria-label={t('next')} onClick={() => go(1)} className={`${arrow} right-1 lg:-right-3`}><ChevronRight size={20} /></button>}
    </div>
  );
}

/** A game on a shelf. */
export function GameTile({ game, section, sub, isNew = false, dark = false, width = 'w-[112px] sm:w-[136px] lg:w-[168px]' }: { game: CatalogGame; section: HomeSection; sub?: ReactNode; isNew?: boolean; dark?: boolean; width?: string }) {
  const tc = useTranslations('Common');
  return (
    <li data-play-game={game.id} className={`shrink-0 snap-start ${width}`}>
      <Link href={game.href} onClick={() => { pushRecent(game.href); homeClick(section, game.href); }} className="group block transition active:scale-[.97]">
        <Picture game={game} className="transition duration-300 group-hover:-translate-y-1">{isNew && <NewBadge />}</Picture>
        <b className="mt-2 block truncate text-[13px] font-black leading-[18px] tracking-[-0.04em] lg:text-[15px] lg:leading-5">{tc(game.id)}</b>
        {sub && <span className={`block truncate text-[11px] font-bold leading-4 tracking-[-0.02em] lg:text-[12.5px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{sub}</span>}
      </Link>
    </li>
  );
}

const NUMERAL: CSSProperties = { WebkitTextStroke: '4px #17201e', paintOrder: 'stroke fill', fontFamily: 'Georgia, "Times New Roman", serif' };

/** A place in the chart: the picture with its number standing on the corner. */
export function ChartTile({ game, place, sub }: { game: CatalogGame; place: number; sub: string }) {
  const tc = useTranslations('Common');
  const t = useTranslations('HomeToday');
  return (
    <li data-play-game={game.id} className="w-[136px] shrink-0 snap-start sm:w-[164px] lg:w-[calc((100%-64px)/5)]">
      <Link href={game.href} onClick={() => { pushRecent(game.href); homeClick('chart', game.href); }} className="group block transition active:scale-[.97]">
        <span className="relative block">
          <Picture game={game} radius="rounded-[26px]" className="transition duration-300 group-hover:-translate-y-1" />
          <span aria-hidden className={`absolute -bottom-4 text-[60px] font-black italic leading-none text-[#f3f0e8] lg:text-[72px] ${place > 9 ? '-left-0.5 tracking-[-0.12em]' : 'left-0'}`} style={NUMERAL}>{place}</span>
        </span>
        <span className={`mt-2 block ${place > 9 ? 'pl-[58px] lg:pl-[68px]' : 'pl-[38px] lg:pl-[46px]'}`}>
          <b className="block truncate text-[13.5px] font-black leading-[18px] tracking-[-0.04em] lg:text-[15.5px] lg:leading-5"><span className="sr-only">{t('rank', { n: place })} </span>{tc(game.id)}</b>
          <span className="block truncate text-[11px] font-bold leading-4 tracking-[-0.02em] text-black/55 lg:text-[12.5px]">{sub}</span>
        </span>
      </Link>
    </li>
  );
}
