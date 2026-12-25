"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import CldBoard from '@/components/colorLinkDuel/CldBoard';
import { CLD_ACCENT, CLD_INK } from '@/components/colorLinkDuel/copy';
import { decodeColorLink, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function ColorLinkDuelViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeColorLink(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, first, reason, frames } = data, names = sides.seats(me), last = frames.length - 1;
  return (
    <ReplayShell match={match} total={last} stepMs={1300} look={{ accent: CLD_ACCENT, ink: CLD_INK, fog: '124, 108, 255' }} ending={reason}
      caption={(at) => { const f = frames[at]; return f.call !== null ? `${t('cldCall', { who: names[f.call] })} · ${t(f.paths?.some((p) => p && p.length > 1) ? 'cldProof' : 'cldNoProof')}` : t('cldPlace', { n: at, who: names[f.by!] }); }}
      better={(p) => (p.better.g !== 'color_link_duel' ? '' : t('call' in p.better ? 'rvCall' : 'paths' in p.better ? 'rvPaths' : 'rvStones'))}
      turn={(at) => names[(first + at) % 2]}>
      {(at, hint) => {
        const b = hint?.better.g === 'color_link_duel' ? hint.better : null;
        return <CldBoard board={frames[at].board} draft={b && 'stones' in b ? b.stones : undefined} lastCells={b ? [] : frames[at].stones.map(([c]) => c)} paths={b && 'paths' in b ? b.paths : frames[at].paths} />;
      }}
    </ReplayShell>
  );
}
