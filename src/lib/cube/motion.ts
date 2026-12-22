// 퍼즐띵크 큐브: how the cube moves. Pure (no DOM, no drawing): the page feeds it turns, drags and time, and reads a
// rotation per cubie to draw.
//
// Why no turn is ever late or lost: a turn does not wait for the one before it. `cube` (the truth: solved?, the log)
// changes the moment a turn is decided; on screen each unfinished turn is an angle of its own, and a cubie shows every
// unfinished turn it took part in, one after the other. So a new turn starts moving in the very next frame while the
// last one is still landing — like cutting a corner on a real speed cube — and the last one hurries home meanwhile.
import { NORMAL, ROT, ROT_MUL, cubiesInLayer, faceRot, mv, moveFace, moveQ, opposite, solvedCube, turn as turnCube, type Cube, type Move, type View } from './engine';

export type Quat = [number, number, number, number]; // x y z w
export const qMul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const qAxis = (x: number, y: number, z: number, angle: number): Quat => { const s = Math.sin(angle / 2); return [x * s, y * s, z * s, Math.cos(angle / 2)]; };
const qDot = (a: Quat, b: Quat) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
const qNorm = (q: Quat): Quat => { const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const qSlerp = (a: Quat, b0: Quat, t: number): Quat => {
  let d = qDot(a, b0); const b: Quat = d < 0 ? [-b0[0], -b0[1], -b0[2], -b0[3]] : b0; d = Math.abs(d);
  if (d > 0.9995) return qNorm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]);
  const th = Math.acos(d), s = Math.sin(th), u = Math.sin((1 - t) * th) / s, v = Math.sin(t * th) / s;
  return [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v];
};
/** The 24 rotations as quaternions, in the order of engine ROT. */
export const ROT_Q: Quat[] = ROT.map((m) => {
  const tr = m[0] + m[4] + m[8];
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  if (m[0] >= m[4] && m[0] >= m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] >= m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
});

/** One unfinished turn: `a` quarters clockwise so far (a real number), heading for `target`. */
export type Turning = {
  face: number; mask: number; a: number; v: number; target: number;
  held: boolean;    // a finger has it
  landed: boolean;  // has reached its target once (the click)
  w: number; z: number; // spring: stiffness (1/s) and damping
};

// The spring a layer lands with. From rest it covers 90° in about 90 ms and rocks past by about 2°; a flick hands it the
// finger's speed, so it arrives sooner. HURRY is what a turn gets when the next one (on another axis) has begun.
export const SPRING = { w: 36, z: 0.76 };
export const HURRY = { w: 85, z: 1 };
const BACK = { w: 30, z: 0.9 };
const VIEW_K = 17; // the whole cube's own glide, 1/s

export type Commit = { move: Move; face: number; q: number };

export class Motion {
  cube: Cube;
  private base: Cube;
  turns: Turning[] = [];
  view: View;
  viewQ: Quat;
  /** While a finger turns the whole cube. */
  viewHeld = false;
  onCommit: (c: Commit) => void = () => {};
  onLand: (t: Turning) => void = () => {};

  constructor(cube: Cube = solvedCube(), view: View = 0) {
    this.cube = cube.slice(); this.base = cube.slice(); this.view = view; this.viewQ = [...ROT_Q[view]] as Quat;
  }

  /** Puts another cube in place at once. */
  reset(cube: Cube, view?: View) {
    this.cube = cube.slice(); this.base = cube.slice(); this.turns = [];
    if (view !== undefined) { this.view = view; }
  }

  /** The turn a finger holds that would be in the way of face f (another axis, or the same layer), if any. */
  heldAgainst(f: number): Turning | null {
    return this.turns.find((t) => t.held && t.face !== opposite(f)) ?? null;
  }
  private hurry(f: number) {
    for (const t of this.turns) if (!t.held && t.face !== f && t.face !== opposite(f)) { t.w = Math.max(t.w, HURRY.w); t.z = HURRY.z; }
    // more than a few at once: the oldest are simply done
    while (this.turns.length > 5 && !this.turns[0].held) { const t = this.turns[0]; t.a = t.target; t.v = 0; if (!t.landed) { t.landed = true; this.onLand(t); } this.bake(); }
  }
  private maskOf(f: number) { let m = 0; for (const c of cubiesInLayer(this.cube, f)) m |= 1 << c; return m; }

  /** A finger takes a layer (whoever holds another axis must have been settled first: heldAgainst). */
  hold(f: number): Turning {
    this.hurry(f);
    const t: Turning = { face: f, mask: this.maskOf(f), a: 0, v: 0, target: 0, held: true, landed: true, w: SPRING.w, z: SPRING.z };
    this.turns.push(t);
    return t;
  }
  /** The finger lets go (or is fast enough): the layer goes on to q quarters, with the finger's speed v (quarters/s). */
  release(t: Turning, q: number, v: number) {
    t.held = false; t.target = q; t.v = Math.max(-28, Math.min(28, v));
    if (q === 0) { t.w = BACK.w; t.z = BACK.z; return; }
    t.landed = false;
    const move = mv(t.face, q);
    turnCube(this.cube, move);
    this.onCommit({ move, face: t.face, q });
  }
  /** A turn from a key (or a guide's demonstration): decided and started at once. */
  play(move: Move, spring: { w: number; z: number } = SPRING) {
    const f = moveFace(move), q = moveQ(move) === 3 ? -1 : moveQ(move);
    this.hurry(f);
    const t: Turning = { face: f, mask: this.maskOf(f), a: 0, v: 0, target: q, held: false, landed: false, w: spring.w, z: spring.z };
    this.turns.push(t);
    turnCube(this.cube, move);
    this.onCommit({ move, face: f, q });
  }

  setView(v: View) { this.view = v; this.viewHeld = false; }
  /** Turns the view freely by screen-space angles (while a finger holds the cube). */
  nudgeView(yaw: number, pitch: number) { this.viewQ = qNorm(qMul(qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch)), this.viewQ)); }
  /** The upright way of holding the cube nearest to what is on screen. */
  nearestView(q: Quat = this.viewQ): View { let best = 0, bd = -1; ROT_Q.forEach((r, i) => { const d = Math.abs(qDot(r, q)); if (d > bd) { bd = d; best = i; } }); return best; }

  private bake() {
    // finished turns leave the front of the list; one waiting behind an unfinished turn on another axis stays where it is
    for (let i = 0; i < this.turns.length;) {
      const t = this.turns[i];
      const done = !t.held && t.a === t.target && t.v === 0;
      if (!done) { if (this.turns.slice(i + 1).every((x) => x.face === t.face || x.face === opposite(t.face))) { i++; continue; } return; }
      const r = ROT_MUL[faceRot(t.face, t.target)];
      for (let c = 0; c < 26; c++) if (t.mask & (1 << c)) this.base[c] = r[this.base[c]];
      this.turns.splice(i, 1);
    }
  }

  /** Moves time on by dt seconds. Returns whether anything is still moving (or held). */
  step(dt: number): boolean {
    const h = Math.min(dt, 0.1);
    for (const t of this.turns) {
      if (t.held || (t.a === t.target && t.v === 0)) continue;
      const e0 = t.a - t.target, { w, z } = t;
      let e: number, v: number;
      if (z < 1) {
        const wd = w * Math.sqrt(1 - z * z), k = Math.exp(-z * w * h), c = Math.cos(wd * h), s = Math.sin(wd * h), b = (t.v + z * w * e0) / wd;
        e = k * (e0 * c + b * s); v = k * ((b * wd - z * w * e0) * c - (e0 * wd + b * z * w) * s);
      } else {
        const k = Math.exp(-w * h), b = t.v + w * e0;
        e = (e0 + b * h) * k; v = (t.v - w * b * h) * k;
      }
      if (!t.landed && (Math.abs(e) < 0.05 || e * e0 < 0)) { t.landed = true; this.onLand(t); }
      if (Math.abs(e) < 0.002 && Math.abs(v) < 0.06) { t.a = t.target; t.v = 0; } else { t.a = t.target + e; t.v = v; }
    }
    this.bake();
    let viewMoving = this.viewHeld;
    if (!this.viewHeld) {
      const goal = ROT_Q[this.view], d = Math.abs(qDot(this.viewQ, goal));
      if (d < 0.9999995) { this.viewQ = qSlerp(this.viewQ, goal, 1 - Math.exp(-VIEW_K * h)); viewMoving = true; } else if (d !== 1) this.viewQ = [...goal] as Quat;
    }
    return viewMoving || this.turns.length > 0;
  }

  /** Every cubie's rotation right now (26 × xyzw), before the view. `nudge` leans one layer a little (the guide's hint). */
  pose(out: Float32Array, nudge?: { face: number; a: number } | null) {
    const qs = this.turns.map((t) => { const n = NORMAL[t.face]; return qAxis(n[0], n[1], n[2], (-Math.PI / 2) * t.a); });
    let nq: Quat | null = null, nm = 0;
    if (nudge && nudge.a) { const n = NORMAL[nudge.face]; nq = qAxis(n[0], n[1], n[2], (-Math.PI / 2) * nudge.a); nm = this.maskOf(nudge.face); }
    for (let c = 0; c < 26; c++) {
      let q = ROT_Q[this.base[c]];
      for (let i = 0; i < this.turns.length; i++) if (this.turns[i].mask & (1 << c)) q = qMul(qs[i], q);
      if (nq && nm & (1 << c)) q = qMul(nq, q);
      out[c * 4] = q[0]; out[c * 4 + 1] = q[1]; out[c * 4 + 2] = q[2]; out[c * 4 + 3] = q[3];
    }
  }
}
