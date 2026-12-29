"use client";

import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Play, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame } from '@/lib/gameCatalog';
import { homeUpdates, updateDay } from '@/lib/homeToday';
import { pushRecent } from '@/lib/recentGames';
import { useNow } from '@/lib/useNow';
import { homeClick } from './homeClick';
import { PAD, Picture, SectionHead, Shelf, UpdateMark } from './HomeTiles';

/**
 * 업데이트된 게임 (owner 12/30, where 바로 한 판 was): a banner per game that was just updated (homeToday.ts, UPDATED), and
 * under it the slim way to 친구랑, the most used of the three buttons that stood here. With no update left, only that way.
 */
export default function HomeUpdates({ games, onFriends, className = '' }: { games: readonly CatalogGame[]; onFriends: () => void; className?: string }) {
  const t = useTranslations('HomeToday');
  const tc = useTranslations('Common');
  const en = useLocale() === 'en';
  const now = useNow();
  const list = homeUpdates(now).flatMap((u) => { const game = games.find((g) => g.id === u.id); return game ? [{ u, game }] : []; });
  return (
    <section className={className}>
      {list.length > 0 && <>
        <SectionHead title={t('updates')} note={t('updatesNote')} />
        <Shelf label={t('updates')} className="mt-2.5">
          {list.map(({ u, game }) => (
            <li key={game.id} data-play-game={game.id} className="w-[min(300px,82vw)] shrink-0 snap-start lg:w-[calc((100%-16px)/2)]">
              <Link href={game.href} onClick={() => { pushRecent(game.href); homeClick('update', game.href); }}
                className="group relative flex h-[124px] items-center gap-3 overflow-hidden rounded-[24px] bg-[#17201e] p-3 text-white transition active:scale-[.98] lg:h-[152px] lg:gap-4 lg:p-4"
                style={{ backgroundImage: `radial-gradient(130% 150% at 0% 0%, ${game.color}73, transparent 62%)` }}>
                <Picture game={game} radius="rounded-[20px]" className="w-[100px] shrink-0 transition duration-300 group-hover:-translate-y-0.5 lg:w-[120px]"><UpdateMark className="left-1.5 top-1.5" /></Picture>
                <span className="min-w-0 flex-1 self-stretch pt-1 lg:pt-2">
                  <span className="block text-[11px] font-black tracking-[-0.02em] text-[#6ff0bd] lg:text-[12.5px]">{t('updatedOn', { day: updateDay(u) })}</span>
                  <b className="mt-0.5 block truncate text-[18px] font-black leading-6 tracking-[-0.05em] lg:text-[22px] lg:leading-7">{tc(game.id)}</b>
                  <span className="mt-1 line-clamp-2 break-keep pr-1 text-[12px] font-bold leading-[16px] tracking-[-0.03em] text-white/80 lg:text-[13.5px] lg:leading-[19px]">{en ? u.en : u.ko}</span>
                </span>
                <span aria-hidden className="absolute bottom-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd36e] text-[#17201e] lg:h-8 lg:w-8"><Play size={11} className="ml-px fill-current" /></span>
              </Link>
            </li>
          ))}
        </Shelf>
      </>}
      <div className={`${list.length ? 'mt-1.5' : ''} ${PAD}`}>
        <button type="button" onClick={onFriends} className="flex h-12 w-full items-center gap-2 rounded-full bg-white px-4 text-left ring-1 ring-black/[.08] transition active:scale-[.985]">
          <Users size={16} className="shrink-0" /><b className="shrink-0 text-[14px] font-black tracking-[-0.04em]">{t('friends')}</b>
          <span className="min-w-0 truncate text-[12px] font-bold tracking-[-0.03em] text-black/60">{t('friendsSub')}</span>
          <ChevronRight size={16} className="ml-auto shrink-0 text-black/40" />
        </button>
      </div>
    </section>
  );
}
