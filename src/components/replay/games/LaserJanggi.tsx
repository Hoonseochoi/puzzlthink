"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import LaserBoard from '@/components/laserJanggi/LaserBoard';
import { LASER_CYAN, LASER_FOG } from '@/components/laserJanggi/theme';
import { decodeLaser, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function LaserJanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('LaserJanggi');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeLaser(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, first, frames } = data, names = sides.seats(me), last = frames.length - 1;
  const kept = match.moves as { r?: string | null };
  return (
    <ReplayShell match={match} total={last} stepMs={1900} look={{ accent: LASER_CYAN, ink: '#041015', image: LASER_FOG }} ending={kept.r}
      caption={(at) => { const s = frames[at].shot!, player = names[s.owner]; return s.kingHits.length ? t('replayKing', { player }) : s.captured.length ? t('replayCaptured', { player, n: s.captured.length }) : t('replayShot', { player }); }}
      turn={(at) => names[(first + at) % 2]}>
      {(at) => <LaserBoard key={at} pieces={frames[at].pieces} current={0} interactive={false} selectedId={null} shot={frames[at].shot} shotKey={`r${at}`} onSelect={() => {}} onMove={() => {}} />}
    </ReplayShell>
  );
}
