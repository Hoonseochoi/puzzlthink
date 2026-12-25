"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { MyPieces } from '@/components/PieceStone';
import WallGoBoard from '@/components/WallGoBoard';
import { WallGoVariant } from '@/components/WallGoCharacter';
import { FOG, PLAYER_COLORS, V2_PLAYER_COLORS } from '@/components/wallgoTheme';
import { decodeWallGo, safely } from '@/lib/replay/decode';
import type { ReviewPoint } from '@/lib/replay/review/types';
import { type PlayerId, type Variant, getTerritory, modesOf } from '@/lib/wallgo';
import BoardMarks, { type Marks } from '../BoardMarks';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

/** The piece's way and the wall to build, both on the board's own squares. */
function marksOf({ better }: ReviewPoint): Marks | null {
  if (better.g !== 'wallgo') return null;
  const cell = (r: number, c: number) => (root: HTMLElement) => root.querySelector(`[data-cell="${r * 7 + c}"]`);
  const { from, to } = better.move, [a, b] = better.wall.split('|').map((k) => k.split(',').map(Number));
  return { to: cell(to.row, to.col), from: cell(from.row, from.col), wall: [cell(a[0], a[1]), cell(b[0], b[1])] };
}

/** 벽바둑 and 벽바둑 II, two or three players. */
export default function WallGoViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const variant: Variant = match.game === 'wallgo2' ? 2 : 1;
  const data = useMemo(() => safely(() => decodeWallGo(match.moves ?? match.legacy, variant)), [match, variant]);
  if (!data) return <NoMoves match={match} />;
  const { me, frames } = data, mode = modesOf(variant)[data.mode], last = frames.length - 1;
  const others = mode.players.filter((p) => p !== me);
  const name = (p: PlayerId) => (p === me ? sides.you : others.length === 1 ? sides.rival : t(match.kind === 'ai' ? 'aiN' : 'rivalN', { n: others.indexOf(p) + 1 }));
  const names = ([0, 1, 2] as PlayerId[]).map((p) => (mode.players.includes(p) ? name(p) : ''));
  const land = (at: number) => getTerritory(frames[at].pieces.length >= mode.totalPieces ? frames[at].pieces : [], new Set(frames[at].walls), mode.totalPieces);
  const square = (p: { row: number; col: number }) => `${'ABCDEFG'[p.col]}${p.row + 1}`;
  const better = ({ better: b }: ReviewPoint) => (b.g !== 'wallgo' ? '' : b.move.brokenWall ? t('rvWallBreak', { from: square(b.move.from), to: square(b.move.to) })
    : b.move.distance ? t('rvWall', { from: square(b.move.from), to: square(b.move.to) }) : t('rvWallStay', { to: square(b.move.to) }));
  const caption = (at: number) => {
    const f = frames[at], before = frames[at - 1], who = f.by === null ? '' : name(f.by);
    const piece = f.kind === 'place' ? f.pieces.at(-1) : f.pieces.find((p, i) => p.row !== before.pieces[i]?.row || p.col !== before.pieces[i]?.col);
    const cell = piece ? square(piece) : '';
    return t(({ place: 'wgPlace', move: 'wgMove', both: 'wgBoth', wall: 'wgWall', break: 'wgBreak' } as const)[f.kind ?? 'wall'], { who, at: cell });
  };
  return (
    <WallGoVariant.Provider value={variant}>
      <MyPieces seat={me}>
        <ReplayShell match={match} total={last} look={{ accent: '#e0283a', image: FOG }} caption={caption} better={better} turn={(at) => (frames[at + 1]?.by != null ? name(frames[at + 1].by!) : null)}
          extra={(at) => {
            const { scores } = land(at);
            return <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] font-bold text-white/70">{mode.players.map((p) => <span key={p} className="flex items-center gap-1.5 rounded-md border border-white/10 bg-black/40 px-2.5 py-1.5"><i className="h-2 w-2 rounded-full" style={{ background: (variant === 2 ? V2_PLAYER_COLORS : PLAYER_COLORS)[p] }} />{name(p)} · {t('wgArea')} {scores[p]}</span>)}</div>;
          }}>
          {(at, hint) => <BoardMarks hint={hint} marksOf={marksOf}><WallGoBoard pieces={frames[at].pieces} walls={new Set(frames[at].walls.filter((w) => hint?.better.g !== 'wallgo' || w !== hint.better.move.brokenWall))} cellOwners={land(at).cellOwners} selectedPieceId={null} moves={[]} wallPieceId={null} playerNames={names} interactivePlayer={me} canPlace={false} onCellClick={() => {}} onWall={() => {}} /></BoardMarks>}
        </ReplayShell>
      </MyPieces>
    </WallGoVariant.Provider>
  );
}
