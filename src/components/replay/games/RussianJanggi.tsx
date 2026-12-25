"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import RJTable from '@/components/russianJanggi/RJTable';
import { cellName, describeAction } from '@/components/russianJanggi/describe';
import { ACCENT, RJ_FOG } from '@/components/russianJanggi/theme';
import { decodeRussianJanggi, safely } from '@/lib/replay/decode';
import type { ReviewPoint } from '@/lib/replay/review/types';
import BoardMarks, { type Marks } from '../BoardMarks';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

function marksOf({ better }: ReviewPoint): Marks | null {
  if (better.g !== 'russian_janggi' || better.a.kind === 'pass') return null;
  const a = better.a, cell = (i: number) => (root: HTMLElement) => root.querySelector(`[aria-label="cell ${i + 1}"]`);
  return { to: cell(a.to), from: a.kind === 'move' ? cell(a.from) : undefined };
}

export default function RussianJanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('RussianJanggi'), tr = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeRussianJanggi(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, states, moves } = data, names = sides.seats(me), last = states.length - 1;
  return (
    <ReplayShell match={match} total={last} look={{ accent: ACCENT, ink: '#1a1204', image: RJ_FOG }} ending={states[last].reason}
      caption={(at) => describeAction(t, states[at - 1], moves[at - 1], names[states[at - 1].turn])} turn={(at) => names[states[at].turn]}
      better={(p) => {
        if (p.better.g !== 'russian_janggi' || p.better.a.kind === 'pass') return '';
        const a = p.better.a, size = a.kind === 'move' ? states[p.from].board[a.from].at(-1)!.size : a.size;
        return tr('rvMove', { piece: t(`size_${size}`), at: cellName(a.to) });
      }}>
      {(at, hint) => <BoardMarks hint={hint} marksOf={marksOf}><RJTable game={states[at]} viewer={me} canAct={false} onAction={() => {}} names={names} /></BoardMarks>}
    </ReplayShell>
  );
}
