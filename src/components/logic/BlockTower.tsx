import { GLASS } from '@/lib/blockstack';
import type { FaceMood } from '@/lib/blockFaces';
import { cubeColor, shade } from '@/lib/blockstackIso';
import BlockFace from './BlockFace';

/** One cube of a little tower: grid spot (x, y), floor z, colour (9 = glass). */
export type TowerCube = { x: number; y: number; z: number; v: number };

/** 「내 블록 탑」 tiers: 1, 3 and 5 block characters stacked a little higher each time. */
export const TOWER_TIERS = [1, 3, 5] as const;
export type TowerTier = (typeof TOWER_TIERS)[number];
export const towerCubes = (tier: TowerTier): TowerCube[] => tier === 1
  ? [{ x: 0, y: 0, z: 0, v: 6 }]
  : tier === 3
    ? [{ x: -0.5, y: 0.5, z: 0, v: 5 }, { x: 0.5, y: -0.5, z: 0, v: 4 }, { x: 0, y: 0, z: 1, v: 2 }]
    : [{ x: -1, y: 0, z: 0, v: 5 }, { x: 0, y: -1, z: 0, v: 4 }, { x: 0, y: 0, z: 0, v: 1 }, { x: -0.5, y: -0.5, z: 1, v: 3 }, { x: -0.5, y: -0.5, z: 2, v: 6 }];

const f1 = (n: number) => Math.round(n * 100) / 100;

/**
 * Isometric block characters (server-safe SVG), drawn back to front around (cx, cy) with cube size `s`.
 * `crown` puts a gold crown on the top cube (a ranking #1).
 */
export default function BlockTower({ cubes, s, cx, cy, crown = false, mood = 'idle', idPrefix = 'bt' }: {
  cubes: TowerCube[]; s: number; cx: number; cy: number; crown?: boolean; mood?: FaceMood; idPrefix?: string;
}) {
  const sorted = [...cubes].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  const top = sorted.reduce((best, c) => (c.z > best.z ? c : best), sorted[0]);
  const at = (c: TowerCube) => ({ ox: cx + (c.x - c.y) * s * 0.87, oy: cy + (c.x + c.y) * s * 0.5 - c.z * s });
  return (
    <g>
      {sorted.map((c, k) => {
        const { ox, oy } = at(c);
        const glass = c.v === GLASS, base = cubeColor(c.v), o = glass ? 0.35 : 1;
        const topFace = `M${f1(ox)} ${f1(oy - s)}L${f1(ox + s * 0.87)} ${f1(oy - s * 0.5)}L${f1(ox)} ${f1(oy)}L${f1(ox - s * 0.87)} ${f1(oy - s * 0.5)}Z`;
        const left = `M${f1(ox - s * 0.87)} ${f1(oy - s * 0.5)}L${f1(ox)} ${f1(oy)}L${f1(ox)} ${f1(oy + s)}L${f1(ox - s * 0.87)} ${f1(oy + s * 0.5)}Z`;
        const right = `M${f1(ox + s * 0.87)} ${f1(oy - s * 0.5)}L${f1(ox)} ${f1(oy)}L${f1(ox)} ${f1(oy + s)}L${f1(ox + s * 0.87)} ${f1(oy + s * 0.5)}Z`;
        return (
          <g key={`${idPrefix}${k}`} stroke={glass ? '#ffffff' : '#1a0f3d'} strokeWidth={f1(s * 0.07)} strokeLinejoin="round">
            <path d={left} fill={glass ? base : base} fillOpacity={o} />
            <path d={right} fill={glass ? base : shade(base, -0.22)} fillOpacity={o} />
            <path d={topFace} fill={glass ? base : shade(base, 0.2)} fillOpacity={o} />
            {!glass && <g transform={`matrix(${f1(s * 0.87)} ${f1(s * 0.5)} 0 ${f1(s)} ${f1(ox - s * 0.87)} ${f1(oy - s * 0.5)})`} stroke="none"><BlockFace v={c.v} mood={mood} /></g>}
          </g>
        );
      })}
      {crown && top && (() => {
        const { ox, oy } = at(top);
        const w = s * 0.95, y0 = oy - s * 1.05;
        return <path d={`M${f1(ox - w / 2)} ${f1(y0)} L${f1(ox - w / 2 - s * 0.08)} ${f1(y0 - s * 0.55)} L${f1(ox - w / 4)} ${f1(y0 - s * 0.28)} L${f1(ox)} ${f1(y0 - s * 0.7)} L${f1(ox + w / 4)} ${f1(y0 - s * 0.28)} L${f1(ox + w / 2 + s * 0.08)} ${f1(y0 - s * 0.55)} L${f1(ox + w / 2)} ${f1(y0)} Z`}
          fill="#ffd23f" stroke="#7d5306" strokeWidth={f1(s * 0.07)} strokeLinejoin="round" />;
      })()}
    </g>
  );
}
