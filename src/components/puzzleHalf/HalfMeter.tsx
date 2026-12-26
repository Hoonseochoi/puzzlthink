"use client";

// The running score over the ten cuts: ten pips that take the colour of each cut, and a two-coloured bar that leans away
// from the middle by the mean error so far and swings to its new place after every cut.
import { useEffect, useRef, useState } from 'react';
import { gradeOf, type Grade } from '@/lib/half/geometry';
import { accOf, runAcc, sides } from '@/lib/half/share';

export const GRADE_COLOR: Record<Grade, string> = { perfect: '#ffd84a', superb: '#7ef0a8', great: '#58dd9a', good: '#5cc8f2', near: '#6aa6ff', meh: '#c39bff', bad: '#ff9a5c', awful: '#ff6262' };

/** A number that runs to its new value instead of jumping. */
export function useTween(to: number, ms = 700) {
  const [v, setV] = useState(to), from = useRef(to);
  useEffect(() => {
    if (from.current === to) return;
    const a = from.current, t0 = performance.now(), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let id = 0;
    const step = (now: number) => { const k = calm ? 1 : Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3, x = a + (to - a) * e; from.current = x; setV(x); if (k < 1) id = requestAnimationFrame(step); else { from.current = to; setV(to); } };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [to, ms]);
  return v;
}

/** How far the bar leans for a mean error: small errors are told apart, a hopeless one fills it. */
const lean = (err: number) => Math.min(47, 47 * Math.sqrt(err / 25000));

export default function HalfMeter({ errs, now, tol, labels }: { errs: number[]; /** the shape being cut, 0-based */ now: number; tol: number; labels: { avg: string; acc: string } }) {
  const n = errs.length, sum = errs.reduce((a, b) => a + b, 0), mean = n ? sum / n : 0, shown = useTween(mean), acc = useTween(n ? runAcc(sum, n) : 10000);
  return (
    <div data-half-meter className="px-4">
      <div className="flex items-end justify-between gap-3">
        <p className="min-w-0"><span className="block text-[10.5px] font-bold leading-none text-white/50">{labels.avg}</span><span className="mt-1 block font-mono text-[17px] font-black leading-none tabular-nums">{n ? sides(shown) : '— : —'}</span></p>
        <p className="text-right"><span className="block text-[10.5px] font-bold leading-none text-white/50">{labels.acc}</span><span className="mt-1 block font-mono text-[17px] font-black leading-none tabular-nums text-[#ffd84a]">{n ? accOf(Math.round(acc)) : '—'}</span></p>
      </div>
      <div className="relative mt-2 h-[9px] overflow-hidden rounded-full bg-[#3f8cff]">
        <span className="hf-lean absolute inset-y-0 left-0 bg-[#ff6b57]" style={{ width: `${50 + (n ? lean(mean) : 0)}%` }} />
        <span className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white" />
      </div>
      <ol className="mt-2 grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => {
          const e = errs[i], g = e === undefined ? null : e < tol ? 'perfect' : gradeOf(Math.max(50, e));
          return <li key={i} data-pip={i} className={`h-[6px] rounded-full ${g ? 'hf-pip' : i === now ? 'hf-now bg-white/70' : 'bg-white/14'}`} style={g ? { background: GRADE_COLOR[g] } : undefined} />;
        })}
      </ol>
    </div>
  );
}
