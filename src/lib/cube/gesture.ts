// 퍼즐띵크 큐브: from a finger on the 3×3 touch grid to a turn. Pure, so every zone can be tested in every orientation.
//
// The play area is cut in three both ways, along the blocks of the front face (camera.ts gridOf): only its centre block is
// the centre, everything around it turns a layer. A swipe is read from the zone it STARTS in:
//   top row sideways → the top layer · bottom row sideways → the bottom layer
//   right column up/down → the right layer · left column up/down → the left layer
//   centre → turns the whole cube. An edge's middle zone swiped the other way (straight up in the bottom middle: the
//   bottom comes to the front) also turns the whole cube, but only when it is clearly that way.
import { rowBend, type Grid } from './camera';
import { mv, type Move } from './engine';

export type Zone = { col: 0 | 1 | 2; row: 0 | 1 | 2 };
const cut = (v: number, a: number, b: number) => (v < a ? 0 : v < b ? 1 : 2) as 0 | 1 | 2;
export const zoneAt = (x: number, y: number, g: Grid): Zone => ({ col: cut(x, g.x1, y < g.up || y > g.down ? g.wide : g.x2), row: cut(y - rowBend(x, g), g.y1, g.y2) });
/** Whether a finger is set down where a twist with two fingers can begin (wider than the centre: two fingers need room). */
export const inTwist = (x: number, y: number, { twist: t }: Grid) => Math.abs(x - t.x) <= t.w && Math.abs(y - t.y) <= t.h;

export type Axis = 'x' | 'y';
/** What a drag from a zone along an axis does: turn a screen face (sign: +1 when dragging right / down turns it clockwise), or the whole cube. */
export type Grip = { kind: 'layer'; face: number; sign: 1 | -1; axis: Axis } | { kind: 'cube' };

const U = 0, R = 1, D = 3, L = 4;
export function gripFor(z: Zone, axis: Axis): Grip {
  if (axis === 'x' && z.row !== 1) return z.row === 0 ? { kind: 'layer', face: U, sign: -1, axis } : { kind: 'layer', face: D, sign: 1, axis };
  if (axis === 'y' && z.col !== 1) return z.col === 2 ? { kind: 'layer', face: R, sign: -1, axis } : { kind: 'layer', face: L, sign: 1, axis };
  return { kind: 'cube' };
}

/** px a finger must move before its direction is read, and the px by which a slanted swipe is settled anyway. */
export const LOCK_PX = 7;
export const LOCK_MAX_PX = 16;
/** The direction of a drag so far, or null while it is still too short or too slanted to tell. `last`: the finger is up, decide. */
export function lockAxis(z: Zone, dx: number, dy: number, last = false): Axis | null {
  const ax = Math.abs(dx), ay = Math.abs(dy), d = Math.hypot(dx, dy);
  if (d < LOCK_PX) return null;
  const near: Axis = ax >= ay ? 'x' : 'y', hi = Math.max(ax, ay), lo = Math.min(ax, ay), end = last || d >= LOCK_MAX_PX;
  // the middle zone of an edge has a direction of its own (its layer); the other one, which turns the cube, must be meant
  const own: Axis | null = z.col === 1 && z.row !== 1 ? 'x' : z.row === 1 && z.col !== 1 ? 'y' : null;
  if (own) {
    if (near === own && (hi >= lo * 1.2 || end)) return own;
    if (near !== own && hi >= lo * 2) return near;
    return end ? (hi >= lo * 1.3 ? near : own) : null;
  }
  // a corner or the centre: both directions mean something, so a swipe near the diagonal is watched a little longer
  return hi >= lo * 1.35 || end ? near : null;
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
