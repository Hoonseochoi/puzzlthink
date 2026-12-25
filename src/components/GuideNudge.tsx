"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, ChevronRight } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import { slowerThanAverage } from '@/lib/clearTime';
import type { GameId } from '@/lib/stats';
import { usePractice } from './OpenPractice';

/** The average answers within this of the result opening, or the button stays away: nothing under it moves later on. */
const ANSWER_MS = 1200;

export type TimedClear = { game: GameId; ms: number; /** Board size or level id, as slower_than_average knows it. */ level?: string | number };

function useSlowClear(clear: TimedClear | null | undefined): boolean {
  const [slow, setSlow] = useState(false);
  const game = clear?.game, ms = clear?.ms ?? 0, level = String(clear?.level ?? '');
  useEffect(() => {
    if (!game) return;
    let open = true;
    const timer = window.setTimeout(() => { open = false; }, ANSWER_MS);
    slowerThanAverage(game, level, ms).then((v) => { if (open) setSlow(v); });
    return () => { open = false; window.clearTimeout(timer); };
  }, [game, level, ms]);
  return !!game && slow;
}

/**
 * 「공략 보시고 다시 해볼까요?」 (owner, 12/26): the way to the game's guide on a result screen, full width right under
 * the 홈으로 / 다시 하기 row. Shows after a loss (`lost`: the outcome the screen puts on the record, never a draw), or
 * after a `clear` slower than the average clear of that game and level. Otherwise it renders nothing.
 *
 * - `path` is the game page ("/heavy13"); a game without a guide shows nothing.
 * - Pass `clear` only for a clear worth comparing: not a flagged run, not one that just took somebody's map.
 * - Not on a 퍼즐의 탑 floor (the tower has its own result) nor in practice beside an open room (leaving would close it).
 * - From a friend/open room the guide opens in a new tab, so reading it does not drop the player out of the room.
 */
export default function GuideNudge({ path, lost = false, clear, className = '' }: {
  path: string; lost?: boolean; clear?: TimedClear | null; className?: string;
}) {
  const t = useTranslations('Common');
  const pathname = usePathname();
  const tower = useTowerPlay();
  const practice = usePractice();
  const off = !!tower || !!practice || !GAMES.some((g) => g.href === path && g.hasGuide);
  const slow = useSlowClear(off || lost ? null : clear);
  if (off || !(lost || slow)) return null;
  const inRoom = pathname.includes('/room/');
  return (
    <Link href={`${path}/guide`} {...(inRoom ? { target: '_blank' } : {})} data-guide-nudge={lost ? 'lost' : 'slow'}
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-[12px] bg-[#2f6bff] px-4 py-2.5 text-left text-white shadow-[0_6px_22px_rgba(47,107,255,.45)] ring-1 ring-inset ring-white/25 transition hover:bg-[#4a7eff] active:scale-[.98] ${className}`}>
      <BookOpen size={20} className="shrink-0" />
      <span className="min-w-0 flex-1 break-keep">
        <span className="block text-[12px] font-bold leading-4">{t('guideNudgeLead')}</span>
        <span className="block text-[15px] font-black leading-5">{t('guideNudgeCta')}</span>
      </span>
      <ChevronRight size={18} className="shrink-0" />
    </Link>
  );
}
