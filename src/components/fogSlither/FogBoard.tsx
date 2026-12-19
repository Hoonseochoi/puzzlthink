"use client";

import { useEffect, useRef, useState } from 'react';
import { edgeAt, hEdge, vEdge } from '@/lib/slitherlink';
import { fogGeometry, loopOrderOf } from '@/lib/fogSlither';

export type FogTool = 'lamp' | 'cross' | 'pencil' | 'wind';
export type FogLook = 'night' | 'dawn';
/** Pencil marks (this browser only, never sent): 1 = a line, 2 = ✕. */
export type Pencil = Map<number, 1 | 2>;

type Point = { x: number; y: number };

/** Board colours per look. Night: deep lake, amber lamps. Dawn: misty paper, ink-and-amber lines. */
export const LOOKS = {
  night: {
    lake: ['#0f2236', '#0b1a2b'], tile: 'rgba(158,186,222,0.055)', tileLine: 'rgba(158,186,222,0.08)', dot: '#7b8fae', num: '#f3efe4',
    numDone: 'rgba(243,239,228,0.38)', line: '#ffcf7a', core: '#fff1c9', glow: '#ffb547', cross: 'rgba(150,172,204,0.7)',
    scar: '#ef7a6a', pencil: 'rgba(196,212,236,0.55)', pending: '#ffd9a0', fog: [176, 194, 218], fogHi: [232, 240, 250], fogBase: 0.62,
    inside: 'rgba(255,190,102,0.16)', answer: 'rgba(196,212,236,0.5)', ripple: 'rgba(158,186,222,0.22)',
  },
  dawn: {
    lake: ['#f7f4ee', '#eaeff4'], tile: 'rgba(60,84,112,0.035)', tileLine: 'rgba(60,84,112,0.07)', dot: '#7d8aa0', num: '#1d2a3a',
    numDone: 'rgba(29,42,58,0.3)', line: '#c8741a', core: '#9a4f05', glow: '#ffb547', cross: 'rgba(90,110,136,0.62)',
    scar: '#d1493c', pencil: 'rgba(90,110,136,0.5)', pending: '#d99447', fog: [226, 233, 241], fogHi: [255, 255, 255], fogBase: 0.7,
    inside: 'rgba(255,170,80,0.18)', answer: 'rgba(90,110,136,0.45)', ripple: 'rgba(60,84,112,0.16)',
  },
} as const;

// ---------------------------------------------------------------- fog texture (made once, no Math.random)
function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** A tileable fBm value-noise texture: white, with the noise in the alpha. */
function makeNoise(size: number, seed: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(size, size);
  const val = (x: number, y: number, period: number, s: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const w = (a: number) => ((a % period) + period) % period;
    const a = hash(w(x0), w(y0), s), b = hash(w(x0 + 1), w(y0), s), cc = hash(w(x0), w(y0 + 1), s), d = hash(w(x0 + 1), w(y0 + 1), s);
    return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.55, total = 0;
    for (let o = 0, p = 4; o < 4; o++, p *= 2) { v += val((x / size) * p, (y / size) * p, p, seed + o) * amp; total += amp; amp *= 0.5; }
    v /= total;
    const k = (y * size + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(Math.min(1, Math.max(0, (v - 0.28) * 1.7)) * 255);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * The fog-covered board. Three layers: the lake with the numbers out of the fog (SVG), the fog (canvas), and on top the
 * dots, lines, ✕ and pencil marks (SVG), so the lamps shine through the fog.
 * Input: tap between two dots, or drag along dots to settle several edges at once. With `safeTap` nothing settles on the
 * first touch: a tap marks a candidate and a second tap on it settles it, and a drag marks its edges as candidates that
 * a second tap on one of them (or the page's confirm button, through `candidates` / `onCandidates`) settles together.
 * The wind tool picks a cell.
 */
export default function FogBoard({
  n, shown, known, pending, pencil, scars, tool, look, safeTap, readOnly = false, origin, flash, celebrate = false, failed = false,
  answer = null, motion = true, onCommit, onPencil, onWind, onTap, candidates, onCandidates,
}: {
  n: number; shown: number[]; known: number[]; pending: ReadonlyMap<number, 0 | 1>; pencil: Pencil; scars: ReadonlySet<number>;
  tool: FogTool; look: FogLook; safeTap: boolean; readOnly?: boolean;
  /** Where the last fog lift started (board units), so the fog peels away from the settled edge. */
  origin: Point | null;
  /** A wrong move to shake (changes `key` each time). */
  flash: { edge: number; key: number } | null;
  celebrate?: boolean; failed?: boolean; answer?: string | null; motion?: boolean;
  onCommit: (moves: [number, 0 | 1][]) => void; onPencil: (changes: [number, 0 | 1 | 2][]) => void; onWind: (cell: number) => void;
  /** Any tap on the board (to wake the audio on iOS). */
  onTap?: () => void;
  /** Safe tap's candidate edges, when the page holds them (to show a confirm button); otherwise kept here. */
  candidates?: number[]; onCandidates?: (edges: number[]) => void;
}) {
  const g = fogGeometry(n);
  const D = n + 1;
  const L = LOOKS[look];
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const press = useRef<Point | null>(null);
  const last = useRef<Point | null>(null);
  const stroke = useRef<{ seen: Set<number>; list: number[] } | null>(null);
  const [preview, setPreview] = useState<number[] | null>(null);
  const [ownCands, setOwnCands] = useState<number[]>([]);
  const cands = candidates ?? ownCands;
  const setCands = (list: number[]) => { if (onCandidates) onCandidates(list); else setOwnCands(list); };

  // ── fog state: a density per cell, animated toward 0 when the cell comes out of the fog ──
  const fog = useRef<{ cur: Float32Array; from: Float32Array; to: Float32Array; t0: Float64Array; dur: Float32Array; dirty: boolean }>(null);
  /** The fog state, made on first use (in an effect, never during render) from the cells fogged right now. */
  const fogOf = () => {
    if (!fog.current || fog.current.cur.length !== n * n) {
      const start = Float32Array.from(shown, (v) => (v === -2 ? 1 : 0));
      fog.current = { cur: start.slice(), from: start.slice(), to: start.slice(), t0: new Float64Array(n * n), dur: new Float32Array(n * n).fill(1), dirty: true };
    }
    return fog.current;
  };
  const setTarget = (cell: number, to: number, delay: number, dur: number) => {
    const f = fogOf();
    if (f.to[cell] === to) return;
    f.from[cell] = f.cur[cell]; f.to[cell] = to; f.t0[cell] = performance.now() + delay; f.dur[cell] = dur;
  };
  // new cells out of the fog: lift from the side of the settled edge first
  useEffect(() => {
    const isFailedFog = failed && !answer;
    for (let i = 0; i < n * n; i++) {
      const want = isFailedFog ? 1 : celebrate ? 0 : shown[i] === -2 ? 1 : 0;
      const r = Math.floor(i / n), c = i % n;
      const dist = origin ? Math.hypot(c + 1 - origin.x, r + 1 - origin.y) : 0;
      if (celebrate) setTarget(i, want, 500 + dist * 90, 900);
      else if (isFailedFog) setTarget(i, want, dist * 40, 1200);
      else setTarget(i, want, motion ? Math.min(400, dist * 70) : 0, motion ? 760 : 1);
    }
  }, [shown, celebrate, failed]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── fog drawing ──
  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const noiseA = makeNoise(128, 11), noiseB = makeNoise(128, 47);
    const mask = document.createElement('canvas');
    mask.width = mask.height = n + 2;
    const mctx = mask.getContext('2d')!;
    const soft = document.createElement('canvas');
    const SOFT = 10; // px per board unit in the softened mask
    soft.width = soft.height = (n + 2) * SOFT;
    const sctx = soft.getContext('2d')!;
    let W = 0, H = 0, raf = 0, lastDraw = 0, alive = true;
    const resize = () => {
      const box = wrap.getBoundingClientRect();
      W = Math.max(1, Math.round(box.width)); H = Math.max(1, Math.round(box.height));
      canvas.width = W; canvas.height = H;
      fogOf().dirty = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const remask = () => {
      const f = fogOf();
      const img = mctx.createImageData(n + 2, n + 2);
      const at = (r: number, c: number) => f.cur[Math.min(n - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))];
      for (let y = 0; y < n + 2; y++) for (let x = 0; x < n + 2; x++) {
        const inside = x >= 1 && x <= n && y >= 1 && y <= n;
        const v = inside ? f.cur[(y - 1) * n + (x - 1)] : at(y - 1, x - 1) * 0.55;
        img.data[(y * (n + 2) + x) * 4 + 3] = Math.round(v * 255);
      }
      mctx.putImageData(img, 0, 0);
      // a cheap blur: the mask drawn smoothly a few times with small offsets
      sctx.clearRect(0, 0, soft.width, soft.height);
      sctx.imageSmoothingEnabled = true;
      const offs = [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]];
      sctx.globalAlpha = 1 / offs.length * 1.6;
      for (const [dx, dy] of offs) sctx.drawImage(mask, dx, dy, soft.width, soft.height);
      sctx.globalAlpha = 1;
    };
    const frame = (now: number) => {
      if (!alive) return;
      const f = fogOf();
      let animating = false;
      for (let i = 0; i < n * n; i++) {
        if (f.cur[i] === f.to[i]) continue;
        const t = (now - f.t0[i]) / f.dur[i];
        if (t <= 0) { animating = true; continue; }
        f.cur[i] = t >= 1 ? f.to[i] : f.from[i] + (f.to[i] - f.from[i]) * ease(t);
        f.dirty = true; animating = true;
      }
      let any = false;
      for (let i = 0; i < n * n; i++) if (f.cur[i] > 0.001) { any = true; break; }
      // drift at ~30 fps when nothing else moves; still when motion is off
      const due = animating || (motion && now - lastDraw > 33) || f.dirty;
      if (due) {
        if (f.dirty) { remask(); f.dirty = false; }
        lastDraw = now;
        ctx.clearRect(0, 0, W, H);
        if (any) {
          const u = W / D;
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = `rgba(${L.fog.join(',')},${L.fogBase})`;
          ctx.fillRect(0, 0, W, H);
          const t = motion ? now / 1000 : 0;
          for (const [tex, scale, vx, vy, alpha] of [[noiseA, 2.4, 9, 3, 0.75], [noiseB, 1.3, -5, 6, 0.55]] as const) {
            const pat = ctx.createPattern(tex, 'repeat');
            if (!pat) continue;
            const size = u * scale * 3;
            pat.setTransform(new DOMMatrix().translateSelf((t * vx * u * 0.12) % size, (t * vy * u * 0.12) % size).scaleSelf(size / 128, size / 128));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, W, H);
          }
          // a faint cool shade under the bright wisps gives the fog depth
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'destination-in';
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(soft, -u * 0.5, -u * 0.5, (n + 2) * u, (n + 2) * u);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      if (any || animating) raf = requestAnimationFrame(frame);
      else raf = 0;
    };
    const kick = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
    kick();
    const iv = window.setInterval(kick, 250); // wakes the loop after new targets
    return () => { alive = false; cancelAnimationFrame(raf); window.clearInterval(iv); ro.disconnect(); };
  }, [n, look, motion]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── input ──
  const toBoard = (e: React.PointerEvent): Point => {
    const box = wrapRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * D - 0.5, y: ((e.clientY - box.top) / box.height) * D - 0.5 };
  };
  const nearEdge = (p: Point) => {
    let best = -1, dist = 0.42;
    const hr = Math.round(p.y), hc = Math.floor(p.x);
    if (hr >= 0 && hr <= n && hc >= 0 && hc < n && Math.abs(p.y - hr) < dist) { best = hEdge(g, hr, hc); dist = Math.abs(p.y - hr); }
    const vc = Math.round(p.x), vr = Math.floor(p.y);
    if (vc >= 0 && vc <= n && vr >= 0 && vr < n && Math.abs(p.x - vc) < dist) best = vEdge(g, vr, vc);
    return best;
  };
  const open = (e: number) => e >= 0 && known[e] === -1 && !pending.has(e);
  const mark = (): 0 | 1 => (tool === 'cross' ? 0 : 1);
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { if (cands.length) setCands([]); }, [tool]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (cands.some((e) => !open(e))) setCands(cands.filter(open)); });

  const onDown = (e: React.PointerEvent) => {
    onTap?.();
    if (readOnly) return;
    press.current = toBoard(e); last.current = press.current; stroke.current = null;
    if (tool !== 'wind') wrapRef.current?.setPointerCapture?.(e.pointerId);
  };
  const strokeAt = (st: NonNullable<typeof stroke.current>, p: Point) => {
    const edge = nearEdge(p);
    if (edge < 0 || st.seen.has(edge)) return;
    st.seen.add(edge);
    if (open(edge)) st.list.push(edge);
  };
  const onMove = (e: React.PointerEvent) => {
    const start = press.current;
    if (!start || readOnly || tool === 'wind') return;
    const p = toBoard(e);
    if (!stroke.current) {
      if (Math.hypot(p.x - start.x, p.y - start.y) <= 0.45) return;
      stroke.current = { seen: new Set(), list: [] };
      strokeAt(stroke.current, start);
    }
    const from = last.current ?? start;
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 0.15));
    for (let i = 1; i <= steps; i++) strokeAt(stroke.current, { x: from.x + ((p.x - from.x) * i) / steps, y: from.y + ((p.y - from.y) * i) / steps });
    last.current = p;
    setPreview([...stroke.current.list]);
  };
  const onUp = (e: React.PointerEvent) => {
    const start = press.current;
    press.current = null;
    const st = stroke.current;
    stroke.current = null; last.current = null;
    if (st) {
      setPreview(null);
      if (readOnly || !st.list.length) { setCands([]); return; }
      if (tool === 'pencil') { setCands([]); onPencil(st.list.map((x) => [x, pencil.get(st.list[0]) === 1 ? 0 : 1])); return; }
      // safe tap: a drag only marks its edges; a second tap or the confirm button settles them
      if (safeTap) { setCands(st.list.slice(0, 24)); return; }
      setCands([]);
      onCommit(st.list.slice(0, 24).map((x) => [x, mark()]));
      return;
    }
    if (!start || readOnly) return;
    const p = toBoard(e);
    if (Math.hypot(p.x - start.x, p.y - start.y) > 0.45) return;
    if (tool === 'wind') {
      const r = Math.floor(p.y), c = Math.floor(p.x);
      if (r >= 0 && r < n && c >= 0 && c < n) onWind(r * n + c);
      return;
    }
    const edge = nearEdge(start);
    if (!open(edge)) return;
    if (tool === 'pencil') {
      const now = pencil.get(edge) ?? 0;
      onPencil([[edge, now === 0 ? 1 : now === 1 ? 2 : 0]]);
      return;
    }
    if (safeTap && !cands.includes(edge)) { setCands([edge]); return; }
    const list = safeTap ? cands : [edge];
    setCands([]);
    onCommit(list.map((x) => [x, mark()]));
  };

  // ── drawing helpers ──
  const seg = (edge: number) => {
    const { horizontal, r, c } = edgeAt(g, edge);
    const x1 = c + 0.5, y1 = r + 0.5;
    return { x1, y1, x2: horizontal ? x1 + 1 : x1, y2: horizontal ? y1 : y1 + 1, mx: horizontal ? x1 + 0.5 : x1, my: horizontal ? y1 : y1 + 0.5 };
  };
  const cross = (edge: number, color: string, s: number, w: number, key: string, cls?: string) => {
    const { mx, my } = seg(edge);
    return <path key={key} className={cls} d={`M${mx - s} ${my - s}L${mx + s} ${my + s}M${mx + s} ${my - s}L${mx - s} ${my + s}`} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />;
  };

  const lines = known;
  const lineCount = (cell: number) => g.cellEdges[cell].reduce((s, e) => s + (lines[e] === 1 ? 1 : 0), 0);
  // dots with lamps: two settled lines = a lit lamp, one = a lamp waiting for the path to go on
  const degree = g.dotEdges.map((list) => list.reduce((s, e) => s + (known[e] === 1 ? 1 : 0), 0));
  const order = celebrate ? loopOrderOf(n, known) : [];
  const loopPath = (() => {
    if (!order.length) return '';
    const pts: Point[] = [];
    const first = g.ends[order[0]];
    let at = first[0];
    const dotXY = (d: number) => ({ x: (d % (n + 1)) + 0.5, y: Math.floor(d / (n + 1)) + 0.5 });
    pts.push(dotXY(at));
    for (const e of order) { const [a, b] = g.ends[e]; at = a === at ? b : a; pts.push(dotXY(at)); }
    return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('') + 'Z';
  })();
  const insideCells = (() => {
    if (!celebrate) return [];
    const res: number[] = [];
    for (let r = 0; r < n; r++) {
      let inside = false;
      for (let c = 0; c < n; c++) { if (known[vEdge(g, r, c)] === 1) inside = !inside; if (inside) res.push(r * n + c); }
    }
    return res;
  })();
  const ans = failed && answer ? answer : null;
  const flashSeg = flash ? seg(flash.edge) : null;
  const previewSet = preview ? new Set(preview) : null;

  return (
    <div
      ref={wrapRef}
      className={`fog-board relative mx-auto aspect-square w-full touch-none select-none overflow-hidden rounded-[18px] ${readOnly ? '' : tool === 'wind' ? 'cursor-crosshair' : 'cursor-pointer'}`}
      style={{ boxShadow: look === 'night' ? '0 0 0 1px rgba(158,186,222,0.14), 0 24px 70px rgba(0,0,0,0.55), inset 0 0 60px rgba(0,0,0,0.35)' : '0 0 0 1px rgba(60,84,112,0.12), 0 24px 60px rgba(60,84,112,0.18)' }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
      onPointerCancel={() => { press.current = null; stroke.current = null; setPreview(null); }}
      role="img" aria-label={`fog slitherlink ${n}×${n}`}
    >
      {/* layer 1: the lake and the numbers out of the fog */}
      <svg viewBox={`0 0 ${D} ${D}`} className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="fog-lake" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor={L.lake[0]} /><stop offset="1" stopColor={L.lake[1]} /></linearGradient>
          <radialGradient id="fog-inside"><stop offset="0" stopColor={L.glow} stopOpacity="0.42" /><stop offset="1" stopColor={L.glow} stopOpacity="0" /></radialGradient>
        </defs>
        <rect x={0} y={0} width={D} height={D} fill="url(#fog-lake)" />
        {Array.from({ length: n * n }, (_, i) => {
          const r = Math.floor(i / n), c = i % n;
          return <rect key={`t${i}`} x={c + 0.56} y={r + 0.56} width={0.88} height={0.88} rx={0.14} fill={L.tile} stroke={L.tileLine} strokeWidth={0.012} />;
        })}
        {insideCells.map((i, k) => {
          const r = Math.floor(i / n), c = i % n;
          return <rect key={`in${i}`} className="fog-inside" style={{ animationDelay: `${1300 + k * 12}ms` }} x={c + 0.5} y={r + 0.5} width={1} height={1} fill={L.inside} />;
        })}
        {shown.map((v, i) => {
          if (v === -2) return null;
          const r = Math.floor(i / n), c = i % n;
          if (v === -1) return <circle key={`b${i}`} className="fog-num" cx={c + 1} cy={r + 1} r={0.11} fill="none" stroke={L.ripple} strokeWidth={0.025} />;
          const done = !celebrate && lineCount(i) === v;
          return (
            <text key={`n${i}`} className="fog-num" x={c + 1} y={r + 1.035} textAnchor="middle" dominantBaseline="middle"
              fontSize={0.58} fontWeight={700} fontFamily="'Iowan Old Style', 'Palatino Linotype', Georgia, serif"
              fill={done ? L.numDone : L.num} style={{ transition: 'fill 400ms' }}>{v}</text>
          );
        })}
      </svg>

      {/* layer 2: the fog */}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* layer 3: dots, marks and lamps */}
      <svg viewBox={`0 0 ${D} ${D}`} className="pointer-events-none absolute inset-0 h-full w-full">
        {ans && Array.from(ans, (ch, e) => (ch === '1' && known[e] !== 1 ? (() => { const s = seg(e); return <line key={`a${e}`} {...{ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }} stroke={L.answer} strokeWidth={0.07} strokeDasharray="0.12 0.1" strokeLinecap="round" />; })() : null))}
        {/* settled ✕ */}
        {known.map((v, e) => (v === 0 ? cross(e, scars.has(e) ? L.scar : L.cross, 0.075, 0.035, `x${e}`, 'fog-x') : null))}
        {/* pencil */}
        {[...pencil].map(([e, v]) => (known[e] !== -1 || pending.has(e) ? null : v === 2 ? cross(e, L.pencil, 0.06, 0.025, `px${e}`) : (() => {
          const s = seg(e);
          return <line key={`pl${e}`} x1={s.x1 + 0.12} y1={s.y1 + (s.y1 === s.y2 ? 0 : 0.12)} x2={s.x2 - (s.y1 === s.y2 ? 0.12 : 0)} y2={s.y2 - (s.y1 === s.y2 ? 0 : 0.12)} stroke={L.pencil} strokeWidth={0.04} strokeDasharray="0.07 0.07" strokeLinecap="round" />;
        })()))}
        {/* lamp glow under the lines */}
        <g style={{ mixBlendMode: look === 'night' ? 'screen' : 'multiply' }} opacity={look === 'night' ? 1 : 0.55}>
          {known.map((v, e) => {
            if (v !== 1) return null;
            const s = seg(e);
            return <line key={`g${e}`} className="fog-glow" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={scars.has(e) ? L.scar : L.glow} strokeOpacity={celebrate ? 0.5 : 0.24} strokeWidth={celebrate ? 0.42 : 0.3} strokeLinecap="round" />;
          })}
        </g>
        {known.map((v, e) => {
          if (v !== 1) return null;
          const s = seg(e);
          return <line key={`l${e}`} className="fog-line" pathLength={1} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={scars.has(e) && !celebrate ? L.scar : L.core} strokeWidth={0.085} strokeLinecap="round" />;
        })}
        {/* waiting for the server */}
        {[...pending].map(([e, v]) => {
          if (v === 0) return cross(e, L.pending, 0.075, 0.035, `q${e}`, 'fog-pending');
          const s = seg(e);
          return <line key={`q${e}`} className="fog-pending" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={L.pending} strokeWidth={0.075} strokeLinecap="round" strokeDasharray="0.14 0.08" />;
        })}
        {/* the stroke being drawn, and a safe-tap candidate */}
        {[...(previewSet ?? []), ...cands.filter((e) => !previewSet?.has(e))].map((e) => {
          if (tool === 'cross') return cross(e, L.pending, 0.1, 0.05, `c${e}`, 'fog-cand');
          const s = seg(e);
          return <line key={`c${e}`} className="fog-cand" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={tool === 'pencil' ? L.pencil : L.pending} strokeWidth={0.16} strokeOpacity={0.55} strokeLinecap="round" />;
        })}
        {/* dots; a dot on the path carries a lamp */}
        {degree.map((k, d) => {
          const x = (d % (n + 1)) + 0.5, y = Math.floor(d / (n + 1)) + 0.5;
          if (k === 0) return <circle key={`d${d}`} cx={x} cy={y} r={0.055} fill={L.dot} opacity={0.9} />;
          return (
            <g key={`d${d}`}>
              <circle cx={x} cy={y} r={k === 2 ? 0.2 : 0.16} fill={L.glow} opacity={look === 'night' ? 0.22 : 0.16} className={k === 1 ? 'fog-flicker' : undefined} />
              <circle cx={x} cy={y} r={k === 2 ? 0.075 : 0.065} fill={L.core} />
            </g>
          );
        })}
        {/* a wrong move cracks and shakes */}
        {flashSeg && <g key={flash!.key} className="fog-wrong">
          <line x1={flashSeg.x1} y1={flashSeg.y1} x2={flashSeg.x2} y2={flashSeg.y2} stroke={L.scar} strokeWidth={0.16} strokeLinecap="round" opacity={0.85} />
          <circle cx={flashSeg.mx} cy={flashSeg.my} r={0.32} fill="none" stroke={L.scar} strokeWidth={0.03} />
        </g>}
        {/* the clear: a light runs once round the loop */}
        {celebrate && loopPath && <>
          <path d={loopPath} fill="none" stroke={L.core} strokeWidth={0.05} strokeLinejoin="round" className="fog-loop-lit" pathLength={1} />
          <g>
            <animateMotion dur={`${Math.max(1.2, order.length * 0.035)}s`} repeatCount="1" path={loopPath} fill="freeze" />
            <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.85;1" dur={`${Math.max(1.2, order.length * 0.035)}s`} fill="freeze" />
            <circle r={0.45} fill={L.glow} opacity={0.3} />
            <circle r={0.15} fill={L.core} />
          </g>
        </>}
      </svg>
    </div>
  );
}
