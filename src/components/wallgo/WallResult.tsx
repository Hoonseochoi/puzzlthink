"use client";

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { History } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type GameMode, type PlayerId, type Variant, getTerritory } from '@/lib/wallgo';
import type { ReplayPlayer } from '@/hooks/useReplayFrames';
import { EndRevealGate } from '../ui/EndReveal';
import { SEATS } from '../wallgoTheme';
import { type Frame, decidingTurn, readTurns } from './turns';
import WallBoard from './WallBoard';
import WallPiece from './WallPiece';
import { Ledger, fillTime } from './WallTable';

/**
 * The end of a game: the last land comes up on the board, then who won, the land each side holds and the move that decided
 * it on a small board (tap: the replay from there). `children` is the rest, on dark ground: ResultActions and what the
 * screen adds to it, given a way to open the replay from the start.
 */
export default function WallResult({ variant, mode, gameKey, winners, names, title, note, frames, replay, replaying, setReplaying, children }: {
  variant: Variant; mode: GameMode; gameKey: string; winners: PlayerId[]; names: string[]; title: string; note?: string | null;
  frames: Frame[]; replay: ReplayPlayer; replaying: boolean; setReplaying: (on: boolean) => void;
  children: (openReplay: () => void) => ReactNode;
}) {
  const t = useTranslations('WallGo');
  const turns = useMemo(() => readTurns(frames, mode), [frames, mode]);
  const best = useMemo(() => decidingTurn(turns, frames, mode, winners[0]), [turns, frames, mode, winners]);
  const turn = best < 0 ? null : turns[best], after = turn && frames[turn.end], final = frames.at(-1);
  const land = useMemo(() => (after ? getTerritory(after.pieces, new Set(after.walls), mode.totalPieces).cellOwners : {}), [after, mode.totalPieces]);
  const { scores } = useMemo(() => getTerritory(final?.pieces ?? [], new Set(final?.walls), mode.totalPieces), [final, mode.totalPieces]);
  const walls = useMemo(() => new Set(after?.walls), [after]);
  const upTo = useMemo(() => turns.slice(0, best + 1), [turns, best]);

  // Opening the replay starts it from the first position, so a jump into it waits for that.
  const [jump, setJump] = useState<number | null>(null);
  const [replayed, setReplayed] = useState<string | null>(null); // back from its replay, a game shows its result at once
  const { go } = replay;
  useEffect(() => {
    if (jump === null || !replaying) return;
    const timer = window.setTimeout(() => { go(jump); setJump(null); }, 0);
    return () => window.clearTimeout(timer);
  });
  const open = (at: number | null) => { setReplayed(gameKey); setJump(at); setReplaying(true); };

  if (replaying) return null;
  const sheet = (
    <div className="wgl-over">
      <div className="wgl-sheet" role="dialog" aria-label={title}>
        <div className="wgl-result">
          <div className="wgl-title-row">{winners.map((w) => <WallPiece key={w} variant={variant} player={w} />)}<h2>{title}</h2></div>
          <ol className="wgl-final">
            {[...mode.players].sort((a, b) => Number(winners.includes(b)) - Number(winners.includes(a)) || scores[b] - scores[a]).map((player) => <li key={player} data-p={player}><span>{names[player]}</span><b>{scores[player]}</b><small>{t('landUnit')}</small></li>)}
          </ol>
          {note && <p className="wgl-tie">{note}</p>}
          <Ledger scores={scores} players={mode.players} />
          {turn && after && (
            <button type="button" className="wgl-key" onClick={() => open(turn.end)}>
              <WallBoard variant={variant} pieces={after.pieces} walls={walls} owners={land} turns={upTo} numbers={false} className="wgl-mini" />
              <span>
                <strong>{t('decidingTitle')}</strong>
                <span>{t('decidingWho', { n: best + 1, player: names[turn.player] })}</span>
                <span>{turn.gained.length > 1 ? t('decidingLand', { n: turn.gained.length }) : t('decidingTurn')}</span>
                <em><History size={13} />{t('replayFromHere')}</em>
              </span>
            </button>
          )}
        </div>
        <div className="wgl-more">{children(() => open(null))}</div>
      </div>
    </div>
  );
  if (replayed === gameKey) return sheet;
  return <EndRevealGate endKey={gameKey} color={SEATS[variant][winners[0]]} ms={Math.min(3400, fillTime(turns.at(-1)) + 1500)} text={title}>{sheet}</EndRevealGate>;
}
