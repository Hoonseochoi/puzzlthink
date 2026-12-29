"use client";

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { type Piece, type Position, type Variant, getTerritory } from '@/lib/wallgo';
import type { StyleHabit } from '@/lib/wallgoStyle';
import WallBoard from './wallgo/WallBoard';

/** One turn of the 1위 스타일 AI that showed its style: the board after it, what it built and where the piece came from. */
export type StyleScene = { habit: StyleHabit; score: number; turn: number; pieces: Piece[]; walls: string[]; pieceId: string; wall?: string; from?: Position; to: Position };

/** Under the result, next to the shared buttons: the deciding-move row (wgl-key), here on the dark ground. */
export default function WallGoStyleScene({ variant, scene, name }: { variant: Variant; scene: StyleScene; name: string }) {
  const t = useTranslations('WallGo');
  const walls = new Set(scene.walls), { player } = scene.pieces.find((p) => p.id === scene.pieceId)!;
  const turn = { player, pieceId: scene.pieceId, from: scene.from ?? scene.to, to: scene.to, wall: scene.wall ?? '', start: 0, end: 0, gained: [], lead: null };
  return (
    <div className="wgl-key mt-4" style={{ '--ink': '#f0f3f5', '--dim': '#aeb8bf' } as CSSProperties} data-testid="style-scene">
      <WallBoard variant={variant} pieces={scene.pieces} walls={walls} owners={getTerritory(scene.pieces, walls, 0).cellOwners} turns={[turn]} numbers={false} className="wgl-mini" />
      <span>
        <strong>{t('styleSceneTitle')}</strong>
        <span>{t('styleSceneTurn', { turn: scene.turn })} {t(`styleHabit_${scene.habit}`, { player: name })}</span>
      </span>
    </div>
  );
}
