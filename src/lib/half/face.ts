// Where a shape has room for a face: the middle of its fattest part (the biggest circle that fits), of the whole shape or
// of one side of a cut. For the drawing only.
import type { Cut, Rings } from './geometry';

export type Spot = { x: number; y: number; r: number };

/** Distance from a point to the outline (and the cut line), negative outside. */
function room(rings: Rings, x: number, y: number, side?: { cut: Cut; left: boolean }): number {
  let inside = false, best = Infinity;
  if (side) {
    const [ax, ay, bx, by] = side.cut, dx = bx - ax, dy = by - ay, d = (dx * (y - ay) - dy * (x - ax)) / Math.hypot(dx, dy), own = side.left ? d : -d;
    if (own <= 0) return -1;
    best = own * own;
  }
  for (const r of rings) for (let i = 0, n = r.length, px = r[n - 2], py = r[n - 1]; i < n; i += 2) {
    const qx = r[i], qy = r[i + 1];
    if (py > y !== qy > y && x < ((qx - px) * (y - py)) / (qy - py) + px) inside = !inside;
    const ex = qx - px, ey = qy - py, t = Math.max(0, Math.min(1, ((x - px) * ex + (y - py) * ey) / (ex * ex + ey * ey || 1))), ox = px + ex * t - x, oy = py + ey * t - y, d2 = ox * ox + oy * oy;
    if (d2 < best) best = d2;
    px = qx; py = qy;
  }
  return inside ? Math.sqrt(best) : -1;
}

export function fattest(rings: Rings, side?: { cut: Cut; left: boolean }): Spot | null {
  let b: Spot = { x: 0, y: 0, r: -1 };
  const scan = (x0: number, y0: number, x1: number, y1: number, step: number) => { for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const r = room(rings, x, y, side); if (r > b.r) b = { x, y, r }; } };
  scan(900, 900, 9100, 9100, 328);
  if (b.r < 0) return null;
  for (let step = 110; step > 12; step /= 3) { const c = b; scan(c.x - 3 * step, c.y - 3 * step, c.x + 3 * step, c.y + 3 * step, step); }
  return b;
}
