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

/** Where the 3×3 touch grid is cut (px), and the strip at the very bottom that belongs to the phone. */
export type Grid = { x1: number; x2: number; y1: number; y2: number; end: number };
/** The middle row and column lie on the middle of the cube, so the top row is where the top is seen, whatever panels are open. */
export function gridOf(w: number, h: number, free: Free = { top: 0, bottom: 0 }, strip = 0): Grid {
  const c = camera(w, h, free), x = Math.min(w / 6, c.unit * 1.15), y = Math.min(h / 6, c.unit * 1.15);
  return { x1: c.cx - x, x2: c.cx + x, y1: c.cy - y, y2: c.cy + y, end: h - strip };
}
