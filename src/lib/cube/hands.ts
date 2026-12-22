// 퍼즐띵크 큐브: fingers (or the mouse) on the play area → turns. No DOM: the page passes pointer positions and times.
//
// Every finger is followed on its own. The rules, in the order they matter:
//   · What a finger does is decided once, from the zone it started in, and never changes until it is lifted.
//   · A layer is always the one seen there: read from the upright way the cube is held or is settling to, never from an
//     angle in between. While a layer is in a hand the cube cannot be turned round; that finger waits.
//   · Opposite layers turn at the same time. A layer that crosses one still in a hand queues behind it: it goes as soon as
//     the first is decided, and when it is decided itself, the first is finished at once. No swipe is dropped.
import { gridOf, type Grid } from './camera';
import { faceInView, turnView } from './engine';
import { gripFor, lockAxis, zoneAt, LOCK_PX, type Axis, type Zone } from './gesture';
import type { Motion, Turning } from './motion';

type Finger = {
  x0: number; y0: number; t0: number; x: number; y: number; t: number;
  zone: Zone;
  /** later: turns the whole cube as soon as no layer is held */
  mode: 'wait' | 'layer' | 'cube' | 'later' | 'twist' | 'spent';
  axis: Axis; sign: number;
  face: number; turn: Turning | null; // a layer's finger without a turn is queued
  bx: number; by: number; // where the finger was when the whole cube began to follow it
  trail: { x: number; y: number; t: number }[];
};

/** Speeds in px/ms, distances as a share of the way to 90°. */
export const FEEL = {
  /** px of drag for a quarter turn, in blocks as seen: at the start the layer goes exactly with the finger */
  quarterBlocks: 1.66, quarterMin: 92, quarterMax: 200,
  /** a swipe this fast and this far has decided: the turn is taken while the finger is still moving */
  eagerSpeed: 0.55, eagerAt: 0.3,
  /** on lifting: past this share, or a flick at least this fast and long */
  dropAt: 0.42, flickSpeed: 0.22, flickPx: 12,
  /** a finger that has not moved for this long is resting (ms) */
  rest: 120,
};

/** Finger → layer, in quarters: a little reluctant at first, quick in the middle, and from about 80° the magnets pull it
 *  into place, where it stays for a moment before a longer drag takes it on towards the half turn. */
export const mapDrag = (q: number): number => {
  const s = Math.sign(q), a = Math.abs(q);
  if (a > 1.1) return s * Math.min(2, 1 + mapDrag((a - 1.1) * 0.85));
  if (a >= 0.92) return s;
  const b = a - 0.045 * Math.sin(2 * Math.PI * a), u = Math.max(0, (a - 0.62) / 0.3);
  return s * (b + (1 - b) * u * u * (3 - 2 * u));
};

export class Hands {
  private fingers = new Map<number, Finger>();
  private queue: Finger[] = [];
  private owed: [number, number][] = []; // turns of the whole cube asked for while a layer was held
  private twist: { ids: [number, number]; from: number; turn: Turning | null; last: number; t: number; v: number } | null = null;
  private now = 0;
  w = 1; h = 1; unit = 70;
  grid: Grid = { x1: 0, x2: 1, y1: 0, y2: 1, end: 1 };
  /** Players' own setting: 1 = normal; more = less finger travel for a turn. */
  sensitivity = 1;
  /** Layers can be turned (off while a result is shown); the whole cube can always be looked at. */
  layers = true;
  /** Called when a finger settles on a layer or the cube (the tutorial listens). */
  onGrip: (kind: 'layer' | 'cube' | 'twist') => void = () => {};
  onViewTurn: () => void = () => {};

  private motion: Motion;
  constructor(motion: Motion) { this.motion = motion; }
  resize(w: number, h: number, grid: Grid = gridOf(w, h), unit = 70) { this.w = w; this.h = h; this.grid = grid; this.unit = unit; }
  get busy() { return this.fingers.size > 0; }
  private get quarter() { return Math.max(FEEL.quarterMin, Math.min(FEEL.quarterMax, this.unit * FEEL.quarterBlocks)) / this.sensitivity; }

  down(id: number, x: number, y: number, t: number) {
    this.now = t;
    if (y > this.grid.end) return; // the phone's own edge: a swipe there belongs to it
    const zone = zoneAt(x, y, this.grid);
    const f: Finger = { x0: x, y0: y, t0: t, x, y, t, zone, mode: 'wait', axis: 'x', sign: 1, face: 0, turn: null, bx: x, by: y, trail: [{ x, y, t }] };
    this.fingers.set(id, f);
    // two fingers both set down in the centre: a twist, which turns the front layer. Two thumbs at play start in the
    // outer zones, so this can never be read out of ordinary swipes.
    if (zone.col === 1 && zone.row === 1 && this.layers && !this.twist) {
      for (const [oid, o] of this.fingers) {
        if (oid === id || o.zone.col !== 1 || o.zone.row !== 1 || !['wait', 'cube', 'later'].includes(o.mode) || t - o.t0 > 300) continue;
        if (o.mode === 'cube') this.motion.setView(this.motion.view);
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
    f.x = x; f.y = y; f.t = t;
    f.trail.push({ x, y, t });
    while (f.trail.length > 2 && t - f.trail[0].t > 70) f.trail.shift();
    if (f.mode === 'wait') {
      const axis = lockAxis(f.zone, x - f.x0, y - f.y0);
      if (axis) this.grip(f, axis);
    }
    if (f.mode === 'cube') this.turnCube(f);
    else if (f.mode === 'layer') this.drag(f);
    else if (f.mode === 'twist') this.twisting(t);
  }

  private grip(f: Finger, axis: Axis) {
    const g = gripFor(f.zone, axis);
    f.axis = axis;
    if (g.kind === 'cube' || !this.layers) {
      // one finger at a time turns the cube
      if ([...this.fingers.values()].some((o) => o !== f && (o.mode === 'cube' || o.mode === 'later'))) { f.mode = 'spent'; return; }
      if (this.motion.held || this.queue.length) f.mode = 'later'; else { f.mode = 'cube'; this.onGrip('cube'); }
      return;
    }
    this.settleCube();
    f.mode = 'layer'; f.sign = g.sign; f.face = faceInView(this.motion.view, g.face);
    this.onGrip('layer');
    this.queue.push(f); this.pump();
  }

  // ── layers ──
  private holder(t: Turning) { return [...this.fingers.values()].find((x) => x.turn === t); }
  /** Gives waiting fingers their layers, first come first served, as far as nothing is in the way. */
  private pump() {
    for (let f = this.queue[0]; f; f = this.queue[0]) {
      const held = this.motion.heldAgainst(f.face);
      if (held) {
        // the one in the way: nearly there → it is finished now; its finger only rests on it → settled now; else it goes first
        const o = this.holder(held), q = o ? Math.abs(this.travel(o)) : 1;
        if (o && q < FEEL.dropAt && this.now - o.t <= FEEL.rest) return;
        this.force(held); continue;
      }
      this.queue.shift();
      f.turn = this.motion.hold(f.face);
      this.motion.pull(f.turn, mapDrag(this.travel(f)), Math.abs(this.travel(f)) * this.quarter > LOCK_PX * 2.5);
    }
    if (!this.motion.held) this.lookAgain();
  }
  /** Decides a held layer now because another one goes: on if it was on its way, else back. */
  private force(held: Turning) {
    const o = this.holder(held);
    if (!o) { if (this.twist?.turn === held) this.endTwist(); else this.motion.release(held, 0, 0); return; }
    const q = this.travel(o), v = this.now - o.t > FEEL.rest ? 0 : this.speed(o);
    this.let(o, this.verdict(o, v) || (v * q > 0 && Math.abs(v) > 0.03 ? Math.sign(q) : 0), v);
  }
  /** This finger's turn is decided: whoever is before it is finished, and it has its layer. */
  private take(f: Finger) {
    while (!f.turn && this.queue.includes(f)) {
      const held = this.motion.heldAgainst(this.queue[0].face);
      if (held) this.force(held); else this.pump();
    }
  }
  /** Before a key's turn, or one the page plays. */
  makeWay(face: number) {
    this.settleCube();
    for (let held = this.motion.heldAgainst(face); held; held = this.motion.heldAgainst(face)) this.force(held);
  }

  private travel(f: Finger) { return ((f.axis === 'x' ? f.x - f.x0 : f.y - f.y0) * f.sign) / this.quarter; } // quarters, signed
  /** px/ms along the drag, + = clockwise. */
  private speed(f: Finger) {
    const a = f.trail[0], dt = f.t - a.t;
    if (dt <= 0) return 0;
    return ((f.axis === 'x' ? f.x - a.x : f.y - a.y) * f.sign) / Math.max(dt, 4);
  }

  private drag(f: Finger) {
    const q = this.travel(f), v = this.speed(f);
    if (f.turn) this.motion.pull(f.turn, mapDrag(q)); else this.pump();
    if (f.mode === 'layer' && Math.abs(q) >= FEEL.eagerAt && Math.abs(v) >= FEEL.eagerSpeed && Math.sign(v) === Math.sign(q) && Math.abs(q) <= 1.6) { this.take(f); this.let(f, Math.sign(q), v); }
  }
  private let(f: Finger, q: number, v: number) {
    const t = f.turn;
    if (f.mode !== 'layer') return;
    f.turn = null; f.mode = 'spent';
    this.queue = this.queue.filter((x) => x !== f);
    if (t) this.motion.release(t, q, (v * 1000) / this.quarter);
    this.pump();
  }
  /** What a held layer does if it is let go now: quarters to go on to, or 0 = back. */
  private verdict(f: Finger, v: number) {
    const q = this.travel(f), s = Math.sign(q), px = Math.abs(q) * this.quarter, along = Math.sign(v) === s ? Math.abs(v) : -Math.abs(v);
    if (Math.abs(q) > 1 && Math.abs(v) < FEEL.eagerSpeed) return s * Math.min(2, Math.round(Math.abs(mapDrag(q)))); // a long, calm pull: a half turn
    if (along >= FEEL.flickSpeed && px >= FEEL.flickPx) return s;
    return Math.abs(q) >= FEEL.dropAt && along > -FEEL.flickSpeed ? s : 0;
  }

  up(id: number, x: number, y: number, t: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    // resting before lifting takes the speed out of the swipe
    if (t - f.t > 60) f.trail = [{ x: f.x, y: f.y, t: f.t }];
    if (x !== f.x || y !== f.y) this.move(id, x, y, t);
    else { f.t = t; this.now = t; }
    if (f.mode === 'wait') {
      // a very short, quick flick that never showed its direction clearly
      const axis = lockAxis(f.zone, x - f.x0, y - f.y0, true);
      if (axis) this.grip(f, axis);
    }
    if (f.mode === 'layer') { const v = this.speed(f), q = this.verdict(f, v); if (q) this.take(f); this.let(f, q, v); }
    else if (f.mode === 'cube') this.dropCube(f);
    else if (f.mode === 'later') { const q = this.cubeQuarters(f); if (q) this.owed.push([f.axis === 'x' ? 0 : 1, q]); f.mode = 'spent'; }
    else if (f.mode === 'twist') this.endTwist();
    this.fingers.delete(id);
    this.pump();
  }
  /** The phone took the finger away (its own gesture, a call): nothing it was doing counts. */
  cancel(id: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    if (f.mode === 'layer') this.let(f, 0, 0);
    else if (f.mode === 'cube') this.motion.setView(this.motion.view);
    else if (f.mode === 'twist') { if (this.twist) this.twist.last = 0; this.endTwist(); }
    this.fingers.delete(id);
    this.pump();
  }
  /** Lets go of everything (the page lost focus, a new cube is dealt). */
  drop() {
    this.queue = []; this.owed = [];
    for (const f of this.fingers.values()) { if (f.turn) this.motion.release(f.turn, 0, 0); f.turn = null; f.mode = 'spent'; }
    if (this.twist?.turn) this.motion.release(this.twist.turn, 0, 0);
    this.twist = null; this.motion.setView(this.motion.view);
  }

  // ── the whole cube ──
  /** It follows the finger about one screen axis only (with a slight give across), so it can only end up a quarter this
   *  way or that: upright, never corner-on or rolled. */
  private turnCube(f: Finger) {
    const k = this.perPx, main = (f.axis === 'x' ? f.x - f.bx : f.y - f.by) * k, side = 0.26 * Math.tanh(((f.axis === 'x' ? f.y - f.by : f.x - f.bx) * k) / 0.8);
    if (f.axis === 'x') this.motion.turnHand(main, side); else this.motion.turnHand(side, main);
  }
  /** Radians per px: the near side of the cube goes with the finger. */
  private get perPx() { return 1 / (1.5 * Math.max(50, Math.min(150, this.unit))); }
  /** Where a finger on the whole cube takes it, in quarters as the screen's top (or right) face turns. */
  private cubeQuarters(f: Finger) {
    const x = f.axis === 'x', a = f.trail[0], d = x ? f.x - f.x0 : f.y - f.y0, v = (x ? f.x - a.x : f.y - a.y) / Math.max(f.t - a.t, 4);
    if (Math.abs(d) < LOCK_PX) return 0;
    // a flick turns it one quarter that way; a slower drag stops at the upright position nearest to what is on screen,
    // and one that was clearly meant (a sixth of the screen, not pulled back) still turns it one quarter
    const near = Math.max(-2, Math.min(2, Math.round(((x ? f.x - f.bx : f.y - f.by) * this.perPx) / (Math.PI / 2))));
    const flick = f.t - f.t0 < 260 && Math.abs(v) > 0.3 && Math.abs(d) > 14 && v * d > 0, back = v * d < 0 && Math.abs(v) > 0.15;
    const q = flick || (near === 0 && !back && Math.abs(d) > Math.min(this.w, this.h) / 6) ? Math.sign(d) : near;
    return -q;
  }
  private turnTo(face: number, q: number) { this.motion.setView(q ? turnView(this.motion.view, face, q) : this.motion.view); if (q) this.onViewTurn(); }
  private dropCube(f: Finger) { f.mode = 'spent'; this.turnTo(f.axis === 'x' ? 0 : 1, this.cubeQuarters(f)); }
  /** A layer is about to be taken: the cube settles upright now, where its finger has brought it, or back if that is nowhere yet. */
  private settleCube() {
    for (const f of this.fingers.values()) if (f.mode === 'cube') { if (this.cubeQuarters(f)) this.dropCube(f); else { this.motion.setView(this.motion.view); f.mode = 'later'; } }
  }
  /** No layer is held any more: what waited for that. */
  private lookAgain() {
    for (const [face, q] of this.owed.splice(0)) this.turnTo(face, q);
    if (this.queue.length) return;
    for (const f of this.fingers.values()) if (f.mode === 'later') { f.mode = 'cube'; f.bx = f.x; f.by = f.y; this.onGrip('cube'); break; }
  }
  /** An arrow key, or the page, turns the whole cube a quarter. */
  look(face: number, q: number) {
    if (this.motion.held || this.queue.length) { this.owed.push([face, q]); return; }
    for (const f of this.fingers.values()) if (f.mode === 'cube') this.dropCube(f);
    this.turnTo(face, q);
  }

  // ── two fingers in the centre ──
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
      this.makeWay(face);
      w.turn = this.motion.hold(face);
      this.onGrip('twist');
    }
    const q = d / (Math.PI / 2) * 1.5; // 60° of the fingers is a quarter
    w.v = (q - w.last) / Math.max(0.004, (t - w.t) / 1000); w.last = q; w.t = t;
    this.motion.pull(w.turn, mapDrag(q));
  }
  private endTwist() {
    const w = this.twist;
    if (!w) return;
    for (const id of w.ids) { const f = this.fingers.get(id); if (f) f.mode = 'spent'; }
    this.twist = null;
    if (!w.turn) return;
    const q = w.last, s = Math.sign(q);
    this.motion.release(w.turn, Math.abs(q) > 1.5 ? 2 * s : Math.abs(q) > 0.35 ? s : 0, Math.max(-10, Math.min(10, w.v)));
    this.pump();
  }
}
