// 퍼즐띵크 큐브: how the cube moves. Pure (no DOM, no drawing): the page feeds it turns, drags and time, and reads a
// rotation per cubie to draw.
//
// Why no turn is ever late or lost: a turn does not wait for the one before it. `cube` (the truth: solved?, the log)
// changes the moment a turn is decided; on screen each unfinished turn is an angle of its own, and a cubie shows every
// unfinished turn it took part in, one after the other. So a new turn starts moving in the very next frame while the
// last one is still landing — like cutting a corner on a real speed cube — and the last one hurries home meanwhile.
// Pieces never pass through each other: a layer that crosses another stays put until that one is within CUT of aligned.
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
  want: number; lag: number; // while held: where the finger has it, and how far behind that it still is
  by: 'hand' | 'page';
  held: boolean;    // a finger has it
  landed: boolean;  // has reached its target once (the click)
  w: number; z: number; // spring: stiffness (1/s) and damping
};

// The spring a layer lands with. From rest it covers 90° in about 90 ms and rocks past by about 2°; a flick hands it the
// finger's speed, so it arrives sooner. HURRY is what a turn gets when the next one (on another axis) has begun.
export const SPRING = { w: 36, z: 0.76 };
export const HURRY = { w: 105, z: 1 };
const BACK = { w: 30, z: 0.9 };
/** A crossing layer may start when the one before it is this close to aligned (quarters: 0.17 = 15°). */
export const CUT = 0.17;
const CATCH_UP = 45; // a held layer that had to wait closes on its finger, 1/s
const VIEW_K = 20, VIEW_HURRY = 45; // the whole cube's own glide, 1/s; the second when a layer is already turning
const KICK = { w: 34, z: 0.5, most: 0.9 }; // the cube gives a little (1° at most) when a layer is slammed home

export type Commit = { move: Move; face: number; q: number };

export class Motion {
  cube: Cube;
  private base: Cube;
  turns: Turning[] = [];
  /** How the cube is held, or is about to be: always one of the 24 upright ways. Every layer is read from this. */
  view: View;
  /** What is drawn: `glide` (on its way to `view`), then the finger's own turn of the whole cube. */
  viewQ: Quat;
  private glide: Quat;
  private hand: Quat | null = null;
  private kick = { a: [0, 0, 0], v: [0, 0, 0], on: false };
  onCommit: (c: Commit) => void = () => {};
  onLand: (t: Turning) => void = () => {};

  constructor(cube: Cube = solvedCube(), view: View = 0) {
    this.cube = cube.slice(); this.base = cube.slice(); this.view = view; this.viewQ = [...ROT_Q[view]] as Quat; this.glide = this.viewQ;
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
  private crosses = (t: Turning, f: number) => t.face !== f && t.face !== opposite(f);
  /** A layer in someone's hand. */
  get held() { return this.turns.some((t) => t.held); }
  private hurry(f: number) {
    for (const t of this.turns) if (!t.held && this.crosses(t, f)) { t.w = Math.max(t.w, HURRY.w); t.z = HURRY.z; }
    // more than a few at once: the oldest are simply done
    while (this.turns.length > 5 && !this.turns[0].held) { const t = this.turns[0]; t.a = t.target; t.v = 0; if (!t.landed) this.land(t); this.bake(); }
  }
  private maskOf(f: number) { let m = 0; for (const c of cubiesInLayer(this.cube, f)) m |= 1 << c; return m; }

  /** A finger takes a layer (whoever holds another axis must have been settled first: heldAgainst). */
  hold(f: number): Turning {
    this.hurry(f);
    const t: Turning = { face: f, mask: this.maskOf(f), a: 0, v: 0, target: 0, want: 0, lag: 0, by: 'hand', held: true, landed: true, w: SPRING.w, z: SPRING.z };
    this.turns.push(t);
    return t;
  }
  /** The finger has it at `want` quarters. `fresh`: it was already there when the layer was taken, so the layer catches up. */
  pull(t: Turning, want: number, fresh = false) { t.want = want; if (fresh || this.blocked(t)) t.lag = want - t.a; t.a = want - t.lag; }
  /** An older layer that this one crosses is still open. */
  private blocked(t: Turning) { for (const o of this.turns) { if (o === t) return false; if (this.crosses(o, t.face) && Math.abs(o.a - o.target) > CUT) return true; } return false; }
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
  play(move: Move, by: 'hand' | 'page' = 'hand', spring: { w: number; z: number } = SPRING) {
    const f = moveFace(move), q = moveQ(move) === 3 ? -1 : moveQ(move);
    this.hurry(f);
    const t: Turning = { face: f, mask: this.maskOf(f), a: 0, v: 0, target: q, want: 0, lag: 0, by, held: false, landed: false, w: spring.w, z: spring.z };
    this.turns.push(t);
    turnCube(this.cube, move);
    this.onCommit({ move, face: f, q });
  }

  /** From wherever it is, the cube settles upright this way. */
  setView(v: View) { this.view = v; this.glide = this.viewQ; this.hand = null; }
  /** A finger has turned the whole cube this far (screen angles) from the way it is held. */
  turnHand(yaw: number, pitch: number) { this.hand = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch)); this.viewQ = qNorm(qMul(this.hand, this.glide)); }

  private land(t: Turning) {
    t.landed = true; this.onLand(t);
    const hard = Math.min(1, Math.abs(t.v) / 20) ** 2, n = NORMAL[t.face], s = -Math.sign(t.target) * hard * KICK.most;
    if (hard > 0.1) { this.kick.on = true; for (const i of [0, 1, 2]) this.kick.v[i] += n[i] * s; }
  }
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
    for (let i = 0; i < this.turns.length; i++) {
      const t = this.turns[i];
      if (!t.held && t.a === t.target && t.v === 0) continue;
      // a layer that crosses this one is still open: wait for it (it has been told to hurry)
      if (this.blocked(t)) continue;
      if (t.held) { if (t.lag) { t.lag = Math.abs(t.lag) < 0.004 ? 0 : t.lag * Math.exp(-CATCH_UP * h); t.a = t.want - t.lag; } continue; }
      const e0 = t.a - t.target, { w, z } = t;
      let e: number, v: number;
      if (z < 1) {
        const wd = w * Math.sqrt(1 - z * z), k = Math.exp(-z * w * h), c = Math.cos(wd * h), s = Math.sin(wd * h), b = (t.v + z * w * e0) / wd;
        e = k * (e0 * c + b * s); v = k * ((b * wd - z * w * e0) * c - (e0 * wd + b * z * w) * s);
      } else {
        const k = Math.exp(-w * h), b = t.v + w * e0;
        e = (e0 + b * h) * k; v = (t.v - w * b * h) * k;
      }
      if (!t.landed && (Math.abs(e) < 0.05 || e * e0 < 0)) this.land(t);
      if (Math.abs(e) < 0.002 && Math.abs(v) < 0.06) { t.a = t.target; t.v = 0; } else { t.a = t.target + e; t.v = v; }
    }
    this.bake();
    let moving = this.turns.length > 0 || this.hand !== null;
    const goal = ROT_Q[this.view], d = Math.abs(qDot(this.glide, goal));
    if (d < 0.9999995) { this.glide = qSlerp(this.glide, goal, 1 - Math.exp(-(this.turns.length ? VIEW_HURRY : VIEW_K) * h)); moving = true; } else if (d !== 1) this.glide = [...goal] as Quat;
    this.viewQ = this.hand ? qNorm(qMul(this.hand, this.glide)) : this.glide;
    const k = this.kick;
    if (k.on) {
      moving = true; k.on = false;
      const wd = KICK.w * Math.sqrt(1 - KICK.z ** 2), e = Math.exp(-KICK.z * KICK.w * h), c = Math.cos(wd * h), s = Math.sin(wd * h);
      for (const i of [0, 1, 2]) {
        const a0 = k.a[i], b0 = (k.v[i] + KICK.z * KICK.w * a0) / wd;
        k.a[i] = e * (a0 * c + b0 * s); k.v[i] = e * ((b0 * wd - KICK.z * KICK.w * a0) * c - (a0 * wd + b0 * KICK.z * KICK.w) * s);
        if (Math.abs(k.a[i]) > 0.0006 || Math.abs(k.v[i]) > 0.02) k.on = true;
      }
      if (!k.on) { k.a = [0, 0, 0]; k.v = [0, 0, 0]; }
    }
    return moving;
  }
  /** The view to draw: with the give of a hard turn. Never used to read a finger. */
  drawnView(): Quat { const [x, y, z] = this.kick.a, l = Math.hypot(x, y, z); return l ? qMul(this.viewQ, qAxis(x / l, y / l, z / l, l)) : this.viewQ; }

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
