"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { MyPieces } from '@/components/PieceStone';
import { ChargeDiamonds, FLIP_ACCENT, FLIP_INK, FlipOmokBoard, STONE_HEX } from '@/components/flipOmok/FlipOmokParts';
import { type Player, coordinateLabel } from '@/lib/flipOmok';
import { decodeFlipOmok, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

const NONE = new Set<number>();

export default function FlipOmokViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodeFlipOmok(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, frames } = data, names = sides.seats(me === 1 ? 0 : 1), last = frames.length - 1;
  const kept = match.moves as { r?: string | null };
  const mover = (at: number): Player => (at % 2 ? 1 : 2);
  return (
    <MyPieces seat={me}>
      <ReplayShell match={match} total={last} look={{ accent: FLIP_ACCENT, ink: FLIP_INK, fog: '63, 184, 255' }} ending={kept.r}
        caption={(at) => { const f = frames[at], v = { who: names[mover(at) - 1], at: coordinateLabel(f.last!) }; return f.flipped.length ? t('flipped', { ...v, n: f.flipped.length }) : t('at', v); }}
        turn={(at) => names[at % 2]}
        extra={(at) => <div className="mt-3 flex justify-center gap-5 text-[11px] font-bold text-white/60">{([1, 2] as Player[]).map((p) => <span key={p} className="flex items-center gap-2">{names[p - 1]}<ChargeDiamonds left={frames[at].charges[p]} color={STONE_HEX[p]} /></span>)}</div>}>
        {(at) => <FlipOmokBoard board={frames[at].board} last={frames[at].last} flipped={frames[at].flipped} flipKey={at} win={frames[at].win} ghost={1} interactive={false} banned={NONE} onTap={() => {}} />}
      </ReplayShell>
    </MyPieces>
  );
}
