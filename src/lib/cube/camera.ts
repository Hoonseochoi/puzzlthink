// 퍼즐띵크 큐브: the camera and the touch grid that is laid over what it shows. Pure: the renderer draws with it, the
// fingers are read with it, and the tests project pieces with it.

/** How the cube is always looked at: a little from the right and from above. */
export const TILT = { yaw: -0.52, pitch: 0.42 };

/** px of the stage kept free above and below; the cube is centred in the rest. */
export type Free = { top: number; bottom: number };
/** A long lens: the cube fills the width of a phone and never spills over a short, wide area. */
export function camera(w: number, h: number, free: Free = { top: 0, bottom: 0 }) {
  const top = free.top / h, bottom = free.bottom / h, aspect = w / h, dist = 1 / Math.tan(0.42 / 2);
  const need = Math.max(2.52 / aspect, 2.32 / Math.max(0.3, 1 - top - bottom));
  // z: distance of the eye; shift: how far the picture moves down (clip space); unit: px of one block on the near side
  return { aspect, dist, z: need * dist, shift: top - bottom, unit: (h / 2 / need) * (dist * need) / (dist * need - 1.5), cx: w / 2, cy: h / 2 + ((top - bottom) * h) / 2 };
}
/** pitch · yaw, column by column (what the shaders take). */
export function lookMatrix(yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
}

/** Where the touch grid is cut (px), and the strip at the very bottom that belongs to the phone.
 *  y1 and y2 are the rows' cuts in the middle column; `bend` is how they run round the cube: [x, px lower there].
 *  Above `up` (the top face) and below `down` (under the cube) the middle column reaches on to `wide`.
 *  `twist`: where two fingers of one hand turn the front. */
export type Grid = { x1: number; x2: number; y1: number; y2: number; end: number; up: number; down: number; wide: number; bend: [number, number][]; twist: { x: number; y: number; w: number; h: number } };
/** The grid lies on the front face as it is seen: the middle cell is its centre block (left of and below the middle of the
 *  picture, because the cube is seen from the right and from above), and every other block belongs to its own layer. */
export function gridOf(w: number, h: number, free: Free = { top: 0, bottom: 0 }, strip = 0): Grid {
  const { cx, cy, unit: u } = camera(w, h, free);
  return {
    x1: cx - u, x2: cx - 0.2 * u, y1: cy + 0.11 * u, y2: cy + 1.02 * u, end: h - strip,
    // the left end of the front, its edge with the right side, and the far end of that side
    bend: [[cx - 2.05 * u, -0.34 * u], [cx + 0.56 * u, 0.27 * u], [cx + 2.05 * u, -0.79 * u]],
    up: cy - 0.6 * u, down: cy + 2.15 * u, wide: cx + 0.6 * u,
    twist: { x: cx, y: cy, w: Math.min(w / 6, u * 1.15), h: Math.min(h / 6, u * 1.15) },
  };
}
/** px the rows' cuts lie lower at x than in the middle column. */
export function rowBend(x: number, { bend: b }: Grid) {
  const i = x < b[1][0] ? 0 : 1, u = Math.max(0, Math.min(1, (x - b[i][0]) / (b[i + 1][0] - b[i][0])));
  return b[i][1] + (b[i + 1][1] - b[i][1]) * u;
}
