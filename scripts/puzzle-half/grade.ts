// 퍼즐하프: how hard a shape is, from its geometry alone (first guess; to be compared with real results later).
//
// Someone who plays does not see the areas, only an outline, and puts the line through what looks like the middle. So:
// take the three middles an eye may pick (the middle of the bounding box, the middle of the convex hull, the true centre of
// area), and 48 directions, and see how far from half such lines are, also when they slip a little to either side.
//   miss   mean error of the kindest quarter of the directions, in points (1 = 49 : 51); people pick a direction that looks fair
//   axis   0 … 1, whether one direction is right from all three middles (a mirror axis one can aim along): takes most of it away,
//          so a shape whose half can simply be seen never counts as hard
//   fuss   what makes the areas hard to add up by eye: notches (hull not filled), holes, separate pieces, a ragged outline
// score = (miss + fuss) × (1 − 0.65·axis). The limits below are fixed, so a shape keeps its grade when others are added.
import { split, type Cut, type Rings } from '../../src/lib/half/geometry';

export type Raw = { art?: string; family: string; ko: string; en: string; rings: number[][]; thin: number; fill: number; hull: [number, number]; edge: number; holes: number; pieces: number; skin: string };
export const LIMITS = [1.9, 3.75, 6.3] as const;

function centroid(rings: Rings): [number, number] {
  let a = 0, cx = 0, cy = 0;
  for (const r of rings) for (let i = 0, n = r.length, x = r[n - 2], y = r[n - 1]; i < n; i += 2) { const c = x * r[i + 1] - r[i] * y; a += c; cx += (x + r[i]) * c; cy += (y + r[i + 1]) * c; x = r[i]; y = r[i + 1]; }
  return [cx / (3 * a), cy / (3 * a)];
}
function boxMid(rings: Rings): [number, number] {
  const xs = rings.flatMap((r) => r.filter((_, i) => i % 2 === 0)), ys = rings.flatMap((r) => r.filter((_, i) => i % 2 === 1));
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}
const SLIP = 130; // 4 px on a phone
export function score(s: Raw): { score: number; miss: number; axis: number; fuss: number } {
  const mids = [boxMid(s.rings), s.hull, centroid(s.rings)];
  const err = (mx: number, my: number, t: number, off: number) => {
    const c = Math.cos(t), q = Math.sin(t), x = mx - q * off, y = my + c * off;
    const cut: Cut = [Math.round(x - c * 6000), Math.round(y - q * 6000), Math.round(x + c * 6000), Math.round(y + q * 6000)];
    return split(s.rings, cut).err / 1000;
  };
  const dirs = Array.from({ length: 48 }, (_, k) => { const t = (k * Math.PI) / 48; return { slip: mids.flatMap((m) => [-SLIP, 0, SLIP].map((o) => err(m[0], m[1], t, o))), on: Math.max(...mids.map((m) => err(m[0], m[1], t, 0))) }; });
  const each = dirs.map((d) => d.slip.reduce((a, b) => a + b, 0) / d.slip.length).sort((a, b) => a - b), kind = each.slice(0, 12);
  const miss = kind.reduce((a, b) => a + b, 0) / kind.length, best = Math.min(...dirs.map((d) => d.on)), axis = Math.max(0, 1 - best / 0.6);
  const fuss = 3.2 * (1 - s.fill) + 0.9 * Math.log2(1 + s.holes) + 0.9 * Math.log2(s.pieces) + 0.7 * Math.min(4, s.edge - 1);
  return { score: (miss + fuss) * (1 - 0.65 * axis), miss, axis, fuss };
}
export const levelOf = (x: number) => LIMITS.filter((l) => x >= l).length; // 0 easy, 1 medium, 2 hard, 3 very hard
