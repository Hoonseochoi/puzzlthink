"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { HandRow, MORRIS_ACCENT, MORRIS_INK, MorrisBoard } from '@/components/morris/MorrisParts';
import { type Player, moveLabel } from '@/lib/morris';
import { decodeMorris, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

export default function MorrisViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeMorris(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { frames } = data, last = frames.length - 1, many = frames[last].round > 1;
  const name = (at: number, p: Player) => (frames[at].mine === p ? sides.you : sides.rival); // colours swap every round
  return (
    <ReplayShell match={match} total={last} look={{ accent: MORRIS_ACCENT, ink: MORRIS_INK, fog: '62, 201, 214' }} ending={frames[last].state.reason}
      caption={(at) => {
        const f = frames[at];
        if (at === 0 || frames[at - 1].round !== f.round || !f.state.last) return t('roundStart', { n: f.round });
        const line = (many ? `${t('round', { n: f.round })} · ` : '') + t('at', { who: name(at, frames[at - 1].state.turn), at: moveLabel(f.state.last) });
        return f.state.winner !== null && at < last ? `${line} · ${f.state.winner === 'draw' ? t('roundDraw') : t('roundWin', { who: name(at, f.state.winner) })}` : line;
      }}
      better={(p) => (p.better.g === 'nine_mens_morris' ? moveLabel(p.better.a) : '')}
      turn={(at) => (frames[at].state.winner !== null ? null : name(at, frames[at].state.turn))}
      extra={(at) => <div className="mx-auto mt-3 grid max-w-[440px] grid-cols-2 gap-3 text-[11px] font-bold text-white/60">{([0, 1] as Player[]).map((p) => <div key={p}><p className="mb-1">{name(at, p)} · {t('hand')} {frames[at].state.hand[p]}</p><HandRow color={p} count={frames[at].state.hand[p]} /></div>)}</div>}>
      {(at, hint) => {
        const a = hint?.better.g === 'nine_mens_morris' ? hint.better.a : null, board = frames[at].state.board;
        return <MorrisBoard board={board} last={a ? { ...a, remove: null } : frames[at].state.last} selected={a?.from} marks={a ? board.map((_, i) => (i === a.to ? 'target' : i === a.remove ? 'remove' : null)) : undefined} />;
      }}
    </ReplayShell>
  );
}
