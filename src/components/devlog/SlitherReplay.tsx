"use client";

// A 슬리더링크 replay for the dev notes: one or two real runs on the same board, played back from their move logs.
// Lines are coloured by the order they were drawn (light blue first, dark blue last), ✕ marks are grey, and the
// runs share one clock: play/pause, speed and a scrubber. It starts by itself once it scrolls into view (not with
// reduced motion). The data is moves only (edge, state, time): no player, run or board id.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { geometry } from '@/lib/slitherlink';

export type ReplayStep = { t: number; c: [number, number][] };
export type ReplayRun = { label: string; tone?: 'honest' | 'traced' | 'neutral'; ms: number; steps: ReplayStep[]; note?: string };
export type ReplayBoard = { rows: number; cols: number; clues: number[] };

const TONE = { honest: '#2a78d6', traced: '#eb6834', neutral: 'rgba(255,255,255,.85)' } as const;
const RAMP = ['#cde2fb', '#9ec5f4', '#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#184f95', '#0d366b'];
const SPEEDS = [4, 8, 16] as const;
const CELL = 30, PAD = 14;

const UI = {
  ko: { play: '재생', pause: '멈춤', again: '다시', early: '먼저', late: '나중', cross: '✕ 표시', seek: '재생 위치', status: (s: string, l: number, x: number) => `${s}초 · 선 ${l}개 · ✕ ${x}개`, board: '슬리더링크 판 재생' },
  en: { play: 'Play', pause: 'Pause', again: 'Replay', early: 'first', late: 'last', cross: '✕ mark', seek: 'Playback position', status: (s: string, l: number, x: number) => `${s} s · ${l} lines · ${x} ✕`, board: 'Slitherlink board replay' },
} as const;

/** The board at time t: each edge's state, and for lines the order they were (last) drawn in. */
function frameAt(run: ReplayRun, t: number) {
  const mark = new Map<number, number>();
  const order = new Map<number, number>();
  let k = 0;
  for (const st of run.steps) {
    if (st.t > t) break;
    for (const [e, v] of st.c) {
      mark.set(e, v);
      if (v === 1 && !order.has(e)) order.set(e, k++);
      if (v !== 1) order.delete(e);
    }
  }
  return { mark, order, drawn: k };
}

function Board({ board, run, t, locale }: { board: ReplayBoard; run: ReplayRun; t: number; locale: 'ko' | 'en' }) {
  const g = geometry(board.rows, board.cols);
  const size = { w: board.cols * CELL + PAD * 2, h: board.rows * CELL + PAD * 2 };
  const at = (d: number) => [PAD + (d % (board.cols + 1)) * CELL, PAD + Math.floor(d / (board.cols + 1)) * CELL];
  const { mark, order, drawn } = frameAt(run, t);
  let lines = 0, crosses = 0;
  for (const v of mark.values()) { if (v === 1) lines++; else if (v === 2) crosses++; }
  const ui = UI[locale];
  const tone = TONE[run.tone ?? 'neutral'];
  return (
    <figure className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.035] p-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-1 pb-2">
        <span className="text-[14px] font-black" style={{ color: tone }}>{run.label}</span>
        <span className="font-mono text-[11.5px] font-bold tabular-nums text-white/55">{ui.status((Math.min(t, run.ms) / 1000).toFixed(1), lines, crosses)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${size.w} ${size.h}`} className="block h-auto w-full rounded-xl" role="img" aria-label={`${ui.board}: ${run.label}`}>
        <rect width={size.w} height={size.h} fill="#f7f6f1" />
        {board.clues.map((v, i) => v < 0 ? null : (
          <text key={i} x={PAD + (i % board.cols) * CELL + CELL / 2} y={PAD + Math.floor(i / board.cols) * CELL + CELL / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#3a3d48">{v}</text>
        ))}
        {Array.from({ length: (board.rows + 1) * (board.cols + 1) }, (_, d) => { const [x, y] = at(d); return <circle key={d} cx={x} cy={y} r="2.2" fill="#9aa0ad" />; })}
        {[...mark].map(([e, v]) => {
          if (!v) return null;
          const [a, b] = g.ends[e];
          const [x1, y1] = at(a), [x2, y2] = at(b);
          if (v === 1) {
            const o = order.get(e) ?? 0;
            const col = RAMP[Math.min(RAMP.length - 1, Math.floor((o / Math.max(1, drawn)) * RAMP.length))];
            return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="5" strokeLinecap="round" />;
          }
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4;
          return <path key={e} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke="#b0b5c0" strokeWidth="1.6" />;
        })}
      </svg>
      {run.note && <p className="mt-2 break-keep px-1 text-[12px] leading-5 text-white/50">{run.note}</p>}
    </figure>
  );
}

export default function SlitherReplay({ board, runs, locale = 'ko', speed: initialSpeed = 8, endMs }: {
  board: ReplayBoard; runs: ReplayRun[]; locale?: 'ko' | 'en'; speed?: (typeof SPEEDS)[number]; endMs?: number;
}) {
  const ui = UI[locale];
  const total = useMemo(() => endMs ?? Math.max(...runs.map((r) => r.ms)), [endMs, runs]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(initialSpeed);
  const root = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const tRef = useRef(0);
  useEffect(() => { tRef.current = t; }, [t]);

  // The clock: advance while playing, stop at the end.
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now(), cur = tRef.current;
    const tick = (now: number) => {
      const next = Math.min(total, cur + (now - last) * speed);
      last = now; cur = next; tRef.current = next;
      setT(next);
      if (next >= total) { setPlaying(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  // Start once, the first time it is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver((entries) => {
      if (!started.current && entries.some((e) => e.isIntersecting)) { started.current = true; setPlaying(true); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = useCallback(() => {
    started.current = true;
    if (t >= total) { setT(0); setPlaying(true); return; }
    setPlaying((p) => !p);
  }, [t, total]);

  const btn = 'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-black transition';
  return (
    <div ref={root} className="not-prose">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={toggle} className={`${btn} border-white bg-white text-[#0a0b10] hover:brightness-95`}>
          {t >= total ? <RotateCcw size={13} /> : playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
          {t >= total ? ui.again : playing ? ui.pause : ui.play}
        </button>
        {SPEEDS.map((s) => (
          <button key={s} type="button" onClick={() => setSpeed(s)} aria-pressed={speed === s}
            className={`${btn} ${speed === s ? 'border-white/60 bg-white/15 text-white' : 'border-white/15 text-white/55 hover:text-white'}`}>×{s}</button>
        ))}
        <input type="range" min={0} max={1000} value={Math.round((t / total) * 1000)} aria-label={ui.seek}
          onChange={(e) => { started.current = true; setPlaying(false); setT((Number(e.target.value) / 1000) * total); }}
          className="min-w-[140px] flex-1 accent-[#2a78d6]" />
      </div>
      <div className={`grid gap-3 ${runs.length > 1 ? 'sm:grid-cols-2' : 'mx-auto max-w-md'}`}>
        {runs.map((run) => <Board key={run.label} board={board} run={run} t={t} locale={locale} />)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11.5px] font-bold text-white/50">
        <span className="inline-flex items-center gap-2">{ui.early}<span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(90deg, ${RAMP.join(',')})` }} />{ui.late}</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-[#b0b5c0]">✕</span>{ui.cross}</span>
      </div>
    </div>
  );
}
