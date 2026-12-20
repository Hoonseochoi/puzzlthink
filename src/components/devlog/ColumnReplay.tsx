"use client";

// 「플레이 복기 빨리보기」 for the 고수 칼럼 posts: a real game played back from its move log, with captions at the key
// moments. Three kinds: 슬리더링크 (lines in drawing order), 안개 슬리더 (the fog lifts cell by cell as edges settle) and
// 벽바둑 II (one frame per placement / move / wall). Controls: play/pause, ×2 ×4 ×8, a scrubber, one step back/forward
// and chips that jump to each moment. The data is the board and the moves with their time from the start: no player,
// run or board id. Only boards that are safe to publish are used (a finished season, a practice board, a game vs the AI).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { geometry } from '@/lib/slitherlink';
import { V2_PLAYER_COLORS, V2_TERRITORY_TINTS } from '@/components/wallgoTheme';

export type Loc = 'ko' | 'en';
/** A key moment: `at` is the step index, `tag` the chip's short label, `ko`/`en` the caption. */
export type Moment = { at: number; ko: string; en: string; tag: { ko: string; en: string } };
export type SlitherData = { rows: number; cols: number; clues: readonly number[]; steps: readonly (readonly [number, number, number])[] };
export type FogData = { n: number; clues: string; start: string; moves: readonly (readonly [number, number, number])[] };
export type WallgoData = { frames: readonly { p: readonly (readonly number[])[]; w: readonly string[] }[] };
export type ReplaySpec =
  | { kind: 'slither'; data: SlitherData }
  | { kind: 'fog'; data: FogData }
  | { kind: 'wallgo'; data: WallgoData };

const SPEEDS = [2, 4, 8] as const;
const FRAME_MS = 900; // 벽바둑 II: one frame per 0.9 s at ×1
const RAMP = ['#cde2fb', '#9ec5f4', '#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#184f95', '#0d366b'];

const UI = {
  ko: { play: '재생', pause: '멈춤', again: '다시', back: '한 수 뒤로', fwd: '한 수 앞으로', seek: '재생 위치', moments: '장면 바로 가기', move: (i: number, n: number) => `${i} / ${n}수` },
  en: { play: 'Play', pause: 'Pause', again: 'Replay', back: 'One move back', fwd: 'One move forward', seek: 'Playback position', moments: 'Jump to', move: (i: number, n: number) => `move ${i} / ${n}` },
} as const;

/** Time (ms from the start) of each step of the log. */
function timesOf(spec: ReplaySpec): number[] {
  if (spec.kind === 'slither') return spec.data.steps.map((s) => s[0]);
  if (spec.kind === 'fog') return spec.data.moves.map((m) => m[0]);
  return spec.data.frames.map((_, i) => i * FRAME_MS);
}

// ── 슬리더링크 ──────────────────────────────────────────────────────────────────────────────────────────────────────
function SlitherView({ data, idx }: { data: SlitherData; idx: number }) {
  const CELL = 30, PAD = 14;
  const g = useMemo(() => geometry(data.rows, data.cols), [data.rows, data.cols]);
  const w = data.cols * CELL + PAD * 2, h = data.rows * CELL + PAD * 2;
  const at = (d: number) => [PAD + (d % (data.cols + 1)) * CELL, PAD + Math.floor(d / (data.cols + 1)) * CELL];
  const mark = new Map<number, number>(), order = new Map<number, number>();
  let k = 0;
  for (let i = 0; i <= idx && i < data.steps.length; i++) {
    const [, e, v] = data.steps[i];
    mark.set(e, v);
    if (v === 1 && !order.has(e)) order.set(e, k++);
    if (v !== 1) order.delete(e);
  }
  const last = idx >= 0 ? data.steps[idx]?.[1] : -1;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-xl" role="img" aria-label="slitherlink">
      <rect width={w} height={h} fill="#f7f6f1" />
      {data.clues.map((v, i) => (v < 0 ? null : (
        <text key={i} x={PAD + (i % data.cols) * CELL + CELL / 2} y={PAD + Math.floor(i / data.cols) * CELL + CELL / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#3a3d48">{v}</text>
      )))}
      {Array.from({ length: (data.rows + 1) * (data.cols + 1) }, (_, d) => { const [x, y] = at(d); return <circle key={d} cx={x} cy={y} r="2.2" fill="#9aa0ad" />; })}
      {[...mark].map(([e, v]) => {
        if (!v) return null;
        const [a, b] = g.ends[e];
        const [x1, y1] = at(a), [x2, y2] = at(b);
        if (v === 1) {
          const col = RAMP[Math.min(RAMP.length - 1, Math.floor(((order.get(e) ?? 0) / Math.max(1, k)) * RAMP.length))];
          return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke={e === last ? '#eb6834' : col} strokeWidth="5" strokeLinecap="round" />;
        }
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4;
        return <path key={e} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={e === last ? '#eb6834' : '#b0b5c0'} strokeWidth="1.6" />;
      })}
    </svg>
  );
}

// ── 안개 슬리더 ─────────────────────────────────────────────────────────────────────────────────────────────────────
function FogView({ data, idx }: { data: FogData; idx: number }) {
  const n = data.n, CELL = 30, PAD = 14, H = (n + 1) * n;
  const size = n * CELL + PAD * 2;
  const shown = data.start.split('').map((c) => c !== '0');
  const known = new Map<number, number>();
  const cellsOf = (e: number) => {
    if (e < H) { const r = Math.floor(e / n), c = e % n; return [r > 0 ? (r - 1) * n + c : -1, r < n ? r * n + c : -1].filter((x) => x >= 0); }
    const j = e - H, r = Math.floor(j / (n + 1)), c = j % (n + 1);
    return [c > 0 ? r * n + c - 1 : -1, c < n ? r * n + c : -1].filter((x) => x >= 0);
  };
  for (let i = 0; i <= idx && i < data.moves.length; i++) {
    const [, e, m] = data.moves[i];
    if (m === 2) { // a hint lights the 3×3 around a cell
      const r0 = Math.floor(e / n), c0 = e % n;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(n - 1, r0 + 1); r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(n - 1, c0 + 1); c++) shown[r * n + c] = true;
      continue;
    }
    known.set(e, m);
    for (const c of cellsOf(e)) shown[c] = true;
  }
  const last = idx >= 0 ? data.moves[idx] : undefined;
  const dot = (r: number, c: number) => [PAD + c * CELL, PAD + r * CELL];
  const ends = (e: number) => (e < H ? [dot(Math.floor(e / n), e % n), dot(Math.floor(e / n), (e % n) + 1)] : (() => { const j = e - H, r = Math.floor(j / (n + 1)), c = j % (n + 1); return [dot(r, c), dot(r + 1, c)]; })());
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="block h-auto w-full rounded-xl" role="img" aria-label="fog slither">
      <defs>
        <radialGradient id="cr-fog" cx="50%" cy="45%" r="70%"><stop offset="0%" stopColor="#3a4150" /><stop offset="100%" stopColor="#20242e" /></radialGradient>
      </defs>
      <rect width={size} height={size} fill="#f2f1ec" />
      {Array.from({ length: n * n }, (_, i) => {
        const x = PAD + (i % n) * CELL, y = PAD + Math.floor(i / n) * CELL, ch = data.clues[i];
        return shown[i]
          ? (ch >= '0' && ch <= '3' ? <text key={i} x={x + CELL / 2} y={y + CELL / 2 + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#3a3d48">{ch}</text> : null)
          : <rect key={i} x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx="4" fill="url(#cr-fog)" opacity=".92" />;
      })}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, d) => { const [x, y] = dot(Math.floor(d / (n + 1)), d % (n + 1)); return <circle key={d} cx={x} cy={y} r="2" fill="#9aa0ad" />; })}
      {[...known].map(([e, m]) => {
        const [[x1, y1], [x2, y2]] = ends(e);
        const isLast = last && last[1] === e && last[2] !== 2;
        if (m === 1) return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isLast ? '#eb6834' : '#2a78d6'} strokeWidth="5" strokeLinecap="round" />;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4;
        return <path key={e} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={isLast ? '#eb6834' : '#9aa0ad'} strokeWidth="1.8" />;
      })}
    </svg>
  );
}

// ── 벽바둑 II ───────────────────────────────────────────────────────────────────────────────────────────────────────
export function WallgoView({ data, idx }: { data: WallgoData; idx: number }) {
  const C = 36, PAD = 10, N = 7, size = N * C + PAD * 2;
  const f = data.frames[Math.max(0, Math.min(idx, data.frames.length - 1))];
  const prev = idx > 0 ? data.frames[idx - 1] : undefined;
  const fresh = new Set(prev ? f.w.filter((w) => !prev.w.includes(w)) : []);
  const moved = prev ? f.p.findIndex((x, k) => prev.p[k] && (x[2] !== prev.p[k][2] || x[3] !== prev.p[k][3])) : -1;
  const placed = prev && f.p.length > prev.p.length ? f.p.length - 1 : -1;
  // rooms: cells reachable from a piece of one player only (a quick flood fill for the tint)
  const walls = new Set(f.w);
  const key = (r: number, c: number) => `${r},${c}`;
  const ek = (a: [number, number], b: [number, number]) => { const s1 = key(...a), s2 = key(...b); return s1 < s2 ? `${s1}|${s2}` : `${s2}|${s1}`; };
  const owner = new Map<string, number>();
  const seen = new Set<string>();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (seen.has(key(r, c))) continue;
    const q: [number, number][] = [[r, c]], cells: [number, number][] = [];
    seen.add(key(r, c));
    while (q.length) {
      const cur = q.pop()!; cells.push(cur);
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nx: [number, number] = [cur[0] + dr, cur[1] + dc];
        if (nx[0] < 0 || nx[1] < 0 || nx[0] >= N || nx[1] >= N || seen.has(key(...nx)) || walls.has(ek(cur, nx))) continue;
        seen.add(key(...nx)); q.push(nx);
      }
    }
    const inside = new Set(f.p.filter((p) => cells.some(([a, b]) => a === p[2] && b === p[3])).map((p) => p[0]));
    if (inside.size === 1) for (const cc of cells) owner.set(key(...cc), [...inside][0]);
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="block h-auto w-full rounded-xl" role="img" aria-label="wall go II">
      <rect width={size} height={size} rx="10" fill="#5d5a55" />
      {Array.from({ length: N * N }, (_, i) => {
        const r = Math.floor(i / N), c = i % N, o = owner.get(key(r, c));
        return <g key={i}><rect x={PAD + c * C + 1} y={PAD + r * C + 1} width={C - 2} height={C - 2} rx="3" fill="#efe4d6" />{o !== undefined && <rect x={PAD + c * C + 1} y={PAD + r * C + 1} width={C - 2} height={C - 2} rx="3" fill={V2_TERRITORY_TINTS[o]} />}</g>;
      })}
      {f.w.map((w) => {
        const [a, b] = w.split('|').map((s) => s.split(',').map(Number));
        const horiz = a[0] !== b[0]; // cells one above the other: a horizontal wall between them
        const r = Math.max(a[0], b[0]), c = Math.max(a[1], b[1]);
        const [x1, y1, x2, y2] = horiz ? [PAD + a[1] * C + 3, PAD + r * C, PAD + (a[1] + 1) * C - 3, PAD + r * C] : [PAD + c * C, PAD + a[0] * C + 3, PAD + c * C, PAD + (a[0] + 1) * C - 3];
        return <line key={w} x1={x1} y1={y1} x2={x2} y2={y2} stroke={fresh.has(w) ? '#ffe27a' : '#2b2a2d'} strokeWidth="5" strokeLinecap="round" />;
      })}
      {f.p.map((p, k) => {
        const x = PAD + p[3] * C + C / 2, y = PAD + p[2] * C + C / 2, col = V2_PLAYER_COLORS[p[0]];
        const ring = k === moved || k === placed;
        return (
          <g key={k}>
            {ring && <circle cx={x} cy={y} r={C * 0.46} fill="none" stroke="#ffe27a" strokeWidth="2.5" />}
            {p[1] ? <rect x={x - 11} y={y - 11} width="22" height="22" rx="4" fill={col} stroke="#1d1d22" strokeWidth="1.6" /> : <circle cx={x} cy={y} r="11.5" fill={col} stroke="#1d1d22" strokeWidth="1.6" />}
          </g>
        );
      })}
    </svg>
  );
}

export default function ColumnReplay({ spec, moments, locale = 'ko', speed: initialSpeed = 4, legend }: {
  spec: ReplaySpec; moments: Moment[]; locale?: Loc; speed?: (typeof SPEEDS)[number]; legend?: string;
}) {
  const ui = UI[locale];
  const times = useMemo(() => timesOf(spec), [spec]);
  const total = times[times.length - 1] ?? 0;
  const [t, setT] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(initialSpeed);
  const tRef = useRef(-1);
  useEffect(() => { tRef.current = t; }, [t]);

  const idx = useMemo(() => { let lo = -1; for (let i = 0; i < times.length && times[i] <= t; i++) lo = i; return lo; }, [t, times]);
  const caption = useMemo(() => [...moments].filter((m) => m.at <= idx).sort((a, b) => b.at - a.at)[0], [idx, moments]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now(), cur = Math.max(0, tRef.current);
    const tick = (now: number) => {
      const next = Math.min(total, cur + (now - last) * speed);
      last = now; cur = next; tRef.current = next; setT(next);
      if (next >= total) { setPlaying(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  const toggle = useCallback(() => {
    if (t >= total) { setT(-1); setPlaying(true); return; }
    setPlaying((p) => !p);
  }, [t, total]);
  const jump = (i: number) => { setPlaying(false); setT(i < 0 ? -1 : times[Math.min(times.length - 1, i)]); };

  const btn = 'inline-flex items-center justify-center gap-1 rounded-full border px-2.5 py-1.5 text-[12px] font-black transition sm:gap-1.5 sm:px-3 sm:text-[12.5px]';
  return (
    <div className="not-prose rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="mx-auto max-w-[420px]">
        {spec.kind === 'slither' && <SlitherView data={spec.data} idx={idx} />}
        {spec.kind === 'fog' && <FogView data={spec.data} idx={idx} />}
        {spec.kind === 'wallgo' && <WallgoView data={spec.data} idx={Math.max(0, idx)} />}
      </div>
      <p className="mt-3 min-h-[44px] break-keep rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] font-bold leading-5 text-white/80" aria-live="polite">
        {caption ? caption[locale] : moments[0]?.[locale]}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button type="button" onClick={toggle} className={`${btn} border-white bg-white text-[#0a0b10] hover:brightness-95`}>
          {t >= total ? <RotateCcw size={13} /> : playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
          {t >= total ? ui.again : playing ? ui.pause : ui.play}
        </button>
        <button type="button" aria-label={ui.back} onClick={() => jump(idx - 1)} className={`${btn} border-white/15 px-2 text-white/70 hover:text-white`}><ChevronLeft size={15} /></button>
        <button type="button" aria-label={ui.fwd} onClick={() => jump(idx + 1)} className={`${btn} border-white/15 px-2 text-white/70 hover:text-white`}><ChevronRight size={15} /></button>
        {SPEEDS.map((s) => (
          <button key={s} type="button" onClick={() => setSpeed(s)} aria-pressed={speed === s}
            className={`${btn} ${speed === s ? 'border-white/60 bg-white/15 text-white' : 'border-white/15 text-white/55 hover:text-white'}`}>×{s}</button>
        ))}
        <span className="ml-auto font-mono text-[11.5px] font-bold tabular-nums text-white/50">{ui.move(Math.max(0, idx + 1), times.length)}</span>
      </div>
      <input type="range" min={-1} max={times.length - 1} value={idx} aria-label={ui.seek}
        onChange={(e) => jump(Number(e.target.value))} className="mt-2 w-full accent-[#2a78d6]" />
      <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label={ui.moments}>
        {moments.map((m, i) => (
          <button key={i} type="button" onClick={() => jump(m.at)}
            className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${caption === m ? 'border-[#2a78d6] bg-[#2a78d6]/20 text-white' : 'border-white/12 text-white/55 hover:text-white'}`}>
            {i + 1}. {m.tag[locale]}
          </button>
        ))}
      </div>
      {legend && <p className="mt-2 break-keep text-[11.5px] leading-5 text-white/45">{legend}</p>}
    </div>
  );
}
