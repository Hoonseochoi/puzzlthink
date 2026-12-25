"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { MONORAIL_ACCENT, MONORAIL_INK, MonorailBoard, monorailFrames, useFrameCaption } from '@/components/monorail/MonorailParts';
import { moveText } from '@/lib/monorail';
import { decodeMonorail, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function MonorailViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => { const d = decodeMonorail(match.moves); return d && { me: d.me, reason: d.game.reason, frames: monorailFrames(d.game) }; }), [match]);
  const names = sides.seats(data?.me ?? 0);
  const caption = useFrameCaption((p) => names[p]);
  if (!data) return <NoMoves match={match} />;
  const { frames, reason } = data;
  return (
    <ReplayShell match={match} total={frames.length - 1} look={{ accent: MONORAIL_ACCENT, ink: MONORAIL_INK, fog: '116, 44, 52' }} ending={reason}
      caption={(at) => caption(frames[at])} turn={(at) => (frames[at + 1]?.entry ? names[frames[at + 1].entry!.by] : null)}
      better={(p) => (p.better.g !== 'monorail' ? '' : 'call' in p.better ? t('rvCall') : t('rvRail', { at: moveText(p.better) }))}>
      {(at, hint) => <MonorailBoard state={frames[at].state} pending={hint?.better.g === 'monorail' && 'tiles' in hint.better ? hint.better.tiles : undefined} />}
    </ReplayShell>
  );
}
