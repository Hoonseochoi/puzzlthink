"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import JanggiTable from '@/components/janggi/JanggiTable';
import { describeAction } from '@/components/janggi/describe';
import { GOLD, JANGGI_FOG } from '@/components/janggi/theme';
import { decodeJanggi, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function JanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('Janggi');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeJanggi(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, states, moves } = data, names = sides.seats(me), last = states.length - 1;
  return (
    <ReplayShell match={match} total={last} look={{ accent: GOLD, ink: '#1a1408', image: JANGGI_FOG }} ending={states[last].reason}
      caption={(at) => describeAction(t, states[at - 1], moves[at - 1], names[states[at - 1].turn])} turn={(at) => names[states[at].turn]}>
      {(at) => <JanggiTable game={states[at]} viewer={me} canAct={false} onAction={() => {}} />}
    </ReplayShell>
  );
}
