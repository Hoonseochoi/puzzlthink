"use client";

import { useTranslations } from 'next-intl';
import type { StyleHabit } from '@/lib/wallgoStyle';
import type { Piece } from '@/lib/wallgo';
import WallGoDiagram from './WallGoDiagram';

/** One turn of the 1위 스타일 AI that showed its style: the board after it, what it built and where the piece came from. */
export type StyleScene = { habit: StyleHabit; score: number; turn: number; pieces: Piece[]; walls: string[]; wall?: string; from?: { row: number; col: number }; to: { row: number; col: number } };

const cell = (p: { row: number; col: number }) => `${'ABCDEFG'[p.col]}${p.row + 1}`;
/** "2,3|2,4" → the edge on the right of D3; "2,3|3,3" → the one below it. */
const edge = (key: string): [string, 'right' | 'down'] => { const [a, b] = key.split('|').map((s) => { const [row, col] = s.split(',').map(Number); return { row, col }; }); return [cell(a), a.row === b.row ? 'right' : 'down']; };

export default function WallGoStyleScene({ scene, name }: { scene: StyleScene; name: string }) {
  const t = useTranslations('WallGo');
  const text = t(`styleHabit_${scene.habit}`, { player: name });
  const moved = scene.from && cell(scene.from) !== cell(scene.to);
  return (
    <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-[#ffcf6b]/25 bg-[#ffcf6b]/[0.06] p-3 text-left" data-testid="style-scene">
      <div className="w-24 shrink-0"><WallGoDiagram label={text} spec={{
        pieces: scene.pieces.map((p) => [p.player, cell(p)]), walls: scene.walls.filter((w) => w !== scene.wall).map(edge),
        ...(scene.wall ? { danger: [edge(scene.wall)] } : {}), ...(moved ? { moves: [[cell(scene.from!), cell(scene.to)]] } : {}),
      }} /></div>
      <div className="min-w-0">
        <p className="text-[10px] font-black tracking-[0.06em] text-[#ffcf6b]">{t('styleSceneTitle')}</p>
        <p className="mt-1 break-keep text-xs leading-relaxed text-white/75">{t('styleSceneTurn', { turn: scene.turn })} {text}</p>
      </div>
    </div>
  );
}
