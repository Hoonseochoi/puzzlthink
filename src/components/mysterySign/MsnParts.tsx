"use client";

import { useEffect, type ReactNode } from 'react';
import { CornerDownLeft, Delete, EyeOff } from 'lucide-react';
import type { MsnLevel } from '@/lib/mysterySign';
import MysterySignMark, { type MarkMood } from './MysterySignMark';
import { MSN_ACCENT, MSN_CYAN, MSN_GREEN, MSN_RED } from './copy';

/** A number as shown in the puzzle and hints: long ones get smaller so the line fits on a phone. */
const sizeFor = (text: string, big: boolean) => {
  const n = text.length;
  if (big) return n <= 3 ? 'text-[42px] sm:text-[52px]' : n <= 5 ? 'text-[34px] sm:text-[44px]' : 'text-[26px] sm:text-[36px]';
  return n <= 4 ? 'text-[19px]' : n <= 7 ? 'text-[16px]' : n <= 10 ? 'text-[13px]' : 'text-[11px]';
};

/** ●●○ difficulty pips. */
export function LevelPips({ level, label }: { level: MsnLevel; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1" title={label}>
      {[1, 2, 3].map((i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= level ? 'bg-(--accent) shadow-[0_0_6px_var(--accent)]' : 'bg-white/15'}`} />)}
      {label && <span className="ml-1 text-[10px] font-bold text-white/45">{label}</span>}
    </span>
  );
}

/** The puzzle: A ✦ B = ?, with the neon sign in the middle. `answer` fills the "?" (a solved or skipped puzzle). */
export function ProblemCard({ a, b, mood = 'idle', moodKey, answer, answerTone, top, bottom, shake = false }: {
  a: number; b: number; mood?: MarkMood; moodKey?: string | number; answer?: string | null; answerTone?: 'right' | 'plain';
  top?: ReactNode; bottom?: ReactNode; shake?: boolean;
}) {
  const sa = String(a); const sb = String(b);
  return (
    <div className={`relative overflow-hidden rounded-[16px] border border-(--accent)/30 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,91,214,.16),rgba(14,8,18,.96)_68%)] px-3 pb-2 pt-1.5 sm:pb-3 sm:pt-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.06),0_18px_50px_rgba(0,0,0,.5)] ${shake ? 'msn-anim animate-[msn-shake_.45s_ease-out]' : ''}`}>
      {/* brick-wall texture behind the sign */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.06] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:34px_17px,34px_34px]" />
      {top && <div className="relative mb-1 flex items-center justify-between gap-2">{top}</div>}
      <div className="relative flex items-center justify-center gap-1.5 py-1 font-mono font-black leading-none tracking-tight text-white sm:gap-3">
        <span className={`${sizeFor(sa, true)} [text-shadow:0_0_18px_rgba(255,255,255,.25)]`}>{sa}</span>
        <MysterySignMark key={moodKey} mood={mood} className="h-[56px] w-[45px] shrink-0 sm:h-[78px] sm:w-[63px]" title="?" />
        <span className={`${sizeFor(sb, true)} [text-shadow:0_0_18px_rgba(255,255,255,.25)]`}>{sb}</span>
        <span className="text-[30px] text-white/50 sm:text-[38px]">=</span>
        {answer ? (
          <span className={`msn-anim animate-[msn-neon-on_.7s_ease-out_both] ${sizeFor(answer, true)} ${answerTone === 'right' ? 'text-[#5dffa8] [text-shadow:0_0_16px_rgba(93,255,168,.7)]' : 'text-white/80'}`}>{answer}</span>
        ) : (
          <span className="text-[40px] text-(--accent) [text-shadow:0_0_16px_var(--accent)] sm:text-[50px]">?</span>
        )}
      </div>
      {bottom && <div className="relative mt-1.5">{bottom}</div>}
    </div>
  );
}

export type HintRow = { x: number | null; y: number | null; c: string; mine?: 'x' | 'y' | null; tag?: ReactNode; key: string };

/** The hints, newest first. The player's own number glows; a hidden one (SECRET) shows a lock. */
export function HintList({ rows, empty, freshKey, hiddenLabel }: { rows: HintRow[]; empty: string; freshKey?: string; hiddenLabel: string }) {
  if (!rows.length) return <p className="rounded-[10px] border border-dashed border-white/12 py-4 text-center text-xs text-white/40">{empty}</p>;
  const cell = (v: number | null, mine: boolean) => (v === null
    ? <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-white/50"><EyeOff size={11} />{hiddenLabel}</span>
    : <span className={`rounded-md px-1.5 py-0.5 ${mine ? 'bg-(--accent)/20 text-(--accent) shadow-[inset_0_0_0_1px_var(--accent)]' : 'text-white/90'}`}>{v}</span>);
  return (
    <ol className="space-y-1">
      {rows.map((r, i) => (
        <li key={r.key} className={`flex items-center gap-2 rounded-[10px] border border-white/[.07] bg-black/35 px-2.5 py-1 font-mono ${r.key === freshKey ? 'msn-anim animate-[msn-row-in_.6s_ease-out_both] border-(--accent)/40' : ''}`}>
          <span className="w-6 shrink-0 text-[10px] font-bold text-white/30">#{rows.length - i}</span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[15px] font-black">
            {cell(r.x, r.mine === 'x')}
            <MysterySignMark still mood="idle" className="h-[22px] w-[18px] shrink-0 opacity-90" />
            {cell(r.y, r.mine === 'y')}
            <span className="text-white/35">=</span>
            <span className={`min-w-0 break-all font-black text-[#62f3ff] [text-shadow:0_0_10px_rgba(98,243,255,.45)] ${sizeFor(r.c, false)}`}>{r.c}</span>
          </span>
          {r.tag && <span className="shrink-0">{r.tag}</span>}
        </li>
      ))}
    </ol>
  );
}

/** The calls left: one neon pip per call; the pip just spent burns out. */
export function CallGauge({ left, max, label }: { left: number; max: number; label: string }) {
  const low = left <= 5;
  return (
    <div className="flex items-center gap-2" aria-label={`${label} ${left}/${max}`}>
      <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}>
        {Array.from({ length: max }, (_, i) => {
          const on = i < left;
          return (
            <span
              key={i}
              className={`h-[9px] rounded-[3px] transition-colors duration-300 ${on ? (low ? 'bg-[#ff5a6e] shadow-[0_0_6px_rgba(255,90,110,.8)]' : 'bg-(--accent) shadow-[0_0_6px_var(--accent-glow)]') : 'bg-white/[.08]'} ${i === left ? 'msn-anim animate-[msn-pip-out_.6s_ease-out]' : ''}`}
            />
          );
        })}
      </div>
      <span className={`shrink-0 font-mono text-sm font-black ${low ? 'text-[#ff8d9b]' : 'text-white/85'}`}>{left}</span>
    </div>
  );
}

const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Number keys for one thumb: 1–9, then ⌫ · 0 · the action. Typing on a keyboard works too (useDigitKeys). */
export function NumberPad({ onDigit, onBack, onEnter, enterLabel, canEnter, disabled = false, tone = 'accent' }: {
  onDigit: (d: string) => void; onBack: () => void; onEnter: () => void; enterLabel: ReactNode; canEnter: boolean; disabled?: boolean; tone?: 'accent' | 'cyan';
}) {
  const key = 'flex h-[44px] items-center justify-center rounded-[10px] border border-white/12 bg-white/[0.06] font-mono text-[22px] font-black text-white transition active:scale-95 active:bg-white/15 disabled:opacity-35 sm:h-12';
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {PAD.map((d) => <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={key}>{d}</button>)}
      <button type="button" disabled={disabled} onClick={onBack} aria-label="Backspace" className={key}><Delete size={20} /></button>
      <button type="button" disabled={disabled} onClick={() => onDigit('0')} className={key}>0</button>
      <button
        type="button" disabled={disabled || !canEnter} onClick={onEnter}
        className={`flex h-[44px] items-center justify-center gap-1.5 rounded-[10px] text-sm font-black transition active:scale-95 disabled:opacity-30 disabled:shadow-none sm:h-12 ${tone === 'cyan' ? 'bg-[#62f3ff] text-[#05262b] shadow-[0_0_18px_rgba(98,243,255,.45)]' : 'bg-(--accent) text-(--accent-ink) shadow-[0_0_18px_var(--accent-glow)]'}`}
      >
        <CornerDownLeft size={16} />{enterLabel}
      </button>
    </div>
  );
}

/** Digits, Backspace and Enter from a keyboard while `active`. */
export function useDigitKeys(active: boolean, onDigit: (d: string) => void, onBack: () => void, onEnter: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement)?.tagName === 'INPUT') return;
      if (/^[0-9]$/.test(event.key)) { event.preventDefault(); onDigit(event.key); }
      else if (event.key === 'Backspace') { event.preventDefault(); onBack(); }
      else if (event.key === 'Enter') { event.preventDefault(); onEnter(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onDigit, onBack, onEnter]);
}

/** A big tilted stamp over the card: 정답! / 땡! */
export function Stamp({ tone, children }: { tone: 'right' | 'wrong' | 'plain'; children: ReactNode }) {
  const color = tone === 'right' ? MSN_GREEN : tone === 'wrong' ? MSN_RED : MSN_CYAN;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <span className="msn-anim animate-[msn-stamp_.5s_cubic-bezier(.2,1.4,.4,1)_both] rounded-xl border-[3px] bg-black/70 px-5 py-2 text-3xl font-black tracking-wider backdrop-blur-sm" style={{ color, borderColor: color, boxShadow: `0 0 26px ${color}88, inset 0 0 14px ${color}44`, textShadow: `0 0 14px ${color}` }}>
        {children}
      </span>
    </div>
  );
}

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 70 + (i % 3) * 26;
  return { dx: Math.round(Math.cos(angle) * dist), dy: Math.round(Math.sin(angle) * dist), color: [MSN_GREEN, MSN_CYAN, MSN_ACCENT, '#fff6a8'][i % 4], delay: (i % 4) * 40 };
});

/** Neon sparks bursting from the middle (a right answer). */
export function Sparks() {
  return (
    <div aria-hidden className="msn-anim pointer-events-none absolute left-1/2 top-1/2 z-10">
      <span className="absolute -left-10 -top-10 h-20 w-20 rounded-full border-2 border-[#5dffa8] animate-[msn-ring_.8s_ease-out_both]" />
      {SPARKS.map((s, i) => (
        <span key={i} className="absolute h-2 w-2 rounded-[2px] animate-[msn-spark_.9s_ease-out_both]" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}`, animationDelay: `${s.delay}ms`, ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px` }} />
      ))}
    </div>
  );
}

/** The entry-screen picture: the sign big, over a puzzle and two hints (stand-in numbers, no real rule). */
export function MsnPreview() {
  return (
    <div className="mx-auto flex h-[260px] w-full max-w-[280px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[18px] border border-white/10 bg-[radial-gradient(ellipse_at_50%_25%,rgba(255,91,214,.22),rgba(12,6,16,.95)_70%)] p-4">
      <MysterySignMark className="h-[120px] w-[97px]" title="Mystery Sign" />
      <p className="font-mono text-2xl font-black text-white">54 <span className="text-(--accent)">✦</span> 76 = <span className="text-(--accent) [text-shadow:0_0_12px_var(--accent)]">?</span></p>
      <p className="font-mono text-xs font-bold text-white/45">7 ✦ 12 = <span className="text-[#62f3ff]">··</span> · 3 ✦ 40 = <span className="text-[#62f3ff]">···</span></p>
    </div>
  );
}

/** Home-card picture. */
export function MsnTile() {
  return (
    <div className="relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#24142a] bg-[radial-gradient(ellipse_at_50%_30%,#3b1740,#0e0811_72%)] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl">
      <div aria-hidden className="absolute inset-0 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:22px_11px,22px_22px]" />
      <MysterySignMark className="relative h-[62%] w-[50%]" />
      <span className="relative mt-0.5 font-mono text-[13px] font-black text-white sm:text-[11px]">54 ✦ 76 = <span className="text-[#ff5bd6]">?</span></span>
    </div>
  );
}

export const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
