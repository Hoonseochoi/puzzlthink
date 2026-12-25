"use client";

import { type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { ICE_SEASON_END } from '@/lib/homeToday';
import type { Glance } from '@/lib/regionWar';
import { timeLeft, useNow } from '@/lib/useNow';
import { FitTile } from '../FitTile';
import { MiniBoard } from '../slitherlink/region/MiniBoard';
import { pushRecent, tint } from './homeData';
import { homeClick } from './homeClick';
import { GameArt, SectionHead, Shelf } from './HomeTiles';
import type { HomeBoard } from './useHomeBoard';

type Entry = { key: string; href: '/puzzle-cube' | '/proposition-go' | '/parking' | '/ice-delivery' | '/fog-slither' | '/region-war'; game?: GameId; done?: boolean; sub: string };

/** "2일 남음" / "3시간 남음" / "12분 남음". */
export function useTimeLeft() {
  const t = useTranslations('HomeToday');
  const now = useNow();
  return (ends: string | null | undefined) => {
    const left = ends && now ? timeLeft(Date.parse(ends), now) : null;
    return !left ? null : left.d ? t('leftDays', { n: left.d }) : left.h ? t('leftHours', { n: left.h }) : t('leftMinutes', { n: left.m });
  };
}

/**
 * 오늘의 도전: what renews daily. Every mark comes from home_board() (the tables the games keep): done = cleared at least
 * once today (KST). A guest, or a page that could not ask, sees plain entries. 산타의 빙판 배달 leaves with its season and
 * 지역대전 between seasons.
 */
export default function HomeDaily({ board, region, owners }: { board: HomeBoard | null | undefined; region: string | null | undefined; owners: Glance['owners'] }) {
  const t = useTranslations('HomeToday');
  const now = useNow();
  const left = useTimeLeft();
  const me = board?.me ?? null;
  const cube = me?.cube;
  const entries: Entry[] = [
    { key: 'cube', href: '/puzzle-cube', game: 'puzzleCube', done: cube?.ms != null, sub: cube?.ms != null ? t('cubeDone', { s: (cube.ms / 1000).toFixed(1) }) : cube?.left === 0 ? t('cubeOut') : cube && cube.left < 3 ? t('cubeLeft', { n: cube.left }) : t('s_cube') },
    { key: 'prop', href: '/proposition-go', game: 'propositionGo', done: me?.prop === 'clear', sub: me?.prop === 'clear' ? t('propDone') : me?.prop === 'running' ? t('propRunning') : me?.prop ? t('propOut') : t('s_prop') },
    { key: 'parking', href: '/parking', game: 'parking', done: !!me?.parking, sub: me?.parking ? t('parkingDone', { n: me.parking }) : t('s_parking') },
    ...(board?.ice !== false && now < ICE_SEASON_END ? [{ key: 'ice', href: '/ice-delivery', game: 'iceDelivery', done: !!me?.ice, sub: me?.ice ? t('iceDone', { n: me.ice, m: me.iceMaps }) : t('s_ice') } as const] : []),
    { key: 'fog', href: '/fog-slither', game: 'fogSlither', done: !!me?.fog, sub: me?.fog ? t('fogDone', { n: me.fog }) : t('s_fog') },
    ...(region !== null ? [{ key: 'region', href: '/region-war', done: !!me?.region, sub: me?.region ? t('regionDone', { n: me.region }) : left(region) ?? t('s_region') } as const] : []),
  ];
  const n = entries.filter((e) => e.done).length;
  const note: ReactNode = me ? (n === entries.length ? <span className="text-[#0b7a4b]">{t('dailyAll')}</span> : t('dailyDone', { n, m: entries.length })) : null;
  return (
    <>
      <SectionHead title={t('daily')} note={note} />
      <Shelf label={t('daily')} gap="gap-2.5 sm:gap-5 lg:gap-0" className="mt-2 [&>ul]:py-1.5 lg:[&>ul]:justify-between lg:[&>ul]:px-2">
        {entries.map((e) => {
          const color = GAMES.find((g) => g.id === e.game)?.color ?? '#8f7cff';
          return (
            <li key={e.key} data-play-game={e.game} className="w-[82px] shrink-0 snap-start sm:w-[96px] lg:w-[116px]">
              <Link href={e.href} onClick={() => { if (e.game) pushRecent(e.href); homeClick('daily', e.href); }} className="group block text-center transition active:scale-95">
                <span className={`relative mx-auto block h-[74px] w-[74px] rounded-full p-[3px] ring-[2.5px] transition group-hover:-translate-y-0.5 sm:h-[86px] sm:w-[86px] lg:h-[96px] lg:w-[96px] ${e.done ? 'ring-[#16a566]' : 'ring-[#17201e]'}`}>
                  <span className="relative block h-full w-full overflow-hidden rounded-full" style={{ background: e.game ? `linear-gradient(160deg, ${tint(color, 0.75)}, #17201e 90%)` : '#0a0817' }}>
                    {e.game ? <span className="absolute inset-[7%]"><FitTile title={t(`d_${e.key}`)} className="h-full w-full"><GameArt id={e.game} /></FitTile></span>
                      : <MiniBoard owners={owners} className="absolute left-1/2 top-1/2 h-[118%] w-[118%] -translate-x-1/2 -translate-y-1/2" />}
                    {e.done && <span className="absolute inset-0 flex items-center justify-center bg-[#0a3c28]/60 text-white"><Check size={34} strokeWidth={3.6} aria-label={t('done')} /></span>}
                  </span>
                </span>
                <b className="mt-2 block truncate text-[12px] font-black leading-4 tracking-[-0.05em] lg:text-[14px] lg:leading-5">{t(`d_${e.key}`)}</b>
                <span className={`block truncate text-[11px] font-extrabold leading-4 tracking-[-0.03em] lg:text-[12px] ${e.done ? 'text-[#0b7a4b]' : 'text-black/55'}`}>{e.sub}</span>
              </Link>
            </li>
          );
        })}
      </Shelf>
    </>
  );
}
