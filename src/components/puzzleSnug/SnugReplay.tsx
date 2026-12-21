"use client";

// 퍼즐 스너그 대결 복기: every player's board, replayed together on one clock (their logs from the server), 2×2 for four
// players (two side by side, three in a 2×2 with one panel for the clock). Play / pause, speed, and a scrubber.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { fmtMs, placeCells, replay, type Letter, type Step } from '@/lib/snug';
import type { BattleSeat } from '@/lib/snugApi';
import { BoardPicture } from './SnugArt';

const SPEEDS = [1, 2, 4, 8] as const;
const MEDAL = ['#ffd23e', '#dfe6ff', '#e7a26b', '#8f93b8'];

/** The board string with every piece the first `k` steps left on it. */
function fillAt(board: string, pieces: string, steps: Step[], k: number): { fill: string; filled: number } {
  const n = Math.round(Math.sqrt(board.length));
  const placed = replay(board, pieces, steps.slice(0, k))?.placed ?? {};
  const out = board.split('');
  let filled = 0;
  for (const [p, v] of Object.entries(placed)) {
    if (!v) continue;
    const cells = placeCells(n, p as Letter, v.o, v.r, v.c) ?? [];
    for (const i of cells) { out[i] = p; filled += 1; }
  }
  return { fill: out.join(''), filled };
}
/** How many steps happened by time t (steps are in time order). */
const countBy = (steps: Step[], t: number) => { let lo = 0, hi = steps.length; while (lo < hi) { const m = (lo + hi) >> 1; if (steps[m][4] <= t) lo = m + 1; else hi = m; } return lo; };

export default function SnugReplay({ board, pieces, logs, seats, total, mySeat, labels }: {
  board: string; pieces: string; logs: Record<string, Step[]>; seats: BattleSeat[]; total: number; mySeat: number | null;
  labels: { title: string; play: string; pause: string; again: string; speed: string; done: string; me: string; place: (n: number) => string; gaveUp: string };
}) {
  const n = Math.round(Math.sqrt(board.length));
  const order = useMemo(() => [...seats].sort((a, b) => (a.place ?? 9) - (b.place ?? 9)), [seats]);
  const duration = useMemo(() => Math.max(1000, ...seats.map((s) => Math.max(s.ms ?? 0, ...(logs[String(s.seat)] ?? []).map((st) => st[4])))) + 600, [seats, logs]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(Math.max(1, Math.min(8, Math.round(duration / 20000)) || 2));
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) { last.current = null; return; }
    let raf = 0;
    const step = (now: number) => {
      const dt = last.current === null ? 0 : now - last.current;
      last.current = now;
      setT((x) => {
        const v = Math.min(duration, x + dt * speed);
        if (v >= duration) setPlaying(false);
        return v;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, duration]);

  return (
    <section className="rounded-[24px] border border-white/10 bg-[#0a0d2c]/80 p-3 sm:p-4" aria-label={labels.title}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-black tracking-[-0.02em] text-white">{labels.title}</h3>
        <span className="font-mono text-[12px] font-bold text-white/60">{fmtMs(t)} / {fmtMs(duration)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {order.map((s) => {
          const steps = logs[String(s.seat)] ?? [];
          const k = countBy(steps, t);
          const { fill, filled } = fillAt(board, pieces, steps, k);
          const done = s.ms !== null && t >= s.ms;
          const pct = total ? Math.round((filled / total) * 100) : 0;
          const medal = MEDAL[Math.min(3, (s.place ?? 4) - 1)];
          return (
            <figure key={s.seat} className={`relative overflow-hidden rounded-2xl border p-1.5 transition ${done ? 'border-[#ffd23e]/60 shadow-[0_0_24px_rgba(255,210,62,0.22)]' : s.seat === mySeat ? 'border-[#b49bff]/45' : 'border-white/10'} bg-[#070a24]`}>
              <figcaption className="flex items-center gap-1.5 px-1 pb-1">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-black text-[#140f33]" style={{ background: medal }}>{s.place ?? '–'}</span>
                <span className="min-w-0 flex-1 truncate text-[12px] font-black text-white">{s.name}{s.seat === mySeat ? ` (${labels.me})` : ''}</span>
                <span className={`font-mono text-[11.5px] font-black ${done ? 'text-[#ffd23e]' : 'text-white/70'}`}>{done ? fmtMs(s.ms!) : `${pct}%`}</span>
              </figcaption>
              <BoardPicture board={board} n={n} fill={fill} gid={`psr${s.seat}`} cell={40} pad={6} className="block h-auto w-full" />
              {done && <span className="ps-pop pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-8deg] rounded-xl border-2 border-[#ffd23e] bg-[#140f33]/80 px-2.5 py-1 text-[13px] font-black tracking-[-0.02em] text-[#ffd23e]">{labels.done}</span>}
              {s.gaveUp && t >= duration - 600 && <span className="pointer-events-none absolute right-2 top-8 rounded-full bg-[#ff2d55]/25 px-2 py-0.5 text-[10px] font-black text-[#ff9db0]">{labels.gaveUp}</span>}
              <span className="absolute inset-x-1.5 bottom-1.5 h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#b49bff,#7fd8ff)] transition-[width] duration-200" style={{ width: `${done ? 100 : pct}%` }} /></span>
            </figure>
          );
        })}
        {order.length === 3 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 p-3 text-center">
            <p className="font-mono text-[26px] font-black text-white">{fmtMs(t)}</p>
            <p className="text-[11px] font-bold text-white/45">{labels.speed} ×{speed}</p>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => { if (t >= duration) setT(0); setPlaying((p) => !p); }} aria-label={playing ? labels.pause : labels.play}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#b49bff,#7fd8ff)] text-[#140f33]">
          {playing ? <Pause size={17} className="fill-current" /> : <Play size={17} className="translate-x-px fill-current" />}
        </button>
        <input type="range" min={0} max={duration} step={50} value={Math.round(t)} aria-label={labels.title}
          onChange={(e) => setT(Number(e.target.value))} className="ps-scrub min-w-0 flex-1" />
        <button type="button" onClick={() => { setT(0); setPlaying(true); }} aria-label={labels.again} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-white/70"><RotateCcw size={15} /></button>
      </div>
      <div className="mt-2 flex items-center justify-center gap-1" role="group" aria-label={labels.speed}>
        {SPEEDS.map((v) => (
          <button key={v} type="button" onClick={() => setSpeed(v)} aria-pressed={speed === v}
            className={`rounded-full px-3 py-1 font-mono text-[12px] font-black ${speed === v ? 'bg-[#b49bff] text-[#140f33]' : 'border border-white/12 text-white/60'}`}>×{v}</button>
        ))}
      </div>
    </section>
  );
}
