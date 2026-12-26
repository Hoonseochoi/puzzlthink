"use client";

// Under the shape: before the cut the way of cutting (a stroke, or a line to put in place with fine steps and a button),
// after it the word for the cut and the way on. The strip keeps its height, so the shape never moves.
import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RotateCcw, RotateCw, Scissors, SlidersHorizontal, Spline } from 'lucide-react';
import { gradeOf, pct, tenths, type Grade } from '@/lib/half/geometry';
import type { useTranslations } from 'next-intl';
import type { Tool } from './scene';
import type { StageCtl } from './HalfStage';
import { GRADE_COLOR } from './HalfMeter';
import { tapSound, wakeHalfSound } from './halfSound';

export type HalfT = ReturnType<typeof useTranslations<'PuzzleHalf'>>;
export const HALF_LEVELS = ['easy', 'medium', 'hard', 'extreme'] as const;
const LEVEL_COLOR = ['#7ef0a8', '#6ac4ff', '#ffb03a', '#ff5f6d'];
export function LevelBadge({ level, t, className = '' }: { level: number; t: HalfT; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2 py-[3px] text-[11px] font-black leading-none ${className}`} style={{ color: LEVEL_COLOR[level] }}>
      <span aria-hidden className="flex items-end gap-[2px]">{[0, 1, 2, 3].map((i) => <i key={i} className="block w-[3px] rounded-sm" style={{ height: 4 + i * 2, background: i <= level ? LEVEL_COLOR[level] : 'rgba(255,255,255,.2)' }} />)}</span>{t(`level.${HALF_LEVELS[level]}`)}
    </span>
  );
}

/** One line out of several, always the same for the same cut. */
export const say = (text: string, seed: number) => { const all = text.split('|'); return all[Math.abs(Math.round(seed)) % all.length]; };
export const gradeWith = (err: number, tol: number): Grade => (err < tol ? 'perfect' : gradeOf(Math.max(50, err)));

function Hold({ label, onStep, children }: { label: string; onStep: (k: number) => void; children: ReactNode }) {
  const timer = useRef(0), step = useRef(onStep);
  useEffect(() => { step.current = onStep; });
  const stop = () => { window.clearTimeout(timer.current); timer.current = 0; };
  useEffect(() => stop, []);
  const start = () => { stop(); wakeHalfSound(); tapSound(); step.current(1); let n = 0; const again = () => { n += 1; step.current(n > 26 ? 6 : n > 10 ? 3 : 1); timer.current = window.setTimeout(again, 45); }; timer.current = window.setTimeout(again, 330); };
  return (
    <button type="button" aria-label={label} title={label} onPointerDown={(e) => { if (e.button === 0) start(); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step.current(1); } }} className="grid h-12 min-w-0 flex-1 touch-none place-items-center rounded-2xl bg-white/10 transition active:scale-95 active:bg-white/20">{children}</button>
  );
}

export function CutControls({ t, tool, setTool, ctl, live }: { t: HalfT; tool: Tool; setTool: (v: Tool) => void; ctl: React.RefObject<StageCtl | null>; live: boolean }) {
  useEffect(() => {
    if (tool !== 'line' || !live) return;
    const key = (e: KeyboardEvent) => {
      const k = e.shiftKey ? 8 : 1;
      if (e.key === 'ArrowLeft') ctl.current?.nudge(-12 * k, 0); else if (e.key === 'ArrowRight') ctl.current?.nudge(12 * k, 0); else if (e.key === 'ArrowUp') ctl.current?.nudge(0, -0.25 * k); else if (e.key === 'ArrowDown') ctl.current?.nudge(0, 0.25 * k); else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) ctl.current?.cut(); else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [tool, live, ctl]);
  const pick = (v: Tool, Icon: typeof Spline, name: string) => (
    <button type="button" role="radio" aria-checked={tool === v} data-half-tool={v} onClick={(e) => { wakeHalfSound(); tapSound(); setTool(v); e.currentTarget.blur(); }} className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-black transition ${tool === v ? 'bg-white text-[#1c1228]' : 'text-white/65'}`}><Icon size={15} />{name}</button>
  );
  return (
    <div className="flex h-full flex-col justify-end gap-2.5">
      {tool === 'line' ? (
        <div className="flex gap-1.5">
          <Hold label={t('nudgeLeft')} onStep={(k) => ctl.current?.nudge(-12 * k, 0)}><ChevronLeft size={21} /></Hold>
          <Hold label={t('nudgeRight')} onStep={(k) => ctl.current?.nudge(12 * k, 0)}><ChevronRight size={21} /></Hold>
          <Hold label={t('turnLeft')} onStep={(k) => ctl.current?.nudge(0, -0.25 * k)}><RotateCcw size={18} /></Hold>
          <Hold label={t('turnRight')} onStep={(k) => ctl.current?.nudge(0, 0.25 * k)}><RotateCw size={18} /></Hold>
          <button type="button" disabled={!live} onClick={() => ctl.current?.cut()} data-half-cut className="hf-cta flex h-12 flex-[1.9] items-center justify-center gap-1.5 rounded-2xl text-[16px] font-black disabled:opacity-50"><Scissors size={18} />{t('cut')}</button>
        </div>
      ) : <p className="grid h-12 place-items-center break-keep text-center text-[13.5px] font-bold leading-[18px] text-white/70">{t('swipeHint')}</p>}
      <div role="radiogroup" aria-label={t('toolLabel')} className="flex gap-1 rounded-2xl bg-white/8 p-1">{pick('swipe', Spline, t('toolSwipe'))}{pick('line', SlidersHorizontal, t('toolLine'))}</div>
    </div>
  );
}

/** The word for a cut, how far off it was, and the way on. */
export function Verdict({ t, share, err, tol, seed, children }: { t: HalfT; share: number; err: number; tol: number; seed: number; children: ReactNode }) {
  const g = gradeWith(err, tol), [a, b] = tenths(share), off = Math.abs(a - b) / 20;
  return (
    <div className="flex h-full flex-col justify-end gap-2.5" data-half-verdict={g}>
      <div className="flex items-center gap-3">
        <p className="hf-stamp shrink-0 text-[27px] font-black leading-none tracking-[-0.04em]" style={{ color: GRADE_COLOR[g] }}>{t(`grade.${g}`)}</p>
        <p className="min-w-0 break-keep text-[12.5px] font-bold leading-[17px] text-white/75"><span className="block font-mono text-[12px] text-white/90">{g === 'perfect' ? `${pct(a)} : ${pct(b)}` : t('off', { n: off.toFixed(1) })}</span>{say(t(`quip.${g}`), seed)}</p>
      </div>
      {children}
    </div>
  );
}
export function NextButton({ label, busy, onClick }: { label: string; busy?: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} disabled={busy} data-half-next className="hf-cta flex h-[52px] w-full items-center justify-center gap-1.5 rounded-2xl text-[16px] font-black disabled:opacity-60">{busy ? <Loader2 size={18} className="animate-spin" /> : <>{label}<ChevronRight size={18} /></>}</button>;
}
