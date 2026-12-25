"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import TsoBoard from '@/components/threeStoryOmok/TsoBoard';
import { TSO_GOLD } from '@/components/threeStoryOmok/palette';
import { decodeThreeStory, safely } from '@/lib/replay/decode';
import { turnOf } from '@/lib/threeStoryOmok';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function ThreeStoryOmokViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeThreeStory(match.moves ?? match.legacy)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, frames } = data, names = sides.seats(me), last = frames.length - 1, many = frames[last].round > 1;
  return (
    <ReplayShell match={match} total={last} look={{ accent: TSO_GOLD, ink: '#1d1403', fog: '120, 90, 200' }} ending={frames[last].state.ending}
      caption={(at) => {
        const f = frames[at], round = many ? `${t('round', { n: f.round })} · ` : '';
        if (!f.last) return t('roundStart', { n: f.round });
        const line = round + t(f.last.k === 'move' ? 'tsoMove' : 'tsoPlace', { who: names[turnOf(frames[at - 1].state)] });
        return f.state.ending && at < last ? `${line} · ${f.state.winner === null ? t('roundDraw') : t('roundWin', { who: names[f.state.winner] })}` : line;
      }}
      better={(p) => (p.better.g === 'three_story_omok' ? t(p.better.a.k === 'move' ? 'rvTsoMove' : 'rvTsoPlace') : '')}
      turn={(at) => (frames[at].state.ending ? null : names[turnOf(frames[at].state)])}>
      {(at, hint) => {
        const { state: s, last: l } = frames[at], a = hint?.better.g === 'three_story_omok' ? hint.better.a : null;
        if (a) return <TsoBoard view={{ stacks: s.stacks, heights: true, selected: a.k === 'move' ? a.from : null, targets: [a.to], ghost: { cell: a.to, seat: me } }} />;
        return <TsoBoard view={{ stacks: s.stacks, heights: true, last: l && l.k !== 'pass' ? { from: l.k === 'move' ? l.from : undefined, to: l.to } : null, win: s.win?.cells ?? [] }} />;
      }}
    </ReplayShell>
  );
}
