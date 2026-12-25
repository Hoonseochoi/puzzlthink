"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import RJTable from '@/components/russianJanggi/RJTable';
import { describeAction } from '@/components/russianJanggi/describe';
import { ACCENT, RJ_FOG } from '@/components/russianJanggi/theme';
import { decodeRussianJanggi, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function RussianJanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('RussianJanggi');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeRussianJanggi(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, states, moves } = data, names = sides.seats(me), last = states.length - 1;
  return (
    <ReplayShell match={match} total={last} look={{ accent: ACCENT, ink: '#1a1204', image: RJ_FOG }} ending={states[last].reason}
      caption={(at) => describeAction(t, states[at - 1], moves[at - 1], names[states[at - 1].turn])} turn={(at) => names[states[at].turn]}>
      {(at) => <RJTable game={states[at]} viewer={me} canAct={false} onAction={() => {}} names={names} />}
    </ReplayShell>
  );
}
