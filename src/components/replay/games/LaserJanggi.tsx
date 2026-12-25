"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import LaserBoard from '@/components/laserJanggi/LaserBoard';
import { LASER_CYAN, LASER_FOG } from '@/components/laserJanggi/theme';
import { type LaserAction, applyLaserAction } from '@/lib/laserJanggi';
import { decodeLaser, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function LaserJanggiViewer({ match }: ViewerProps) {
  const t = useTranslations('LaserJanggi');
  const tr = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeLaser(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, first, frames } = data, names = sides.seats(me), last = frames.length - 1;
  const words = (from: number, a: LaserAction) => {
    const piece = t(`pieces.${frames[from].pieces.find((p) => p.id === a.pieceId)!.type}.name`);
    return a.type === 'move' ? tr('rvMove', { piece, at: `${String.fromCharCode(65 + a.col)}${8 - a.row}` }) : tr(a.delta > 0 ? 'rvLaserRight' : 'rvLaserLeft', { piece });
  };
  const kept = match.moves as { r?: string | null };
  return (
    <ReplayShell match={match} total={last} stepMs={1900} look={{ accent: LASER_CYAN, ink: '#041015', image: LASER_FOG }} ending={kept.r}
      caption={(at) => { const s = frames[at].shot!, player = names[s.owner]; return s.kingHits.length ? t('replayKing', { player }) : s.captured.length ? t('replayCaptured', { player, n: s.captured.length }) : t('replayShot', { player }); }}
      turn={(at) => names[(first + at) % 2]}
      better={(p) => (p.better.g === 'laser_janggi' ? words(p.from, p.better.a) : '')}>
      {(at, hint) => {
        const a = hint?.better.g === 'laser_janggi' ? hint.better.a : null, res = a && applyLaserAction(frames[at].pieces, me, a);
        // The game's own preview: the piece where it would go, and the beam it would fire.
        if (a && res) return <LaserBoard key={`hint${at}`} pieces={frames[at].pieces} current={me} interactive={false} selectedId={a.pieceId} shot={null} preview={{ action: a, pieces: res.pieces, shot: res.shot }} onSelect={() => {}} onMove={() => {}} />;
        return <LaserBoard key={at} pieces={frames[at].pieces} current={0} interactive={false} selectedId={null} shot={frames[at].shot} shotKey={`r${at}`} onSelect={() => {}} onMove={() => {}} />;
      }}
    </ReplayShell>
  );
}
