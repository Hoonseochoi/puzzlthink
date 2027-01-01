// Paint it: the board on screen (no React: the page and the stand-alone trial use the same class). Owns the canvas, the
// swipes and keys, and the frame loop. The rules run the moment a push comes in; the drawing is a queue of moves that
// catches up (src/lib/paint/motion.ts), so a fast player never loses an input and a waiting push cuts the settle short.
//
// Layers, bottom to top: the bare channel (dark, a faint star per cell) · the paint (every settled cell is stamped once,
// the running stroke is drawn live) · signs and flashes · the slab of walls with the channels cut out of it · colour stars ·
// the painter · drops. When the picture is done the slab melts away and the whole galaxy shows.
import { allDone, leftOf, prepare, slide, startState, type Board, type Dir, type Prepared, type Slide, type State } from '@/lib/paint/engine';
import { glideAt, lungeAt, powerOf, reboundAt, shakeAt, speedAt, squashAt, timing, type Timing } from '@/lib/paint/motion';
import { Finisher } from '@/lib/paint/solve';
import { EYES, FACES, SPACE, bodySvg, seedOf, toDataUrl, type Eyes, type Face, type Look } from './look';
import { makePicture, rgba, type Picture } from './picture';
import { buzz, cellNote, play, wakePaintSound } from './paintSound';

export type Push = { d: Dir; t: number };
/** `stuck`: this board can no longer be finished from here (told only once it is plain: see lost()). */
export type StageInfo = { pushes: number; left: number; total: number; done: boolean; stuck: boolean; brush: number };
export type StageStats = { frames: number; slow: number; worst: number; fps: number; delays: number[]; dpr: number };
export type StageCb = {
  live: boolean; keys: boolean; clock: () => number; hint?: { dir: Dir } | null;
  onChange?: (i: StageInfo) => void;
  /** the moment the last cell is painted by the rules (stop the clock, send the run) */
  onSolved?: (p: Push[]) => void;
  /** the celebration has played */
  onDone?: (p: Push[]) => void;
};
type Move = { kind: 'push' | 'undo' | 'nudge'; d: Dir; from: number; to: number; cells: number; slide: Slide | null; tm: Timing; t0: number; hit: boolean; passed: number; notes: number; last: boolean; fx: number; fy: number };
type Drop = { k: 0 | 1 | 2; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; g: number };
type Splat = { x: number; y: number; t: number; color: string; blobs: [number, number, number][] };

const KEYS: Record<string, Dir> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const DXD = [0, 1, 0, -1], DYD = [-1, 0, 1, 0];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Pushes made past the point of no return before the page says so (a walled-off player is told at once). */
const LOST_AFTER = 5;
const RAIL = 0.3, HEAD = 0.34;
let uid = 0;

export class Stage {
  private g: CanvasRenderingContext2D; private m: Prepared; private look: Look; private seed: number;
  private state: State; private hist: { state: State; slide: Slide; t: number; d: Dir }[] = [];
  private queue: Move[] = []; private cur: Move | null = null;
  private vis = { x: 0, y: 0, face: 'front' as Face, flip: false, brush: 0, lean: 0, leanV: 0 };
  /** the picture as drawn so far (behind the rules while moves are queued) */
  private shown: string[]; private flash = new Map<number, [number, number]>(); private fade: { cell: number; c: number; t: number }[] = [];
  private drops: Drop[] = []; private splats: Splat[] = []; private rings: { x: number; y: number; t: number; color: string; big: boolean }[] = [];
  private shake = { t: -1e9, power: 0, d: 1 as Dir }; private pose = { eyes: 'open' as Eyes, until: 0 };
  private idle = 0; private blink = 0; private won = -1; private told = false; private finish: Push[] | null = null; private starHit = new Map<number, number>();
  private lostAt = -1; private fin: Finisher | null = null; private stuck = false; private checkId = 0;
  private W = 0; private H = 0; private dpr = 1; private cell = 40; private ox = 0; private oy = 0;
  private pic: Picture | null = null; private bare: HTMLCanvasElement | null = null; private slab: HTMLCanvasElement | null = null; private paint: HTMLCanvasElement | null = null;
  private sprites = new Map<string, HTMLCanvasElement>(); private spriteCell = 0;
  private raf = 0; private alive = true; private ro: ResizeObserver; private reduced: boolean;
  private ptr: { id: number; x: number; y: number; t: number; fired: boolean } | null = null;
  private pending: number[] = []; private stats = { frames: 0, slow: 0, worst: 0, delays: [] as number[], last: 0, start: 0 };

  constructor(private box: HTMLElement, private cv: HTMLCanvasElement, private board: Board, private cb: { current: StageCb }) {
    this.g = cv.getContext('2d')!;
    this.m = prepare(board); this.state = startState(board); this.look = /[a-cA-C]/.test(board.cells) ? 'galaxy' : 'one';
    this.seed = seedOf(board.cells, board.start); this.shown = this.state.paint.split(''); this.vis.brush = this.state.brush;
    this.reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    [this.vis.x, this.vis.y] = this.xy(board.start);
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(box); this.layout();
    box.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move, { passive: true });
    window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.up); window.addEventListener('keydown', this.key);
    this.idle = this.stats.start = performance.now(); this.blink = this.idle + 1600;
    this.raf = requestAnimationFrame(this.frame);
    this.emit();
  }
  stop() {
    this.alive = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); window.clearTimeout(this.checkId);
    this.box.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.up); window.removeEventListener('keydown', this.key);
  }
  private xy(i: number): [number, number] { return [i % this.board.w, (i / this.board.w) | 0]; }
  private X(x: number) { return this.ox + (x + 0.5) * this.cell; }
  private Y(y: number) { return this.oy + (y + 0.5) * this.cell; }
  private open(x: number, y: number) { return x >= 0 && y >= 0 && x < this.board.w && y < this.board.h && this.board.cells[y * this.board.w + x] !== '#'; }
  private colorOf(brush: number) { return this.pic?.tints[brush] ?? this.pic?.tints[0] ?? '#ffffff'; }

  // ── layout: the still layers are painted once per size ──
  private layout() {
    const w = this.box.clientWidth;
    if (!w || (w === this.W && this.pic)) return;
    const { w: bw, h: bh } = this.board;
    const cell = Math.min(w / (bw + RAIL * 2), 64);
    this.W = w; this.cell = cell; this.H = Math.round(cell * (bh + RAIL * 2 + HEAD)); this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.ox = (w - cell * bw) / 2; this.oy = cell * (RAIL + HEAD);
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(this.H * this.dpr); this.cv.style.height = `${this.H}px`;
    this.pic = makePicture(w, this.H, this.dpr, this.look, this.seed);
    this.bare = this.layer((g) => this.paintBare(g)); this.slab = this.layer((g) => this.paintSlab(g)); this.paint = this.layer(() => {});
    this.restamp();
    if (Math.abs(this.spriteCell - cell) > 2) void this.loadSprites(cell);
  }
  private layer(f: (g: CanvasRenderingContext2D) => void) {
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d')!; g.scale(this.dpr, this.dpr); f(g); return c;
  }
  private async loadSprites(cell: number) {
    this.spriteCell = cell;
    const px = Math.max(8, Math.round(cell * 1.04 * this.dpr)), got = new Map<string, HTMLCanvasElement>();
    await Promise.all(FACES.flatMap((f) => EYES.map(async (e) => {
      if (f === 'back' && e !== 'open') return;
      const img = new Image(); img.src = toDataUrl(bodySvg(f, e, `p${uid++}`).replace('<svg ', `<svg width="${px}" height="${px}" `));
      try { await img.decode(); } catch { return; }
      const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d')!.drawImage(img, 0, 0, px, px); got.set(`${f}:${e}`, c);
    })));
    if (this.alive && cell === this.spriteCell) this.sprites = got;
  }
  /** The open cells as one shape: outer corners round, and the corners of walls that stick into the channel round too. */
  private channel(g: CanvasRenderingContext2D, dy = 0, grow = 0) {
    const c = this.cell, r = c * 0.26;
    g.beginPath();
    for (const i of this.m.floor) {
      const [x, y] = this.xy(i), l = this.ox + x * c - grow, t = this.oy + y * c - grow + dy, R = l + c + grow * 2, B = t + c + grow * 2;
      const n = this.open(x, y - 1), e = this.open(x + 1, y), s = this.open(x, y + 1), w = this.open(x - 1, y);
      const a = !n && !w ? r : 0, b = !n && !e ? r : 0, d = !s && !e ? r : 0, f = !s && !w ? r : 0;
      g.moveTo(l + a, t); g.lineTo(R - b, t); if (b) g.arcTo(R, t, R, t + b, b); g.lineTo(R, B - d); if (d) g.arcTo(R, B, R - d, B, d);
      g.lineTo(l + f, B); if (f) g.arcTo(l, B, l, B - f, f); g.lineTo(l, t + a); if (a) g.arcTo(l, t, l + a, t, a); g.closePath();
    }
    const q = c * 0.16;
    for (let y = 0; y < this.board.h; y++) for (let x = 0; x < this.board.w; x++) {
      if (this.open(x, y)) continue;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        if (!this.open(x + sx, y) || !this.open(x, y + sy)) continue;
        const px = this.ox + (x + (sx > 0 ? 1 : 0)) * c, py = this.oy + (y + (sy > 0 ? 1 : 0)) * c + dy;
        g.moveTo(px, py); g.lineTo(px - sx * q, py); g.quadraticCurveTo(px, py, px, py - sy * q); g.closePath();
      }
    }
  }
  private paintBare(g: CanvasRenderingContext2D) {
    const { cell: c, ox, oy } = this, { w: bw, h: bh } = this.board;
    g.fillStyle = SPACE.bare; rr(g, ox - c * 0.1, oy - c * 0.1, bw * c + c * 0.2, bh * c + c * 0.2, c * 0.2); g.fill();
    let s = this.seed || 1; const rnd = () => { s = (s * 16807) % 2147483647; return Math.abs(s / 2147483647); };
    for (let i = 0; i < bw * bh * 2; i++) { g.fillStyle = `rgba(190,205,255,${0.1 + rnd() * 0.25})`; g.fillRect(ox + rnd() * bw * c, oy + rnd() * bh * c, 1, 1); }
    g.strokeStyle = SPACE.bareEdge; g.lineWidth = 1;
    for (const i of this.m.floor) { const [x, y] = this.xy(i); rr(g, ox + x * c + 1.5, oy + y * c + 1.5, c - 3, c - 3, c * 0.16); g.stroke(); }
  }
  private paintSlab(g: CanvasRenderingContext2D) {
    const { cell: c, ox, oy } = this, { w: bw, h: bh } = this.board, [top, edge, side] = this.pic!.wall, e = c * RAIL - 2, deep = c * 0.13;
    const plate = (col: string | CanvasGradient, dy: number) => {
      const l = this.layer((q) => { q.fillStyle = col; rr(q, ox - e, oy - e + dy, bw * c + e * 2, bh * c + e * 2, c * 0.42); q.fill(); q.globalCompositeOperation = 'destination-out'; this.channel(q, dy); q.fill(); });
      g.drawImage(l, 0, 0, this.W, this.H);
    };
    plate(side, deep); plate(edge, 0);
    const face = g.createLinearGradient(0, oy, 0, oy + bh * c); face.addColorStop(0, top); face.addColorStop(1, shade(top, -0.06));
    // the top face sits a hair lower than its own light edge, which leaves a bright rim along every upper side
    const l = this.layer((q) => {
      q.fillStyle = face; rr(q, ox - e, oy - e, bw * c + e * 2, bh * c + e * 2, c * 0.42); q.fill();
      let s = this.seed || 1; const rnd = () => { s = (s * 48271) % 2147483647; return Math.abs(s / 2147483647); };
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        if (this.open(x, y) || rnd() > 0.3) continue;
        const r = c * (0.07 + rnd() * 0.09), px = this.X(x) + (rnd() - 0.5) * c * 0.35, py = this.Y(y) + (rnd() - 0.5) * c * 0.35;
        q.fillStyle = rgba(side, 0.28); q.beginPath(); q.arc(px, py, r, 0, 7); q.fill(); q.strokeStyle = rgba(edge, 0.3); q.lineWidth = 1; q.beginPath(); q.arc(px, py + 1, r, 0.3, 2.8); q.stroke();
      }
      q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; this.channel(q, 0, 1.4); q.fill();
    });
    g.drawImage(l, 0, 0, this.W, this.H);
  }
  /** One cell of paint, cut from the picture. `part` of it, from the side the painter came in by. */
  private stamp(g: CanvasRenderingContext2D, cell: number, color: number, part = 1, d: Dir = 1) {
    const c = this.cell, [cx, cy] = this.xy(cell), tile = this.pic!.tiles[color] ?? this.pic!.tiles[0];
    let x = this.ox + cx * c, y = this.oy + cy * c, w = c, h = c;
    if (part < 1) { if (d === 1) w = c * part; else if (d === 3) { x += c * (1 - part); w = c * part; } else if (d === 2) h = c * part; else { y += c * (1 - part); h = c * part; } }
    if (this.look === 'galaxy' && part >= 1) this.queueGrain = [x, y, color];
    // under the walls the paint runs on a little (their rounded corners show it), and cells overlap by half a pixel
    const k = this.dpr, q = part >= 1 ? c * 0.18 : 0, o = 0.5 / k;
    // (never past the board itself: it would peep out at the slab's round corners)
    const run = (nx: number, ny: number) => (q && nx >= 0 && ny >= 0 && nx < this.board.w && ny < this.board.h && !this.open(nx, ny) ? q : o);
    const l = run(cx - 1, cy), t = run(cx, cy - 1), r = run(cx + 1, cy), b = run(cx, cy + 1);
    x -= l; y -= t; w += l + r; h += t + b;
    g.drawImage(tile, x * k, y * k, w * k, h * k, x, y, w, h);
    if (this.queueGrain) { this.grain(g, ...this.queueGrain); this.queueGrain = null; }
  }
  private queueGrain: [number, number, number] | null = null;
  /** 은하: each colour has its own grain: bubbles or slanted strokes. */
  private grain(g: CanvasRenderingContext2D, x: number, y: number, color: number) {
    const c = this.cell;
    g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, c * 0.035); g.lineCap = 'round';
    if (color === 0) for (const [a, b, r] of [[0.24, 0.28, 0.07], [0.74, 0.22, 0.045], [0.78, 0.74, 0.08], [0.26, 0.78, 0.05]]) { g.beginPath(); g.arc(x + a * c, y + b * c, r * c, 0, 7); g.stroke(); }
    else for (const [a, b] of [[0.14, 0.34], [0.42, 0.26], [0.5, 0.86], [0.74, 0.72]]) { g.beginPath(); g.moveTo(x + a * c, y + b * c); g.lineTo(x + (a + 0.14) * c, y + (b - 0.16) * c); g.stroke(); }
    g.restore();
  }
  private restamp() {
    if (!this.paint) return;
    const g = this.paint.getContext('2d')!;
    g.clearRect(0, 0, this.W, this.H);
    for (const i of this.m.floor) { const v = 'abc'.indexOf(this.shown[i]); if (v >= 0) this.stamp(g, i, v); }
  }

  // ── input ──
  private down = (e: PointerEvent) => { wakePaintSound(); if (e.button !== 0 && e.pointerType === 'mouse') return; this.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, fired: false }; };
  private move = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, d = Math.hypot(dx, dy), need = (e.pointerType === 'mouse' ? 18 : 13) * (p.fired ? 2.2 : 1);
    if (d < need) return;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < Math.min(ax, ay) * 1.15 && d < need * 1.8) return;
    const dir: Dir = ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    // a finger that keeps going the same way is still the same push; a turn without lifting is the next one
    if (p.fired && dir === this.lastDir) { p.x = e.clientX; p.y = e.clientY; return; }
    p.fired = true; p.x = e.clientX; p.y = e.clientY; this.lastDir = dir;
    this.input(dir, e.timeStamp);
  };
  private lastDir: Dir = 0;
  private up = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId) return;
    this.ptr = null;
    if (p.fired) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, d = Math.hypot(dx, dy), dt = e.timeStamp - p.t;
    if (e.type === 'pointerup' && d >= 8 && dt < 260 && d / Math.max(1, dt) > 0.12) this.input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), e.timeStamp);
  };
  private key = (e: KeyboardEvent) => {
    if (!this.cb.current.keys) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    if (e.metaKey || e.altKey) return;
    if (((e.code === 'KeyZ' && !e.shiftKey) || e.code === 'Backspace') && this.cb.current.live) { e.preventDefault(); wakePaintSound(); this.undo(); return; }
    if (e.ctrlKey) return;
    const d = KEYS[e.code];
    if (d === undefined) return;
    e.preventDefault();
    if (e.repeat) return;
    wakePaintSound(); this.input(d, e.timeStamp);
  };

  /** A push: the rules at once, the drawing queued. */
  input(d: Dir, at = performance.now()) {
    if (!this.cb.current.live || allDone(this.m, this.state)) return;
    const r = slide(this.m, this.state, d);
    this.pending.push(at);
    const from = this.state.p;
    const mv: Move = { kind: r.ok ? 'push' : 'nudge', d, from, to: r.state.p, cells: r.path.length - 1, slide: r, tm: { glide: 110, impact: 0 }, t0: 0, hit: false, passed: 0, notes: 0, last: false, fx: 0, fy: 0 };
    if (!r.ok) { if (this.queue.length < 2) this.queue.push(mv); return; }
    this.hist.push({ state: this.state, slide: r, t: Math.max(0, Math.round(this.cb.current.clock())), d });
    this.state = r.state;
    mv.last = allDone(this.m, this.state);
    this.queue.push(mv);
    if (mv.last) { this.finish = this.pushList(); this.stuck = false; }
    else this.lost();
    this.emit();
    if (mv.last) this.cb.current.onSolved?.(this.finish!);
  }
  /** Looks, in a spare moment, whether the board can still be finished. */
  private lost() {
    window.clearTimeout(this.checkId);
    this.checkId = window.setTimeout(() => {
      if (!this.alive || allDone(this.m, this.state)) return;
      this.fin ??= new Finisher(this.board);
      const no = this.fin.canFinish(this.state) === false;
      if (!no) this.lostAt = -1; else if (this.lostAt < 0 || this.lostAt > this.hist.length) this.lostAt = this.hist.length;
      const now = no && (this.fin.walledOff(this.state) || this.hist.length - this.lostAt >= LOST_AFTER);
      if (now === this.stuck) return;
      this.stuck = now;
      if (now) play('stuck', { gain: 0.5, steady: true });
      this.emit();
    }, 90);
  }
  undo() {
    if (!this.hist.length || allDone(this.m, this.state)) return;
    const h = this.hist.pop()!, now = performance.now(), fx = this.vis.x, fy = this.vis.y;
    this.state = h.state; this.queue = []; this.cur = null;
    this.back(h.state.paint, now);
    const [tx, ty] = this.xy(h.state.p), far = Math.hypot(tx - fx, ty - fy);
    this.queue.push({ kind: 'undo', d: h.d, from: h.state.p, to: h.state.p, cells: far, slide: null, tm: { glide: 80 + 50 * Math.sqrt(far), impact: 0 }, t0: 0, hit: true, passed: 0, notes: 0, last: false, fx, fy });
    play('undo', { gain: 0.6 }); this.lost(); if (this.stuck) { this.stuck = false; } this.emit();
  }
  restart() {
    const now = performance.now();
    this.hist = []; this.state = startState(this.board); this.queue = []; this.cur = null; this.finish = null; this.won = -1; this.told = false; this.lostAt = -1; this.stuck = false;
    window.clearTimeout(this.checkId);
    this.back(this.state.paint, now);
    this.puff(this.vis.x, this.vis.y, 8); [this.vis.x, this.vis.y] = this.xy(this.board.start); this.vis.face = 'front'; this.puff(this.vis.x, this.vis.y, 12);
    play('undo', { gain: 0.5, semis: -4 }); this.emit();
  }
  /** Puts the drawn picture back to an earlier one; the paint that goes fades out. */
  private back(paint: string, now: number) {
    for (const i of this.m.floor) { const v = 'abc'.indexOf(this.shown[i]); if (v >= 0 && paint[i] !== this.shown[i]) this.fade.push({ cell: i, c: v, t: now }); }
    this.shown = paint.split(''); this.vis.brush = this.state.brush; this.flash.clear(); this.restamp();
  }
  pushList(): Push[] { return this.hist.map((h) => ({ d: h.d, t: h.t })); }
  private emit() { this.cb.current.onChange?.({ pushes: this.hist.length, left: leftOf(this.m, this.state), total: this.m.floor.length, done: allDone(this.m, this.state), stuck: this.stuck, brush: this.state.brush }); }
  async demo(ds: Dir[], each: number) { for (const d of ds) { if (!this.alive) return; this.input(d); await new Promise((r) => setTimeout(r, each)); } }
  statsNow(): StageStats { const s = this.stats, secs = (performance.now() - s.start) / 1000; return { frames: s.frames, slow: s.slow, worst: Math.round(s.worst), fps: Math.round(s.frames / Math.max(0.001, secs)), delays: s.delays.slice(-60), dpr: this.dpr }; }

  // ── the frame ──
  private frame = (now: number) => {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.frame);
    const s = this.stats, dt = s.last ? now - s.last : 16;
    if (s.last && dt < 1000) { s.frames++; if (dt > 20) s.slow++; if (s.frames > 5) s.worst = Math.max(s.worst, dt); }
    s.last = now;
    this.step(now, Math.min(50, dt)); this.draw(now);
    if (this.pending.length) { for (const at of this.pending) s.delays.push(Math.max(0, now - at)); if (s.delays.length > 200) s.delays.splice(0, s.delays.length - 200); this.pending = []; }
  };
  private step(now: number, dt: number) {
    for (let guard = 0; guard < 8; guard++) {
      if (!this.cur) {
        const mv = this.queue.shift();
        if (!mv) break;
        if (mv.kind === 'push') mv.tm = timing(mv.cells, this.queue.length, mv.last, this.reduced);
        mv.t0 = now; this.cur = mv; this.begin(mv, now);
      }
      const mv = this.cur;
      if (this.queue.length) mv.tm.impact = Math.min(mv.tm.impact, 45);
      const t = now - mv.t0;
      this.run(mv, t, now);
      if (t < mv.tm.glide + mv.tm.impact) break;
      [this.vis.x, this.vis.y] = this.xy(mv.to); this.idle = now; this.cur = null;
    }
    if (!this.cur && !this.queue.length) {
      if (now - this.idle > 700 && this.won < 0) { this.vis.face = 'front'; this.vis.flip = false; }
      if (now > this.blink) { this.blink = now + rand(2200, 4200); if (this.pose.until < now) this.pose = { eyes: 'closed', until: now + 120 }; }
      if (this.finish && this.won < 0) this.win(now);
    }
    if (this.won >= 0 && !this.told && now - this.won > (this.reduced ? 500 : 1500)) { this.told = true; this.cb.current.onDone?.(this.finish!); }
    // the tuft trails behind the body like a wet brush
    const mv = this.cur, sp = mv && mv.kind !== 'nudge' && now - mv.t0 < mv.tm.glide ? speedAt((now - mv.t0) / mv.tm.glide) : 0;
    const want = mv && mv.kind === 'push' ? (mv.d === 1 ? -1 : mv.d === 3 ? 1 : 0) * sp : 0, k = dt / 16;
    this.vis.leanV += ((want - this.vis.lean) * 0.22 - this.vis.leanV * 0.24) * k; this.vis.lean += this.vis.leanV * k;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const p = this.drops[i]; p.life += dt;
      if (p.life >= p.max) { this.drops.splice(i, 1); continue; }
      const f = dt / 1000, q = Math.pow(0.97, k); p.vy += p.g * f; p.vx *= q; p.vy *= q; p.x += p.vx * f; p.y += p.vy * f;
    }
    this.splats = this.splats.filter((s) => now - s.t < 900); this.rings = this.rings.filter((r) => now - r.t < (r.big ? 900 : 480)); this.fade = this.fade.filter((f) => now - f.t < 220);
    for (const [c, [t]] of this.flash) if (now - t > 420) this.flash.delete(c);
  }
  private begin(mv: Move, now: number) {
    this.idle = now;
    if (mv.kind === 'undo') { this.pose = { eyes: 'closed', until: now + mv.tm.glide }; return; }
    this.vis.face = mv.d === 0 ? 'back' : mv.d === 2 ? 'front' : 'side'; this.vis.flip = mv.d === 3;
    if (mv.kind === 'nudge') { play('nudge', { gain: 0.45 }); return; }
    this.pose = { eyes: 'focus', until: now + mv.tm.glide };
    play('glide', { dur: mv.tm.glide / 1000, gain: 0.2 + Math.min(0.2, mv.cells * 0.03) });
    const [x, y] = this.xy(mv.from), col = this.colorOf(this.vis.brush);
    if (!this.reduced) for (let i = 0; i < 7; i++) this.add(0, x, y + 0.2, -DXD[mv.d] * rand(0.6, 2) + rand(-0.8, 0.8), -DYD[mv.d] * rand(0.6, 2) + rand(-0.8, 0.8), 380, rand(0.04, 0.08), col, 2);
  }
  private run(mv: Move, t: number, now: number) {
    const [x0, y0] = this.xy(mv.from), [x1, y1] = this.xy(mv.to), dx = DXD[mv.d], dy = DYD[mv.d];
    if (mv.kind === 'undo') { const u = Math.min(1, t / mv.tm.glide), e = 1 - (1 - u) ** 3; this.vis.x = mv.fx + (x1 - mv.fx) * e; this.vis.y = mv.fy + (y1 - mv.fy) * e; return; }
    if (mv.kind === 'nudge') { const l = lungeAt(t / mv.tm.glide); this.vis.x = x0 + dx * l; this.vis.y = y0 + dy * l; return; }
    const path = mv.slide!.path, br = mv.slide!.brushes, along = glideAt(t / mv.tm.glide) * mv.cells;
    // every cell the body has covered is settled: stamped for good, with its own little flash and note
    while (mv.passed < mv.cells && (along >= mv.passed + 1 - 0.02 || t >= mv.tm.glide)) {
      const i = ++mv.passed, c = path[i], was = this.shown[c], ch = 'abc'[br[i]], [cx] = this.xy(c);
      if (br[i] !== this.vis.brush || (this.look === 'galaxy' && /[A-C]/.test(this.board.cells[c]))) {
        if (br[i] !== this.vis.brush) { play('star', { gain: 0.45, semis: br[i] ? 3 : 0, steady: true }); const [sx, sy] = this.xy(c); this.rings.push({ x: sx, y: sy, t: now, color: this.colorOf(br[i]), big: false }); }
        this.starHit.set(c, now); this.vis.brush = br[i];
      }
      if (was !== ch) {
        this.shown[c] = ch; this.stamp(this.paint!.getContext('2d')!, c, br[i]);
        if (this.look === 'one' || this.m.want[c] === ch) cellNote(mv.notes++, cx / this.board.w - 0.5);
      }
      this.flash.set(c, [now, was !== ch ? 1 : 0.35]);
    }
    if (t < mv.tm.glide) {
      this.vis.x = x0 + dx * along; this.vis.y = y0 + dy * along;
      if (!this.reduced && Math.random() < 0.9) {
        const side = Math.random() < 0.5 ? -1 : 1, col = this.colorOf(this.vis.brush);
        this.add(0, this.vis.x - dx * 0.3 + dy * side * 0.3, this.vis.y - dy * 0.3 + dx * side * 0.3, -dx * rand(0.4, 1.4) + dy * side * rand(0.4, 1.3), -dy * rand(0.4, 1.4) + dx * side * rand(0.4, 1.3), 360, rand(0.03, 0.075), col, 1.5);
        if (Math.random() < 0.35) this.add(1, this.vis.x + rand(-0.35, 0.35), this.vis.y + rand(-0.35, 0.35), 0, 0, 420, rand(0.05, 0.09), '#ffffff', 0);
      }
      return;
    }
    if (!mv.hit) { mv.hit = true; this.bump(mv, now); }
    const ti = t - mv.tm.glide, pw = powerOf(mv.cells), rb = reboundAt(ti, pw);
    this.vis.x = x1 + dx * rb; this.vis.y = y1 + dy * rb;
  }
  /** The stop: the body flattens, paint splashes over the wall and dries away. */
  private bump(mv: Move, now: number) {
    const pw = powerOf(mv.cells), [x, y] = this.xy(mv.to), dx = DXD[mv.d], dy = DYD[mv.d], col = this.colorOf(this.vis.brush), hx = x + dx * 0.5, hy = y + dy * 0.5;
    this.shake = { t: now, power: this.reduced ? 0 : pw, d: mv.d };
    this.pose = { eyes: mv.cells >= 2 ? 'squeeze' : 'open', until: now + 190 };
    play('thud', { gain: 0.3 + pw * 0.45, pan: x / this.board.w - 0.5 }); buzz(mv.cells >= 3 ? 18 : 10);
    if (this.reduced) return;
    const blobs: [number, number, number][] = [];
    for (let i = 0; i < 5 + pw * 5; i++) { const s = rand(-0.62, 0.62), d = rand(0.02, 0.1 + 0.3 * pw) * (1 - Math.abs(s) * 0.7); blobs.push([hx + dx * d + dy * s, hy + dy * d + dx * s, rand(0.045, 0.13) * (1.1 - d)]); }
    this.splats.push({ x: hx, y: hy, t: now, color: col, blobs });
    for (let i = 0; i < 6 + pw * 9; i++) { const s = rand(-1, 1); this.add(0, hx, hy, -dx * rand(0.3, 1.8) + dy * s * 2.6, -dy * rand(0.3, 1.8) + dx * s * 2.6 - (dy ? 0 : 0.5), rand(320, 560), rand(0.035, 0.09), Math.random() < 0.2 ? '#ffffff' : col, 4); }
  }
  private win(now: number) {
    this.won = now; this.vis.face = 'front'; this.vis.flip = false; this.pose = { eyes: 'happy', until: now + 1e9 };
    play('win', { gain: 0.62, steady: true }); buzz([18, 50, 18, 50, 36]);
    const cols = [...this.pic!.tints, ...this.pic!.paint, '#ffffff'];
    this.rings.push({ x: this.vis.x, y: this.vis.y, t: now, color: '#ffffff', big: true });
    for (const c of this.m.floor) { const [x, y] = this.xy(c); this.flash.set(c, [now + Math.hypot(x - this.vis.x, y - this.vis.y) * 42, 1.3]); }
    if (!this.reduced) for (let i = 0; i < 60; i++) { const a = rand(0, 6.28), v = rand(1.2, 5); this.add(i % 3 ? 0 : 1, this.vis.x, this.vis.y, Math.cos(a) * v, Math.sin(a) * v, rand(700, 1300), rand(0.05, 0.11), cols[i % cols.length], i % 3 ? 1.2 : 0); }
  }
  private puff(x: number, y: number, n: number) { if (!this.reduced) for (let i = 0; i < n; i++) { const a = rand(0, 6.28), v = rand(0.4, 1.3); this.add(0, x, y, Math.cos(a) * v, Math.sin(a) * v, 420, rand(0.04, 0.08), this.colorOf(this.state.brush), 0); } }
  private add(k: Drop['k'], x: number, y: number, vx: number, vy: number, max: number, size: number, color: string, g: number) { if (this.drops.length > 260) this.drops.shift(); this.drops.push({ k, x, y, vx, vy, life: 0, max, size, color, g }); }

  // ── drawing ──
  private draw(now: number) {
    if (!this.pic || !this.bare || !this.slab || !this.paint) return;
    const g = this.g, c = this.cell, sk = shakeAt(now - this.shake.t, this.shake.power), d = this.shake.d;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.dpr, 0, 0, this.dpr, DXD[d] * sk * this.dpr, DYD[d] * sk * this.dpr);
    const all = (l: HTMLCanvasElement) => g.drawImage(l, 0, 0, this.W, this.H);
    const w = this.won >= 0 ? now - this.won : -1, melt = w < 0 ? 0 : ease((w - (this.reduced ? 0 : 380)) / (this.reduced ? 300 : 620));
    if (melt < 1) {
      all(this.bare); all(this.paint);
      for (const f of this.fade) { g.globalAlpha = Math.max(0, 1 - (now - f.t) / 220); this.stamp(g, f.cell, f.c); g.globalAlpha = 1; }
      this.drawStroke(now);
      this.drawSigns(now);
      for (const [cell, [t, p]] of this.flash) { const u = (now - t) / 380; if (u < 0 || u > 1) continue; const [x, y] = this.xy(cell); g.fillStyle = `rgba(255,255,255,${0.62 * p * (1 - u) ** 2})`; g.fillRect(this.ox + x * c, this.oy + y * c, c, c); }
      all(this.slab);
      for (const s of this.splats) { const u = (now - s.t) / 900, grow = Math.min(1, (now - s.t) / 70); g.globalAlpha = Math.min(1, (1 - u) * 1.8); g.fillStyle = s.color; g.beginPath(); for (const [x, y, r] of s.blobs) { const px = this.X(x), py = this.Y(y) + u * c * 0.06; g.moveTo(px + r * c * grow, py); g.arc(px, py, r * c * grow, 0, 7); } g.fill(); }
      g.globalAlpha = 1;
      this.drawStars(now);
    }
    if (melt > 0) this.drawGalaxy(now, w, melt);
    for (const r of this.rings) { const u = (now - r.t) / (r.big ? 900 : 480), e = 1 - (1 - u) ** 2; g.globalAlpha = (1 - u) * 0.9; g.strokeStyle = r.color; g.lineWidth = c * 0.09 * (1 - u) + 0.5; g.beginPath(); g.arc(this.X(r.x), this.Y(r.y), c * (0.3 + e * (r.big ? 6 : 1.1)), 0, 7); g.stroke(); }
    g.globalAlpha = 1;
    this.drawHint(now); this.drawPainter(now); this.drawDrops();
  }
  /** The running stroke: cells behind the body are stamped already, the one under it is cut at the body, with a round wet head. */
  private drawStroke(now: number) {
    const mv = this.cur;
    if (!mv || mv.kind !== 'push' || now - mv.t0 >= mv.tm.glide) return;
    const g = this.g, c = this.cell, i = mv.passed + 1, along = glideAt((now - mv.t0) / mv.tm.glide) * mv.cells, path = mv.slide!.path;
    if (i > mv.cells) return;
    const part = Math.max(0, Math.min(1, along - mv.passed + 0.1)), col = mv.slide!.brushes[i];
    this.stamp(g, path[i], col, part, mv.d);
    g.save(); g.beginPath(); g.arc(this.X(this.vis.x) + DXD[mv.d] * c * 0.08, this.Y(this.vis.y) + DYD[mv.d] * c * 0.08, c * 0.5, 0, 7); g.clip();
    this.stamp(g, path[i], col); if (mv.passed + 2 <= mv.cells) this.stamp(g, path[i + 1], mv.slide!.brushes[i + 1] === col ? col : mv.slide!.brushes[i + 1]);
    g.restore();
  }
  /** What is still to do: a faint star on a bare cell; on 은하 boards the sign of the colour the cell wants. */
  private drawSigns(now: number) {
    const g = this.g, c = this.cell, multi = this.look === 'galaxy';
    let left = 0; for (const i of this.m.floor) if (this.shown[i] !== this.m.want[i]) left++;
    const last = left > 0 && left <= 3 && !this.reduced, beat = 0.5 + 0.5 * Math.sin(now / 190);
    for (const i of this.m.floor) {
      const v = this.shown[i], want = 'abc'.indexOf(this.m.want[i]);
      if (v === this.m.want[i]) continue;
      const [x, y] = this.xy(i), px = this.X(x), py = this.Y(y);
      if (last) { g.strokeStyle = rgba(this.colorOf(want), 0.35 + 0.6 * beat); g.lineWidth = 2; rr(g, px - c * 0.4, py - c * 0.4, c * 0.8, c * 0.8, c * 0.18); g.stroke(); }
      if (!multi) { g.globalAlpha = last ? 1 : 0.62; spark(g, px, py, c * (0.1 + (last ? 0.05 * beat : 0)), SPACE.star); g.globalAlpha = 1; continue; }
      if (/[A-C]/.test(this.board.cells[i])) continue;
      if (v !== '.') { g.fillStyle = 'rgba(8,10,34,.86)'; g.beginPath(); g.arc(px, py, c * 0.33, 0, 7); g.fill(); }
      else { g.fillStyle = rgba(this.colorOf(want), 0.13); rr(g, px - c * 0.45, py - c * 0.45, c * 0.9, c * 0.9, c * 0.16); g.fill(); }
      sign(g, want, px, py, c * 0.17, this.colorOf(want), false);
    }
  }
  /** Colour stars: a bright gem with the sign of its colour. */
  private drawStars(now: number) {
    if (this.look !== 'galaxy') return;
    const g = this.g, c = this.cell;
    for (const i of this.m.floor) {
      const k = 'ABC'.indexOf(this.board.cells[i]);
      if (k < 0) continue;
      const [x, y] = this.xy(i), px = this.X(x), py = this.Y(y), t = now - (this.starHit.get(i) ?? -1e9), pop = t < 400 ? 1 + 0.35 * Math.sin(Math.PI * t / 400) : 1, r = c * 0.4 * pop, col = this.colorOf(k);
      g.save(); g.translate(px, py); g.rotate(this.reduced ? 0 : Math.sin(now / 1400 + i) * 0.08);
      g.beginPath(); for (let a = 0; a < 10; a++) { const q = a % 2 ? r * 0.62 : r, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(Math.cos(an) * q, Math.sin(an) * q); } g.closePath();
      g.lineJoin = 'round'; g.lineWidth = c * 0.13; g.strokeStyle = SPACE.ink; g.stroke(); g.lineWidth = c * 0.05; g.strokeStyle = '#fff'; g.fillStyle = col; g.stroke(); g.fill();
      sign(g, k, 0, c * 0.01, c * 0.13, SPACE.ink, true); g.restore();
    }
  }
  private drawGalaxy(now: number, w: number, melt: number) {
    const g = this.g, c = this.cell, { W, H } = this, pad = 1;
    g.save(); g.globalAlpha = melt; rr(g, pad, pad, W - pad * 2, H - pad * 2, c * 0.5); g.clip();
    const turn = this.reduced ? 0 : 0.5 * (1 - ease(w / 1600)) + w / 60000, z = 1.32 - 0.1 * ease(w / 1400);
    g.translate(W / 2, H / 2); g.rotate(turn); g.scale(z, z); g.drawImage(this.pic!.full, -W / 2, -H / 2, W, H); g.restore();
    // the painted shape glows on for a moment, then only the route is left: its stops shine as a constellation
    const veil = 0.5 * melt * (1 - ease((w - 700) / 900));
    if (veil > 0.01) { g.save(); g.globalAlpha = veil; g.globalCompositeOperation = 'lighter'; g.drawImage(this.paint!, 0, 0, W, H); g.restore(); }
    const line = [...this.hist.map((h) => h.state.p), this.state.p], u = Math.max(0, Math.min(1, (w - 560) / 850)) * (line.length - 1), seen = new Set<number>();
    g.save(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath();
    line.forEach((p, i) => { if (!i) return; const k = Math.max(0, Math.min(1, u - (i - 1))); if (!k) return; const [x, y] = this.xy(p), [a, b] = this.xy(line[i - 1]); g.moveTo(this.X(a), this.Y(b)); g.lineTo(this.X(a + (x - a) * k), this.Y(b + (y - b) * k)); });
    g.stroke();
    line.forEach((p, i) => { if (u < i - 0.1 || seen.has(p)) return; seen.add(p); const [x, y] = this.xy(p); spark(g, this.X(x), this.Y(y), c * (0.15 + 0.03 * Math.sin(now / 260 + i * 2)), '#ffffff'); });
    g.restore();
  }
  private drawHint(now: number) {
    const h = this.cb.current.hint;
    if (!h || this.cur || this.won >= 0) return;
    const g = this.g, c = this.cell, off = c * (0.78 + (this.reduced ? 0 : 0.14 * Math.sin(now / 200)));
    g.save(); g.translate(this.X(this.vis.x) + DXD[h.dir] * off, this.Y(this.vis.y) + DYD[h.dir] * off); g.rotate(Math.atan2(DYD[h.dir], DXD[h.dir]));
    g.beginPath(); g.moveTo(c * 0.2, 0); g.lineTo(-c * 0.12, -c * 0.19); g.lineTo(-c * 0.05, 0); g.lineTo(-c * 0.12, c * 0.19); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = SPACE.ink; g.stroke(); g.fillStyle = SPACE.gold; g.fill(); g.restore();
  }
  private drawPainter(now: number) {
    const g = this.g, c = this.cell, mv = this.cur;
    let along = 1, across = 1, lift = 0, spin = 0;
    const horiz = mv ? mv.d % 2 === 1 : true;
    if (mv?.kind === 'push') {
      const t = now - mv.t0;
      if (t < mv.tm.glide) { const sp = speedAt(t / mv.tm.glide); along = 1 + 0.16 * sp; across = 1 - 0.1 * sp; }
      else if (!this.reduced) [along, across] = squashAt(t - mv.tm.glide, powerOf(mv.cells));
    } else if (this.won >= 0 && !this.reduced) { const t = now - this.won; lift = Math.abs(Math.sin(t / 210)) * c * 0.24 * Math.max(0.35, 1 - t / 4000); spin = t < 620 ? ease(t / 620) * Math.PI * 2 : 0; }
    else if (!this.reduced) across = 1 + 0.014 * Math.sin(now / 430);
    const sx = horiz ? along : across, sy = horiz ? across : along, x = this.X(this.vis.x), foot = this.Y(this.vis.y) + c * 0.4;
    g.fillStyle = 'rgba(6,6,28,.42)'; g.beginPath(); g.ellipse(x, foot - c * 0.01, c * 0.32 * sx, c * 0.1, 0, 0, 7); g.fill();
    let eyes = this.won >= 0 ? 'happy' : this.pose.until > now ? this.pose.eyes : this.stuck ? 'worry' : 'open' as Eyes;
    const face = this.stuck && !mv ? 'front' : this.vis.face;
    if (face === 'back') eyes = 'open';
    const sp = this.sprites.get(`${face}:${eyes}`) ?? this.sprites.get('front:open'), w = c * 1.04;
    g.save(); g.translate(x, foot - lift);
    if (spin) { g.translate(0, -w * 0.4); g.rotate(spin); g.translate(0, w * 0.4); }
    g.scale(this.vis.flip ? -sx : sx, sy);
    // the brush tuft on top, bending against the slide and heavy with the paint it carries
    const lean = (this.vis.flip ? -1 : 1) * this.vis.lean, up = mv?.kind === 'push' && mv.d === 2 ? 1.18 : mv?.kind === 'push' && mv.d === 0 ? 0.8 : 1;
    const by = -w * 0.76, tx = lean * c * 0.52, ty = by - c * 0.3 * up * (1 - Math.abs(lean) * 0.35), col = this.colorOf(this.vis.brush), b = c * 0.105;
    g.beginPath(); g.moveTo(-b, by); g.bezierCurveTo(-b * 1.9, by - c * 0.13, tx * 0.45 - b * 0.5, ty + c * 0.1, tx, ty); g.bezierCurveTo(tx * 0.5 + b * 0.8, ty + c * 0.12, b * 1.9, by - c * 0.11, b, by); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = c * 0.07; g.strokeStyle = SPACE.ink; g.stroke(); g.fillStyle = col; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = c * 0.03; g.lineCap = 'round'; g.beginPath(); g.moveTo(-b * 0.3, by - c * 0.03); g.quadraticCurveTo(tx * 0.3 - b * 0.4, by - c * 0.13, tx * 0.72, ty + c * 0.08); g.stroke();
    if (sp) g.drawImage(sp, -w / 2, -w * 0.92, w, w);
    g.restore();
  }
  private drawDrops() {
    const g = this.g, c = this.cell;
    for (const p of this.drops) {
      const u = p.life / p.max, x = this.X(p.x), y = this.Y(p.y); g.globalAlpha = Math.min(1, (1 - u) * 1.7);
      if (p.k === 1) spark(g, x, y, p.size * c * 2 * Math.sin(Math.PI * Math.min(1, u + 0.15)), p.color);
      else { const r = p.size * c * (1 - u * 0.5), v = Math.min(2.2, 1 + Math.hypot(p.vx, p.vy) * 0.25); g.fillStyle = p.color; g.beginPath(); g.ellipse(x, y, r * v, r / Math.sqrt(v), Math.atan2(p.vy, p.vx), 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }
}

const ease = (u: number) => { const t = Math.max(0, Math.min(1, u)); return 1 - (1 - t) ** 3; };
function shade(hex: string, k: number) { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function spark(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  if (r <= 0.3) return;
  g.fillStyle = color; g.beginPath(); g.moveTo(x, y - r * 1.5); g.quadraticCurveTo(x, y, x + r * 1.5, y); g.quadraticCurveTo(x, y, x, y + r * 1.5); g.quadraticCurveTo(x, y, x - r * 1.5, y); g.quadraticCurveTo(x, y, x, y - r * 1.5); g.fill();
}
/** The sign of a colour: a = circle, b = diamond, c = triangle. */
export function sign(g: CanvasRenderingContext2D, k: number, x: number, y: number, r: number, color: string, solid: boolean) {
  g.beginPath();
  if (k === 0) g.arc(x, y, r, 0, 7);
  else if (k === 1) { g.moveTo(x, y - r * 1.3); g.lineTo(x + r * 1.3, y); g.lineTo(x, y + r * 1.3); g.lineTo(x - r * 1.3, y); g.closePath(); }
  else { g.moveTo(x, y - r * 1.2); g.lineTo(x + r * 1.15, y + r * 0.9); g.lineTo(x - r * 1.15, y + r * 0.9); g.closePath(); }
  if (solid) { g.fillStyle = color; g.fill(); return; }
  g.strokeStyle = color; g.lineWidth = Math.max(1.6, r * 0.42); g.lineJoin = 'round'; g.stroke();
}
