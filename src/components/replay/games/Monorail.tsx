"use client";

import { useMemo } from 'react';
import { MONORAIL_ACCENT, MONORAIL_INK, MonorailBoard, monorailFrames, useFrameCaption } from '@/components/monorail/MonorailParts';
import { decodeMonorail, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function MonorailViewer({ match }: ViewerProps) {
  const sides = useSides(match);
  const data = useMemo(() => safely(() => { const d = decodeMonorail(match.moves); return d && { me: d.me, reason: d.game.reason, frames: monorailFrames(d.game) }; }), [match]);
  const names = sides.seats(data?.me ?? 0);
  const caption = useFrameCaption((p) => names[p]);
  if (!data) return <NoMoves match={match} />;
  const { frames, reason } = data;
  return (
    <ReplayShell match={match} total={frames.length - 1} look={{ accent: MONORAIL_ACCENT, ink: MONORAIL_INK, fog: '116, 44, 52' }} ending={reason}
      caption={(at) => caption(frames[at])} turn={(at) => (frames[at + 1]?.entry ? names[frames[at + 1].entry!.by] : null)}>
      {(at) => <MonorailBoard state={frames[at].state} />}
    </ReplayShell>
  );
}
