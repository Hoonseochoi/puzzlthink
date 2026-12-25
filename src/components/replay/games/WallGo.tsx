"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { MyPieces } from '@/components/PieceStone';
import WallGoBoard from '@/components/WallGoBoard';
import { WallGoVariant } from '@/components/WallGoCharacter';
import { FOG, PLAYER_COLORS, V2_PLAYER_COLORS } from '@/components/wallgoTheme';
import { decodeWallGo, safely } from '@/lib/replay/decode';
import { type PlayerId, type Variant, getTerritory, modesOf } from '@/lib/wallgo';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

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
  const caption = (at: number) => {
    const f = frames[at], before = frames[at - 1], who = f.by === null ? '' : name(f.by);
    const piece = f.kind === 'place' ? f.pieces.at(-1) : f.pieces.find((p, i) => p.row !== before.pieces[i]?.row || p.col !== before.pieces[i]?.col);
    const cell = piece ? `${'ABCDEFG'[piece.col]}${piece.row + 1}` : '';
    return t(({ place: 'wgPlace', move: 'wgMove', both: 'wgBoth', wall: 'wgWall', break: 'wgBreak' } as const)[f.kind ?? 'wall'], { who, at: cell });
  };
  return (
    <WallGoVariant.Provider value={variant}>
      <MyPieces seat={me}>
        <ReplayShell match={match} total={last} look={{ accent: '#e0283a', image: FOG }} caption={caption} turn={(at) => (frames[at + 1]?.by != null ? name(frames[at + 1].by!) : null)}
          extra={(at) => {
            const { scores } = land(at);
            return <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] font-bold text-white/70">{mode.players.map((p) => <span key={p} className="flex items-center gap-1.5 rounded-md border border-white/10 bg-black/40 px-2.5 py-1.5"><i className="h-2 w-2 rounded-full" style={{ background: (variant === 2 ? V2_PLAYER_COLORS : PLAYER_COLORS)[p] }} />{name(p)} · {t('wgArea')} {scores[p]}</span>)}</div>;
          }}>
          {(at) => <WallGoBoard pieces={frames[at].pieces} walls={new Set(frames[at].walls)} cellOwners={land(at).cellOwners} selectedPieceId={null} moves={[]} wallPieceId={null} playerNames={names} interactivePlayer={me} canPlace={false} onCellClick={() => {}} onWall={() => {}} />}
        </ReplayShell>
      </MyPieces>
    </WallGoVariant.Provider>
  );
}
