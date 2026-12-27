// 퍼즐하프: the moving picture. One canvas over the whole play area: the piece, the blade under the finger, the two halves
// after the cut on an unseen pair of scales (the heavier side sinks), the numbers counting up on them, sparks, confetti.
// Everything is painted once (shapeArt.ts) and then only moved, so a frame costs a few pictures. React only tells it
// what to show and listens.
import { centres, chords, isCut, pct, split, tenths, tidy, validCut, type Cut, type Pt, type Rings, type Split } from '@/lib/half/geometry';
import { fattest, type Spot } from '@/lib/half/face';
import { lookOf, type Spray } from './halfInside';
import { makeHalf, makePiece, paintFace, place, SIDES, TONES, type Art, type Mood, type Piece, type Skin } from './shapeArt';

export type Tool = 'swipe' | 'line';
export type SceneEvents = {
  /** A line drawn or placed: the page decides (false = not now). */
  onCut: (cut: Cut) => void;
  onMiss: () => void;
  onTick: (left: number, right: number, done: boolean) => void;
  onHit: () => void;
  onReveal: () => void;
};
type Bit = { x: number; y: number; vx: number; vy: number; r: number; a: number; va: number; life: number; max: number; color: string; kind: Spray | 'paper' };
/** How each kind falls: weight, what the air leaves of its speed a frame, how fast it leaves, size. */
const FALL: Record<Spray | 'paper', readonly [number, number, number, number]> = { chip: [0.014, 1, 1, 1], drop: [0.017, 1, 1.05, 0.85], shard: [0.015, 1, 1.25, 1.1], spark: [0.007, 0.97, 1.7, 0.7], fluff: [0.0016, 0.94, 1.1, 1.35], seed: [0.015, 1, 1.1, 0.62], leaf: [0.0045, 0.965, 1.05, 1.15], star: [0.003, 0.965, 1.3, 0.95], coin: [0.016, 1, 1.05, 0.95], bubble: [-0.0026, 0.955, 0.95, 1.05], paper: [0.0085, 0.985, 1, 1] };

const ease = (x: number) => 1 - (1 - x) ** 3, back = (x: number) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const TINT = 0.8, FLASH = 150, PART = 620, COUNT = 950;
/** From the cut to the last digit. */
export const REVEAL_MS = FLASH + 230 + COUNT;

export class HalfScene {
  private c: CanvasRenderingContext2D;
  private w = 0; private h = 0; private dpr = 1; private side = 0; private ox = 0; private oy = 0; // the stage: a square in the middle
  private raf = 0; private last = 0; private dirty = true;
  private piece: Piece | null = null; private spot: Spot | null = null; private seed = 1;
  private born = 0; private leaving = 0;
  private tool: Tool = 'swipe'; private live = false;
  private line: [number, number, number, number] = [2200, 1500, 4300, 8600]; // the placed line, stage units
  private drag: { id: number; from: Pt; to: Pt; trail: { x: number; y: number; t: number }[]; grip?: 0 | 1 | 2; start?: [number, number, number, number]; moved: boolean } | null = null;
  private cut: { cut: Cut; s: Split; at: number; halves: [HTMLCanvasElement, HTMLCanvasElement]; mids: [Pt, Pt]; faces: [Spot | null, Spot | null]; edge: [Pt, Pt][]; shown: boolean; exact: boolean; told: boolean } | null = null;
  private bits: Bit[] = [];
  private gaze: Pt = [0, 0]; private blinkAt = 2500;
  readonly calm: boolean;

  constructor(private cv: HTMLCanvasElement, private on: SceneEvents) {
    this.c = cv.getContext('2d')!;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cv.addEventListener('pointerdown', this.down); cv.addEventListener('pointermove', this.move);
    cv.addEventListener('pointerup', this.up); cv.addEventListener('pointercancel', this.drop); cv.addEventListener('lostpointercapture', this.drop);
    this.size(); this.raf = requestAnimationFrame(this.frame);
  }
  destroy() {
    cancelAnimationFrame(this.raf); const cv = this.cv;
    cv.removeEventListener('pointerdown', this.down); cv.removeEventListener('pointermove', this.move); cv.removeEventListener('pointerup', this.up); cv.removeEventListener('pointercancel', this.drop); cv.removeEventListener('lostpointercapture', this.drop);
  }

  size() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    this.w = r.width; this.h = r.height; this.dpr = dpr; this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    const side = Math.min(r.width * 1.06, r.height, 620), was = this.side; this.side = side; this.ox = (r.width - side) / 2; this.oy = (r.height - side) / 2;
    if (this.piece && Math.abs(was - side) > 1) this.paint(this.piece.rings, this.piece.skin, this.piece.art);
    this.dirty = true;
  }
  private paint(rings: Rings, skin: Skin, art: Art) {
    this.piece = makePiece(rings, skin, Math.round(this.side * this.dpr), this.seed, art);
    if (this.cut) this.cut.halves = [makeHalf(this.piece, this.cut.cut, true, TINT), makeHalf(this.piece, this.cut.cut, false, TINT)];
  }

  /** A new shape drops in. */
  show(rings: Rings, skin: Skin, art: Art, seed: number, live: boolean) {
    this.size(); this.seed = seed; this.cut = null; this.bits = []; this.drag = null; this.leaving = 0; this.gaze = [0, 0];
    this.paint(rings, skin, art); this.spot = skin.face ? art.face ?? fattest(rings) : null;
    this.born = performance.now(); this.live = live; this.line = [2200, 1500, 4300, 8600]; this.dirty = true;
  }
  /** Draws the shape off the stage; resolves when it is gone. */
  leave(): Promise<void> { this.leaving = performance.now(); this.dirty = true; return new Promise((ok) => window.setTimeout(ok, this.calm ? 0 : 260)); }
  setLive(v: boolean) { this.live = v; if (!v) this.drag = null; this.dirty = true; }
  setTool(t: Tool) { this.tool = t; this.drag = null; this.dirty = true; }
  /** Fine steps for the placed line: sideways in stage units, turn in degrees. */
  nudge(side: number, turn: number) {
    const [ax, ay, bx, by] = this.line, mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), r = (turn * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
    // ◀ moves the line to the left of the screen (up when it lies flat), whichever end is on top
    const s = dy > 0 || (dy === 0 && dx < 0) ? 1 : -1, nx = (-dy / l) * side * -s, ny = (dx / l) * side * -s, hx = (dx * cs - dy * sn) / 2, hy = (dx * sn + dy * cs) / 2;
    const cx = clamp(mx + nx, 300, 9700), cy = clamp(my + ny, 300, 9700);
    this.line = [cx - hx, cy - hy, cx + hx, cy + hy]; this.dirty = true;
  }
  cutLine() { this.commit(this.line); }

  private commit(l: readonly number[]) {
    const p = this.piece; if (!p || !this.live || this.cut) return;
    // the same line on whole numbers, its points far apart so that rounding turns it by nothing one could see
    const [ax, ay, bx, by] = l, mx = (ax + bx) / 2, my = (ay + by) / 2, d = Math.hypot(bx - ax, by - ay) || 1, ux = ((bx - ax) / d) * 7000, uy = ((by - ay) / d) * 7000;
    const far = [mx - ux, my - uy, mx + ux, my + uy].map((v) => clamp(Math.round(v), -10000, 20000)) as unknown as Cut, cut = tidy(far);
    if (!validCut(cut) || !isCut(split(p.rings, cut))) { this.on.onMiss(); return; }
    this.on.onCut(cut);
  }
  /** Plays the cut (the page has accepted it), or puts it there at once when `still`. */
  play(cut: Cut, exact: boolean, still = false) {
    const p = this.piece!; this.live = false; this.drag = null;
    const s = split(p.rings, cut), face = p.skin.face;
    this.cut = { cut, s, at: performance.now() - (still || this.calm ? REVEAL_MS + 600 : 0), halves: [makeHalf(p, cut, true, TINT), makeHalf(p, cut, false, TINT)], mids: centres(p.rings, cut) as [Pt, Pt],
      faces: face ? [fattest(p.rings, { cut, left: true }), fattest(p.rings, { cut, left: false })] : [null, null], edge: chords(p.rings, cut), shown: still, exact, told: still };
    if (!still && !this.calm) this.chips(cut);
    this.dirty = true;
  }
  private chips(cut: Cut) {
    const { skin } = this.piece!, t = TONES[skin.tone], f = lookOf(skin.fill), own = skin.fill === 'jelly', colors = own ? [t.hi, t.mid, '#ffffff'] : [...f.flesh, f.mark, f.rind, t.mid], [, , fast, big] = FALL[f.spray], dx = cut[2] - cut[0], dy = cut[3] - cut[1], l = Math.hypot(dx, dy);
    const floats = f.spray === 'fluff' || f.spray === 'leaf' || f.spray === 'star' || f.spray === 'bubble';
    for (const [[x1, y1], [x2, y2]] of this.cut!.edge) { const n = Math.min(18, 3 + Math.round(Math.hypot(x2 - x1, y2 - y1) / 300)); for (let i = 0; i < n && this.bits.length < 76; i++) {
      const k = Math.random(), s = Math.random() < 0.5 ? 1 : -1, v = (1.2 + Math.random() * 4.6) * fast;
      // every fourth is a crumb of the piece itself
      const kind = i % 4 === 3 && !floats ? 'chip' : f.spray;
      this.bits.push({ x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k, vx: (-dy / l) * v * s + (dx / l) * Math.random() * 2, vy: (dx / l) * v * s - 1.6 - Math.random() * 2, r: (50 + Math.random() * 115) * (kind === 'chip' ? 0.85 : big), a: Math.random() * 7, va: (Math.random() - 0.5) * 0.012, life: 0, max: (floats ? 900 : 640) + Math.random() * 460, color: kind === 'chip' ? [t.hi, t.mid, t.lo][i % 3] : colors[Math.floor(Math.random() * colors.length)], kind });
    } }
  }
  private party() {
    const colors = ['#ffd23f', '#ff6b57', '#3f8cff', '#ffffff', '#7ef0c2'];
    for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9; this.bits.push({ x: 5000, y: 4600, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 70 + Math.random() * 100, a: Math.random() * 7, va: (Math.random() - 0.5) * 0.02, life: 0, max: 1500 + Math.random() * 1100, color: colors[i % 5], kind: i % 4 ? 'paper' : 'spark' }); }
  }

  // ── the finger ──
  private at(e: PointerEvent): Pt { const r = this.cv.getBoundingClientRect(), k = 10000 / this.side; return [(e.clientX - r.left - this.ox) * k, (e.clientY - r.top - this.oy) * k]; }
  private down = (e: PointerEvent) => {
    if (e.button > 0 || !this.live) return;
    if (this.drag) { this.drag = null; this.dirty = true; return; } // a second finger: not a cut
    const p = this.at(e), px = 10000 / this.side;
    if (this.tool === 'line') {
      const [ax, ay, bx, by] = this.line, ends: Pt[] = [[ax, ay], [bx, by], [(ax + bx) / 2, (ay + by) / 2]], d = ends.map(([x, y]) => Math.hypot(x - p[0], y - p[1])), i = d.indexOf(Math.min(...d));
      const l = Math.hypot(bx - ax, by - ay), off = Math.abs((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)) / l;
      if (d[i] > 44 * px && off > 30 * px) return;
      this.drag = { id: e.pointerId, from: p, to: p, trail: [], grip: (d[i] <= 44 * px ? i : 2) as 0 | 1 | 2, start: [...this.line], moved: false };
    } else this.drag = { id: e.pointerId, from: p, to: p, trail: [{ x: p[0], y: p[1], t: performance.now() }], moved: false };
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* a finger already gone */ }
    this.dirty = true;
  };
  private move = (e: PointerEvent) => {
    const g = this.drag, p = this.at(e);
    this.gaze = [clamp((p[0] - 5000) / 4000, -1, 1), clamp((p[1] - 5000) / 4000, -1, 1)];
    if (!g || g.id !== e.pointerId) { if (e.pointerType === 'mouse') this.dirty = true; return; }
    g.to = p; g.moved = true;
    if (g.grip !== undefined && g.start) {
      const [ax, ay, bx, by] = g.start, dx = p[0] - g.from[0], dy = p[1] - g.from[1], lim = (v: number) => clamp(v, -300, 10300);
      const n: [number, number, number, number] = g.grip === 0 ? [lim(ax + dx), lim(ay + dy), bx, by] : g.grip === 1 ? [ax, ay, lim(bx + dx), lim(by + dy)] : [ax + dx, ay + dy, bx + dx, by + dy];
      const mx = (n[0] + n[2]) / 2, my = (n[1] + n[3]) / 2;
      if (Math.hypot(n[2] - n[0], n[3] - n[1]) > 3000 && mx > 300 && mx < 9700 && my > 300 && my < 9700) this.line = n;
    } else { g.trail.push({ x: p[0], y: p[1], t: performance.now() }); if (g.trail.length > 40) g.trail.shift(); }
    this.dirty = true;
  };
  private up = (e: PointerEvent) => {
    const g = this.drag; if (!g || g.id !== e.pointerId) return;
    this.drag = null; this.dirty = true;
    if (g.grip !== undefined) return;
    if (Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) < (46 * 10000) / this.side) return; // back at the start, or a tap: nothing happens
    this.commit([...g.from, ...g.to]);
  };
  private drop = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) { this.drag = null; this.dirty = true; } };

  // ── a frame ──
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(50, now - this.last); this.last = now;
    const cutAge = this.cut ? now - this.cut.at : -1, busy = now - this.born < 900 || this.leaving > 0 || this.bits.length > 0 || !!this.drag || (this.cut && cutAge < REVEAL_MS + 1400) || (this.tool === 'line' && this.live);
    const blink = !this.calm && this.spot && !this.cut ? now % 3900 : 9999;
    if (!busy && !this.dirty && blink > 260) return;
    this.dirty = false;
    this.draw(now, dt, blink < 220 ? Math.sin((blink / 220) * Math.PI) : 0);
  };
  private draw(now: number, dt: number, blink: number) {
    const { c, piece } = this, k = (this.side * this.dpr) / 10000;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
    if (!piece || !k) return;
    const base = () => c.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr);
    base();
    const out = this.leaving ? clamp((now - this.leaving) / 260) : 0;
    if (!this.cut) {
      const a = this.calm ? 1 : clamp((now - this.born) / 520), y = (1 - back(a)) * -2600, squash = a < 1 ? 1 : 1 + 0.02 * Math.exp(-(now - this.born - 520) / 90) * Math.sin((now - this.born - 520) / 42);
      const wary = !!this.drag && this.drag.moved;
      c.save(); c.globalAlpha = clamp(a * 3) * (1 - out); c.translate(5000, 5000 + y); c.scale(1 / squash, squash); c.translate(-5000, -5000); place(c, piece.whole);
      if (this.spot) paintFace(c, this.spot, piece.skin.tone, wary ? 'wary' : 'calm', wary || this.gaze[0] ? this.gaze : [0, 0], blink, piece.skin.temper);
      c.restore();
      if (this.live && this.tool === 'line') this.drawPlaced(k, now);
      if (this.drag && this.drag.grip === undefined && this.drag.moved) this.drawBlade(now);
      return;
    }
    // ── after the cut ──
    const q = this.cut, age = now - q.at, [ax, ay, bx, by] = q.cut, l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l; // towards the left half
    if (age < FLASH && !this.calm) { c.translate((Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90); }
    const part = age < FLASH ? 0 : this.calm ? 1 : back(clamp((age - FLASH) / PART)), weigh = age < FLASH + 240 ? 0 : ease(clamp((age - FLASH - 240) / 900)), n = this.calm ? 1 : age < REVEAL_MS - COUNT ? 0 : ease(clamp((age - (REVEAL_MS - COUNT)) / COUNT));
    const heavy = (q.s.share - 50000) / 50000, sway = this.calm ? 0 : Math.exp(-Math.max(0, age - FLASH - 240) / 420) * Math.sin(Math.max(0, age - FLASH - 240) / 130) * 0.25; // the scales swing once or twice
    const mid = REVEAL_MS + 40, glow = q.exact ? clamp((age - mid) / 300) : 0;
    if (glow) { const g = c.createRadialGradient(5000, 5000, 0, 5000, 5000, 6500 * glow); g.addColorStop(0, 'rgba(255,214,80,.55)'); g.addColorStop(0.6, 'rgba(255,190,60,.18)'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.fillRect(-5000, -5000, 20000, 20000); }
    const spots: [number, number, number][] = [], off: [Pt, Pt] = [[0, 0], [0, 0]];
    ([0, 1] as const).forEach((i) => {
      const s = i === 0 ? 1 : -1, gap = 250 * part + out * 5200, drop = clamp(heavy * s * 3.4, -1, 1) * (weigh + sway * weigh) * 560, mx = q.mids[i][0], my = q.mids[i][1], turn = s * nx * part * 0.018;
      const tx = nx * s * gap, ty = ny * s * gap + drop; off[i] = [tx, ty];
      c.save(); c.globalAlpha = 1 - out; c.translate(tx + mx, ty + my); c.rotate(turn); c.translate(-mx, -my); place(c, q.halves[i]);
      const f = q.faces[i]; if (f) { const mine = i === 0 ? q.s.share : 100000 - q.s.share, mood: Mood = n < 1 ? 'shut' : q.s.err < 1501 ? 'glad' : q.s.err < 6001 ? 'calm' : mine < 50000 ? 'dizzy' : 'flat'; paintFace(c, { ...f, r: f.r * 0.8, y: f.y - f.r * 0.32 }, piece.skin.tone, mood, [clamp(-s * nx, -1, 1), 0]); }
      c.restore();
      let y = my + ty + (f && f.r > 700 ? f.r * 0.42 : 0);
      // the number goes under the face when it would cover it; with one half above the other only the lower one has room there
      if (f && Math.abs(f.x - mx) < 2000 && (Math.abs(nx) > 0.5 || ny * s > 0)) { const fr = Math.max(400, f.r * 0.8), low = f.y - f.r * 0.32 + ty + fr * 0.62 + this.numberSize() * 0.6; if (y < low && y > low - this.numberSize() * 1.7) y = low; }
      spots.push([mx + tx, y, i]);
    });
    if (age < FLASH * 2.4 && !this.calm) this.drawFlash(q.cut, clamp(age / FLASH), clamp((age - FLASH) / (FLASH * 1.4)));
    if (!this.calm && !out) this.drawThreads(q, off, clamp((age - FLASH) / 980));
    this.drawBits(dt);
    base();
    if (age > REVEAL_MS - COUNT - 60 || this.calm) this.drawNumbers(q, spots, n, nx, ny, 1 - out);
    if (n > 0 && n < 1) { const [a, b] = tenths(q.s.share); this.on.onTick(a * n, b * n, false); }
    if (age > 60 && !q.told) { q.told = true; this.on.onHit(); }
    if (age >= REVEAL_MS && !q.shown) { q.shown = true; const [a, b] = tenths(q.s.share); this.on.onTick(a, b, true); if (q.exact && !this.calm) this.party(); this.on.onReveal(); }
  }

  /** The height of the two numbers, in stage units. */
  private numberSize() { return Math.min(62, this.side * 0.155) * 10000 / this.side; }
  private drawNumbers(q: NonNullable<HalfScene['cut']>, spots: [number, number, number][], n: number, nx: number, ny: number, fade: number) {
    const { c } = this, t = tenths(q.s.share), u = 10000 / this.side, big = this.numberSize();
    // the two numbers stay apart, also when both halves have their middle in the same place, and on the screen
    const need = big * (Math.abs(nx) > 0.6 ? 2.5 : 1.35), [p, r] = spots, d = Math.hypot(p[0] - r[0], p[1] - r[1]), push = Math.max(0, need - Math.abs((p[0] - r[0]) * nx + (p[1] - r[1]) * ny)) / 2;
    if (d < need * 1.2) { p[0] += nx * push; p[1] += ny * push; r[0] -= nx * push; r[1] -= ny * push; }
    const lx = -this.ox * u, rx = lx + this.w * u, ty = -this.oy * u, by = ty + this.h * u;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    ([p, r] as const).forEach(([x, y], i) => {
      const v = t[i], text = pct(Math.round(v * n)), done = n >= 1, size = big * (done ? 1 + 0.18 * Math.exp(-(performance.now() - q.at - REVEAL_MS) / 110) : 0.94), X = clamp(x, lx + big * 1.3, rx - big * 1.5), Y = clamp(y, ty + big * 0.7, by - big * 0.7);
      c.save(); c.globalAlpha = fade; c.translate(X, Y); c.font = `900 ${size}px var(--font-geist-sans), "Apple SD Gothic Neo", system-ui, sans-serif`.replace('var(--font-geist-sans), ', '');
      c.strokeStyle = 'rgba(14,8,22,.92)'; c.lineWidth = size * 0.26; c.strokeText(text, -size * 0.18, 0); c.fillStyle = q.exact && done ? '#ffd84a' : ['#ffb3a6', '#a9ccff'][i];
      const w = c.measureText(text).width; c.fillStyle = q.exact && done ? '#ffe27a' : '#ffffff'; c.fillText(text, -size * 0.18, 0);
      c.font = `900 ${size * 0.46}px "Apple SD Gothic Neo", system-ui, sans-serif`; c.lineWidth = size * 0.2; c.strokeText('%', w / 2 + size * 0.06, size * 0.17); c.fillStyle = q.exact && done ? '#ffe27a' : SIDES[i]; c.fillText('%', w / 2 + size * 0.06, size * 0.17);
      c.restore();
    });
  }

  /** The line the cut will take, and the trail of the finger. */
  private drawBlade(now: number) {
    const { c } = this, g = this.drag!, u = 10000 / this.side, dx = g.to[0] - g.from[0], dy = g.to[1] - g.from[1], l = Math.hypot(dx, dy), far = l > 46 * u;
    if (far) {
      const ux = (dx / l) * 14000, uy = (dy / l) * 14000;
      c.save(); c.setLineDash([9 * u, 8 * u]); c.lineWidth = 1.6 * u; c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(g.from[0] - ux, g.from[1] - uy); c.lineTo(g.to[0] + ux, g.to[1] + uy); c.stroke(); c.restore();
      c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(g.from[0], g.from[1]); c.lineTo(g.to[0], g.to[1]); c.lineWidth = 7 * u; c.strokeStyle = 'rgba(16,8,24,.55)'; c.stroke(); c.lineWidth = 3 * u; c.strokeStyle = '#ffffff'; c.stroke(); c.restore();
    }
    const tr = g.trail.filter((p) => now - p.t < 170);
    c.save(); c.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) { const a = i / tr.length; c.strokeStyle = `rgba(255,236,190,${a * 0.75})`; c.lineWidth = a * 13 * u; c.beginPath(); c.moveTo(tr[i - 1].x, tr[i - 1].y); c.lineTo(tr[i].x, tr[i].y); c.stroke(); }
    c.fillStyle = far ? '#fff' : 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(g.from[0], g.from[1], 5 * u, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5 * u; c.beginPath(); c.arc(g.from[0], g.from[1], 23 * u, 0, 7); c.stroke(); // back in here = not cut
    c.restore();
  }
  private drawPlaced(k: number, now: number) {
    const { c } = this, u = 10000 / this.side, [ax, ay, bx, by] = this.line, l = Math.hypot(bx - ax, by - ay), ux = ((bx - ax) / l) * 14000, uy = ((by - ay) / l) * 14000;
    c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(ax - ux, ay - uy); c.lineTo(bx + ux, by + uy); c.lineWidth = 5.5 * u; c.strokeStyle = 'rgba(16,8,24,.55)'; c.stroke(); c.lineWidth = 2.2 * u; c.strokeStyle = '#ffffff'; c.stroke();
    c.setLineDash([10 * u, 16 * u]); c.lineDashOffset = this.calm ? 0 : -((now / 40) % 26) * u; c.lineWidth = 2.2 * u; c.strokeStyle = '#ffb03a'; c.stroke(); c.setLineDash([]);
    const knob = (x: number, y: number, r: number, i: number) => { const on = this.drag?.grip === i, R = r * (on ? 1.18 : 1) * u; const g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, 0, x, y, R * 1.1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, on ? '#ffd58a' : '#f1edf7'); g.addColorStop(1, on ? '#ff9a3c' : '#b9b0cc'); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 700 * k * 0.5; c.shadowOffsetY = 160 * k; c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 1.6 * u; c.strokeStyle = '#3b2a52'; c.stroke(); };
    knob(ax, ay, 14, 0); knob(bx, by, 14, 1); knob((ax + bx) / 2, (ay + by) / 2, 9, 2);
    c.restore();
  }
  private drawFlash([ax, ay, bx, by]: Cut, go: number, fade: number) {
    const { c } = this, u = 10000 / this.side, l = Math.hypot(bx - ax, by - ay), mx = (ax + bx) / 2, my = (ay + by) / 2, dx = (bx - ax) / l, dy = (by - ay) / l, R = 7200, a = -R, b = -R + 2 * R * ease(go), w = 9 * u * (1 - fade);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${1 - fade})`; c.shadowColor = '#ffcf7a'; c.shadowBlur = 24 * this.dpr;
    c.beginPath(); c.moveTo(mx + dx * a, my + dy * a); c.lineTo(mx + dx * (a + b) * 0.5 - dy * w, my + dy * (a + b) * 0.5 + dx * w); c.lineTo(mx + dx * b, my + dy * b); c.lineTo(mx + dx * (a + b) * 0.5 + dy * w, my + dy * (a + b) * 0.5 - dx * w); c.fill(); c.restore();
  }
  private drawBits(dt: number) {
    const { c } = this, step = dt / 16.7;
    this.bits = this.bits.filter((b) => (b.life += dt) < b.max);
    for (const b of this.bits) {
      const [g, air] = FALL[b.kind], keep = air === 1 ? 1 : air ** step, { r } = b;
      b.vx *= keep; b.vy = (b.vy + g * dt) * (air < 0.98 ? keep : 1); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      c.save(); c.globalAlpha = clamp((b.max - b.life) / 260); c.translate(b.x, b.y); c.fillStyle = b.color;
      if (b.kind === 'drop') { c.rotate(Math.atan2(b.vy, b.vx)); c.beginPath(); c.moveTo(-r * 1.9, 0); c.quadraticCurveTo(-r * 0.4, -r * 0.8, r * 0.35, -r * 0.7); c.arc(r * 0.3, 0, r * 0.7, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(-r * 0.4, r * 0.8, -r * 1.9, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(r * 0.4, -r * 0.24, r * 0.19, 0, 7); c.fill(); c.restore(); continue; }
      c.rotate(b.a); c.beginPath();
      switch (b.kind) {
        case 'spark': case 'star': for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.32 : r * 1.3, k = (i * Math.PI) / 4; c.lineTo(Math.cos(k) * q, Math.sin(k) * q); } c.fill(); break;
        case 'paper': c.fillRect(-r, -r * 0.55 * Math.abs(Math.cos(b.a * 2)), r * 2, r * 1.1 * Math.abs(Math.cos(b.a * 2)) + 20); break;
        case 'shard': c.moveTo(-r * 1.2, r * 0.3); c.lineTo(-r * 0.1, -r); c.lineTo(r * 1.1, -r * 0.1); c.lineTo(r * 0.1, r * 0.6); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-r * 0.1, -r); c.lineTo(r * 1.1, -r * 0.1); c.lineTo(0, 0); c.fill(); break;
        case 'fluff': for (const [x, y, q] of [[-0.55, 0.1, 0.55], [0.1, -0.35, 0.62], [0.55, 0.2, 0.5]]) { c.moveTo((x + q) * r, y * r); c.arc(x * r, y * r, q * r, 0, 7); } c.fill(); break;
        case 'seed': c.ellipse(0, 0, r * 1.15, r * 0.7, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(r * 0.35, -r * 0.2, r * 0.2, 0, 7); c.fill(); break;
        case 'leaf': c.moveTo(-r * 1.3, 0); c.quadraticCurveTo(0, -r * 1.05, r * 1.3, 0); c.quadraticCurveTo(0, r * 1.05, -r * 1.3, 0); c.fill(); c.strokeStyle = 'rgba(30,30,10,.35)'; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); break;
        case 'coin': { const w = r * (0.2 + 0.8 * Math.abs(Math.cos(b.life / 70))); c.ellipse(0, 0, w, r, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(120,70,0,.7)'; c.lineWidth = r * 0.2; c.stroke(); break; }
        case 'bubble': c.arc(0, 0, r, 0, 7); c.globalAlpha *= 0.45; c.fill(); c.globalAlpha *= 2.2; c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.16; c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.35, -r * 0.4, r * 0.2, 0, 7); c.fill(); break;
        default: c.moveTo(-r, -r * 0.6); c.lineTo(r, -r * 0.3); c.lineTo(r * 0.2, r); c.fill();
      }
      c.restore();
    }
  }
  /** Threads between the halves of something sticky: they stretch, thin out and snap. */
  private drawThreads(q: NonNullable<HalfScene['cut']>, off: [Pt, Pt], pull: number) {
    const { c } = this, f = lookOf(this.piece!.skin.fill); if (!f.sticky || pull <= 0 || pull >= 1) return;
    c.save(); c.lineCap = 'round'; c.strokeStyle = f.flesh[0];
    for (const [[x1, y1], [x2, y2]] of q.edge) { const l = Math.hypot(x2 - x1, y2 - y1), n = Math.min(7, Math.floor(l / 420)); for (let i = 0; i < n; i++) {
      const snap = 0.55 + ((i * 37) % 45) / 100; if (pull > snap) continue;
      const k = (i + 0.5) / n, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k, sag = 260 * pull * Math.abs((x2 - x1) / l), w = (i % 2 ? 120 : 190) * (1 - pull / snap) + 16;
      c.lineWidth = w; c.beginPath(); c.moveTo(x + off[0][0], y + off[0][1]); c.quadraticCurveTo(x + (off[0][0] + off[1][0]) / 2, y + (off[0][1] + off[1][1]) / 2 + sag, x + off[1][0], y + off[1][1]); c.stroke();
    } }
    c.restore();
  }
}
