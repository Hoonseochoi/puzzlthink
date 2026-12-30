"use client";

import { useEffect, useState } from 'react';
import { GAMES } from '@/lib/gameCatalog';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import { slowerThanAverage } from '@/lib/clearTime';
import { isOwnBest, noteClear, pickRead } from '@/lib/readStore';
import type { GameId } from '@/lib/stats';
import { usePractice } from './OpenPractice';
import ReadCard from './ReadCard';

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

/** After a clear: a top player's column when it beat this browser's own best, else the guide when it was a slow one. */
function ClearNudge({ path, clear, className }: { path: string; clear: TimedClear; className: string }) {
  const level = String(clear.level ?? '');
  const [best] = useState(() => isOwnBest(clear.game, level, clear.ms) && !!pickRead(path, 'best'));
  useEffect(() => { noteClear(clear.game, level, clear.ms); }, [clear.game, level, clear.ms]);
  const slow = useSlowClear(best ? null : clear);
  return best || slow ? <ReadCard path={path} moment={best ? 'best' : 'slow'} className={className} /> : null;
}

/**
 * 「공략 보시고 다시 해볼까요?」 (owner, 12/26): one thing to read on a result screen, full width right under the
 * 홈으로 / 다시 하기 row. Shows after a loss (`lost`: the outcome the screen puts on the record, never a draw), after a
 * `clear` slower than the average clear of that game and level, after a clear that beat the player's own best, or after
 * a `best` win (over a hard AI). Otherwise it renders nothing.
 *
 * It opens the game's guide the first time; the next times another piece that fits the moment (src/lib/reads.ts: why
 * people lose this game, the AI's gaps, a top player's column), and the guide again when there is nothing new.
 *
 * - `path` is the game page ("/heavy13"); a game without a guide shows nothing.
 * - Pass `clear` only for a clear worth comparing: not a flagged run, not one that just took somebody's map.
 * - Not on a 퍼즐의 탑 floor (the tower has its own result) nor in practice beside an open room (leaving would close it).
 */
export default function GuideNudge({ path, lost = false, clear, best = false, className = '' }: {
  path: string; lost?: boolean; clear?: TimedClear | null; best?: boolean; className?: string;
}) {
  const tower = useTowerPlay();
  const practice = usePractice();
  if (tower || practice || !GAMES.some((g) => g.href === path && g.hasGuide)) return null;
  if (lost) return <ReadCard path={path} moment="lost" className={className} />;
  if (best) return <ReadCard path={path} moment="best" className={className} />;
  return clear ? <ClearNudge key={`${clear.game}:${clear.level}:${clear.ms}`} path={path} clear={clear} className={className} /> : null;
}
