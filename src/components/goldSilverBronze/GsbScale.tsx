"use client";

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, type MotionValue, animate, motion, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import type { GsbColor, Stones } from '@/lib/goldSilverBronze';
import { stoneArt } from './GsbArt';

/** Stones as a list of colours, gold first (how they lie on a pan). */
export const stoneList = (s: Stones | null | undefined): GsbColor[] =>
  s ? [...Array(s.gold).fill('gold'), ...Array(s.silver).fill('silver'), ...Array(s.bronze).fill('bronze')] : [];

/** A number that counts up (or down) to `value`. */
export function useCountUp(value: number, ms = 650) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) { from.current = value; const id = window.setTimeout(() => setShown(value), 0); return () => window.clearTimeout(id); }
    const controls = animate(from.current, value, { duration: ms / 1000, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) });
    from.current = value;
    return () => controls.stop();
  }, [value, ms, reduce]);
  return shown;
}

export type PanSide = {
  /** Public weight on the pan (null: nothing yet). */
  weight: number | null;
  /** Visible stones (mine, a preview, or a shown hand); null = under the lid. */
  stones: GsbColor[] | null;
  label: string;
  /** Glow: whose turn, or the winner. */
  glow?: 'turn' | 'win' | null;
};

const CX = 150, CY = 56, ARM = 100, HANG = 64;
const f = (v: number) => Math.round(v * 10) / 10;

/** The brass balance: the beam tilts by the weight difference on a spring; the pans ride it. */
export default function GsbScale({ left, right, range, reveal = false, kill = false, className }: {
  left: PanSide; right: PanSide; range?: [number, number] | null; reveal?: boolean; kill?: boolean; className?: string;
}) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, '');
  const diff = (right.weight ?? 0) - (left.weight ?? 0);
  const target = Math.max(-15, Math.min(15, diff * 2.4)) + (kill ? Math.sign(diff || -1) * 3 : 0);
  const angle = useSpring(0, reduce ? { stiffness: 400, damping: 60 } : { stiffness: 110, damping: 7, mass: 1.1 });
  useEffect(() => { angle.set(target); }, [angle, target]);
  const rad = (a: number) => (a * Math.PI) / 180;
  const lx = useTransform(angle, (a) => ARM - ARM * Math.cos(rad(a)));
  const ly = useTransform(angle, (a) => -ARM * Math.sin(rad(a)));
  const rx = useTransform(angle, (a) => -(ARM - ARM * Math.cos(rad(a))));
  const ry = useTransform(angle, (a) => ARM * Math.sin(rad(a)));
  return (
    <div className={`relative mx-auto w-full max-w-[380px] ${className ?? ''}`}>
      <svg viewBox="0 0 300 218" className="block w-full" style={{ overflow: 'visible' }} aria-hidden>
        <defs>
          <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#6d4a12" /><stop offset="50%" stopColor="#f6d27a" /><stop offset="100%" stopColor="#6d4a12" /></linearGradient>
          <linearGradient id={`p${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff0c0" /><stop offset="55%" stopColor="#c8962f" /><stop offset="100%" stopColor="#6d4a12" /></linearGradient>
          <radialGradient id={`g${id}`} cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#f2c14e" stopOpacity=".55" /><stop offset="100%" stopColor="#f2c14e" stopOpacity="0" /></radialGradient>
        </defs>
        {/* Pillar and base. */}
        <ellipse cx={CX} cy="206" rx="82" ry="9" fill="rgba(0,0,0,.5)" />
        <path d={`M${CX - 48} 204 L${CX + 48} 204 L${CX + 34} 188 L${CX - 34} 188 Z`} fill={`url(#b${id})`} stroke="#3d2906" strokeWidth="1.5" />
        <rect x={CX - 6} y={CY + 4} width="12" height="128" rx="4" fill={`url(#b${id})`} stroke="#3d2906" strokeWidth="1.3" />
        {/* Dial: the allowed range for followers, ±2 g around the first weight. */}
        <path d={`M${CX - 30} ${CY - 18} A34 34 0 0 1 ${CX + 30} ${CY - 18}`} fill="none" stroke="#f6d27a" strokeOpacity=".35" strokeWidth="2" strokeDasharray="2 4" />
        <motion.g style={{ rotate: angle, originX: `${CX}px`, originY: `${CY}px` }}>
          <line x1={CX} y1={CY} x2={CX} y2={CY - 30} stroke="#f6d27a" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={CX - ARM} y1={CY} x2={CX + ARM} y2={CY} stroke="#3d2906" strokeWidth="10" strokeLinecap="round" />
          <line x1={CX - ARM} y1={CY} x2={CX + ARM} y2={CY} stroke="#f2c14e" strokeWidth="6" strokeLinecap="round" />
          <line x1={CX - ARM + 6} y1={CY - 1.6} x2={CX + ARM - 6} y2={CY - 1.6} stroke="#fff4cc" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
          <circle cx={CX - ARM} cy={CY} r="4.5" fill="#3d2906" /><circle cx={CX + ARM} cy={CY} r="4.5" fill="#3d2906" />
        </motion.g>
        {/* The fulcrum: a little black go stone, the site's mark. */}
        <circle cx={CX} cy={CY} r="10" fill="#15161b" stroke="#f6d27a" strokeWidth="2.2" />
        <circle cx={CX - 3.4} cy={CY - 3.4} r="3" fill="#ffffff" opacity=".7" />
        <Pan side={left} x={CX - ARM} dx={lx} dy={ly} id={`${id}l`} grad={`p${id}`} glowGrad={`g${id}`} reveal={reveal} reduce={!!reduce} />
        <Pan side={right} x={CX + ARM} dx={rx} dy={ry} id={`${id}r`} grad={`p${id}`} glowGrad={`g${id}`} reveal={reveal} reduce={!!reduce} />
      </svg>
      {range && (
        <div className="pointer-events-none absolute left-1/2 top-[1%] -translate-x-1/2 rounded-full border border-(--accent)/40 bg-black/60 px-2 py-0.5 font-mono text-[10px] font-black text-(--accent)">
          {range[0]}–{range[1]}g
        </div>
      )}
      <Plate side={left} className="left-[2%]" />
      <Plate side={right} className="right-[2%]" />
    </div>
  );
}

function Pan({ side, x, dx, dy, id, grad, glowGrad, reveal, reduce }: {
  side: PanSide; x: number; dx: MotionValue<number>; dy: MotionValue<number>;
  id: string; grad: string; glowGrad: string; reveal: boolean; reduce: boolean;
}) {
  const py = CY + HANG;
  const list = side.stones ?? [];
  const hidden = side.stones === null && side.weight !== null;
  const size = list.length > 10 ? 14 : list.length > 6 ? 16 : 19;
  const perRow = list.length > 10 ? 6 : 5;
  return (
    <motion.g style={{ x: dx, y: dy }}>
      {side.glow && <circle cx={x} cy={py - 14} r="52" fill={`url(#${glowGrad})`} opacity={side.glow === 'win' ? 1 : 0.55} />}
      <path d={`M${x} ${CY + 4} L${x - 36} ${py} M${x} ${CY + 4} L${x + 36} ${py}`} stroke="#c89a3c" strokeWidth="1.3" />
      <path d={`M${x - 44} ${py} Q${x} ${py + 20} ${x + 44} ${py} Z`} fill={`url(#${grad})`} stroke="#3d2906" strokeWidth="1.5" />
      <path d={`M${x - 40} ${py + 1.5} L${x + 40} ${py + 1.5}`} stroke="#fff3c8" strokeWidth="1" opacity=".6" />
      <AnimatePresence>
        {list.map((c, i) => {
          const row = Math.floor(i / perRow), col = i % perRow;
          const inRow = Math.min(perRow, list.length - row * perRow);
          const sx = f(x - size / 2 + (col - (inRow - 1) / 2) * (size * 0.86));
          const sy = f(py - size + 3 - row * size * 0.62);
          return (
            <motion.g key={`${id}${i}${c}`} initial={reduce ? { opacity: 0 } : { y: -70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, y: -10 }}
              transition={reduce ? { duration: 0.01 } : { type: 'spring', stiffness: 520, damping: 22, delay: Math.min(i, 8) * 0.03 }}>
              <g transform={`translate(${sx} ${sy})`}>{stoneArt(`${id}s${i}`, { color: c, size, pips: false })}</g>
            </motion.g>
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {hidden && (
          <motion.g key="lid" initial={reduce ? { opacity: 0 } : { y: -40, opacity: 0 }} animate={reveal ? { y: -54, rotate: -16, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }} exit={{ y: -54, rotate: -16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }} style={{ originX: `${x}px`, originY: `${py}px` }}>
            <path d={`M${x - 38} ${py + 1} Q${x - 38} ${py - 40} ${x} ${py - 41} Q${x + 38} ${py - 40} ${x + 38} ${py + 1} Z`} fill="#d9a843" stroke="#3d2906" strokeWidth="1.5" />
            <path d={`M${x - 26} ${py - 6} Q${x - 25} ${py - 28} ${x - 6} ${py - 33}`} fill="none" stroke="#fff7d8" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx={x} cy={py - 43} r="4.6" fill="#f6d27a" stroke="#3d2906" strokeWidth="1.3" />
            <text x={x} y={py - 12} textAnchor="middle" fontSize="16" fontWeight="900" fill="#3d2906" opacity=".55">?</text>
          </motion.g>
        )}
      </AnimatePresence>
    </motion.g>
  );
}

/** The weight under a pan, counting up, with the pan's owner. */
function Plate({ side, className }: { side: PanSide; className: string }) {
  const w = useCountUp(side.weight ?? 0);
  return (
    <div className={`pointer-events-none absolute top-[66%] flex w-[34%] flex-col items-center ${className}`}>
      <span className={`rounded-md border px-2 py-0.5 font-mono text-[15px] font-black tabular-nums leading-tight shadow-[0_6px_18px_rgba(0,0,0,.5)] ${side.weight === null ? 'border-white/10 bg-black/50 text-white/30' : side.glow === 'win' ? 'border-(--accent) bg-(--accent) text-(--accent-ink)' : 'border-(--accent)/50 bg-[#1a1306]/90 text-(--accent)'}`}>
        {side.weight === null ? '— g' : `${w}g`}
      </span>
      <span className="mt-0.5 max-w-full truncate text-[10px] font-bold text-white/55">{side.label}</span>
    </div>
  );
}
