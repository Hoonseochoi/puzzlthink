"use client";

// 퍼즐 스너그: the board and the tray, and every way to move a piece. No buttons for turning:
//   touch — drag to move; a tap turns the piece a quarter clockwise around the ball you touched; a quick flick up or
//           down on a piece mirrors it (top↔bottom; left↔right when that would look the same); while dragging, a tap
//           with a second finger turns the piece in your hand.
//   mouse — drag; wheel turns (down clockwise, up back); right-click mirrors (the piece in hand too); R / F while
//           dragging or pointing at a piece. A focused piece also takes R / F, and Escape sends it back to the tray.
// A drop near a spot where the piece fits snaps to the nearest such spot; anywhere else sends it back to the tray.
// Every change on the board is logged as a step (src/lib/snug.ts Step) for the server's replay.
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import { createPortal } from 'react-dom';
import {
  cellsOf, distinctOrients, fits, keyOf, occupancy, orientOf, parseBoard, pieceIndex, replay, solved as isSolved, turnRaw,
  type Cell, type Letter, type Placed, type Step,
} from '@/lib/snug';
import { BoardPane, PieceGlyph, SnugDefs } from './SnugArt';
import { sfx } from './snugSound';

export type SnugCtl = { hint: () => boolean; clear: () => void };
type At = { r: number; c: number };
type PState = { o: number; at: At | null };
type Anim = { kind: 'spin' | 'spinBack' | 'flipV' | 'flipH' | 'wiggle' | 'land' | 'pop'; ox: number; oy: number; k: number };
type Drag = {
  sx?: number; sy?: number; id: number; p: Letter; o: number; grab: Cell; from: 'tray' | 'board'; x0: number; y0: number; t0: number;
  moved: boolean; touch: boolean; samples: { x: number; y: number; t: number }[]; lift: number;
};
type Ghost = { p: Letter; o: number; r: number; c: number; alt: boolean };

// Read in event handlers only (step times, taps, flicks), never while drawing.
const clockNow = () => performance.now();
const dims = (cs: readonly Cell[]) => ({ h: Math.max(...cs.map(([r]) => r)) + 1, w: Math.max(...cs.map(([, c]) => c)) + 1 });
const nearestBall = (cs: readonly Cell[], fr: number, fc: number): Cell => {
  let best = cs[0], bd = Infinity;
  for (const cl of cs) { const d = (cl[0] + 0.5 - fr) ** 2 + (cl[1] + 0.5 - fc) ** 2; if (d < bd) { bd = d; best = cl; } }
  return best;
};

export default function SnugPlay({ board, pieces, answer, easy = false, locked = false, clock, sound = true, onSolved, onPlaced, onSteps, initialSteps, ctl, gid = 'psp', maxCell = 54, labels }: {
  board: string; pieces: string; answer?: string | null; easy?: boolean; locked?: boolean;
  /** clockNow() value that step times count from */
  clock: number; sound?: boolean;
  onSolved: (steps: Step[]) => void; onPlaced?: (count: number, total: number) => void;
  /** Every change on the board, with the whole log so far (a 대결 sends it to the server). */
  onSteps?: (steps: Step[]) => void;
  /** A log to start from (a 대결 reopened after a reload): the pieces go where it left them. */
  initialSteps?: Step[];
  ctl?: Ref<SnugCtl>; gid?: string; maxCell?: number;
  labels: { tray: string; board: string; piece: (p: Letter) => string };
}) {
  const b = useMemo(() => parseBoard(board)!, [board]);
  const n = b.n;
  const loose = useMemo(() => pieces.split('') as Letter[], [pieces]);
  const trayOrder = useMemo(() => [...loose].reverse(), [loose]);
  const initial = useMemo<Record<string, PState>>(() => {
    const placed = initialSteps?.length ? replay(board, pieces, initialSteps)?.placed ?? {} : {};
    return Object.fromEntries(loose.map((p) => { const v = placed[p]; return [p, v ? { o: v.o, at: { r: v.r, c: v.c } } : { o: 0, at: null }]; }));
    // the starting log is read once, when the board is first drawn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loose]);
  const [ps, setPs] = useState<Record<string, PState>>(initial);
  const psRef = useRef(initial);
  const [anim, setAnim] = useState<Record<string, Anim>>({});
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const ghostRef = useRef<Ghost | null>(null);
  const [hinted, setHinted] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(false);
  const steps = useRef<Step[]>(initialSteps?.slice() ?? []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const hover = useRef<Letter | null>(null);
  const second = useRef<{ id: number; t: number; x: number; y: number } | null>(null);
  const animK = useRef(0);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cell = Math.max(24, Math.min(maxCell, Math.floor((width || 340) / n)));
  const tcell = Math.max(15, Math.min(26, Math.round(cell * 0.5)));
  const cellRef = useRef(cell);
  useEffect(() => { cellRef.current = cell; }, [cell]);

  const placedOf = (s: Record<string, PState>): Placed => {
    const out: Placed = {};
    for (const p of loose) { const v = s[p]; if (v?.at) out[p] = { o: v.o, r: v.at.r, c: v.at.c }; }
    return out;
  };
  const occFor = (s: Record<string, PState>) => occupancy(b, placedOf(s));
  const live = !locked && !done;

  const kick = (p: Letter, kind: Anim['kind'], ox = 0, oy = 0) => {
    animK.current += 1;
    const k = animK.current;
    setAnim((a) => ({ ...a, [p]: { kind, ox, oy, k } }));
  };

  /** Sets the pieces' state, logs what changed on the board, and checks for a full board. */
  const apply = (next: Record<string, PState>) => {
    const prev = psRef.current;
    const t = Math.max(0, Math.round(clockNow() - clock));
    for (const p of loose) {
      const a = prev[p], z = next[p];
      if (a === z) continue;
      const pi = pieceIndex(p);
      if (z.at && (!a.at || a.at.r !== z.at.r || a.at.c !== z.at.c || a.o !== z.o)) steps.current.push([1, pi, z.at.r * n + z.at.c, z.o, t]);
      else if (!z.at && a.at) steps.current.push([0, pi, 0, 0, t]);
    }
    psRef.current = next;
    setPs(next);
    onSteps?.(steps.current.slice());
    const placed = placedOf(next);
    onPlaced?.(Object.keys(placed).length, loose.length);
    if (isSolved(b, pieces, placed)) {
      setDone(true);
      if (sound) sfx('win');
      onSolved(steps.current.slice());
    }
  };

  /** Nearest spot within `rad` cells of fractional anchor (fr, fc) where p fits in orientation o. */
  const nearest = (s: Record<string, PState>, p: Letter, o: number, fr: number, fc: number, rad: number): At | null => {
    const occ = occFor(s);
    let best: At | null = null, bd = Infinity;
    for (let r = Math.floor(fr - rad); r <= Math.ceil(fr + rad); r++) for (let c = Math.floor(fc - rad); c <= Math.ceil(fc + rad); c++) {
      const d = Math.hypot(r - fr, c - fc);
      if (d > rad || d >= bd) continue;
      if (fits(b, occ, p, o, r, c)) { best = { r, c }; bd = d; }
    }
    return best;
  };

  /** Turns piece p ('cw', 'ccw', 'flip') around its ball `pivot`; a piece on the board stays put if it still fits there
   *  (or one cell off), else goes back to the tray. Returns the new orientation and where the pivot ball is now. */
  const turn = (p: Letter, how: 'cw' | 'ccw' | 'flip', pivot: Cell, onBoard = true): { o: number; pivot: Cell } => {
    const s = psRef.current[p];
    const cur = cellsOf(p, s.o);
    let raw: Cell[]; let piv: Cell; let kind: Anim['kind'];
    if (how === 'flip') {
      raw = turnRaw(cur, 'flipV'); piv = turnRaw([pivot], 'flipV')[0]; kind = 'flipV';
      if (keyOf(raw) === keyOf(cur)) { raw = turnRaw(cur, 'flipH'); piv = turnRaw([pivot], 'flipH')[0]; kind = 'flipH'; }
    } else {
      raw = cur; piv = pivot;
      for (let k = 0; k < (how === 'cw' ? 1 : 3); k++) { piv = turnRaw([piv], 'cw')[0]; raw = turnRaw(raw, 'cw'); }
      kind = how === 'cw' ? 'spin' : 'spinBack';
    }
    const mr = Math.min(...raw.map(([r]) => r)), mc = Math.min(...raw.map(([, c]) => c));
    const np: Cell = [piv[0] - mr, piv[1] - mc];
    const o2 = orientOf(p, raw);
    if (keyOf(raw) === keyOf(cur)) kind = 'wiggle';
    if (sound) sfx(kind === 'wiggle' ? 'tick' : how === 'flip' ? 'flip' : 'turn');
    if (!onBoard) return { o: o2, pivot: np };
    const next = { ...psRef.current };
    if (s.at) {
      const br = s.at.r + pivot[0], bc = s.at.c + pivot[1];
      const want = { r: br - np[0], c: bc - np[1] };
      const spot = nearest(psRef.current, p, o2, want.r, want.c, 1.01);
      next[p] = { o: o2, at: spot };
      if (spot && (spot.r !== want.r || spot.c !== want.c)) kind = 'land';
      if (!spot) kind = 'pop';
    } else next[p] = { o: o2, at: null };
    apply(next);
    kick(p, kind, (np[1] + 0.5), (np[0] + 0.5));
    return { o: o2, pivot: np };
  };

  // ── dragging ──
  const floatAt = (d: Drag, x: number, y: number) => {
    const el = floatRef.current; if (!el) return;
    const c = cellRef.current;
    el.style.transform = `translate(${x - (d.grab[1] + 0.5) * c}px, ${y - (d.grab[0] + 0.5) * c - d.lift}px)`;
  };
  const target = (d: Drag, x: number, y: number): Ghost | null => {
    const br = boardRef.current?.getBoundingClientRect(); if (!br) return null;
    const c = cellRef.current;
    const fx = x - (d.grab[1] + 0.5) * c - br.left, fy = y - (d.grab[0] + 0.5) * c - d.lift - br.top;
    const fr = fy / c, fc = fx / c;
    const s = psRef.current;
    const spot = nearest(s, d.p, d.o, fr, fc, 1.05);
    if (spot) return { p: d.p, o: d.o, r: spot.r, c: spot.c, alt: false };
    if (!easy) return null;
    // easy mode: another orientation that fits around the same place (bounding boxes centred alike)
    const cur = dims(cellsOf(d.p, d.o));
    const cr = fr + cur.h / 2, cc = fc + cur.w / 2;
    let best: Ghost | null = null, bd = Infinity;
    for (const o of distinctOrients(d.p)) {
      if (o === d.o) continue;
      const dm = dims(cellsOf(d.p, o));
      const sp = nearest(s, d.p, o, cr - dm.h / 2, cc - dm.w / 2, 1.3);
      if (!sp) continue;
      const dd = Math.hypot(sp.r + dm.h / 2 - cr, sp.c + dm.w / 2 - cc);
      if (dd < bd) { bd = dd; best = { p: d.p, o, r: sp.r, c: sp.c, alt: true }; }
    }
    return best;
  };
  const setG = (g: Ghost | null) => {
    const a = ghostRef.current;
    if (a?.p === g?.p && a?.o === g?.o && a?.r === g?.r && a?.c === g?.c) return;
    ghostRef.current = g; setGhost(g);
  };

  /** Lets go of whatever is in hand; the piece stays where it was before the drag. */
  const dropDrag = () => { dragRef.current = null; setG(null); setDrag(null); };

  const onDown = (e: React.PointerEvent<HTMLDivElement>, p: Letter, from: 'tray' | 'board', unit: number) => {
    if (!live || e.button !== 0) return;
    // a first finger, or the same mouse, going down again means the drag before it ended without telling us
    if (dragRef.current) { if (!e.isPrimary) return; dropDrag(); }
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const s = psRef.current[p];
    const cs = cellsOf(p, s.o);
    const grab = nearestBall(cs, (e.clientY - rect.top) / unit, (e.clientX - rect.left) / unit);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* optional */ }
    const touch = e.pointerType !== 'mouse';
    dragRef.current = {
      id: e.pointerId, p, o: s.o, grab, from, x0: e.clientX, y0: e.clientY, t0: clockNow(), moved: false, touch,
      samples: [{ x: e.clientX, y: e.clientY, t: clockNow() }], lift: touch ? cellRef.current * 0.85 : 0,
    };
  };
  const onMove = (e: PointerEvent) => {
    const d = dragRef.current; if (!d || e.pointerId !== d.id) return;
    // the left button is up already (another one is still down, or the release never reached the page)
    if (!d.touch && !(e.buttons & 1)) { finish(e); return; }
    const now = clockNow();
    d.samples.push({ x: e.clientX, y: e.clientY, t: now });
    if (d.samples.length > 8) d.samples.shift();
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < (d.touch ? 9 : 4)) return;
      d.moved = true;
      if (sound) sfx('grab');
      setDrag({ ...d, sx: e.clientX, sy: e.clientY });
    }
    floatAt(d, e.clientX, e.clientY);
    setG(target(d, e.clientX, e.clientY));
  };
  const finish = (e: PointerEvent, cancel = false) => {
    const d = dragRef.current; if (!d || e.pointerId !== d.id) return;
    dragRef.current = null;
    const dt = clockNow() - d.t0, dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    const g = ghostRef.current;
    setG(null);
    setDrag(null);
    if (cancel) return;
    const s = psRef.current[d.p];
    if (!d.moved) {
      if (dt < 450) turn(d.p, 'cw', d.grab);
      return;
    }
    // a quick vertical flick mirrors the piece where it was
    const c = cellRef.current;
    let vmax = 0;
    for (let i = 1; i < d.samples.length; i++) { const a = d.samples[i - 1], z = d.samples[i]; vmax = Math.max(vmax, Math.abs(z.y - a.y) / Math.max(1, z.t - a.t)); }
    // … and so does a longer or slower one that was still moving fast when it was let go, away from any spot it fits
    const end = d.samples[d.samples.length - 1], from = d.samples.find((q) => end.t - q.t <= 80) ?? end;
    const vend = clockNow() - end.t <= 60 && end.t > from.t ? Math.abs(end.y - from.y) / (end.t - from.t) : 0;
    const upright = Math.abs(dy) >= 1.6 * Math.abs(dx);
    if (upright && ((dt <= 320 && Math.abs(dy) >= 18 && Math.abs(dy) <= 2.6 * c && vmax >= 0.35)
      || (!g && dt <= 480 && Math.abs(dy) >= 14 && Math.abs(dy) <= 4 * c && vend >= 0.5))) {
      turn(d.p, 'flip', d.grab);
      return;
    }
    const next = { ...psRef.current };
    if (g) {
      next[d.p] = { o: g.o, at: { r: g.r, c: g.c } };
      apply(next);
      kick(d.p, 'land');
      if (sound) sfx('snap');
      try { if (d.touch) navigator.vibrate?.(6); } catch { /* optional */ }
    } else {
      if (s.at || s.o !== d.o) { next[d.p] = { o: d.o, at: null }; apply(next); }
      kick(d.p, 'pop');
      if (sound) sfx('back');
    }
  };

  const lastWheel = useRef(0);
  const turnInHand = (how: 'cw' | 'ccw' | 'flip') => {
    const d = dragRef.current; if (!d) return;
    const r = turnFloating(d, how);
    d.o = r.o; d.grab = r.pivot;
    const last = d.samples[d.samples.length - 1];
    setDrag({ ...d, sx: last.x, sy: last.y });
    floatAt(d, last.x, last.y);
    setG(target(d, last.x, last.y));
  };
  const turnFloating = (d: Drag, how: 'cw' | 'ccw' | 'flip') => {
    // turn the orientation in hand without touching the board (the piece is lifted)
    const save = psRef.current[d.p];
    psRef.current = { ...psRef.current, [d.p]: { o: d.o, at: save.at } };
    const r = turn(d.p, how, d.grab, false);
    psRef.current = { ...psRef.current, [d.p]: save };
    animK.current += 1;
    setAnim((a) => ({ ...a, [d.p + '*']: { kind: how === 'flip' ? 'flipV' : how === 'cw' ? 'spin' : 'spinBack', ox: r.pivot[1] + 0.5, oy: r.pivot[0] + 0.5, k: animK.current } }));
    return r;
  };
  // The drag is followed on the window, not on the piece: a piece that leaves the board in the middle of a drag takes
  // its own listeners with it, and the release would never be heard (the piece stuck to the pointer).
  useEffect(() => {
    const cancel = (e: PointerEvent) => finish(e, true);
    const up = (e: PointerEvent) => finish(e);
    // right-click (or control-click) with a piece in hand mirrors that piece, wherever the pointer is
    const menu = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      e.preventDefault();
      if (d.touch) return;
      e.stopPropagation();
      if (d.moved) turnInHand('flip');
      else { dropDrag(); turn(d.p, 'flip', d.grab); }
    };
    const blur = () => { if (dragRef.current) dropDrag(); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('contextmenu', menu, true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('contextmenu', menu, true);
      window.removeEventListener('blur', blur);
    };
  });
  // given up, time up or solved with a piece in hand: it does not stay on the screen
  useEffect(() => { if (!live && dragRef.current) dropDrag(); });
  // a second finger's tap while dragging turns the piece in hand; the wheel turns; R / F
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d && d.moved && e.pointerId !== d.id) second.current = { id: e.pointerId, t: clockNow(), x: e.clientX, y: e.clientY };
    };
    const up = (e: PointerEvent) => {
      const s2 = second.current, d = dragRef.current;
      if (!s2 || e.pointerId !== s2.id) return;
      second.current = null;
      if (!d || clockNow() - s2.t > 350 || Math.hypot(e.clientX - s2.x, e.clientY - s2.y) > 24) return;
      turnInHand('cw');
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); };
  });
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const wheel = (e: WheelEvent) => {
      const d = dragRef.current;
      const p = d?.p ?? hover.current;
      if (!p || !live) return;
      e.preventDefault();
      const now = clockNow();
      if (now - lastWheel.current < 140 || Math.abs(e.deltaY) < 2) return;
      lastWheel.current = now;
      const how = e.deltaY > 0 ? 'cw' : 'ccw';
      if (d) turnInHand(how);
      else { const s = psRef.current[p]; const cs = cellsOf(p, s.o); turn(p, how, cs[Math.floor(cs.length / 2)]); }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!live || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'r' && k !== 'f' && k !== 'escape') return;
      const d = dragRef.current;
      const focused = (document.activeElement as HTMLElement | null)?.dataset?.snugPiece as Letter | undefined;
      const p = d?.p ?? hover.current ?? focused;
      if (!p || !loose.includes(p)) return;
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) return;
      e.preventDefault();
      if (k === 'escape') { if (!d && psRef.current[p].at) { apply({ ...psRef.current, [p]: { o: psRef.current[p].o, at: null } }); kick(p, 'pop'); } return; }
      if (d) { turnInHand(k === 'r' ? 'cw' : 'flip'); return; }
      const cs = cellsOf(p, psRef.current[p].o);
      turn(p, k === 'r' ? 'cw' : 'flip', cs[Math.floor(cs.length / 2)]);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  // ── hints and clearing (the parent's buttons) ──
  useImperativeHandle(ctl, () => ({
    hint: () => {
      if (!answer || !live) return false;
      const s = psRef.current;
      const cellsIn = (p: Letter) => { const out: number[] = []; for (let i = 0; i < n * n; i++) if (answer[i] === p) out.push(i); return out; };
      const right = (p: Letter) => { const v = s[p]; if (!v.at) return false; return cellsOf(p, v.o).map(([r, c]) => (v.at!.r + r) * n + v.at!.c + c).sort((x, y) => x - y).join() === cellsIn(p).join(); };
      const wrong = [...loose].reverse().find((p) => !right(p));
      if (!wrong) return false;
      const want = cellsIn(wrong);
      let at: { o: number; r: number; c: number } | null = null;
      for (let o = 0; o < 8 && !at; o++) {
        const sh = cellsOf(wrong, o);
        const r0 = Math.floor(want[0] / n) - sh[0][0], c0 = (want[0] % n) - sh[0][1];
        const got = sh.map(([r, c]) => (r0 + r) * n + c0 + c).sort((x, y) => x - y).join();
        if (got === want.join()) at = { o, r: r0, c: c0 };
      }
      if (!at) return false;
      const next = { ...s };
      const occ = occFor(s);
      for (const i of want) { const q = occ[i] as Letter; if (q && q !== wrong && loose.includes(q)) next[q] = { o: s[q].o, at: null }; }
      next[wrong] = { o: at.o, at: { r: at.r, c: at.c } };
      apply(next);
      kick(wrong, 'land');
      setHinted((h) => new Set(h).add(wrong));
      return true;
    },
    clear: () => {
      if (!live) return;
      const next: Record<string, PState> = {};
      for (const p of loose) next[p] = { o: psRef.current[p].o, at: null };
      apply(next);
    },
  }));

  const side = n * cell;
  const fixedCells = useMemo(() => {
    const m = new Map<Letter, Cell[]>();
    for (let i = 0; i < n * n; i++) { const ch = board[i]; if (ch >= 'a' && ch <= 'u') { const a = m.get(ch as Letter) ?? []; a.push([Math.floor(i / n), i % n]); m.set(ch as Letter, a); } }
    return [...m];
  }, [board, n]);

  const animStyle = (a: Anim | undefined, unit: number): React.CSSProperties | undefined =>
    a ? { transformOrigin: `${a.ox * unit}px ${a.oy * unit}px` } : undefined;
  const animClass = (a: Anim | undefined) => (a ? `ps-a-${a.kind}` : '');

  const pieceBox = (p: Letter, o: number, unit: number, extra: string, style?: React.CSSProperties, fixed = false) => {
    const cs = cellsOf(p, o);
    const { h, w } = dims(cs);
    return (
      <svg width={w * unit} height={h * unit} viewBox={`0 0 ${w * unit} ${h * unit}`} className={`ps-piece-svg block overflow-visible ${extra}`} style={style}>
        <PieceGlyph p={p} cells={cs} cell={unit} gid={gid} fixed={fixed} />
        {/* only the piece's own cells take the pointer (globals.css .ps-hit), so the empty corners of an L or a T never
            hide the piece under them */}
        {cs.map(([r, c]) => <rect key={`${r},${c}`} className="ps-hit" x={c * unit} y={r * unit} width={unit} height={unit} fill="transparent" />)}
      </svg>
    );
  };

  return (
    <div ref={wrapRef} className="ps-play relative w-full select-none" data-done={done ? '1' : undefined}>
      <svg width="0" height="0" className="absolute" aria-hidden><SnugDefs gid={gid} /></svg>
      {/* board */}
      <div ref={boardRef} className="ps-board relative mx-auto" style={{ width: side, height: side }} role="group" aria-label={labels.board}>
        <svg width={side} height={side} viewBox={`0 0 ${side} ${side}`} className="ps-pane absolute inset-0 overflow-visible" aria-hidden>
          <BoardPane board={board} n={n} cell={cell} gid={gid} />
          {fixedCells.map(([p, cs]) => <PieceGlyph key={p} p={p} cells={cs} cell={cell} gid={gid} fixed />)}
        </svg>
        {ghost && (
          <div className={`ps-ghost pointer-events-none absolute ${ghost.alt ? 'ps-ghost-alt' : ''}`} style={{ left: ghost.c * cell, top: ghost.r * cell }}>
            {pieceBox(ghost.p, ghost.o, cell, '')}
          </div>
        )}
        {loose.map((p) => {
          const s = ps[p];
          if (!s.at) return null;
          const lifted = drag?.p === p && drag.moved;
          const a = anim[p];
          return (
            <div key={p} data-snug-piece={p} tabIndex={live ? 0 : -1} aria-label={labels.piece(p)}
              className={`ps-piece absolute ${lifted ? 'opacity-0' : ''} ${hinted.has(p) ? 'ps-hinted' : ''}`}
              style={{ left: s.at.c * cell, top: s.at.r * cell, touchAction: 'none' }}
              onPointerDown={(e) => onDown(e, p, 'board', cell)}
              onPointerEnter={() => { hover.current = p; }} onPointerLeave={() => { if (hover.current === p) hover.current = null; }}
              onContextMenu={(e) => { e.preventDefault(); if (!live) return; const rect = e.currentTarget.getBoundingClientRect(); turn(p, 'flip', nearestBall(cellsOf(p, s.o), (e.clientY - rect.top) / cell, (e.clientX - rect.left) / cell)); }}>
              <div key={a?.k ?? 0} className={animClass(a)} style={animStyle(a, cell)}>{pieceBox(p, s.o, cell, '')}</div>
            </div>
          );
        })}
      </div>
      {/* tray */}
      <div className="ps-tray mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[22px] border border-white/10 bg-[#0a0d2c]/70 px-2.5 py-3" role="group" aria-label={labels.tray}>
        {trayOrder.map((p) => {
          const s = ps[p];
          const cs = cellsOf(p, s.o);
          const { h, w } = dims(cs);
          const away = !!s.at;
          const lifted = drag?.p === p && drag.moved;
          const a = anim[p];
          return (
            <div key={p} className="relative flex items-center justify-center p-1" style={{ minWidth: tcell * 2 + 8, minHeight: tcell * 2 + 8 }}>
              {away ? (
                <div className="opacity-[0.14] grayscale">{pieceBox(p, s.o, tcell, '')}</div>
              ) : (
                <div data-snug-piece={p} tabIndex={live ? 0 : -1} aria-label={labels.piece(p)}
                  className={`ps-piece ps-tray-piece relative ${lifted ? 'opacity-0' : ''} ${!live ? 'opacity-60' : ''}`} style={{ width: w * tcell, height: h * tcell, touchAction: 'none' }}
                  onPointerDown={(e) => onDown(e, p, 'tray', tcell)}
                  onPointerEnter={() => { hover.current = p; }} onPointerLeave={() => { if (hover.current === p) hover.current = null; }}
                  onContextMenu={(e) => { e.preventDefault(); if (!live) return; const rect = e.currentTarget.getBoundingClientRect(); turn(p, 'flip', nearestBall(cs, (e.clientY - rect.top) / tcell, (e.clientX - rect.left) / tcell)); }}>
                  <div key={a?.k ?? 0} className={animClass(a)} style={animStyle(a, tcell)}>{pieceBox(p, s.o, tcell, '')}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {/* the piece in hand */}
      {drag?.moved && typeof document !== 'undefined' && createPortal(
        <div ref={floatRef} className="ps-float pointer-events-none fixed left-0 top-0 z-[80]" aria-hidden
          style={{ transform: `translate(${(drag.sx ?? -999) - (drag.grab[1] + 0.5) * cell}px, ${(drag.sy ?? -999) - (drag.grab[0] + 0.5) * cell - drag.lift}px)` }}>
          <div className="ps-lift">
            {(() => { const a = anim[drag.p + '*']; return <div key={a?.k ?? 0} className={animClass(a)} style={animStyle(a, cell)}>{pieceBox(drag.p, drag.o, cell, '')}</div>; })()}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
