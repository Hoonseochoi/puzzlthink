"use client";

// 「플레이 복기 빨리보기」 for the 고수 칼럼 posts: a real game played back from its move log, with captions at the key
// moments. Five kinds: 슬리더링크 (lines in drawing order), 안개 슬리더 (the fog lifts cell by cell as edges settle),
// 벽바둑 I·II (one frame per placement / move / wall), 십이장기 (one move per frame, captured pieces in hand) and
// 블라인드 오목 (one stone per frame; a toggle shows the board as the player saw it, every stone the same colour). Controls: play/pause, ×2 ×4 ×8, a scrubber, one step back/forward
// and chips that jump to each moment. The data is the board and the moves with their time from the start: no player,
// run or board id. Only boards that are safe to publish are used (a finished season, a practice board, a game vs the AI).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { type Loc, type ReplaySpec, FogView, GomokuView, GridView, JanggiView, SlitherView, WallgoView } from './boards';

/** A key moment: `at` is the step index, `tag` the chip's short label, `ko`/`en` the caption. */
export type Moment = { at: number; ko: string; en: string; tag: { ko: string; en: string } };
export type { Loc, ReplaySpec, SlitherData, FogData, WallgoData, JanggiData, GomokuData } from './boards';
export { WallgoView } from './boards';

const SPEEDS = [2, 4, 8] as const;
const FRAME_MS = 900; // 벽바둑 II: one frame per 0.9 s at ×1

const UI = {
  ko: { play: '재생', pause: '멈춤', again: '다시', back: '한 수 뒤로', fwd: '한 수 앞으로', seek: '재생 위치', moments: '장면 바로 가기', move: (i: number, n: number) => `${i} / ${n}수` },
  en: { play: 'Play', pause: 'Pause', again: 'Replay', back: 'One move back', fwd: 'One move forward', seek: 'Playback position', moments: 'Jump to', move: (i: number, n: number) => `move ${i} / ${n}` },
} as const;

/** Time (ms from the start) of each step of the log. */
function timesOf(spec: ReplaySpec): number[] {
  if (spec.kind === 'slither') return spec.data.steps.map((s) => s[0]);
  if (spec.kind === 'fog') return spec.data.moves.map((m) => m[0]);
  if (spec.kind === 'wallgo' || spec.kind === 'grid') return spec.data.frames.map((_, i) => i * FRAME_MS);
  return spec.data.moves.map((_, i) => (i + 1) * FRAME_MS);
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
        {spec.kind === 'janggi' && <JanggiView data={spec.data} idx={idx} />}
        {spec.kind === 'gomoku' && <GomokuView data={spec.data} idx={idx} locale={locale} />}
        {spec.kind === 'grid' && <GridView data={spec.data} idx={Math.max(0, idx)} />}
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
