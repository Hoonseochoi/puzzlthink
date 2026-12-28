"use client";

// 퍼즐띵크 큐브: the play area. Owns the canvas, the fingers, the keys and the frame loop; everything that changes many
// times a second lives outside React here. A frame is drawn only while something moves, and input is handled in the
// same frame it arrives in: pointer events of a frame run just before its animation callback, which draws them.
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { type Cube, type Move, type View, faceInView, isSolved, mv, randomMoves, solvedCube } from '@/lib/cube/engine';
import { camera, gridOf, rowBend } from '@/lib/cube/camera';
import { KEY_FACE, KEY_VIEW } from '@/lib/cube/gesture';
import { Hands } from '@/lib/cube/hands';
import { Motion } from '@/lib/cube/motion';
import type { DesignId } from '@/lib/cube/designs';
import { CubeGL, STICKERS } from './CubeGL';
import { buzz, clickSound, wakeCubeSound } from './cubeSound';

export type CubeCtl = {
  /** Puts a cube in place (and, if given, how it is held). */
  set: (cube: Cube, view?: View) => void;
  /** Turns a layer of the cube itself, as if played. */
  play: (m: Move, quiet?: boolean) => void;
  /** Turns the face in front a quarter, as the player's own turn (the buttons on a phone, where it otherwise takes two fingers). */
  front: (q: 1 | -1) => void;
  /** Runs through turns quickly (a scramble or a demonstration), `each` ms apart; resolves when done. */
  run: (ms: Move[], each: number) => Promise<void>;
  view: () => View; setView: (v: View) => void;
  /** Turns the whole cube a quarter, like a flick in the centre (or an arrow key). */
  look: (face: 0 | 1, q: 1 | -1) => void;
  cube: () => Cube;
  /** Leans a layer back and forth to show the next turn (null = stop). */
  nudge: (m: Move | null) => void;
  /** Per cubie·face: greyed out (−1) … plain (0) … glowing (1); null = plain. */
  glow: (g: ((cubie: number, face: number) => number) | null) => void;
  celebrate: () => void;
  stats: () => CubeStats;
};
export type CubeStats = { frames: number; slow: number; worst: number; delays: number[]; dpr: number };

type Props = {
  ref?: Ref<CubeCtl>;
  design: DesignId; marks?: boolean; sensitivity?: number;
  /** Layers may be turned (looking around always works). */
  live: boolean;
  /** Keys work (off while a window is open over the page). */
  keys?: boolean;
  /** `by` tells a player's own turn from one the page plays. */
  onTurn?: (m: Move, t: number, by: 'hand' | 'page') => void;
  onSolved?: (t: number) => void;
  onLook?: (v: View) => void;
  onGrip?: (k: 'layer' | 'cube' | 'twist') => void;
  label: string;
  className?: string;
  children?: ReactNode;
  /** shown when the browser cannot draw the cube (no WebGL2) */
  noGL?: ReactNode;
  /** px at the top and the bottom that the cube leaves free (the clock, a panel): it is centred in the rest and fits there */
  top?: number; bottom?: number;
};

export default function CubeStage({ ref, design, marks = false, sensitivity = 1, live, keys = true, onTurn, onSolved, onLook, onGrip, label, className = '', children, top = 0, bottom = 0, noGL }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onTurn, onSolved, onLook, onGrip, live, keys, sensitivity, top, bottom });
  const eng = useRef<Engine | null>(null);
  const [flat, setFlat] = useState(false); // no WebGL2 here: say so instead of an empty screen
  useEffect(() => { cb.current = { onTurn, onSolved, onLook, onGrip, live, keys, sensitivity, top, bottom }; eng.current?.sync(); });

  useEffect(() => {
    const e = new Engine(box.current!, canvas.current!, cb);
    eng.current = e;
    setFlat(!e.drawn);  
    return () => { e.stop(); eng.current = null; };
  }, []);
  useEffect(() => { eng.current?.look(design, marks); }, [design, marks]);
  useImperativeHandle(ref, () => ({
    set: (c, v) => eng.current?.set(c, v), play: (m, q) => eng.current?.play(m, q ? 'page' : 'hand'), front: (q) => eng.current?.front(q), run: (ms, each) => eng.current?.run(ms, each) ?? Promise.resolve(),
    view: () => eng.current?.m.view ?? 0, setView: (v) => { eng.current?.m.setView(v); eng.current?.wake(); cb.current.onLook?.(v); },
    look: (face, q) => { eng.current?.hands.look(face, q); eng.current?.wake(); },
    cube: () => eng.current?.m.cube.slice() ?? solvedCube(),
    nudge: (m) => eng.current?.setNudge(m), glow: (g) => eng.current?.setGlow(g), celebrate: () => eng.current?.celebrate(),
    stats: () => eng.current?.stats ?? { frames: 0, slow: 0, worst: 0, delays: [], dpr: 1 },
  }), []);

  return (
    <div ref={box} data-cube-stage role="application" aria-label={label} tabIndex={-1}
      className={`select-none overflow-hidden outline-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] ${className}`} style={{ touchAction: 'none' }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 block h-full w-full" />
      <i data-safe aria-hidden className="pointer-events-none invisible absolute bottom-0 h-[env(safe-area-inset-bottom)] w-px" />
      {flat && noGL}
      {children}
    </div>
  );
}

type Live = { current: Pick<Props, 'onTurn' | 'onSolved' | 'onLook' | 'onGrip' | 'live' | 'keys' | 'sensitivity' | 'top' | 'bottom'> };

class Engine {
  m = new Motion(); hands: Hands;
  private gl: CubeGL | null;
  private raf = 0; private last = 0; private playing: 'hand' | 'page' = 'hand';
  private nudge: Move | null = null; private nudge0 = 0;
  private glow: Float32Array | null = null; private blockGlow: Float32Array | null = null;
  private party = 0; private t0 = performance.now();
  private waiting = 0; // when the input behind the next frame came in
  private offs: (() => void)[] = [];
  private dpr = 1; private slowRun = 0;
  private runs = 0;
  private free: [number, number] | null = null; // [top, bottom], eased
  private grab = new Float32Array(26); private lit = false;
  private edge = 0; // the strip along the bottom that the phone keeps for its own swipes
  stats: CubeStats = { frames: 0, slow: 0, worst: 0, delays: [], dpr: 1 };
  private box: HTMLElement; private canvas: HTMLCanvasElement; private cb: Live;

  constructor(box: HTMLElement, canvas: HTMLCanvasElement, cb: Live) {
    this.box = box; this.canvas = canvas; this.cb = cb;
    this.gl = CubeGL.create(canvas);
    this.hands = new Hands(this.m);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.m.onCommit = (c) => {
      const t = performance.now(), by = this.playing;
      this.cb.current.onTurn?.(c.move, t, by);
      if (by === 'hand' && isSolved(this.m.cube)) this.cb.current.onSolved?.(t);
    };
    // heard and felt when the layer snaps home, as hard as it does
    this.m.onLand = (t) => { const hard = Math.min(1, Math.abs(t.v) / 20); clickSound(hard); if (t.by === 'hand') buzz(5 + Math.round(hard * 7)); };
    this.hands.onGrip = (k) => this.cb.current.onGrip?.(k);
    this.hands.onViewTurn = () => this.cb.current.onLook?.(this.m.view);
    this.sync();

    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(k, f as EventListener, o); this.offs.push(() => el.removeEventListener(k, f as EventListener, o));
    };
    // pointers: position inside the stage; taps on buttons laid over it are left alone
    let rect = box.getBoundingClientRect();
    const xy = (e: PointerEvent) => [e.clientX - rect.left, e.clientY - rect.top] as const;
    on(box, 'pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button, a, input, [data-no-turn]') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      wakeCubeSound();
      rect = box.getBoundingClientRect();
      try { box.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      this.hands.down(e.pointerId, ...xy(e), e.timeStamp);
    });
    const moved = (e: PointerEvent) => {
      // every sample of the frame, so a flick's speed and direction are read from the whole stroke
      const all = e.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e]) this.hands.move(e.pointerId, ...xy(c), c.timeStamp);
      if (this.hands.busy) this.input(e.timeStamp);
    };
    on(box, 'pointermove', moved);
    on(box, 'pointerup', (e) => { this.hands.up(e.pointerId, ...xy(e), e.timeStamp); this.input(e.timeStamp); });
    on(box, 'pointercancel', (e) => { this.hands.cancel(e.pointerId); this.input(e.timeStamp); });
    // iOS Safari: no scroll, no pull-to-refresh, no swipe back from the edges, no double-tap zoom, no text magnifier
    const stop = (e: Event) => { if (e.cancelable && !(e.target as HTMLElement).closest('button, a, input, [data-no-turn]')) e.preventDefault(); };
    on(box, 'touchstart', stop, { passive: false });
    on(box, 'touchmove', stop, { passive: false });
    for (const g of ['gesturestart', 'gesturechange']) { box.addEventListener(g, stop, { passive: false }); this.offs.push(() => box.removeEventListener(g, stop)); } // Safari's own pinch
    on(box, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => this.key(e));
    const blur = () => { this.hands.drop(); this.wake(); };
    window.addEventListener('blur', blur); this.offs.push(() => window.removeEventListener('blur', blur));
    canvas.addEventListener('webglcontextlost', this.lost); canvas.addEventListener('webglcontextrestored', this.back);

    const ro = new ResizeObserver(() => this.size());
    ro.observe(box); this.offs.push(() => ro.disconnect());
    this.size();
  }
  get drawn() { return !!this.gl; }
  private lost = (e: Event) => { e.preventDefault(); this.gl = null; };
  private back = () => { const look = this.lookNow; this.gl = CubeGL.create(this.canvas); if (this.gl) this.gl.look = look; this.size(); };
  private lookNow: CubeGL['look'] = { design: 'basic', marks: false };

  stop() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.runs++;
    this.offs.forEach((f) => f());
    this.canvas.removeEventListener('webglcontextlost', this.lost); this.canvas.removeEventListener('webglcontextrestored', this.back);
    // a page may hold only so many contexts: give this one back once the canvas is really gone
    const gl = this.gl, canvas = this.canvas;
    window.setTimeout(() => { if (!canvas.isConnected) gl?.dispose(); }, 200);
  }
  private want(): [number, number] { return [this.cb.current.top ?? 0, this.cb.current.bottom ?? 0]; }
  sync() { const w = this.want(); this.free ??= w; if (w[0] !== this.free[0] || w[1] !== this.free[1]) { this.lay(); this.wake(); } this.hands.layers = this.cb.current.live; this.hands.sensitivity = this.cb.current.sensitivity ?? 1; }
  look(design: DesignId, marks: boolean) { this.lookNow = { design, marks }; if (this.gl) this.gl.look = this.lookNow; this.wake(); }
  private boxW = 1; private boxH = 1;
  /** The touch grid lies on the cube as it is shown; the page draws its lines from the same numbers. */
  private lay() {
    const [top, bottom] = this.want(), free = { top, bottom }, g = gridOf(this.boxW, this.boxH, free, this.edge);
    this.hands.resize(this.boxW, this.boxH, g, camera(this.boxW, this.boxH, free).unit);
    for (const k of ['x1', 'x2', 'y1', 'y2'] as const) this.box.style.setProperty(`--pc-${k}`, `${g[k].toFixed(1)}px`);
    // the rows' cuts as they run round the cube, 2 px thick
    const xs = [0, ...g.bend.map((b) => b[0]), this.boxW], line = (y: number) => xs.map((x) => `${x.toFixed(1)}px ${(y + rowBend(x, g)).toFixed(1)}px`);
    for (const k of ['y1', 'y2'] as const) this.box.style.setProperty(`--pc-row-${k}`, `polygon(${[...line(g[k]), ...line(g[k] + 2).reverse()].join(', ')})`);
  }
  size() { const r = this.box.getBoundingClientRect(); this.boxH = Math.max(1, r.height); this.boxW = Math.max(1, r.width); this.edge = Math.max(12, this.box.querySelector<HTMLElement>('[data-safe]')?.offsetHeight ?? 0); this.lay(); this.gl?.resize(r.width, r.height, this.dpr); this.stats.dpr = this.dpr; this.wake(); this.draw(performance.now()); }

  set(c: Cube, v?: View) { this.runs++; this.hands.drop(); this.m.reset(c, v); this.party = 0; this.wake(); }
  play(move: Move, by: 'hand' | 'page') { this.hands.makeWay(Math.floor(move / 3)); this.playing = by; this.m.play(move, by); this.playing = 'hand'; this.wake(); }
  front(q: 1 | -1) {
    if (!this.hands.layers) return;
    wakeCubeSound();
    this.play(mv(faceInView(this.m.view, 2), q), 'hand');
    this.input(performance.now());
  }
  async run(ms: Move[], each: number) {
    const id = ++this.runs;
    for (const m of ms) { if (id !== this.runs) return; this.play(m, 'page'); await new Promise((r) => setTimeout(r, each)); }
  }
  setNudge(m: Move | null) { if (m === this.nudge) return; this.nudge = m; this.nudge0 = performance.now(); this.wake(); }
  setGlow(g: ((c: number, f: number) => number) | null) {
    if (!g) { this.glow = null; this.blockGlow = null; this.wake(); return; }
    const s = new Float32Array(54), b = new Float32Array(26).fill(-1);
    STICKERS.forEach(([c, f], i) => { s[i] = g(c, f); b[c] = Math.max(b[c], s[i]); });
    this.glow = s; this.blockGlow = b.map((x) => (x > 0 ? x * 0.7 : x)); this.wake();
  }
  celebrate() { this.party = performance.now(); this.wake(); }

  private key(e: KeyboardEvent) {
    const c = this.cb.current;
    if (c.keys === false || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    // e.code is the key's place on the board: 한글 input changes nothing
    const face = KEY_FACE[e.code], turn = KEY_VIEW[e.code];
    if (face === undefined && !turn) return;
    e.preventDefault();
    wakeCubeSound();
    if (turn) { this.hands.look(turn[0], turn[1]); this.input(e.timeStamp); return; }
    if (!this.hands.layers) return;
    this.play(mv(faceInView(this.m.view, face), e.shiftKey ? -1 : 1), 'hand');
    this.input(e.timeStamp);
  }

  private input(at: number) { if (!this.waiting) this.waiting = at; this.wake(); }
  wake() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.frame); } }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = this.last ? (now - this.last) / 1000 : 1 / 60; // the first frame of a turn already moves it
    if (this.last) this.pace(now - this.last);
    this.last = now;
    let moving = this.m.step(dt);
    const free = this.free!, to = this.want();
    for (const i of [0, 1] as const) { const d = to[i] - free[i]; if (Math.abs(d) > 0.4) { free[i] += d * (1 - Math.exp(-dt * 12)); moving = true; } else free[i] = to[i]; }
    if (this.hold(dt)) moving = true;
    this.draw(now);
    if (this.waiting) { const d = performance.now() - this.waiting; if (this.stats.delays.push(d) > 2000) this.stats.delays.shift(); this.waiting = 0; }
    const alive = moving || this.nudge !== null || (this.party && now - this.party < 2600) || this.gl?.look.design === 'starlight';
    if (alive) this.raf = requestAnimationFrame(this.frame); else this.last = 0;
  };
  /** The layer in a hand lights up; the bottom one a little more, because its own face is never seen. */
  private hold(dt: number) {
    if (!this.lit && !this.m.held) return false;
    const k = 1 - Math.exp(-dt * 22), low = faceInView(this.m.view, 3); let max = 0;
    for (let c = 0; c < 26; c++) {
      let to = 0; for (const t of this.m.turns) if (t.held && t.mask & (1 << c)) to = Math.max(to, t.face === low ? 1 : 0.6);
      this.grab[c] += (to - this.grab[c]) * k; if (!to && this.grab[c] < 0.01) this.grab[c] = 0; max = Math.max(max, this.grab[c]);
    }
    return (this.lit = max > 0);
  }
  /** A phone that cannot keep up gets a slightly softer picture instead of a slower cube. */
  private pace(ms: number) {
    this.stats.frames++; this.stats.worst = Math.max(this.stats.worst, ms); if (ms > 25) this.stats.slow++;
    this.slowRun = ms > 21 && ms < 100 ? this.slowRun + 1 : Math.max(0, this.slowRun - 0.5);
    if (this.slowRun > 24 && this.dpr > 1.25) { this.dpr = Math.max(1.25, this.dpr - 0.375); this.slowRun = 0; this.size(); }
  }
  private draw(now: number) {
    if (!this.gl) return;
    const time = (now - this.t0) / 1000;
    let nudge: { face: number; a: number } | null = null;
    if (this.nudge !== null && !this.m.turns.length) {
      // lean towards the turn, twice, then rest
      const u = ((now - this.nudge0) / 1000) % 1.9, a = u < 0.9 ? Math.sin((u / 0.9) * Math.PI) ** 2 : 0, q = this.nudge % 3;
      nudge = { face: Math.floor(this.nudge / 3), a: a * (q === 2 ? -0.17 : q === 1 ? 0.24 : 0.17) };
    }
    let pop = 0, spin = 0;
    if (this.party) {
      const u = (now - this.party) / 1000;
      if (u < 2.6) { pop = 0.22 * Math.sin(Math.min(1, u / 0.7) * Math.PI) ** 2; const v = Math.min(1, u / 2.2); spin = -(1 - (1 - v) ** 3) * Math.PI * 2; }
    }
    this.gl.draw(this.m, { time, glow: this.glow, blockGlow: this.blockGlow, nudge, pop, spin, grab: this.lit ? this.grab : null, top: this.free![0], bottom: this.free![1] });
  }
}
/** A new practice cube. */
export const scrambled = (n: number) => randomMoves(n);
