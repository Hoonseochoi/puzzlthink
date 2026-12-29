"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame } from '@/lib/gameCatalog';
import { isUpdatedGame } from '@/lib/homeToday';
import { pushRecent } from '@/lib/recentGames';
import { useNow } from '@/lib/useNow';
import { GameArt, NewBadge, Picture, UpdateMark } from '../GamePicture';
import { Stone } from '../StoneAvatar';
import { type HomeSection, homeClick } from './homeClick';

export { GameArt, NewBadge, Picture, UpdateMark };

/** Side room of a section's own lines: phones keep 16px, the desktop container has it already. */
export const PAD = 'px-4 sm:px-6 lg:px-0';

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
  const updated = isUpdatedGame(game.id, useNow());
  return (
    <li data-play-game={game.id} className={`shrink-0 snap-start ${width}`}>
      <Link href={game.href} onClick={() => { pushRecent(game.href); homeClick(section, game.href); }} className="group block transition active:scale-[.97]">
        <Picture game={game} className="transition duration-300 group-hover:-translate-y-1">{isNew ? <NewBadge /> : updated && <UpdateMark />}</Picture>
        <b className="mt-2 block truncate text-[13px] font-black leading-[18px] tracking-[-0.04em] lg:text-[15px] lg:leading-5">{tc(game.id)}</b>
        {sub && <span className={`block truncate text-[11px] font-bold leading-4 tracking-[-0.02em] lg:text-[12.5px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{sub}</span>}
      </Link>
    </li>
  );
}

const NUMERAL: CSSProperties = { WebkitTextStroke: '4px #17201e', paintOrder: 'stroke fill', fontFamily: 'Georgia, "Times New Roman", serif' };

/**
 * A place in the chart: the picture with its number standing on the corner. Under the name, who holds the game's #1 now
 * (their own profile icon and nickname, from home_board's `tops`); until that is known, or for a game with no #1, its genre.
 */
export function ChartTile({ game, place, sub, top }: { game: CatalogGame; place: number; sub: string; top?: { name: string; stone: string | null } }) {
  const tc = useTranslations('Common');
  const t = useTranslations('HomeToday');
  const updated = isUpdatedGame(game.id, useNow());
  return (
    <li data-play-game={game.id} className="w-[136px] shrink-0 snap-start sm:w-[164px] lg:w-[calc((100%-64px)/5)]">
      <Link href={game.href} onClick={() => { pushRecent(game.href); homeClick('chart', game.href); }} className="group block transition active:scale-[.97]">
        <span className="relative block">
          <Picture game={game} radius="rounded-[26px]" className="transition duration-300 group-hover:-translate-y-1">{updated && <UpdateMark className="left-2.5 top-2.5" />}</Picture>
          <span aria-hidden className={`absolute -bottom-4 text-[60px] font-black italic leading-none text-[#f3f0e8] lg:text-[72px] ${place > 9 ? '-left-0.5 tracking-[-0.12em]' : 'left-0'}`} style={NUMERAL}>{place}</span>
        </span>
        <span className={`mt-2 block ${place > 9 ? 'pl-[58px] lg:pl-[68px]' : 'pl-[38px] lg:pl-[46px]'}`}>
          <b className="block truncate text-[13.5px] font-black leading-[18px] tracking-[-0.04em] lg:text-[15.5px] lg:leading-5"><span className="sr-only">{t('rank', { n: place })} </span>{tc(game.id)}</b>
          {top ? (
            <span data-chart-top className="flex h-4 items-center gap-1 text-[11px] font-bold leading-4 tracking-[-0.02em] text-black/65 lg:text-[12.5px]">
              <Crown size={10} aria-hidden className="shrink-0 fill-[#f2c53d] text-[#b97c0c]" />
              {/* the icon home_board sent: no look-up of everyone's icons, covers or borders on the home page */}
              <Stone name={top.name} size={16} stone={top.stone} cover={false} border={0} />
              <span className="min-w-0 truncate"><span className="sr-only">{t('topHolder')} </span>{top.name}</span>
            </span>
          ) : <span className="block truncate text-[11px] font-bold leading-4 tracking-[-0.02em] text-black/55 lg:text-[12.5px]">{sub}</span>}
        </span>
      </Link>
    </li>
  );
}
