"use client";

// 주차장 뺏기: the lot. Vehicles follow the finger along their lane (transform only, no React render while dragging),
// snap to a bay on release, and give a little spring when they hit something. Any change of the board from outside
// (undo, restart, a replay step) slides the vehicles that moved from where they were (FLIP), so every change is a motion.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { EXIT_ROW, N, TARGET, parse, reach, type Move, type Vehicle } from '@/lib/parking';
import { LOOKS, ParkDefs, PillarArt, VehicleArt, type ParkLook } from './VehicleArt';

// Layout in units: 100 per bay, a wall of M around the lot, and EXT of road outside the exit on the right.
const M = 26, EXT = 44;
const W = N * 100 + 2 * M + EXT, H = N * 100 + 2 * M;
const pctX = (u: number) => `${(u / W) * 100}%`;
const pctY = (u: number) => `${(u / H) * 100}%`;

export type ParkingBoardProps = {
  board: string;
  look: ParkLook;
  motion: boolean;
  readOnly?: boolean;
  /** A move the player made by dragging (or with the arrow keys). */
  onMove?: (m: Move) => void;
  /** Any touch on the lot (to unlock audio, start a clock …). */
  onTouch?: () => void;
  /** A suggested move: the vehicle pulses and its destination is outlined. */
  hint?: Move | null;
  /** The red car drives out through the exit and the gate lifts. */
  exiting?: boolean;
  /** Labels for screen readers. */
  label: string;
  vehicleLabel: (v: Vehicle) => string;
};

type Drag = { v: Vehicle; el: HTMLDivElement; id: number; x: number; y: number; lo: number; hi: number; cell: number; f: number; hit: boolean; moved: boolean };

/** Rubber band past the end of the lane: at most a third of a bay, harder the further it goes. */
function band(d: number, lo: number, hi: number) {
  if (d > hi) return hi + (1 - 1 / ((d - hi) * 1.6 + 1)) * 0.32;
  if (d < lo) return lo - (1 - 1 / ((lo - d) * 1.6 + 1)) * 0.32;
  return d;
}

/** Where a drag lands: past 0.35 of a bay counts as the next bay (a short flick still moves). */
const landing = (f: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.sign(f) * Math.floor(Math.abs(f) + 0.65)));

const shift = (v: Vehicle, px: number) => (px ? (v.horiz ? `translate3d(${px}px,0,0)` : `translate3d(0,${px}px,0)`) : '');

export default function ParkingBoard({ board, look, motion, readOnly = false, onMove, onTouch, hint = null, exiting = false, label, vehicleLabel }: ParkingBoardProps) {
  const L = LOOKS[look];
  const vehicles = useMemo(() => parse(board) ?? [], [board]);
  const pillars = useMemo(() => Array.from(board).flatMap((ch, i) => (ch === '#' ? [i] : [])), [board]);
  const box = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLDivElement>());
  const drag = useRef<Drag | null>(null);
  /** Offsets (px) left over from a drop, keyed by vehicle: the slide into the bay starts there. */
  const pending = useRef(new Map<string, number>());
  const prev = useRef(new Map<string, number>());
  const boardRef = useRef(board);
  useEffect(() => { boardRef.current = board; }, [board]);

  const cellPx = () => (box.current ? (box.current.getBoundingClientRect().width * 100) / W : 50);

  // FLIP: every vehicle whose place changed slides from where it was drawn last.
  useLayoutEffect(() => {
    const cell = cellPx();
    for (const v of vehicles) {
      const el = els.current.get(v.id);
      const was = prev.current.get(v.id);
      const left = pending.current.get(v.id);
      pending.current.delete(v.id);
      if (!el || (left === undefined && (was === undefined || was === v.pos))) continue;
      const from = left ?? ((was ?? v.pos) - v.pos) * cell;
      if (!motion || !from) { el.style.transition = 'none'; el.style.transform = ''; continue; }
      el.style.transition = 'none';
      el.style.transform = shift(v, from);
      void el.offsetWidth; // apply the start before the transition
      const dist = Math.min(4, Math.abs(from) / cell);
      el.style.transition = `transform ${Math.round(170 + 55 * dist)}ms cubic-bezier(.2,1.18,.32,1)`;
      el.style.transform = '';
    }
    prev.current = new Map(vehicles.map((v) => [v.id, v.pos]));
  }, [vehicles, motion]);

  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* optional */ } };

  const down = (e: React.PointerEvent<HTMLDivElement>, v: Vehicle) => {
    onTouch?.();
    if (readOnly || drag.current || e.button > 0) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const [lo, hi] = reach(boardRef.current, v);
    drag.current = { v, el, id: e.pointerId, x: e.clientX, y: e.clientY, lo, hi, cell: cellPx(), f: 0, hit: false, moved: false };
    el.style.transition = 'none';
    el.dataset.lift = '1';
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const raw = ((d.v.horiz ? e.clientX - d.x : e.clientY - d.y) / d.cell);
    const f = motion ? band(raw, d.lo, d.hi) : Math.max(d.lo, Math.min(d.hi, raw));
    if ((raw > d.hi + 0.05 || raw < d.lo - 0.05) && !d.hit) { d.hit = true; buzz(8); }
    if (raw <= d.hi && raw >= d.lo) d.hit = false;
    if (Math.abs(raw) > 0.08) d.moved = true;
    d.f = f;
    d.el.style.transform = shift(d.v, f * d.cell);
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete d.el.dataset.lift;
    const to = e.type === 'pointercancel' ? 0 : landing(d.f, d.lo, d.hi);
    if (to !== 0) {
      pending.current.set(d.v.id, (d.f - to) * d.cell);
      buzz(6);
      onMove?.({ id: d.v.id, d: to });
      return;
    }
    // back to its bay with a spring (blocked, or not far enough)
    d.el.style.transition = motion ? 'transform 320ms cubic-bezier(.3,1.7,.45,1)' : 'none';
    d.el.style.transform = '';
  };
  const key = (e: React.KeyboardEvent<HTMLDivElement>, v: Vehicle) => {
    if (readOnly) return;
    const back = v.horiz ? 'ArrowLeft' : 'ArrowUp', fwd = v.horiz ? 'ArrowRight' : 'ArrowDown';
    if (e.key !== back && e.key !== fwd) return;
    e.preventDefault();
    const [lo, hi] = reach(boardRef.current, v);
    const to = e.key === fwd ? (e.shiftKey ? hi : Math.min(1, hi)) : (e.shiftKey ? lo : Math.max(-1, lo));
    if (to) onMove?.({ id: v.id, d: to });
  };

  // the hint's ghost: where the suggested vehicle would land
  const ghost = hint ? vehicles.find((v) => v.id === hint.id) : undefined;
  const exitY = M + EXIT_ROW * 100;

  return (
    <div ref={box} role="group" aria-label={label} className="pk-lot relative w-full select-none overflow-hidden" style={{ aspectRatio: `${W} / ${H}`, borderRadius: '5.5% / 5.8%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <ParkDefs />
        <defs>
          <pattern id={`pk-grain-${look}`} width="9" height="9" patternUnits="userSpaceOnUse">
            <rect width="9" height="9" fill={L.floor} /><circle cx="2" cy="3" r="0.9" fill={L.grain} /><circle cx="6.5" cy="7" r="0.7" fill={L.grain} /><circle cx="7" cy="1.5" r="0.5" fill={L.grain} />
          </pattern>
          <pattern id="pk-stripe" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="16" height="16" fill="#f4f1ea" /><rect width="8" height="16" fill="#e5484d" />
          </pattern>
        </defs>
        {/* walls, the road outside the exit, the floor */}
        <rect x="0" y="0" width={W - EXT} height={H} rx="30" fill={L.wall} stroke={L.wallEdge} strokeWidth="3" />
        <rect x={W - EXT - 8} y={exitY - 12} width={EXT + 8} height="124" fill={L.curb} />
        <rect x={M} y={M} width={N * 100} height={N * 100} rx="8" fill={`url(#pk-grain-${look})`} />
        <rect x={M + N * 100 - 4} y={exitY + 4} width={M + EXT + 4} height="92" fill={`url(#pk-grain-${look})`} />
        <path d={`M${W - EXT + 6} ${exitY + 50} h${EXT - 10}`} stroke={L.line} strokeOpacity={L.lineOp * 0.7} strokeWidth="4" strokeDasharray="10 10" />
        {/* bays */}
        {Array.from({ length: N * (N - 1) }, (_, k) => {
          const r = Math.floor(k / (N - 1)), c = (k % (N - 1)) + 1;
          return <line key={`v${k}`} x1={M + c * 100} y1={M + r * 100 + 14} x2={M + c * 100} y2={M + r * 100 + 86} stroke={L.line} strokeOpacity={L.lineOp} strokeWidth="4" strokeLinecap="round" />;
        })}
        {Array.from({ length: N * (N - 1) }, (_, k) => {
          const r = Math.floor(k / N) + 1, c = k % N;
          return <line key={`h${k}`} x1={M + c * 100 + 32} y1={M + r * 100} x2={M + c * 100 + 68} y2={M + r * 100} stroke={L.line} strokeOpacity={L.lineOp * 0.42} strokeWidth="3" strokeLinecap="round" />;
        })}
        {/* the way out */}
        {[0, 1, 2].map((k) => (
          <path key={k} className="pk-chevron" style={{ animationDelay: `${k * 0.18}s` }} d={`M${M + 412 + k * 36} ${exitY + 36} l16 14 l-16 14`} fill="none" stroke={L.accent} strokeOpacity={0.3 + k * 0.18} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <text x={W - EXT / 2 - 4} y={exitY - 22} textAnchor="middle" fontSize="19" fontWeight="900" letterSpacing="2" fill={L.accent}>EXIT</text>
        {/* the gate: a post and a striped arm across the exit; it lifts when the red car leaves */}
        <g className={`pk-gate ${exiting ? 'pk-gate-up' : ''}`} style={{ transformOrigin: `${W - EXT + 2}px ${exitY - 2}px` }}>
          <rect x={W - EXT - 4} y={exitY + 2} width="12" height="96" rx="6" fill="url(#pk-stripe)" stroke={L.wallEdge} strokeWidth="2" />
        </g>
        <circle cx={W - EXT + 2} cy={exitY - 2} r="9" fill={L.wallEdge} />
      </svg>

      {pillars.map((i) => (
        <div key={`p${i}`} className="pointer-events-none absolute" style={{ left: pctX(M + (i % N) * 100), top: pctY(M + Math.floor(i / N) * 100), width: pctX(100), height: pctY(100) }}>
          <PillarArt look={look} />
        </div>
      ))}

      {ghost && hint && (
        <div className="pk-ghost pointer-events-none absolute rounded-[22%]" style={{
          left: pctX(M + (ghost.horiz ? ghost.pos + hint.d : ghost.lane) * 100 + 8), top: pctY(M + (ghost.horiz ? ghost.lane : ghost.pos + hint.d) * 100 + 8),
          width: pctX((ghost.horiz ? ghost.len : 1) * 100 - 16), height: pctY((ghost.horiz ? 1 : ghost.len) * 100 - 16), borderColor: L.accent,
        }} />
      )}

      {vehicles.map((v) => {
        const target = v.id === TARGET;
        const x = M + (v.horiz ? v.pos : v.lane) * 100, y = M + (v.horiz ? v.lane : v.pos) * 100;
        const hinted = hint?.id === v.id;
        return (
          <div
            key={v.id}
            ref={(el) => { if (el) els.current.set(v.id, el); else els.current.delete(v.id); }}
            role="button"
            tabIndex={readOnly ? -1 : 0}
            aria-label={vehicleLabel(v)}
            onPointerDown={(e) => down(e, v)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={(e) => key(e, v)}
            className={`pk-car absolute outline-none ${readOnly ? '' : 'cursor-grab active:cursor-grabbing'} ${target && exiting ? 'pk-exit' : ''} ${hinted ? 'pk-hinted' : ''}`}
            style={{ left: pctX(x), top: pctY(y), width: pctX((v.horiz ? v.len : 1) * 100), height: pctY((v.horiz ? 1 : v.len) * 100), touchAction: 'none', zIndex: target ? 3 : 2 }}
          >
            <VehicleArt v={v} look={look} beams={target && look === 'night'} />
          </div>
        );
      })}
    </div>
  );
}

