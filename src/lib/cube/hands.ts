// 퍼즐띵크 큐브: fingers (or the mouse) on the play area → turns. No DOM: the page passes pointer positions and times.
// Every finger is followed on its own, so two thumbs can play at once.
import { faceInView, turnView } from './engine';
import { gripFor, lockAxis, zoneAt, LOCK_PX, type Axis, type Zone } from './gesture';
import type { Motion, Turning } from './motion';

type Finger = {
  x0: number; y0: number; t0: number; x: number; y: number; t: number;
  zone: Zone;
  mode: 'wait' | 'layer' | 'cube' | 'twist' | 'spent';
  axis: Axis; sign: number;
  turn: Turning | null;
  trail: { x: number; y: number; t: number }[];
};

/** Speeds in px/ms, distances as a share of the way to 90°. */
export const FEEL = {
  /** px of drag for a quarter turn, as a share of the play area's shorter side (at most MAX_PX). */
  quarterShare: 0.34, quarterMin: 96, quarterMax: 168,
  /** a swipe this fast and this far has decided: the turn is taken while the finger is still moving */
  eagerSpeed: 0.55, eagerAt: 0.3,
  /** on lifting: past this share, or a flick at least this fast and long */
  dropAt: 0.42, flickSpeed: 0.22, flickPx: 12,
};

const mapDrag = (q: number) => {
  // the way a magnet cube feels: a little reluctant near a quarter, quick in between; past 90° it needs a real pull
  const s = Math.sign(q), a = Math.abs(q);
  if (a <= 1) return s * (a - 0.045 * Math.sin(2 * Math.PI * a));
  return s * Math.min(2, 1 + (a - 1) * 0.6);
};

export class Hands {
  private fingers = new Map<number, Finger>();
  private twist: { ids: [number, number]; from: number; turn: Turning | null; last: number; t: number; v: number } | null = null;
  private now = 0;
  w = 1; h = 1;
  /** Players' own setting: 1 = normal; more = less finger travel for a turn. */
  sensitivity = 1;
  /** Layers can be turned (off while a result is shown); the whole cube can always be looked at. */
  layers = true;
  /** Called when a finger settles on a layer or the cube (the tutorial listens). */
  onGrip: (kind: 'layer' | 'cube' | 'twist') => void = () => {};
  onViewTurn: () => void = () => {};

  private motion: Motion;
  constructor(motion: Motion) { this.motion = motion; }
  resize(w: number, h: number) { this.w = w; this.h = h; }
  get busy() { return this.fingers.size > 0; }
  private get quarter() { return Math.max(FEEL.quarterMin, Math.min(FEEL.quarterMax, Math.min(this.w, this.h) * FEEL.quarterShare)) / this.sensitivity; }

  down(id: number, x: number, y: number, t: number) {
    this.now = t;
    const zone = zoneAt(x, y, this.w, this.h);
    const f: Finger = { x0: x, y0: y, t0: t, x, y, t, zone, mode: 'wait', axis: 'x', sign: 1, turn: null, trail: [{ x, y, t }] };
    this.fingers.set(id, f);
    // two fingers both set down in the centre: a twist, which turns the front layer. Two thumbs at play start in the
    // outer zones, so this can never be read out of ordinary swipes.
    if (zone.col === 1 && zone.row === 1 && this.layers && !this.twist) {
      for (const [oid, o] of this.fingers) {
        if (oid === id || o.zone.col !== 1 || o.zone.row !== 1 || (o.mode !== 'wait' && o.mode !== 'cube') || t - o.t0 > 300) continue;
        if (o.mode === 'cube') { this.motion.setView(this.motion.view); }
        o.mode = 'twist'; f.mode = 'twist';
        this.twist = { ids: [oid, id], from: Math.atan2(f.y - o.y, f.x - o.x), turn: null, last: 0, t, v: 0 };
        break;
      }
    }
  }

  move(id: number, x: number, y: number, t: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.now = t;
    const px = f.x, py = f.y;
    f.x = x; f.y = y; f.t = t;
    f.trail.push({ x, y, t });
    while (f.trail.length > 2 && t - f.trail[0].t > 70) f.trail.shift();
    if (f.mode === 'wait') {
      const axis = lockAxis(f.zone, x - f.x0, y - f.y0);
      if (axis) this.grip(f, axis);
    } else if (f.mode === 'cube') {
      const k = 2.6 / Math.min(this.w, this.h); // a drag across the screen turns the cube about 150°
      this.motion.nudgeView((x - px) * k, (y - py) * k);
    }
    if (f.mode === 'layer') this.drag(f);
    else if (f.mode === 'twist') this.twisting(t);
  }

  private grip(f: Finger, axis: Axis) {
    const g = gripFor(f.zone, axis);
    f.axis = axis;
    if (g.kind === 'cube' || !this.layers) {
      // one finger at a time turns the cube, and never while a layer is in someone's hand
      if ([...this.fingers.values()].some((o) => o !== f && o.mode === 'cube')) { f.mode = 'spent'; return; }
      f.mode = 'cube'; this.motion.viewHeld = true; this.onGrip('cube');
      return;
    }
    const face = faceInView(this.motion.view, g.face);
    this.settleAgainst(face);
    f.mode = 'layer'; f.sign = g.sign; f.turn = this.motion.hold(face);
    this.onGrip('layer');
  }

  /** Whoever holds a layer the new turn cannot share is settled now: a swipe that was under way counts. */
  private settleAgainst(face: number) {
    for (;;) {
      const held = this.motion.heldAgainst(face);
      if (!held) return;
      const o = [...this.fingers.values()].find((x) => x.turn === held);
      if (o) this.settle(o, true);
      else if (this.twist?.turn === held) this.endTwist();
      else this.motion.release(held, 0, 0);
    }
  }
  /** Before a key's turn. */
  makeWay(face: number) { this.settleAgainst(face); }

  private travel(f: Finger) { return ((f.axis === 'x' ? f.x - f.x0 : f.y - f.y0) * f.sign) / this.quarter; } // quarters, signed
  /** px/ms along the drag, + = clockwise. */
  private speed(f: Finger) {
    const a = f.trail[0], dt = f.t - a.t;
    if (dt <= 0) return 0;
    return ((f.axis === 'x' ? f.x - a.x : f.y - a.y) * f.sign) / Math.max(dt, 4);
  }

  private drag(f: Finger) {
    const q = this.travel(f), v = this.speed(f);
    f.turn!.a = mapDrag(q);
    if (Math.abs(q) >= FEEL.eagerAt && Math.abs(v) >= FEEL.eagerSpeed && Math.sign(v) === Math.sign(q) && Math.abs(q) <= 1.6) this.let(f, Math.sign(q), v);
  }
  private let(f: Finger, q: number, v: number) {
    const t = f.turn!;
    f.turn = null; f.mode = 'spent';
    this.motion.release(t, q, (v * 1000) / this.quarter);
  }
  /** Decides a held layer: on to the next quarter, or back. */
  private settle(f: Finger, pushed = false) {
    const q = this.travel(f), v = pushed && this.now - f.t > 120 ? 0 : this.speed(f), s = Math.sign(q), px = Math.abs(q) * this.quarter;
    const along = Math.sign(v) === s ? Math.abs(v) : -Math.abs(v);
    let to = 0;
    if (Math.abs(q) > 1 && Math.abs(v) < FEEL.eagerSpeed) to = s * Math.min(2, Math.round(Math.abs(mapDrag(q)))); // a long, calm pull: a half turn
    else if (along >= FEEL.flickSpeed && px >= FEEL.flickPx) to = s;
    else if (Math.abs(q) >= FEEL.dropAt && along > -FEEL.flickSpeed) to = s;
    this.let(f, to, v);
  }

  up(id: number, x: number, y: number, t: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    // resting before lifting takes the speed out of the swipe
    if (t - f.t > 60) f.trail = [{ x: f.x, y: f.y, t: f.t }];
    if (x !== f.x || y !== f.y) this.move(id, x, y, t);
    else f.t = t;
    if (f.mode === 'wait') {
      // a very short, quick flick that never reached the lock distance clearly
      const dx = x - f.x0, dy = y - f.y0, d = Math.hypot(dx, dy);
      if (d >= LOCK_PX) this.grip(f, Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y');
      if ((f.mode as string) === 'layer') f.turn!.a = mapDrag(this.travel(f));
    }
    if (f.mode === 'layer') this.settle(f);
    else if (f.mode === 'cube') this.dropCube(f);
    else if (f.mode === 'twist') this.endTwist();
    this.fingers.delete(id);
  }
  cancel(id: number) { const f = this.fingers.get(id); if (f) this.up(id, f.x, f.y, f.t); }
  /** Lets go of everything (the page lost focus, a new cube is dealt). */
  drop() { for (const [, f] of this.fingers) { if (f.turn) this.motion.release(f.turn, 0, 0); f.turn = null; f.mode = 'spent'; } if (this.twist?.turn) this.motion.release(this.twist.turn, 0, 0); this.twist = null; this.motion.viewHeld = false; }

  private dropCube(f: Finger) {
    const m = this.motion, before = m.view;
    const a = f.trail[0], dt = Math.max(f.t - a.t, 4), vx = (f.x - a.x) / dt, vy = (f.y - a.y) / dt;
    const dx = f.x - f.x0, dy = f.y - f.y0;
    // a flick turns it one quarter that way; a slower drag stops at the upright position nearest to what is on screen,
    // and one that was clearly meant (a sixth of the screen, not pulled back) still turns it one quarter
    const quarter = () => (Math.abs(dx) >= Math.abs(dy) ? turnView(before, 0, dx < 0 ? 1 : -1) : turnView(before, 1, dy < 0 ? 1 : -1));
    const back = vx * dx + vy * dy < 0 && Math.hypot(vx, vy) > 0.15;
    const flick = f.t - f.t0 < 260 && Math.hypot(vx, vy) > 0.3 && Math.hypot(dx, dy) > 14;
    const near = m.nearestView();
    m.setView(flick || (near === before && !back && Math.hypot(dx, dy) > Math.min(this.w, this.h) / 6) ? quarter() : near);
    if (m.view !== before) this.onViewTurn();
  }

  private twisting(t: number) {
    const w = this.twist;
    if (!w) return;
    const a = this.fingers.get(w.ids[0]), b = this.fingers.get(w.ids[1]);
    if (!a || !b) return;
    let d = Math.atan2(b.y - a.y, b.x - a.x) - w.from;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    if (!w.turn) {
      if (Math.abs(d) < 0.14) return;
      const face = faceInView(this.motion.view, 2);
      this.settleAgainst(face);
      w.turn = this.motion.hold(face);
      this.onGrip('twist');
    }
    const q = d / (Math.PI / 2) * 1.5; // 60° of the fingers is a quarter
    w.v = (q - w.last) / Math.max(0.004, (t - w.t) / 1000); w.last = q; w.t = t;
    w.turn.a = mapDrag(q);
  }
  private endTwist() {
    const w = this.twist;
    if (!w) return;
    for (const id of w.ids) { const f = this.fingers.get(id); if (f) f.mode = 'spent'; }
    this.twist = null;
    if (!w.turn) return;
    const q = w.last, s = Math.sign(q);
    this.motion.release(w.turn, Math.abs(q) > 1.5 ? 2 * s : Math.abs(q) > 0.35 ? s : 0, Math.max(-10, Math.min(10, w.v)));
  }
}
