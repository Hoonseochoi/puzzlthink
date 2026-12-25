"use client";

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { FlipHorizontal2 } from 'lucide-react';
import { MyPieces } from '@/components/PieceStone';
import BlindGomokuBoard from '@/components/blindGomoku/BlindGomokuBoard';
import { BTN } from '@/components/ui/gameUi';
import { coordinateLabel, findWinningLine } from '@/lib/blindGomoku';
import { decodeBlindGomoku, safely } from '@/lib/replay/decode';
import type { ReviewPoint } from '@/lib/replay/review/types';
import BoardMarks, { type Marks } from '../BoardMarks';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

/** On the face that is turned up; both faces hold the same 225 points in the same order. */
const marksOf = ({ better }: ReviewPoint): Marks | null => (better.g === 'blind_gomoku' ? { to: (root) => root.querySelectorAll('[aria-hidden="false"] button')[better.at] ?? null } : null);

/** The game is over, so whose stone is whose is known (as in its own 복기); one tap shows the colours the players saw. */
export default function BlindGomokuViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const [truth, setTruth] = useState(true);
  const data = useMemo(() => safely(() => decodeBlindGomoku(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, moves } = data, names = sides.seats(me);
  const kept = match.moves as { r?: string | null } | null;
  return (
    <MyPieces seat={me}>
      <ReplayShell match={match} total={moves.length} look={{ accent: '#ffd166', ink: '#17120a', fog: '190, 132, 35' }} ending={kept?.r}
        caption={(at) => t('at', { who: names[(at - 1) % 2], at: coordinateLabel(moves[at - 1].row, moves[at - 1].col) })} turn={(at) => names[at % 2]}
        better={(p) => (p.better.g === 'blind_gomoku' ? t('rvAt', { at: coordinateLabel(Math.floor(p.better.at / 15), p.better.at % 15) }) : '')}
        extra={() => <div className="mt-3 flex justify-center"><button type="button" onClick={() => setTruth((v) => !v)} aria-pressed={truth} className={BTN}><FlipHorizontal2 size={14} />{t(truth ? 'colors' : 'truth')}</button></div>}>
        {(at, hint) => <BoardMarks hint={hint} marksOf={marksOf}><BlindGomokuBoard moves={moves.slice(0, at)} flipped={truth} interactive={false} previewColor={moves[0].color} winningLine={at === moves.length ? findWinningLine(moves) : null} onPlace={() => {}} /></BoardMarks>}
      </ReplayShell>
    </MyPieces>
  );
}
