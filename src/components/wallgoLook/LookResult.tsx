"use client";

import { useMemo, type ReactNode } from 'react';
import { History, House, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTerritory } from '@/lib/wallgo';
import { useLookCopy } from './copy';
import LookBoard from './LookBoard';
import LookPiece from './LookPiece';
import { Ledger } from './LookPlay';
import { type Turn, decidingTurn } from './turns';
import type { LookId, WallGoViewProps } from './types';

/**
 * The end of a game: who won, the land each side holds, and the move that decided it on a small board (tap: the replay
 * from there). Then the ad and the buttons, spaced as in ResultActions (the 300x250 box, 16px, 다시 하기).
 */
export default function LookResult({ look, variant, mode, winners, names, territory, frames, turns, ad, onNew, onExit, onReplay }: WallGoViewProps & {
  look: LookId; turns: Turn[]; ad: ReactNode; onExit: () => void; onReplay: (at: number) => void;
}) {
  const t = useTranslations('WallGo'), c = useLookCopy();
  const best = useMemo(() => decidingTurn(turns, frames, mode, winners[0]), [turns, frames, mode, winners]);
  const turn = best < 0 ? null : turns[best], after = turn && frames[turn.end];
  const land = useMemo(() => (after ? getTerritory(after.pieces, new Set(after.walls), mode.totalPieces).cellOwners : {}), [after, mode.totalPieces]);
  const walls = useMemo(() => new Set(after?.walls), [after]);
  const upTo = useMemo(() => turns.slice(0, best + 1), [turns, best]);
  const title = winners.length > 1 ? c.shared : winners[0] === 0 ? t('youWin') : t('playerWins', { player: names[winners[0]] });
  return (
    <div className="wgl-over">
      <div className="wgl-result" role="dialog" aria-label={title}>
        <div className="wgl-title-row">{winners.map((w) => <LookPiece key={w} look={look} variant={variant} player={w} />)}<h2>{title}</h2></div>
        <ol className="wgl-final">
          {[...mode.players].sort((a, b) => territory.scores[b] - territory.scores[a]).map((player) => <li key={player} data-p={player}><span>{names[player]}</span><b>{territory.scores[player]}</b><small>{c.unit}</small></li>)}
        </ol>
        <Ledger scores={territory.scores} players={mode.players} />
        {turn && after && (
          <button type="button" className="wgl-key" onClick={() => onReplay(turn.end)}>
            <LookBoard look={look} variant={variant} pieces={after.pieces} walls={walls} owners={land} turns={upTo} numbers={false} className="wgl-mini" />
            <span>
              <strong>{c.deciding}</strong>
              <span>{c.decidingLine(names[turn.player], best + 1)}</span>
              <span>{turn.gained.length > 1 ? c.decidingLand(turn.gained.length) : c.decidingLead}</span>
              <em><History size={13} />{c.fromHere}</em>
            </span>
          </button>
        )}
        {ad}
        <div className="wgl-acts">
          <button type="button" onClick={onExit}><House size={14} />{c.home}</button>
          <button type="button" data-main="" onClick={() => onNew()}><RotateCcw size={14} />{c.again}</button>
          <button type="button" onClick={() => onReplay(0)}><History size={14} />{c.replay}</button>
        </div>
      </div>
    </div>
  );
}
