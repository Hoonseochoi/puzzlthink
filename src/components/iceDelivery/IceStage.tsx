"use client";

// 산타의 빙판 배달: the board. Owns the canvas, the swipes and keys, and the frame loop; everything that changes many
// times a second lives outside React here (class Stage). The rules run the moment a push comes in; the drawing is a
// queue of moves that catches up (src/lib/ice/motion.ts), so a fast player never loses an input and a waiting push cuts
// the previous bump's settle short.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { allDone, prepare, slide, startState, type Board, type Dir, type Prepared, type Slide, type State } from '@/lib/ice/engine';
import { glideAt, lungeAt, powerOf, reboundAt, shakeAt, speedAt, squashAt, timing, type Timing } from '@/lib/ice/motion';
import { toDataUrl, type Arms, type Eyes, type Face, type RudolphPose } from './art';
import { THEME, type Look } from './theme';
import { buzz, play, wakeIceSound } from './iceSound';

export type Push = { d: Dir; t: number };
export type StageInfo = { pushes: number; delivered: number; houses: number; done: boolean };
export type StageStats = { frames: number; slow: number; worst: number; fps: number; delays: number[]; dpr: number };
export type IceCtl = {
  push: (d: Dir) => void;
  undo: () => void;
  restart: () => void;
  pushes: () => Push[];
  stats: () => StageStats;
  /** Plays a list of pushes (tutorial demos), `each` ms apart. */
  demo: (ds: Dir[], each: number) => Promise<void>;
};

type Props = {
  ref?: Ref<IceCtl>;
  board: Board;
  look: Look;
  live: boolean;
  /** ms on the run's clock (the page's or the server's), stamped on each push */
  clock: () => number;
  onChange?: (i: StageInfo) => void;
  onDone?: (pushes: Push[]) => void;
  /** every push and bump, for the page's little reactions (Rudolph, the counter) */
  onEvent?: (e: 'push' | 'bump' | 'deliver' | 'break' | 'undo' | 'done') => void;
  /** a cell to point at (tutorial) */
  hint?: { cell: number; dir?: Dir } | null;
  label: string;
  keys?: boolean;
  className?: string;
};

export default function IceStage({ ref, board, look, live, clock, onChange, onDone, onEvent, hint, label, keys = true, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onChange, onDone, onEvent, live, keys, clock, hint });
  const eng = useRef<Stage | null>(null);
  useEffect(() => { cb.current = { onChange, onDone, onEvent, live, keys, clock, hint }; });
  useEffect(() => {
    const s = new Stage(box.current!, canvas.current!, board, look, cb);
    eng.current = s;
    // frame and input-delay numbers for local measuring (dev build only)
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __iceStats?: () => StageStats }).__iceStats = () => s.statsNow();
    return () => { s.stop(); eng.current = null; };
  }, [board, look]);
  useImperativeHandle(ref, () => ({
    push: (d) => eng.current?.input(d, performance.now()),
    undo: () => eng.current?.undo(),
    restart: () => eng.current?.restart(),
    pushes: () => eng.current?.pushList() ?? [],
    stats: () => eng.current?.statsNow() ?? { frames: 0, slow: 0, worst: 0, fps: 0, delays: [], dpr: 1 },
    demo: (ds, each) => eng.current?.demo(ds, each) ?? Promise.resolve(),
  }), []);
  return (
    <div ref={box} className={`ice-stage relative w-full touch-none select-none ${className}`} role="application" aria-label={label} data-ice-stage>
      <canvas ref={canvas} className="block w-full" />
    </div>
  );
}

// ───────────────────────────────────────────────────────────────── the engine

type Cb = { current: { onChange?: Props['onChange']; onDone?: Props['onDone']; onEvent?: Props['onEvent']; live: boolean; keys: boolean; clock: () => number; hint?: Props['hint'] } };
type Move = {
  kind: 'push' | 'undo';
  d: Dir;
  from: number; to: number;
  /** cells travelled (0 = a lunge into a house beside him) */
  cells: number;
  slide: Slide | null;
  tm: Timing;
  t0: number;          // when it started on screen (0 = not yet)
  fired: Set<string>;
  /** the push's index in the history (its trail) */
  ix: number;
  /** visual state after the move */
  after: State;
};
type P = { k: number; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; rot: number; vr: number; add: boolean; g: number };
type Trail = { ix: number; x0: number; y0: number; x1: number; y1: number; t0: number; dur: number; done: boolean };
type Ghost = { x: number; y: number; face: Face; flip: boolean; t: number; space: boolean };

/** A star bridge's constellation: x, y and size of each star, in cells. */
const BRIDGE = [[0.18, 0.34, 0.075], [0.38, 0.66, 0.1], [0.53, 0.38, 0.13], [0.7, 0.7, 0.09], [0.84, 0.3, 0.08]] as const;
const KEYS: Record<string, Dir> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const K_P = { snow: 0, chip: 1, spark: 2, smoke: 3, drop: 4, dust: 5, ring: 6, comet: 7, confetti: 8, shard: 9, star: 10 };
const ARMS: Arms[] = ['down', 'out', 'up', 'push'];
const EYES: Eyes[] = ['open', 'closed', 'squeeze', 'happy', 'wide'];
const FACES: Face[] = ['front', 'back', 'side'];
const R_POSES: RudolphPose[] = ['idle', 'blink', 'hop', 'cheer', 'look'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
let uid = 0;

class Stage {
  box: HTMLDivElement; cv: HTMLCanvasElement; g: CanvasRenderingContext2D; cb: Cb;
  board: Board; m: Prepared; look: Look; space: boolean;
  // rules
  state: State; hist: { state: State; slide: Slide; t: number; d: Dir }[] = [];
  // drawing
  queue: Move[] = []; cur: Move | null = null;
  vis = { p: 0, x: 0, y: 0, face: 'front' as Face, flip: false, lastH: 1 as 1 | -1, done: 0, broken: 0 };
  houseLit = new Map<number, number>();     // house cell → time it lit (−time when it went dark again)
  houseBump = new Map<number, [number, number]>(); // cell → [t, power]
  treeBump = new Map<number, [number, number]>();
  crackAt = new Map<number, number>();      // thin cell → when cracks grew (he crossed it)
  brokeAt = new Map<number, number>();
  parts: P[] = []; trails: Trail[] = []; ghosts: Ghost[] = [];
  gifts: { from: [number, number]; to: number; t0: number; n: number }[] = [];
  shake = { t: -1e9, power: 0 };
  pose = { arms: 'down' as Arms, eyes: 'open' as Eyes, until: 0 };
  helper = { pose: 'idle' as RudolphPose, until: 0, hop: -1e9 };
  idleSince = 0; blinkAt = 0; won = -1;
  // layout
  W = 0; H = 0; dpr = 1; cell = 40; ox = 0; oy = 0; top = 0;
  floor: HTMLCanvasElement | null = null;
  sprites = new Map<string, HTMLCanvasElement>(); ready = false; spriteCell = 0;
  raf = 0; alive = true; ro: ResizeObserver; reduced = false;
  // input
  ptr: { id: number; x: number; y: number; t: number; fired: boolean } | null = null;
  pending: number[] = [];   // input times not yet drawn
  stats = { frames: 0, slow: 0, worst: 0, delays: [] as number[], last: 0, start: 0 };
  thinCracks = new Map<number, [number, number, number, number][]>();
  seed = 1;
  onKey: (e: KeyboardEvent) => void;

  constructor(box: HTMLDivElement, cv: HTMLCanvasElement, board: Board, look: Look, cb: Cb) {
    this.box = box; this.cv = cv; this.cb = cb; this.board = board; this.look = look; this.space = look === 'space';
    this.g = cv.getContext('2d', { alpha: true })!;
    this.m = prepare(board);
    this.state = startState(board);
    this.reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.syncVis(this.state);
    const [x, y] = this.xy(board.start); this.vis.x = x; this.vis.y = y;
    for (const t of this.m.thins) this.thinCracks.set(t, this.makeCracks(t));
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(box);
    this.layout();
    box.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move, { passive: true });
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.up);
    this.onKey = (e) => this.key(e);
    window.addEventListener('keydown', this.onKey);
    this.idleSince = performance.now();
    this.stats.start = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.emitChange();
  }
  stop() {
    this.alive = false; cancelAnimationFrame(this.raf); this.ro.disconnect();
    this.box.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.up);
    window.removeEventListener('keydown', this.onKey);
  }

  xy(i: number): [number, number] { return [i % this.board.w, (i / this.board.w) | 0]; }
  syncVis(s: State) { this.vis.p = s.p; this.vis.done = s.done; this.vis.broken = s.broken; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  makeCracks(c: number) {
    this.seed = 1000 + c * 37;
    const out: [number, number, number, number][] = [];
    const cx = 0.5 + (this.rnd() - 0.5) * 0.2, cy = 0.5 + (this.rnd() - 0.5) * 0.2;
    const arms = 5 + Math.floor(this.rnd() * 3);
    for (let a = 0; a < arms; a++) {
      let ang = (a / arms) * Math.PI * 2 + this.rnd() * 0.6, x = cx, y = cy;
      const len = 0.28 + this.rnd() * 0.2;
      for (let s = 0; s < 3; s++) {
        const l = len / 3, nx = x + Math.cos(ang) * l, ny = y + Math.sin(ang) * l;
        out.push([x, y, nx, ny]);
        if (this.rnd() < 0.35) { const b = ang + (this.rnd() - 0.5) * 1.6; out.push([nx, ny, nx + Math.cos(b) * l * 0.7, ny + Math.sin(b) * l * 0.7]); }
        x = nx; y = ny; ang += (this.rnd() - 0.5) * 0.7;
      }
    }
    return out;
  }

  // ── layout and sprites ──
  layout() {
    const w = this.box.clientWidth;
    if (!w) return;
    const { w: bw, h: bh } = this.board;
    const margin = 0.34, head = this.space ? 0.45 : 1.05;   // snow: room on the bank above for Rudolph
    const cell = Math.min(w / (bw + margin * 2), 66);
    const W = w, H = Math.round(cell * (bh + margin * 2 + head));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = W; this.H = H; this.cell = cell;
    this.ox = (W - cell * bw) / 2; this.oy = cell * (margin + head);
    this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr);
    this.cv.style.height = `${H}px`;
    this.floor = this.paintFloor();
    if (Math.abs(this.spriteCell - cell) > 2 || !this.ready) void this.loadSprites(cell);
  }
  async loadSprites(cell: number) {
    const want = cell;
    this.spriteCell = cell;
    const px = (k: number) => Math.max(8, Math.round(cell * k * this.dpr));
    const jobs: [string, string, number, number][] = [];   // key, svg, w, h
    const S = THEME, L = this.look;
    let p = 0; const id = () => `i${uid++}x${p++}`;
    const charK = 1.3;
    for (const f of FACES) for (const a of ARMS) for (const e of EYES) jobs.push([`c:${f}:${a}:${e}`, S.courier(f, a, e, L, id()), px(charK), px(charK)]);
    for (let n = 0; n < 3; n++) {
      jobs.push([`o:${n}`, S.obstacle(L, n, id()), px(1.22), px(1.22)]);
      jobs.push([`h0:${n}`, S.house(L, false, n, id()), px(1.18), px(1.18)]);
      jobs.push([`h1:${n}`, S.house(L, true, n, id()), px(1.18), px(1.18)]);
      jobs.push([`g:${n}`, S.gift(n, id()), px(0.5), px(0.5)]);
    }
    if (this.space) {
      for (const e of ['open', 'squeeze', 'happy'] as Eyes[]) jobs.push([`v:${e}`, S.vehicle(e, id()), px(1.5), px(1.25)]);
      for (let f = 0; f < 2; f++) jobs.push([`r:${f}`, S.puller(f, id()), px(1.05), px(0.875)]);
    } else for (const r of R_POSES) jobs.push([`rh:${r}`, S.helper(r, id()), px(1.05), px(1.05)]);
    const out = new Map<string, HTMLCanvasElement>();
    await Promise.all(jobs.map(async ([k, s, w, h]) => {
      const img = new Image();
      img.src = toDataUrl(s.replace('<svg ', `<svg width="${w}" height="${h}" `));
      try { await img.decode(); } catch { return; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(img, 0, 0, w, h);
      out.set(k, c);
    }));
    if (!this.alive || want !== this.spriteCell) return;
    this.sprites = out; this.ready = true;
  }

  paintFloor(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d')!;
    g.scale(this.dpr, this.dpr);
    const { w: bw, h: bh } = this.board, cell = this.cell, ox = this.ox, oy = this.oy;
    const bwPx = bw * cell, bhPx = bh * cell, r = cell * 0.28;
    this.seed = 77;
    if (!this.space) {
      // the snow bank around the ice
      g.save();
      g.shadowColor = 'rgba(6,18,48,0.45)'; g.shadowBlur = cell * 0.5; g.shadowOffsetY = cell * 0.12;
      rr(g, ox - cell * 0.3, oy - cell * 0.3, bwPx + cell * 0.6, bhPx + cell * 0.6, cell * 0.42);
      g.fillStyle = '#eef6ff'; g.fill();
      g.restore();
      const bank = g.createLinearGradient(0, oy - cell * 0.3, 0, oy + bhPx + cell * 0.3);
      bank.addColorStop(0, '#ffffff'); bank.addColorStop(1, '#d5e6f7');
      g.fillStyle = bank;
      rr(g, ox - cell * 0.3, oy - cell * 0.3, bwPx + cell * 0.6, bhPx + cell * 0.6, cell * 0.42); g.fill();
      // lumps of snow along the bank
      const lumps = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (cell * 0.42)));
        for (let i = 0; i <= n; i++) {
          const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, rad = cell * (0.17 + this.rnd() * 0.08);
          const lg = g.createRadialGradient(x - rad * 0.3, y - rad * 0.4, rad * 0.1, x, y, rad);
          lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, '#dbe9f8');
          g.fillStyle = lg; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
        }
      };
      const e = cell * 0.17;
      lumps(ox - e, oy - e, ox + bwPx + e, oy - e); lumps(ox - e, oy + bhPx + e, ox + bwPx + e, oy + bhPx + e);
      lumps(ox - e, oy - e, ox - e, oy + bhPx + e); lumps(ox + bwPx + e, oy - e, ox + bwPx + e, oy + bhPx + e);
      // the ice
      g.save();
      rr(g, ox, oy, bwPx, bhPx, r); g.clip();
      const ice = g.createLinearGradient(ox, oy, ox + bwPx, oy + bhPx);
      ice.addColorStop(0, '#e4f6ff'); ice.addColorStop(0.5, '#bfe4fa'); ice.addColorStop(1, '#9fd0f0');
      g.fillStyle = ice; g.fillRect(ox, oy, bwPx, bhPx);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const v = this.rnd();
        g.fillStyle = (x + y) % 2 ? `rgba(255,255,255,${0.10 + v * 0.08})` : `rgba(120,180,225,${0.05 + v * 0.06})`;
        g.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      }
      // scratches and frost
      g.lineCap = 'round';
      for (let i = 0; i < bw * bh * 0.9; i++) {
        const x = ox + this.rnd() * bwPx, y = oy + this.rnd() * bhPx, a = this.rnd() * Math.PI, l = cell * (0.2 + this.rnd() * 0.7);
        g.strokeStyle = `rgba(255,255,255,${0.12 + this.rnd() * 0.2})`; g.lineWidth = 0.6 + this.rnd() * 0.6;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      for (let i = 0; i < bw * bh * 6; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + this.rnd() * 0.5})`; g.fillRect(ox + this.rnd() * bwPx, oy + this.rnd() * bhPx, 1, 1); }
      // grid
      g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 1;
      for (let x = 1; x < bw; x++) { g.beginPath(); g.moveTo(ox + x * cell + 0.5, oy); g.lineTo(ox + x * cell + 0.5, oy + bhPx); g.stroke(); }
      for (let y = 1; y < bh; y++) { g.beginPath(); g.moveTo(ox, oy + y * cell + 0.5); g.lineTo(ox + bwPx, oy + y * cell + 0.5); g.stroke(); }
      g.strokeStyle = 'rgba(70,130,190,0.10)';
      for (let x = 1; x < bw; x++) { g.beginPath(); g.moveTo(ox + x * cell - 0.5, oy); g.lineTo(ox + x * cell - 0.5, oy + bhPx); g.stroke(); }
      for (let y = 1; y < bh; y++) { g.beginPath(); g.moveTo(ox, oy + y * cell - 0.5); g.lineTo(ox + bwPx, oy + y * cell - 0.5); g.stroke(); }
      // the sheen
      const sh = g.createLinearGradient(ox, oy, ox + bwPx * 0.8, oy + bhPx * 0.8);
      sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.42, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      sh.addColorStop(0.58, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.fillRect(ox, oy, bwPx, bhPx);
      // inner shade under the bank
      g.strokeStyle = 'rgba(40,90,150,0.18)'; g.lineWidth = cell * 0.14; rr(g, ox, oy, bwPx, bhPx, r); g.stroke();
      g.restore();
    } else {
      // 우주산타: a pane of dark glass with a glowing rim, stars showing through
      g.save();
      g.shadowColor = 'rgba(120,160,255,0.55)'; g.shadowBlur = cell * 0.6;
      rr(g, ox - cell * 0.12, oy - cell * 0.12, bwPx + cell * 0.24, bhPx + cell * 0.24, cell * 0.34);
      g.fillStyle = 'rgba(10,14,40,0.82)'; g.fill();
      g.restore();
      g.save();
      rr(g, ox, oy, bwPx, bhPx, r); g.clip();
      const neb = g.createRadialGradient(ox + bwPx * 0.3, oy + bhPx * 0.25, 0, ox + bwPx * 0.5, oy + bhPx * 0.5, bwPx);
      neb.addColorStop(0, 'rgba(110,70,200,0.30)'); neb.addColorStop(0.5, 'rgba(30,60,150,0.22)'); neb.addColorStop(1, 'rgba(5,8,30,0.10)');
      g.fillStyle = neb; g.fillRect(ox, oy, bwPx, bhPx);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        g.fillStyle = `rgba(120,170,255,${0.03 + this.rnd() * 0.05})`;
        rr(g, ox + x * cell + 1.5, oy + y * cell + 1.5, cell - 3, cell - 3, cell * 0.14); g.fill();
      }
      for (let i = 0; i < bw * bh * 3; i++) {
        const a = 0.3 + this.rnd() * 0.6;
        g.fillStyle = `rgba(230,240,255,${a})`;
        g.beginPath(); g.arc(ox + this.rnd() * bwPx, oy + this.rnd() * bhPx, this.rnd() < 0.08 ? 1.3 : 0.6, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(140,200,255,0.13)'; g.lineWidth = 1;
      for (let x = 1; x < bw; x++) { g.beginPath(); g.moveTo(ox + x * cell, oy); g.lineTo(ox + x * cell, oy + bhPx); g.stroke(); }
      for (let y = 1; y < bh; y++) { g.beginPath(); g.moveTo(ox, oy + y * cell); g.lineTo(ox + bwPx, oy + y * cell); g.stroke(); }
      g.fillStyle = 'rgba(170,220,255,0.35)';
      for (let y = 1; y < bh; y++) for (let x = 1; x < bw; x++) { g.beginPath(); g.arc(ox + x * cell, oy + y * cell, 1.2, 0, Math.PI * 2); g.fill(); }
      g.restore();
      const rim = g.createLinearGradient(ox, oy, ox + bwPx, oy + bhPx);
      rim.addColorStop(0, '#7fe3ff'); rim.addColorStop(0.5, '#a58bff'); rim.addColorStop(1, '#ff8fd0');
      g.strokeStyle = rim; g.lineWidth = 2;
      rr(g, ox - 1, oy - 1, bwPx + 2, bhPx + 2, r + 1); g.stroke();
    }
    return c;
  }

  // ── input ──
  down = (e: PointerEvent) => {
    wakeIceSound();
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, fired: false };
  };
  move = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId || p.fired) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y, d = Math.hypot(dx, dy);
    const need = e.pointerType === 'mouse' ? 18 : 14;
    if (d >= need) {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < Math.min(ax, ay) * 1.15 && d < need * 1.8) return; // too diagonal yet
      p.fired = true;
      this.input(ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), e.timeStamp);
    }
  };
  up = (e: PointerEvent) => {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId) return;
    this.ptr = null;
    if (p.fired) return;
    // a quick short flick still counts
    const dx = e.clientX - p.x, dy = e.clientY - p.y, d = Math.hypot(dx, dy), dt = e.timeStamp - p.t;
    if (d >= 8 && dt < 260 && d / Math.max(1, dt) > 0.12) {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      this.input(ax > ay ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), e.timeStamp);
    }
  };
  key(e: KeyboardEvent) {
    if (!this.cb.current.keys) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    if (e.metaKey || e.altKey) return;
    if ((e.code === 'KeyZ' && (e.ctrlKey || !e.shiftKey)) || e.code === 'Backspace') {
      if (!this.cb.current.live) return;
      e.preventDefault(); wakeIceSound(); this.undo(); return;
    }
    if (e.ctrlKey) return;
    const d = KEYS[e.code];
    if (d === undefined) return;
    e.preventDefault();
    if (e.repeat) return;
    wakeIceSound();
    this.input(d, e.timeStamp);
  }

  /** A push: the rules at once, the drawing queued. */
  input(d: Dir, at: number) {
    if (!this.cb.current.live || allDone(this.m, this.state)) return;
    const r = slide(this.m, this.state, d);
    this.pending.push(at);
    if (!r.ok) { this.queueNudge(d); return; }
    const t = Math.max(0, Math.round(this.cb.current.clock()));
    this.hist.push({ state: this.state, slide: r, t, d });
    this.state = r.state;
    const from = r.path[0], to = r.path[r.path.length - 1];
    this.queue.push({ kind: 'push', d, from, to, cells: r.path.length - 1, slide: r, tm: { charge: 0, glide: 0, impact: 0 }, t0: 0, fired: new Set(), ix: this.hist.length - 1, after: r.state });
    this.cb.current.onEvent?.('push');
    this.emitChange();
    if (allDone(this.m, this.state)) {
      const list = this.pushList();
      // tell the page once the last move has played on screen (see frame), but freeze input now
      this.finishList = list;
    }
  }
  finishList: Push[] | null = null;
  queueNudge(d: Dir) {
    // nothing to do that way: a little lean into the wall, no push counted
    if (this.queue.length > 2) return;
    this.queue.push({ kind: 'push', d, from: this.state.p, to: this.state.p, cells: -1, slide: null, tm: { charge: 0, glide: 140, impact: 0 }, t0: 0, fired: new Set(), ix: -1, after: this.state });
  }
  undo() {
    if (!this.hist.length || allDone(this.m, this.state)) return;
    const h = this.hist.pop()!;
    this.state = h.state;
    // drop what has not been drawn; glide back from wherever he is drawn now
    this.queue = []; this.cur = null;
    const fromX = this.vis.x, fromY = this.vis.y;
    this.trails = this.trails.filter((t) => t.ix < this.hist.length);
    // houses and ice go back to the state before the push (a house dims, water freezes back)
    for (const hc of this.m.houses) {
      const k = this.m.houseIx[hc], was = (this.vis.done >> k & 1) === 1, now = (this.state.done >> k & 1) === 1;
      if (was && !now) this.houseLit.set(hc, -performance.now());
    }
    for (const tc of this.m.thins) {
      const k = this.m.thinIx[tc];
      if ((this.state.broken >> k & 1) === 0) { this.brokeAt.delete(tc); if (!(this.hist.some((x) => x.slide.path.includes(tc)))) this.crackAt.delete(tc); }
    }
    this.syncVis(this.state);
    const [tx, ty] = this.xy(this.state.p);
    const dist = Math.hypot(tx - fromX, ty - fromY);
    this.queue.push({ kind: 'undo', d: h.d, from: -1, to: this.state.p, cells: dist, slide: null, tm: { charge: 0, glide: 90 + 60 * Math.sqrt(dist), impact: 0 }, t0: 0, fired: new Set(), ix: -1, after: this.state });
    (this.queue[0] as Move & { fx?: number; fy?: number }).fx = fromX;
    (this.queue[0] as Move & { fy?: number }).fy = fromY;
    play('undo', { gain: 0.7 });
    this.cb.current.onEvent?.('undo');
    this.emitChange();
  }
  restart() {
    this.hist = []; this.state = startState(this.board); this.queue = []; this.cur = null; this.finishList = null; this.won = -1;
    this.trails = []; this.ghosts = []; this.gifts = [];
    this.houseLit.clear(); this.brokeAt.clear(); this.crackAt.clear();
    this.syncVis(this.state);
    const [x, y] = this.xy(this.board.start);
    this.puff(this.vis.x, this.vis.y, 10);
    this.vis.x = x; this.vis.y = y; this.vis.face = 'front';
    this.puff(x, y, 14);
    play('undo', { gain: 0.6, rate: 0.8 });
    this.emitChange();
  }
  pushList(): Push[] { return this.hist.map((h) => ({ d: h.d, t: h.t })); }
  emitChange() {
    const done = allDone(this.m, this.state);
    let n = 0; for (let k = 0; k < this.m.houses.length; k++) if (this.state.done >> k & 1) n++;
    this.cb.current.onChange?.({ pushes: this.hist.length, delivered: n, houses: this.m.houses.length, done });
  }
  async demo(ds: Dir[], each: number) {
    for (const d of ds) { this.input(d, performance.now()); await new Promise((r) => setTimeout(r, each)); }
  }
  statsNow(): StageStats {
    const s = this.stats, secs = (performance.now() - s.start) / 1000;
    return { frames: s.frames, slow: s.slow, worst: Math.round(s.worst), fps: Math.round(s.frames / Math.max(0.001, secs)), delays: s.delays.slice(-60), dpr: this.dpr };
  }

  // ── the frame ──
  frame = (now: number) => {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.frame);
    const s = this.stats;
    if (s.last) { const dt = now - s.last; s.frames++; if (dt > 20) s.slow++; if (s.frames > 5) s.worst = Math.max(s.worst, dt); }
    s.last = now;
    this.step(now);
    this.draw(now);
    if (this.pending.length) {
      // input delay: from the event to the frame that drew it
      for (const at of this.pending) s.delays.push(Math.max(0, now - at));
      if (s.delays.length > 200) s.delays.splice(0, s.delays.length - 200);
      this.pending = [];
    }
  };

  /** Advances the move queue and fires each move's moments (sound, particles, bumps). */
  step(now: number) {
    let guard = 0;
    while (guard++ < 8) {
      if (!this.cur) {
        const next = this.queue.shift();
        if (!next) break;
        next.tm = next.kind === 'undo' ? next.tm : next.cells < 0 ? next.tm : timing(next.cells, this.space, this.queue.length, this.reduced);
        next.t0 = now;
        this.cur = next;
        this.startMove(next, now);
      }
      const mv = this.cur;
      // a waiting push cuts the settle short
      if (this.queue.length && mv.kind === 'push') mv.tm.impact = Math.min(mv.tm.impact, 55);
      const t = now - mv.t0, end = mv.tm.charge + mv.tm.glide + mv.tm.impact;
      this.runMove(mv, t, now);
      if (t >= end) { this.endMove(mv, now); this.cur = null; continue; }
      break;
    }
    if (!this.cur && !this.queue.length) {
      // at rest: face the viewer after a while, blink now and then
      if (now - this.idleSince > 900 && this.won < 0) { this.vis.face = 'front'; this.vis.flip = false; }
      if (now > this.blinkAt) { this.blinkAt = now + rand(2200, 4200); if (this.pose.until < now) this.pose = { arms: 'down', eyes: 'closed', until: now + 130 }; }
      if (this.finishList && this.won < 0) this.win(now);
    }
    if (this.pose.until < now && this.won < 0) this.pose = { arms: this.cur ? 'out' : 'down', eyes: 'open', until: 0 };
    // particles
    const dt = 1 / 60;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life += dt * 1000;
      if (p.life >= p.max) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.ghosts = this.ghosts.filter((gh) => now - gh.t < 260);
    // lit houses smoke gently
    if (!this.reduced && Math.random() < 0.06) {
      for (const hc of this.m.houses) {
        const k = this.m.houseIx[hc];
        if ((this.vis.done >> k & 1) && Math.random() < 0.3) {
          const [x, y] = this.xy(hc);
          if (this.space) this.add(K_P.spark, x + rand(-0.4, 0.4), y + rand(-0.4, 0.3), rand(-0.05, 0.05), rand(-0.1, 0), 900, rand(0.03, 0.06), '#fff3c4', true, 0);
          else this.add(K_P.smoke, x + 0.17, y - 0.42, rand(-0.05, 0.05), -0.32, 1800, rand(0.07, 0.1), 'rgba(235,240,250,', false, 0);
        }
      }
    }
  }

  startMove(mv: Move, now: number) {
    this.idleSince = now;
    if (mv.kind === 'undo') { this.pose = { arms: 'out', eyes: 'closed', until: now + mv.tm.glide }; return; }
    const d = mv.d;
    if (d === 1 || d === 3) { this.vis.lastH = d === 1 ? 1 : -1; }
    this.vis.face = d === 0 ? 'back' : d === 2 ? 'front' : 'side';
    this.vis.flip = d === 3 || (this.space && (d === 0 || d === 2) && this.vis.lastH < 0);
    if (mv.cells < 0) { play('nudge', { gain: 0.5 }); return; }
    if (mv.tm.charge) play('charge', { gain: 0.55 });
    else this.launch(mv);
  }
  launch(mv: Move) {
    if (mv.cells > 0) {
      play('glide', { dur: mv.tm.glide / 1000, gain: 0.45 + Math.min(0.4, mv.cells * 0.05), rate: this.space ? 0.7 : 1 });
      const [x0, y0] = this.xy(mv.from), [x1, y1] = this.xy(mv.to);
      this.trails.push({ ix: mv.ix, x0, y0, x1, y1, t0: mv.t0 + mv.tm.charge, dur: mv.tm.glide, done: false });
      // a kick of snow at the start
      if (!this.reduced) for (let i = 0; i < (this.space ? 10 : 7); i++) {
        const dx = -DXD[mv.d], dy = -DYD[mv.d];
        if (this.space) this.add(K_P.spark, x0 + dx * 0.2, y0 + dy * 0.2 + 0.25, dx * rand(0.5, 1.6) + rand(-0.4, 0.4), dy * rand(0.5, 1.6) + rand(-0.4, 0.4), 450, rand(0.03, 0.06), Math.random() < 0.5 ? '#ffe7a0' : '#9fd8ff', true, 0);
        else this.add(K_P.snow, x0 + dx * 0.2, y0 + dy * 0.2 + 0.3, dx * rand(0.6, 1.8) + rand(-0.5, 0.5), dy * rand(0.6, 1.8) - rand(0.2, 0.8), 500, rand(0.03, 0.06), '#ffffff', false, 2.4);
      }
    }
    this.pose = { arms: this.space ? 'push' : 'out', eyes: 'open', until: performance.now() + mv.tm.glide };
  }

  runMove(mv: Move, t: number, now: number) {
    const { charge, glide } = mv.tm;
    if (mv.kind === 'undo') {
      const u = Math.min(1, t / Math.max(1, glide));
      const e = 1 - (1 - u) ** 3;
      const mm = mv as Move & { fx: number; fy: number };
      const [tx, ty] = this.xy(mv.to);
      this.vis.x = mm.fx + (tx - mm.fx) * e; this.vis.y = mm.fy + (ty - mm.fy) * e;
      return;
    }
    const [x0, y0] = this.xy(mv.from), [x1, y1] = this.xy(mv.to);
    if (mv.cells < 0) {   // a nudge
      const l = lungeAt(t / glide, 0.12);
      this.vis.x = x0 + DXD[mv.d] * l; this.vis.y = y0 + DYD[mv.d] * l;
      return;
    }
    if (t < charge) {
      // 우주산타 wind-up: draw back a touch, sparks gather
      const u = t / charge;
      this.vis.x = x0 - DXD[mv.d] * 0.09 * Math.sin(u * Math.PI / 2);
      this.vis.y = y0 - DYD[mv.d] * 0.09 * Math.sin(u * Math.PI / 2);
      if (!this.reduced && Math.random() < 0.6) {
        const a = rand(0, Math.PI * 2), r = rand(0.5, 0.8);
        this.add(K_P.spark, x0 + Math.cos(a) * r, y0 + Math.sin(a) * r, -Math.cos(a) * 3, -Math.sin(a) * 3, 180, rand(0.03, 0.05), '#ffe7a0', true, 0);
      }
      return;
    }
    if (!mv.fired.has('go')) { mv.fired.add('go'); if (charge) this.launch(mv); }
    const tg = t - charge;
    if (tg < glide) {
      const u = tg / glide;
      if (mv.cells === 0) {   // a lunge into the house beside him
        const l = lungeAt(u, 0.3);
        this.vis.x = x0 + DXD[mv.d] * l; this.vis.y = y0 + DYD[mv.d] * l;
        if (u >= 0.5 && !mv.fired.has('hit')) { mv.fired.add('hit'); this.bump(mv, now); }
        return;
      }
      const f = glideAt(u);
      this.vis.x = x0 + (x1 - x0) * f; this.vis.y = y0 + (y1 - y0) * f;
      // thin ice he is crossing cracks; ice he has left breaks
      const along = f * mv.cells;
      const path = mv.slide!.path;
      for (let i = 0; i < path.length; i++) {
        const c = path[i];
        if (this.board.cells[c] !== 'X') continue;
        if (i <= along + 0.45 && !mv.fired.has(`c${c}`)) { mv.fired.add(`c${c}`); this.crack(c, now); }
        if (i < path.length - 1 && along >= i + 0.62 && !mv.fired.has(`b${c}`)) { mv.fired.add(`b${c}`); this.shatter(c, now, mv.d); }
      }
      // spray and afterimages
      if (!this.reduced) {
        const sp = speedAt(u);
        if (Math.random() < 0.85 * sp) {
          const dx = -DXD[mv.d], dy = -DYD[mv.d];
          if (this.space) {
            this.add(K_P.comet, this.vis.x + dx * 0.3 + rand(-0.08, 0.08), this.vis.y + dy * 0.3 + rand(-0.08, 0.08) + 0.08, dx * rand(0.2, 0.6), dy * rand(0.2, 0.6), 520, rand(0.06, 0.12), Math.random() < 0.6 ? '#ffd27a' : '#ff8fd0', true, 0);
            if (Math.random() < 0.4) this.add(K_P.star, this.vis.x + rand(-0.3, 0.3), this.vis.y + rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3), 700, rand(0.04, 0.07), '#ffffff', true, 0);
          } else {
            this.add(K_P.snow, this.vis.x + dx * 0.15 + rand(-0.2, 0.2), this.vis.y + 0.32 + rand(-0.06, 0.06), dx * rand(0.5, 1.6) + rand(-0.6, 0.6), dy * rand(0.5, 1.5) - rand(0.3, 1.1), 420, rand(0.025, 0.05), '#ffffff', false, 3);
            if (Math.random() < 0.25) this.add(K_P.spark, this.vis.x + rand(-0.3, 0.3), this.vis.y + rand(-0.1, 0.35), 0, -0.2, 380, rand(0.03, 0.05), '#ffffff', true, 0);
          }
        }
        const lastG = this.ghosts[this.ghosts.length - 1];
        if (sp > 0.6 && (!lastG || now - lastG.t > 38)) this.ghosts.push({ x: this.vis.x, y: this.vis.y, face: this.vis.face, flip: this.vis.flip, t: now, space: this.space });
      }
      return;
    }
    // the stop
    if (!mv.fired.has('hit')) { mv.fired.add('hit'); this.bump(mv, now); }
    const ti = tg - glide, pw = powerOf(mv.cells);
    const rb = mv.cells > 0 ? reboundAt(ti, pw) : 0;
    this.vis.x = x1 + DXD[mv.d] * rb; this.vis.y = y1 + DYD[mv.d] * rb;
    if (mv.cells === 0) { this.vis.x = x1; this.vis.y = y1; }
  }

  endMove(mv: Move, now: number) {
    if (mv.kind === 'push' && mv.cells >= 0) { this.syncVis(mv.after); }
    const [x, y] = this.xy(mv.kind === 'undo' ? mv.to : mv.to);
    this.vis.x = x; this.vis.y = y;
    this.idleSince = now;
    const t = this.trails.find((tr) => tr.ix === mv.ix); if (t) t.done = true;
  }

  /** What happens when he stops: a different answer for each thing. */
  bump(mv: Move, now: number) {
    const s = mv.slide!;
    const pw = powerOf(Math.max(0, mv.cells));
    const [x, y] = this.xy(mv.to);
    const dx = DXD[mv.d], dy = DYD[mv.d];
    this.shake = { t: now, power: this.reduced ? 0 : pw * (this.space ? 1.3 : 1) };
    this.cb.current.onEvent?.('bump');
    const hx = x + dx * 0.5, hy = y + dy * 0.5;   // the point of contact
    const pan = (x / Math.max(1, this.board.w - 1)) * 1.2 - 0.6;
    if (this.space && mv.cells > 0) {
      play('boom', { gain: 0.35 + pw * 0.45, pan });
      this.add(K_P.ring, hx, hy, 0, 0, 520, 0.1, '#bfe6ff', true, 0);
      if (mv.cells >= 3) this.add(K_P.ring, hx, hy, 0, 0, 700, 0.05, '#ff8fd0', true, 0);
    }
    if (s.stop === 'house' && s.delivered >= 0) {
      this.houseBump.set(s.at, [now, pw]);
      this.houseLit.set(s.at, now + 360);
      this.gifts.push({ from: [x, y], to: s.at, t0: now, n: this.m.houseIx[s.at] % 3 });
      play(this.space ? 'cosmic' : 'house', { gain: 0.85, pan });
      buzz([12, 40, 18]);
      this.pose = { arms: 'up', eyes: 'happy', until: now + 620 };
      this.helper = { pose: 'hop', until: now + 520, hop: now };
      this.cb.current.onEvent?.('deliver');
      return;
    }
    this.pose = { arms: 'out', eyes: mv.cells >= 2 ? 'squeeze' : 'open', until: now + 220 };
    if (s.stop === 'house') {   // a house already done: a soft bump
      this.houseBump.set(s.at, [now, pw * 0.5]);
      play('wall', { gain: 0.35 + pw * 0.3, rate: 1.15, pan }); buzz(10);
      return;
    }
    if (s.stop === 'tree') {
      this.treeBump.set(s.at, [now, pw]);
      if (this.space) {
        play('wall', { gain: 0.4 + pw * 0.4, rate: 0.7, pan });
        if (!this.reduced) for (let i = 0; i < 10; i++) this.add(K_P.dust, hx, hy, -dx * rand(0.4, 1.6) + rand(-1, 1), -dy * rand(0.4, 1.6) + rand(-1, 1), 700, rand(0.03, 0.07), Math.random() < 0.5 ? '#b9a7a0' : '#ffb27a', false, 0);
      } else {
        play('tree', { gain: 0.5 + pw * 0.5, pan });
        const [tx, ty] = this.xy(s.at);
        if (!this.reduced) for (let i = 0; i < 9 + pw * 8; i++) this.add(K_P.snow, tx + rand(-0.35, 0.35), ty - rand(0.1, 0.5), rand(-0.5, 0.5) - dx * 0.3, rand(-0.4, 0.2), 900, rand(0.035, 0.075), '#ffffff', false, 4.2);
      }
      buzz(14);
      return;
    }
    if (s.stop === 'water') {
      play(this.space ? 'wall' : 'water', { gain: 0.6, rate: this.space ? 1.4 : 1, pan });
      if (!this.reduced) {
        this.add(K_P.ring, hx + dx * 0.25, hy + dy * 0.25, 0, 0, 600, 0.06, this.space ? '#a58bff' : '#bfe6ff', !this.space, 0);
        for (let i = 0; i < 6; i++) this.add(this.space ? K_P.spark : K_P.drop, hx + dx * 0.2, hy + dy * 0.2, rand(-0.8, 0.8), rand(-1.4, -0.4), 520, rand(0.025, 0.045), this.space ? '#c9b8ff' : '#7fc6ff', false, this.space ? 0 : 4);
      }
      buzz(8);
      return;
    }
    // the edge: a thud into the snow bank, ice chips fly
    play(this.space ? 'boom' : 'wall', { gain: (this.space ? 0.25 : 0.45) + pw * 0.4, pan });
    if (!this.reduced) {
      for (let i = 0; i < 6 + pw * 8; i++) {
        if (this.space) this.add(K_P.spark, hx, hy, -dx * rand(0.5, 2) + rand(-1, 1) * (dy ? 1.4 : 0.6), -dy * rand(0.5, 2) + rand(-1, 1) * (dx ? 1.4 : 0.6), 420, rand(0.025, 0.05), '#9fe3ff', true, 0);
        else this.add(K_P.chip, hx, hy + 0.2, -dx * rand(0.6, 2.2) + rand(-1, 1) * (dy ? 1.6 : 0.7), -dy * rand(0.6, 2.2) - rand(0.4, 1.8), 560, rand(0.03, 0.06), Math.random() < 0.5 ? '#e8f7ff' : '#a8dcff', false, 5.5);
      }
      if (!this.space) for (let i = 0; i < 5; i++) this.add(K_P.snow, hx + rand(-0.2, 0.2) * (dy ? 1 : 0.2), hy + rand(-0.2, 0.2) * (dx ? 1 : 0.2), -dx * rand(0.2, 0.8), -dy * rand(0.2, 0.8) - 0.4, 700, rand(0.05, 0.09), '#ffffff', false, 1.5);
    }
    buzz(mv.cells >= 3 ? 22 : 12);
  }

  crack(c: number, now: number) {
    if (this.crackAt.has(c)) return;
    this.crackAt.set(c, now);
    play(this.space ? 'cosmic' : 'crack', { gain: this.space ? 0.18 : 0.5, rate: this.space ? 1.6 : 1 });
  }
  shatter(c: number, now: number, d: Dir) {
    this.brokeAt.set(c, now);
    const k = this.m.thinIx[c]; this.vis.broken |= 1 << k;
    play(this.space ? 'crack' : 'splash', { gain: this.space ? 0.4 : 0.55, rate: this.space ? 0.7 : 1 });
    this.cb.current.onEvent?.('break');
    if (this.reduced) return;
    const [x, y] = this.xy(c);
    for (let i = 0; i < 12; i++) {
      if (this.space) this.add(K_P.star, x + rand(-0.4, 0.4), y + rand(-0.4, 0.4), rand(-1, 1) - DXD[d] * 0.4, rand(-1, 1) - DYD[d] * 0.4, 900, rand(0.035, 0.07), Math.random() < 0.6 ? '#ffe7a0' : '#ffffff', true, 0);
      else this.add(K_P.shard, x + rand(-0.35, 0.35), y + rand(-0.35, 0.35), rand(-1.2, 1.2), rand(-1.8, -0.4), 650, rand(0.04, 0.08), Math.random() < 0.5 ? '#eaf8ff' : '#bfe6ff', false, 5);
    }
    if (!this.space) for (let i = 0; i < 5; i++) this.add(K_P.drop, x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), rand(-0.7, 0.7), rand(-1.6, -0.6), 600, rand(0.02, 0.04), '#6fb8f0', false, 5);
  }
  puff(x: number, y: number, n: number) {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(0.3, 1.1);
      this.add(this.space ? K_P.spark : K_P.snow, x, y + 0.2, Math.cos(a) * v, Math.sin(a) * v - 0.3, 600, rand(0.04, 0.08), '#ffffff', this.space, this.space ? 0 : 1);
    }
  }
  win(now: number) {
    this.won = now;
    const list = this.finishList!;
    play('win', { gain: 0.7 });
    buzz([20, 60, 20, 60, 40]);
    this.helper = { pose: 'cheer', until: now + 1e9, hop: now };
    this.pose = { arms: 'up', eyes: 'happy', until: now + 1e9 };
    this.vis.face = 'front'; this.vis.flip = false;
    if (!this.reduced) {
      const cols = this.space ? ['#ffe7a0', '#ff8fd0', '#9fe3ff', '#ffffff'] : ['#ff5a5f', '#ffd34d', '#4fc3f7', '#66d19e', '#ffffff'];
      for (let i = 0; i < 70; i++) {
        const a = rand(-Math.PI, 0), v = rand(1.5, 4.2);
        this.add(this.space ? K_P.star : K_P.confetti, this.vis.x, this.vis.y - 0.2, Math.cos(a) * v, Math.sin(a) * v, rand(1100, 1800), rand(0.04, 0.08), cols[i % cols.length], this.space, this.space ? 0.6 : 3.2);
      }
      for (const hc of this.m.houses) { const [hx, hy] = this.xy(hc); this.add(K_P.ring, hx, hy, 0, 0, 800, 0.08, this.space ? '#ffe7a0' : '#fff3b0', true, 0); }
    }
    this.cb.current.onEvent?.('done');
    this.cb.current.onDone?.(list);
  }

  add(k: number, x: number, y: number, vx: number, vy: number, max: number, size: number, color: string, addv: boolean, g: number) {
    if (this.parts.length > 420) this.parts.shift();
    this.parts.push({ k, x, y, vx, vy, life: 0, max, size, color, rot: rand(0, 6.28), vr: rand(-8, 8), add: addv, g });
  }

  // ── drawing ──
  X(cx: number) { return this.ox + (cx + 0.5) * this.cell; }
  Y(cy: number) { return this.oy + (cy + 0.5) * this.cell; }

  draw(now: number) {
    const g = this.g, c = this.cell;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    const sk = shakeAt(now - this.shake.t, this.shake.power, this.space);
    const sdir = this.cur ? this.cur.d : 1;
    g.setTransform(this.dpr, 0, 0, this.dpr, (DXD[sdir] * sk) * this.dpr, (DYD[sdir] * sk) * this.dpr);
    if (this.floor) { g.save(); g.setTransform(1, 0, 0, 1, DXD[sdir] * sk * this.dpr, DYD[sdir] * sk * this.dpr); g.drawImage(this.floor, 0, 0); g.restore(); }
    this.drawThin(now);
    this.drawTrails(now);
    this.drawHint(now);
    if (!this.ready) return;
    // things, back to front by row
    type D = { y: number; f: () => void };
    const list: D[] = [];
    for (let i = 0; i < this.board.cells.length; i++) {
      const ch = this.board.cells[i];
      if (ch === 'T') list.push({ y: (i / this.board.w) | 0, f: () => this.drawObstacle(i, now) });
      else if (ch === 'H') list.push({ y: (i / this.board.w) | 0, f: () => this.drawHouse(i, now) });
    }
    list.push({ y: this.vis.y + 0.01, f: () => this.drawCourier(now) });
    list.sort((a, b) => a.y - b.y);
    // shadows first
    for (const gh of this.ghosts) this.drawGhost(gh, now);
    for (const d of list) d.f();
    this.drawGifts(now);
    if (!this.space) this.drawHelper(now);
    this.drawParts();
    void c;
  }

  drawThin(now: number) {
    const g = this.g, c = this.cell;
    for (const tc of this.m.thins) {
      const [x, y] = this.xy(tc), px = this.ox + x * c, py = this.oy + y * c;
      const broke = this.brokeAt.get(tc), cracked = this.crackAt.get(tc);
      const isBroken = broke !== undefined;
      if (this.space) {
        if (isBroken) {
          const u = Math.min(1, (now - broke!) / 300);
          g.save();
          const v = g.createRadialGradient(px + c / 2, py + c / 2, 0, px + c / 2, py + c / 2, c * 0.6);
          v.addColorStop(0, `rgba(0,0,0,${0.95 * u})`); v.addColorStop(0.6, `rgba(20,6,40,${0.9 * u})`); v.addColorStop(1, `rgba(90,50,180,${0.25 * u})`);
          g.fillStyle = v; rr(g, px + 1, py + 1, c - 2, c - 2, c * 0.16); g.fill();
          g.strokeStyle = `rgba(165,139,255,${0.5 * u})`; g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(px + c / 2, py + c / 2, c * 0.3, c * 0.12, now / 900, 0, Math.PI * 2); g.stroke();
          g.restore();
          continue;
        }
        // a bridge of stars: a pane of golden light with a small constellation across it (turned per cell)
        const flick = cracked !== undefined ? 0.6 + 0.4 * Math.sin(now / 40 + tc) : 1, turn = tc % 4;
        const pts = BRIDGE.map(([a, b, r]) => {
          const u = turn & 1 ? 1 - a : a, v = turn & 2 ? 1 - b : b;
          return [px + u * c, py + v * c, r * (0.9 + 0.1 * Math.sin(now / 420 + a * 9 + tc))] as const;
        });
        g.save();
        const pane = g.createLinearGradient(px, py, px + c, py + c);
        pane.addColorStop(0, `rgba(255,226,150,${0.34 * flick})`); pane.addColorStop(0.5, `rgba(255,196,96,${0.14 * flick})`); pane.addColorStop(1, `rgba(255,170,90,${0.28 * flick})`);
        g.fillStyle = pane; rr(g, px + 2.5, py + 2.5, c - 5, c - 5, c * 0.18); g.fill();
        g.strokeStyle = `rgba(255,224,140,${0.85 * flick})`; g.lineWidth = 1.5; g.setLineDash([c * 0.12, c * 0.07]); g.stroke(); g.setLineDash([]);
        g.strokeStyle = `rgba(255,240,200,${0.8 * flick})`; g.lineWidth = 1.3; g.lineJoin = 'round';
        g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
        for (const [a, b, r] of pts) {
          const halo = g.createRadialGradient(a, b, 0, a, b, c * r * 2.1);
          halo.addColorStop(0, `rgba(255,220,130,${0.6 * flick})`); halo.addColorStop(1, 'rgba(255,200,90,0)');
          g.fillStyle = halo; g.beginPath(); g.arc(a, b, c * r * 2.1, 0, Math.PI * 2); g.fill();
          star(g, a, b, c * r * 1.35, '#fff6d0');
        }
        g.restore();
        continue;
      }
      if (isBroken) {
        const u = Math.min(1, (now - broke!) / 260);
        g.save();
        rr(g, px + 1, py + 1, c - 2, c - 2, c * 0.18); g.clip();
        const w = g.createRadialGradient(px + c * 0.45, py + c * 0.4, c * 0.05, px + c / 2, py + c / 2, c * 0.75);
        w.addColorStop(0, '#1d4a78'); w.addColorStop(0.6, '#0c2a4c'); w.addColorStop(1, '#061a32');
        g.globalAlpha = u; g.fillStyle = w; g.fillRect(px, py, c, c);
        g.strokeStyle = 'rgba(160,210,255,0.35)'; g.lineWidth = 1.2;
        for (let k = 0; k < 2; k++) { const yy = py + c * (0.35 + k * 0.3) + Math.sin(now / 600 + k * 2 + tc) * 2; g.beginPath(); g.moveTo(px + c * 0.2, yy); g.quadraticCurveTo(px + c * 0.5, yy - 3, px + c * 0.8, yy); g.stroke(); }
        // floes
        g.fillStyle = 'rgba(230,245,255,0.85)';
        g.beginPath(); g.moveTo(px + c * 0.12, py + c * 0.2); g.lineTo(px + c * 0.3, py + c * 0.12); g.lineTo(px + c * 0.26, py + c * 0.3); g.fill();
        g.beginPath(); g.moveTo(px + c * 0.75, py + c * 0.78); g.lineTo(px + c * 0.9, py + c * 0.7); g.lineTo(px + c * 0.88, py + c * 0.88); g.fill();
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; rr(g, px + 1, py + 1, c - 2, c - 2, c * 0.18); g.stroke();
        continue;
      }
      // thin ice: darker and see-through (the water shows under it), white cracks; more once he has crossed it
      g.save();
      const t = g.createLinearGradient(px, py, px + c, py + c);
      t.addColorStop(0, 'rgba(70,140,205,0.42)'); t.addColorStop(1, 'rgba(40,100,170,0.5)');
      g.fillStyle = t; rr(g, px + 2, py + 2, c - 4, c - 4, c * 0.16); g.fill();
      const hl = g.createLinearGradient(px, py, px, py + c);
      hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.fillStyle = hl; rr(g, px + 2, py + 2, c - 4, c - 4, c * 0.16); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.4; rr(g, px + 2.5, py + 2.5, c - 5, c - 5, c * 0.16); g.stroke();
      const lines = this.thinCracks.get(tc)!;
      const grown = cracked !== undefined ? Math.min(1, (now - cracked) / 160) : 0;
      const shown = Math.ceil(lines.length * (0.5 + 0.5 * grown));
      g.lineCap = 'round';
      for (let i = 0; i < shown; i++) {
        const [a, b, e, f] = lines[i];
        const late = i >= lines.length * 0.5;
        g.strokeStyle = late ? `rgba(255,255,255,${0.95 * grown})` : 'rgba(255,255,255,0.9)';
        g.lineWidth = i < 6 ? 1.5 : 1;
        g.beginPath(); g.moveTo(px + a * c, py + b * c); g.lineTo(px + e * c, py + f * c); g.stroke();
        g.strokeStyle = `rgba(20,60,110,${late ? 0.4 * grown : 0.35})`; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(px + a * c + 0.8, py + b * c + 0.9); g.lineTo(px + e * c + 0.8, py + f * c + 0.9); g.stroke();
      }
      if (grown > 0 && grown < 1) { g.globalAlpha = 1 - grown; g.fillStyle = '#ffffff'; rr(g, px + 2, py + 2, c - 4, c - 4, c * 0.16); g.fill(); }
      g.restore();
    }
  }

  drawTrails(now: number) {
    const g = this.g, c = this.cell, col = THEME.colors[this.look];
    const n = this.hist.length;
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const tr of this.trails) {
      const u = Math.max(0, Math.min(1, (now - tr.t0) / Math.max(1, tr.dur)));
      if (u <= 0) continue;
      const f = glideAt(u);
      const x0 = this.X(tr.x0), y0 = this.Y(tr.y0) + c * 0.18, x1 = this.X(tr.x0 + (tr.x1 - tr.x0) * f), y1 = this.Y(tr.y0 + (tr.y1 - tr.y0) * f) + c * 0.18;
      const age = n - 1 - tr.ix;
      const since = tr.done ? now - (tr.t0 + tr.dur) : 0;
      const fresh = Math.max(0, 1 - since / 1100);
      const a = Math.max(0.17, 0.8 * Math.pow(0.7, Math.max(0, age))) + fresh * 0.2;
      // a soft glow, the bright line, and two blade marks along it
      g.strokeStyle = col.trailGlow; g.globalAlpha = a * (this.space ? 0.4 : 0.32); g.lineWidth = c * (this.space ? 0.34 : 0.28);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = col.trail; g.globalAlpha = Math.min(1, a * 1.05); g.lineWidth = c * (0.05 + fresh * 0.04);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len * c * 0.11, ny = (x1 - x0) / len * c * 0.11;
      g.strokeStyle = `${col.blade}${Math.min(0.6, a * 0.6)})`; g.globalAlpha = 1; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.moveTo(x0 - nx, y0 - ny); g.lineTo(x1 - nx, y1 - ny); g.stroke();
    }
    g.restore();
    // fixed marks: where each push started (a small dot), so the route reads as a path
    g.save();
    for (let i = 0; i < this.hist.length; i++) {
      const [x, y] = this.xy(this.hist[i].slide.path[0]);
      const age = n - 1 - i;
      g.globalAlpha = Math.max(0.2, 0.75 * Math.pow(0.75, age));
      g.fillStyle = col.trail;
      g.beginPath(); g.arc(this.X(x), this.Y(y) + c * 0.18, c * 0.055, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  drawHint(now: number) {
    const h = this.cb.current.hint;
    if (!h) return;
    const g = this.g, c = this.cell, [x, y] = this.xy(h.cell);
    const pulse = 0.5 + 0.5 * Math.sin(now / 220);
    g.save();
    g.strokeStyle = this.space ? '#ffe7a0' : '#ff5a5f'; g.lineWidth = 2.5; g.globalAlpha = 0.5 + 0.5 * pulse;
    rr(g, this.ox + x * c + 2, this.oy + y * c + 2, c - 4, c - 4, c * 0.2); g.stroke();
    if (h.dir !== undefined) {
      const cx = this.X(this.vis.x), cy = this.Y(this.vis.y);
      const dx = DXD[h.dir], dy = DYD[h.dir], off = c * (0.62 + 0.12 * pulse);
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.9;
      g.translate(cx + dx * off, cy + dy * off); g.rotate(Math.atan2(dy, dx));
      g.beginPath(); g.moveTo(c * 0.16, 0); g.lineTo(-c * 0.08, -c * 0.13); g.lineTo(-c * 0.08, c * 0.13); g.closePath(); g.fill();
    }
    g.restore();
  }

  drawObstacle(i: number, now: number) {
    const g = this.g, c = this.cell, [x, y] = this.xy(i);
    const n = (x * 7 + y * 3) % 3, sp = this.sprites.get(`o:${n}`);
    if (!sp) return;
    const bmp = this.treeBump.get(i);
    const t = bmp ? now - bmp[0] : 1e9, pw = bmp ? bmp[1] : 0;
    const w = c * 1.22;
    const cx = this.X(x), base = this.oy + (y + 1) * c - c * 0.06;
    g.save();
    // shadow
    g.fillStyle = this.space ? 'rgba(0,0,0,0.35)' : 'rgba(30,70,120,0.22)';
    g.beginPath(); g.ellipse(cx + c * 0.06, base - c * 0.04, c * 0.36, c * 0.11, 0, 0, Math.PI * 2); g.fill();
    if (this.space) {
      const spin = now / (2600 + n * 900) * (n % 2 ? 1 : -1), bob = Math.sin(now / 900 + i) * c * 0.03;
      const wob = t < 600 ? 0.18 * pw * Math.exp(-t / 160) * Math.sin(t / 30) : 0;
      g.translate(cx, this.Y(y) + bob); g.rotate(spin + wob);
      g.drawImage(sp, -w * 0.45, -w * 0.45, w * 0.9, w * 0.9);
    } else {
      const ang = t < 900 ? 0.13 * pw * Math.exp(-t / 190) * Math.sin(t / 42) : 0;
      g.translate(cx, base); g.rotate(ang);
      g.drawImage(sp, -w / 2, -w * 0.97, w, w);
    }
    g.restore();
  }

  drawHouse(i: number, now: number) {
    const g = this.g, c = this.cell, [x, y] = this.xy(i);
    const n = this.m.houseIx[i] % 3;
    const lit = this.houseLit.get(i);
    const done = (this.vis.done >> this.m.houseIx[i] & 1) === 1 || (lit !== undefined && lit > 0 && now >= lit);
    let mix = done ? 1 : 0;
    if (lit !== undefined) mix = lit > 0 ? Math.max(0, Math.min(1, (now - lit) / 260)) : Math.max(0, 1 - (now + lit) / 220);
    const s0 = this.sprites.get(`h0:${n}`), s1 = this.sprites.get(`h1:${n}`);
    if (!s0 || !s1) return;
    const bmp = this.houseBump.get(i);
    const t = bmp ? now - bmp[0] : 1e9;
    const [sa, sb] = t < 700 ? squashAt(t, bmp![1] * 1.4) : [1, 1];
    const w = c * 1.18, cx = this.X(x), base = this.oy + (y + 1) * c - c * 0.04;
    g.save();
    if (!this.space) {
      g.fillStyle = 'rgba(30,70,120,0.22)'; g.beginPath(); g.ellipse(cx + c * 0.06, base - c * 0.05, c * 0.44, c * 0.12, 0, 0, Math.PI * 2); g.fill();
      if (mix > 0) {   // warm light spilling on the ice
        const gl = g.createRadialGradient(cx, base - c * 0.1, 0, cx, base - c * 0.1, c * 0.9);
        gl.addColorStop(0, `rgba(255,200,90,${0.45 * mix})`); gl.addColorStop(1, 'rgba(255,200,90,0)');
        g.fillStyle = gl; g.beginPath(); g.ellipse(cx, base - c * 0.1, c * 0.9, c * 0.45, 0, 0, Math.PI * 2); g.fill();
      }
    }
    if (this.space) {
      const bob = Math.sin(now / 1100 + i * 1.7) * c * 0.03;
      g.translate(cx, this.Y(y) + bob); g.scale(sb, sa);
      if (mix < 1) g.drawImage(s0, -w / 2, -w / 2, w, w);
      if (mix > 0) { g.globalAlpha = mix; g.drawImage(s1, -w / 2, -w / 2, w, w); }
    } else {
      g.translate(cx, base); g.scale(sb, sa);
      if (mix < 1) g.drawImage(s0, -w / 2, -w * 0.94, w, w);
      if (mix > 0) { g.globalAlpha = mix; g.drawImage(s1, -w / 2, -w * 0.94, w, w); }
    }
    g.restore();
  }

  drawGifts(now: number) {
    const g = this.g, c = this.cell;
    this.gifts = this.gifts.filter((gf) => now - gf.t0 < 700);
    for (const gf of this.gifts) {
      const u = (now - gf.t0) / 560;
      if (u > 1) continue;
      const sp = this.sprites.get(`g:${gf.n}`);
      if (!sp) continue;
      const [hx, hy] = this.xy(gf.to);
      // up out of Santa's hands, over, and down the chimney (shrinking into it)
      const sx = this.X(gf.from[0]), sy = this.Y(gf.from[1]) - c * 0.3;
      const ex = this.X(hx) + (this.space ? 0 : c * 0.17), ey = this.Y(hy) - c * (this.space ? 0.25 : 0.42);
      const k = Math.min(1, u / 0.8);
      const px = sx + (ex - sx) * k, py = sy + (ey - sy) * k - Math.sin(Math.PI * k) * c * 0.9;
      const sc = u < 0.8 ? 1 : Math.max(0, 1 - (u - 0.8) / 0.2);
      const w = c * 0.5 * sc;
      g.save(); g.translate(px, py); g.rotate((1 - k) * 0.6 - 0.3);
      g.drawImage(sp, -w / 2, -w / 2, w, w);
      g.restore();
      if (u > 0.78 && !(gf as { puffed?: boolean }).puffed) {
        (gf as { puffed?: boolean }).puffed = true;
        if (!this.reduced) {
          for (let i = 0; i < 8; i++) this.add(this.space ? K_P.star : K_P.spark, hx + (this.space ? 0 : 0.17) + rand(-0.15, 0.15), hy - 0.45 + rand(-0.1, 0.1), rand(-1, 1), rand(-1.4, -0.2), 650, rand(0.04, 0.07), this.space ? '#ffe7a0' : '#fff3b0', true, 0.5);
          for (let i = 0; i < 4 && !this.space; i++) this.add(K_P.smoke, hx + 0.17, hy - 0.5, rand(-0.1, 0.1), -0.5, 1100, 0.09, 'rgba(240,244,252,', false, 0);
          this.add(K_P.ring, hx, hy - 0.1, 0, 0, 600, 0.12, this.space ? '#ffe7a0' : '#ffe27a', true, 0);
        }
      }
    }
  }

  courierSprite(now: number): HTMLCanvasElement | undefined {
    const face = this.vis.face;
    let { arms, eyes } = this.pose;
    if (this.won >= 0) { arms = 'up'; eyes = 'happy'; }
    if (face !== 'front' && eyes === 'closed') eyes = 'open';
    void now;
    return this.sprites.get(`c:${face}:${arms}:${eyes}`) ?? this.sprites.get(`c:${face}:down:open`);
  }

  drawCourier(now: number) {
    const g = this.g, c = this.cell;
    const mv = this.cur;
    let along = 1, across = 1, lean = 0, lift = 0;
    const horiz = mv ? mv.d === 1 || mv.d === 3 : true;
    if (mv && mv.kind === 'push' && mv.cells >= 0) {
      const t = now - mv.t0, tg = t - mv.tm.charge;
      if (t < mv.tm.charge) { const u = t / mv.tm.charge; along = 1 - 0.14 * u; across = 1 + 0.1 * u; }
      else if (tg < mv.tm.glide && mv.cells > 0) {
        const sp = speedAt(tg / mv.tm.glide);
        along = 1 + 0.1 * sp; across = 1 - 0.06 * sp;
        lean = (mv.d === 1 ? 1 : mv.d === 3 ? -1 : 0) * 0.13 * sp;
        lift = Math.abs(Math.sin(tg / 55)) * c * 0.015;
      } else if (tg >= mv.tm.glide) {
        const [a, b] = squashAt(tg - mv.tm.glide, powerOf(mv.cells) * (this.space ? 1.3 : 1));
        along = a; across = b;
        lean = (mv.d === 1 ? -1 : mv.d === 3 ? 1 : 0) * 0.06 * Math.exp(-(tg - mv.tm.glide) / 90);
      }
    } else if (this.won >= 0) {
      const t = now - this.won;
      lift = Math.abs(Math.sin(t / 170)) * c * 0.16;
      along = 1 + 0.05 * Math.sin(t / 85);
    } else {
      across = 1 + 0.012 * Math.sin(now / 420);
    }
    const sx = horiz ? along : across, sy = horiz ? across : along;
    const cx = this.X(this.vis.x), feet = this.Y(this.vis.y) + c * 0.38;
    g.save();
    // shadow on the ice
    g.fillStyle = this.space ? 'rgba(0,0,0,0.35)' : 'rgba(20,60,110,0.25)';
    g.beginPath(); g.ellipse(cx, feet - c * 0.02, c * 0.3 * sx, c * 0.09, 0, 0, Math.PI * 2); g.fill();
    if (this.space) { g.restore(); this.drawSleigh(now, cx, feet, sx, sy, lean, lift); return; }
    const sp = this.courierSprite(now);
    if (sp) {
      const w = c * 1.3;
      g.translate(cx, feet - lift); g.rotate(lean); g.scale(this.vis.flip ? -sx : sx, sy);
      g.drawImage(sp, -w / 2, -w * 0.93, w, w);
    }
    g.restore();
  }

  drawSleigh(now: number, cx: number, feet: number, sx: number, sy: number, lean: number, lift: number) {
    const g = this.g, c = this.cell;
    const mv = this.cur;
    const moving = !!mv && mv.kind === 'push' && mv.cells > 0 && now - mv.t0 >= mv.tm.charge && now - mv.t0 < mv.tm.charge + mv.tm.glide;
    const d = mv?.d ?? 1;
    const fl = this.vis.lastH < 0;
    const hover = Math.sin(now / 520) * c * 0.04;
    const tilt = (mv && (d === 0 || d === 2) && moving) ? (d === 0 ? -0.28 : 0.28) * (fl ? -1 : 1) : 0;
    // Rudolph flies ahead in the way of travel, the reins between them
    const ahead = moving ? 0.72 : 0.58;
    let rx = cx + (fl ? -1 : 1) * c * ahead, ry = feet - c * 0.62 + hover * 1.4;
    if (moving && (d === 0 || d === 2)) { rx = cx + (fl ? -1 : 1) * c * 0.32; ry = feet - c * 0.5 + (d === 0 ? -1 : 1) * c * 0.62; }
    const eyes: Eyes = this.won >= 0 || this.pose.eyes === 'happy' ? 'happy' : this.pose.eyes === 'squeeze' ? 'squeeze' : 'open';
    const sl = this.sprites.get(`v:${eyes}`) ?? this.sprites.get('v:open');
    const rf = this.sprites.get(`r:${Math.floor(now / (moving ? 90 : 260)) % 2}`);
    const sw = c * 1.5, sh = c * 1.25;
    // the nose's light ahead
    g.save();
    g.globalCompositeOperation = 'lighter';
    const nx = rx + (fl ? -1 : 1) * c * 0.42, ny = ry - c * 0.12;
    const glow = g.createRadialGradient(nx, ny, 0, nx, ny, c * (moving ? 1.3 : 0.8));
    glow.addColorStop(0, `rgba(255,80,80,${moving ? 0.5 : 0.3})`); glow.addColorStop(1, 'rgba(255,80,80,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(nx, ny, c * (moving ? 1.3 : 0.8), 0, Math.PI * 2); g.fill();
    g.restore();
    if (moving && !this.reduced && Math.random() < 0.9) {
      this.add(K_P.comet, (nx - this.ox) / c - 0.5 + rand(-0.03, 0.03), (ny - this.oy) / c - 0.5 + rand(-0.03, 0.03), -DXD[d] * 0.4 + rand(-0.1, 0.1), -DYD[d] * 0.4 + rand(-0.1, 0.1), 650, rand(0.05, 0.09), Math.random() < 0.7 ? '#ff6b6b' : '#ffd27a', true, 0);
    }
    // reins
    g.save();
    g.strokeStyle = 'rgba(255,215,120,0.85)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(cx + (fl ? -1 : 1) * c * 0.38, feet - c * 0.5 - lift + hover); g.quadraticCurveTo((cx + rx) / 2, Math.max(feet - c * 0.45, ry) + c * 0.1, rx - (fl ? -1 : 1) * c * 0.1, ry + c * 0.05); g.stroke();
    g.restore();
    const drawR = () => {
      if (!rf) return;
      const w = c * 1.05, h = c * 0.875;
      g.save(); g.translate(rx, ry); g.scale(fl ? -1 : 1, 1); g.rotate(tilt * 0.6);
      g.drawImage(rf, -w * 0.55, -h * 0.5, w, h); g.restore();
    };
    if (d === 0 && moving) drawR();
    if (sl) {
      g.save(); g.translate(cx, feet - lift + hover); g.rotate(lean + tilt); g.scale(fl ? -sx : sx, sy);
      g.drawImage(sl, -sw * 0.48, -sh * 0.9, sw, sh); g.restore();
    }
    if (!(d === 0 && moving)) drawR();
  }

  drawGhost(gh: Ghost, now: number) {
    const g = this.g, c = this.cell, a = Math.max(0, 1 - (now - gh.t) / 260) * 0.28;
    if (a <= 0) return;
    const sp = gh.space ? this.sprites.get('v:open') : this.sprites.get(`c:${gh.face}:out:open`);
    if (!sp) return;
    g.save(); g.globalAlpha = a;
    if (gh.space) {
      const w = c * 1.5, h = c * 1.25;
      g.translate(this.X(gh.x), this.Y(gh.y) + c * 0.38); g.scale(this.vis.lastH < 0 ? -1 : 1, 1);
      g.drawImage(sp, -w * 0.48, -h * 0.9, w, h);
    } else {
      const w = c * 1.3;
      g.translate(this.X(gh.x), this.Y(gh.y) + c * 0.38); g.scale(gh.flip ? -1 : 1, 1);
      g.drawImage(sp, -w / 2, -w * 0.93, w, w);
    }
    g.restore();
  }

  drawHelper(now: number) {
    // 루돌프 on the snow bank above the board, watching Santa: a hop for each present, a cheer at the end
    const g = this.g, c = this.cell;
    let pose: RudolphPose = this.helper.until > now ? this.helper.pose : 'idle';
    if (pose === 'idle') {
      const blink = (now % 3700) < 140;
      pose = blink ? 'blink' : this.vis.x > this.board.w * 0.55 ? 'look' : 'idle';
    }
    const sp = this.sprites.get(`rh:${pose}`);
    if (!sp) return;
    const w = c * 1.05;
    const x = this.ox + this.board.w * c - w * 0.55, base = this.oy - c * 0.18;
    const th = now - this.helper.hop;
    const hop = th < 520 ? Math.sin(Math.PI * th / 520) * c * 0.35 : this.won >= 0 ? Math.abs(Math.sin((now - this.won) / 180)) * c * 0.22 : 0;
    const sq = th < 520 ? 1 + 0.08 * Math.sin(Math.PI * th / 260) : 1;
    g.save();
    g.fillStyle = 'rgba(40,80,130,0.22)'; g.beginPath(); g.ellipse(x, base, c * 0.3 * (1 - hop / (c * 1.2)), c * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.translate(x, base - hop); g.scale(1 / sq, sq);
    g.drawImage(sp, -w / 2, -w * 0.94, w, w);
    g.restore();
  }

  drawParts() {
    const g = this.g, c = this.cell;
    g.save();
    for (const p of this.parts) {
      const u = p.life / p.max, a = Math.max(0, 1 - u);
      const x = this.X(p.x), y = this.Y(p.y), s = p.size * c;
      g.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      switch (p.k) {
        case K_P.snow: g.globalAlpha = a; g.fillStyle = p.color; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); break;
        case K_P.drop: g.globalAlpha = a; g.fillStyle = p.color; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); break;
        case K_P.chip: case K_P.shard: case K_P.confetti:
          g.globalAlpha = p.k === K_P.confetti ? Math.min(1, a * 1.6) : a; g.fillStyle = p.color;
          g.save(); g.translate(x, y); g.rotate(p.rot);
          if (p.k === K_P.confetti) g.fillRect(-s, -s * 0.5, s * 2, s); else { g.beginPath(); g.moveTo(-s, -s * 0.4); g.lineTo(s, -s * 0.8); g.lineTo(s * 0.4, s); g.closePath(); g.fill(); }
          g.restore(); break;
        case K_P.spark: case K_P.star: g.globalAlpha = a; star(g, x, y, s * (p.k === K_P.star ? 1.2 : 1) * (0.6 + 0.4 * Math.sin(p.life / 40)), p.color); break;
        case K_P.smoke: { g.globalAlpha = 1; const r = s * (1 + u * 1.8); g.fillStyle = `${p.color}${0.5 * a})`; g.beginPath(); g.arc(x + Math.sin(p.life / 300) * 2, y, r, 0, Math.PI * 2); g.fill(); break; }
        case K_P.dust: g.globalAlpha = a * 0.9; g.fillStyle = p.color; g.beginPath(); g.arc(x, y, s * (1 + u), 0, Math.PI * 2); g.fill(); break;
        case K_P.ring: g.globalAlpha = a * 0.8; g.strokeStyle = p.color; g.lineWidth = 2.2 * a + 0.5; g.beginPath(); g.arc(x, y, c * (0.2 + u * (p.size > 0.09 ? 1.0 : 0.7)), 0, Math.PI * 2); g.stroke(); break;
        case K_P.comet: { g.globalAlpha = a * 0.85; const gr = g.createRadialGradient(x, y, 0, x, y, s * 1.6); gr.addColorStop(0, p.color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 1.6, 0, Math.PI * 2); g.fill(); break; }
      }
    }
    g.restore();
  }
}

const DXD = [0, 1, 0, -1], DYD = [-1, 0, 1, 0];

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  if (r <= 0.2) return;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - r * 2); g.quadraticCurveTo(x, y, x + r * 2, y); g.quadraticCurveTo(x, y, x, y + r * 2); g.quadraticCurveTo(x, y, x - r * 2, y); g.quadraticCurveTo(x, y, x, y - r * 2);
  g.fill();
}
