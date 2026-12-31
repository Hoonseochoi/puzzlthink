"use client";

import { type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import type { Glance } from '@/lib/regionWar';
import { FitTile } from '../FitTile';
import { PieceTodayTag } from '../PieceToday';
import { PuzzlePiece } from '../PuzzlePiece';
import { MiniBoard } from '../slitherlink/region/MiniBoard';
import { pushRecent, tint } from './homeData';
import { useDailyEntries } from './dailyEntries';
import { homeClick } from './homeClick';
import { GameArt, SectionHead, Shelf } from './HomeTiles';
import type { HomeBoard } from './useHomeBoard';

/** 오늘의 도전: what renews daily (dailyEntries.ts), with today's pieces as a tag beside the title. */
export default function HomeDaily({ board, region, owners }: { board: HomeBoard | null | undefined; region: string | null | undefined; owners: Glance['owners'] }) {
  const t = useTranslations('Daily');
  const me = board?.me ?? null;
  const entries = useDailyEntries(board, region);
  const n = entries.filter((e) => e.done).length;
  const note: ReactNode = me ? (n === entries.length ? <span className="text-[#0b7a4b]">{t('dailyAll')}</span> : t('dailyDone', { n, m: entries.length })) : null;
  return (
    <>
      <SectionHead title={t('daily')} note={note} action={<PieceTodayTag />} />
      <Shelf label={t('daily')} gap="gap-2 sm:gap-5 lg:gap-0" className="mt-2 [&>ul]:py-1.5 lg:[&>ul]:justify-between lg:[&>ul]:px-2">
        {entries.map((e) => {
          const color = GAMES.find((g) => g.id === e.game)?.color ?? '#8f7cff';
          return (
            <li key={e.key} data-play-game={e.game} className="w-[77px] shrink-0 snap-start sm:w-[96px] xl:w-[116px]">
              <Link href={e.href} onClick={() => { if (e.game) pushRecent(e.href); homeClick('daily', e.href); }} className="group block text-center transition active:scale-95">
                <span className={`relative mx-auto block h-[72px] w-[72px] rounded-full p-[3px] ring-[2.5px] transition group-hover:-translate-y-0.5 sm:h-[86px] sm:w-[86px] xl:h-[96px] xl:w-[96px] ${e.done ? 'ring-[#16a566]' : 'ring-[#17201e]'}`}>
                  <span className="relative block h-full w-full overflow-hidden rounded-full" style={{ background: e.game ? `linear-gradient(160deg, ${tint(color, 0.75)}, #17201e 90%)` : '#0a0817' }}>
                    {e.game ? <span className="absolute inset-[7%]"><FitTile title={e.name} className="h-full w-full"><GameArt id={e.game} /></FitTile></span>
                      : <MiniBoard owners={owners} className="absolute left-1/2 top-1/2 h-[118%] w-[118%] -translate-x-1/2 -translate-y-1/2" />}
                    {e.done && <span className="absolute inset-0 flex items-center justify-center bg-[#0a3c28]/60 text-white"><Check size={34} strokeWidth={3.6} aria-label={t('done')} /></span>}
                  </span>
                  {e.key !== 'region' && <span className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full bg-[#2a1063] py-[2px] pl-1 pr-1.5 text-[10px] font-black leading-none text-white ring-2 ring-[#f3efe5]"><PuzzlePiece size={11} />+1</span>}
                </span>
                <b className="mt-2 block truncate text-[12px] font-black leading-4 tracking-[-0.05em] lg:text-[14px] lg:leading-5">{e.name}</b>
                <span className={`block truncate text-[11px] font-extrabold leading-4 tracking-[-0.03em] lg:text-[12px] ${e.done ? 'text-[#0b7a4b]' : 'text-black/55'}`}>{e.sub}</span>
              </Link>
            </li>
          );
        })}
      </Shelf>
    </>
  );
}
