"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import JanggiTable from '@/components/janggi/JanggiTable';
import { describeAction } from '@/components/janggi/describe';
import { GOLD, JANGGI_FOG } from '@/components/janggi/theme';
import { HANJA, cellName } from '@/lib/janggi';
import { decodeJanggi, safely } from '@/lib/replay/decode';
import type { ReviewPoint } from '@/lib/replay/review/types';
import BoardMarks, { type Marks } from '../BoardMarks';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

/** The preferred move on the board: an arrow for a piece, a ring for one put down from the hand. */
function marksOf({ better }: ReviewPoint): Marks | null {
  if (better.g !== 'janggi') return null;
  const a = better.a, cell = (i: number) => (root: HTMLElement) => root.querySelector(`[data-cell="${i}"]`);
  return { to: cell(a.to), from: a.kind === 'move' ? cell(a.from) : undefined };
}

export default function JanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('Janggi'), tr = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeJanggi(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, states, moves } = data, names = sides.seats(me), last = states.length - 1;
  return (
    <ReplayShell match={match} total={last} look={{ accent: GOLD, ink: '#1a1408', image: JANGGI_FOG }} ending={states[last].reason}
      caption={(at) => describeAction(t, states[at - 1], moves[at - 1], names[states[at - 1].turn])} turn={(at) => names[states[at].turn]}
      better={(p) => {
        if (p.better.g !== 'janggi') return '';
        const a = p.better.a, at = cellName(a.to);
        return a.kind === 'drop' ? tr('rvDrop', { piece: HANJA[a.type], at }) : tr('rvMove', { piece: HANJA[states[p.from].board[a.from]!.type], at });
      }}>
      {(at, hint) => <BoardMarks hint={hint} marksOf={marksOf}><JanggiTable game={states[at]} viewer={me} canAct={false} onAction={() => {}} /></BoardMarks>}
    </ReplayShell>
  );
}
