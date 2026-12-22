// 퍼즐띵크 큐브: from a finger on the 3×3 touch grid to a turn. Pure, so every zone can be tested in every orientation.
//
// The play area is cut in thirds both ways. A swipe is read from the zone it STARTS in:
//   top row sideways → the top layer · bottom row sideways → the bottom layer
//   right column up/down → the right layer · left column up/down → the left layer
//   centre → turns the whole cube. An edge zone swiped the "wrong" way (say straight up in the top middle) also turns
//   the whole cube, but only when it is clearly that way: a slanted swipe counts as the layer's own direction.
import { mv, type Move } from './engine';

export type Zone = { col: 0 | 1 | 2; row: 0 | 1 | 2 };
const third = (v: number, size: number) => (v < size / 3 ? 0 : v < (size * 2) / 3 ? 1 : 2) as 0 | 1 | 2;
export const zoneAt = (x: number, y: number, w: number, h: number): Zone => ({ col: third(x, w), row: third(y, h) });

export type Axis = 'x' | 'y';
/** What a drag from a zone along an axis does: turn a screen face (sign: +1 when dragging right / down turns it clockwise), or the whole cube. */
export type Grip = { kind: 'layer'; face: number; sign: 1 | -1; axis: Axis } | { kind: 'cube' };

const U = 0, R = 1, D = 3, L = 4;
export function gripFor(z: Zone, axis: Axis): Grip {
  if (axis === 'x' && z.row !== 1) return z.row === 0 ? { kind: 'layer', face: U, sign: -1, axis } : { kind: 'layer', face: D, sign: 1, axis };
  if (axis === 'y' && z.col !== 1) return z.col === 2 ? { kind: 'layer', face: R, sign: -1, axis } : { kind: 'layer', face: L, sign: 1, axis };
  return { kind: 'cube' };
}

/** px a finger must move before its direction is read, and the px by which a slanted corner swipe is settled anyway. */
export const LOCK_PX = 7;
export const LOCK_MAX_PX = 15;
/** The direction of a drag so far, or null while it is still too short (or, in a corner, too slanted) to tell. */
export function lockAxis(z: Zone, dx: number, dy: number, scale = 1): Axis | null {
  const ax = Math.abs(dx), ay = Math.abs(dy), d = Math.hypot(dx, dy);
  if (d < LOCK_PX * scale) return null;
  if (z.col === 1 && z.row === 1) return ax >= ay ? 'x' : 'y';
  // an edge's middle zone has one direction of its own: the other must be clearly meant
  if (z.col === 1) return ay > ax * 2 ? 'y' : 'x';
  if (z.row === 1) return ax > ay * 2 ? 'x' : 'y';
  // corners: both directions mean a layer, so a swipe near the diagonal is watched a little longer
  const [hi, lo] = ax >= ay ? [ax, ay] : [ay, ax];
  if (hi < lo * 1.35 && d < LOCK_MAX_PX * scale) return null;
  return ax >= ay ? 'x' : 'y';
}

/** The screen move a finished swipe means (used by the tutorial, the guide and the tests). */
export function swipeMove(z: Zone, dx: number, dy: number): Move | 'cube' {
  const axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  const g = gripFor(z, axis);
  if (g.kind === 'cube') return 'cube';
  return mv(g.face, Math.sign(axis === 'x' ? dx : dy) * g.sign);
}

// ── keyboard (KeyboardEvent.code, so a Korean input state changes nothing) ──
export const KEY_FACE: Record<string, number> = { KeyU: 0, KeyR: 1, KeyF: 2, KeyD: 3, KeyL: 4, KeyB: 5 };
/** Arrow keys turn the whole cube: [screen face it turns like, quarters]. */
export const KEY_VIEW: Record<string, [number, number]> = { ArrowLeft: [0, 1], ArrowRight: [0, -1], ArrowUp: [1, 1], ArrowDown: [1, -1] };
