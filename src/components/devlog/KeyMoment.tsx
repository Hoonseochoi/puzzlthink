"use client";

// 「결정적 장면」 figures of the 고수 칼럼. KeyMoment: the board just before a real move, with the cells and walls the
// move is read from (cyan) and the move itself (yellow), and a toggle to the board right after it. MomentQuiz: the same
// kind of board with lettered choices for 「따라 해 보기」; a tap says whether it is right and why. The board module loads
// only when the figure nears the screen; a square of the same size holds the space.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Hl, Loc, ReplaySpec } from './boards';

const MomentBoard = lazy(() => import('./MomentBoard'));

function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, near] as const;
}

const UI = {
  ko: { before: '두기 전 · 근거', after: '둔 뒤', ev: '근거', mv: '이번 수', right: '맞아요', wrong: '아니에요', show: '정답 보기', retry: '다시 고르기' },
  en: { before: 'Before · the evidence', after: 'After', ev: 'Evidence', mv: 'The move', right: 'Right', wrong: 'Not quite', show: 'Show the answer', retry: 'Try again' },
} as const;

export function Frame({ spec, idx, hl, locale, square }: { spec: ReplaySpec; idx: number; hl?: Hl; locale: Loc; square: boolean }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const hold = <div className={`${square ? 'aspect-square' : 'aspect-[3/5]'} w-full rounded-xl bg-white/[0.04]`} />;
  return (
    <div ref={ref} className={`mx-auto w-full ${spec.kind === 'janggi' ? 'max-w-[260px]' : 'max-w-[380px]'}`}>
      {near ? <Suspense fallback={hold}><MomentBoard spec={spec} idx={idx} hl={hl} locale={locale} /></Suspense> : hold}
    </div>
  );
}

export const Swatch = ({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) => (
  <span className="inline-flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-[3px]" style={{ border: `2px ${dashed ? 'dashed' : 'solid'} ${color}`, background: dashed ? 'transparent' : `${color}40` }} />{label}</span>
);

export function KeyMoment({ locale, spec, before, after, hlBefore, hlAfter, caption }: {
  locale: Loc; spec: ReplaySpec; before: number; after: number; hlBefore: Hl; hlAfter?: Hl; caption?: [string, string];
}) {
  const ui = UI[locale];
  const [side, setSide] = useState<0 | 1>(0);
  const square = spec.kind !== 'janggi';
  return (
    <div className="not-prose rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="mb-3 flex gap-1.5" role="tablist">
        {[ui.before, ui.after].map((t, k) => (
          <button key={t} type="button" role="tab" aria-selected={side === k} onClick={() => setSide(k as 0 | 1)}
            className={`flex-1 rounded-full border px-3 py-1.5 text-[12.5px] font-black transition ${side === k ? 'border-white bg-white text-[#0a0b10]' : 'border-white/15 text-white/60 hover:text-white'}`}>{t}</button>
        ))}
      </div>
      <Frame spec={spec} idx={side ? after : before} hl={side ? (hlAfter ?? { quiet: false }) : { quiet: true, ...hlBefore }} locale={locale} square={square} />
      {caption && <p className="mt-3 min-h-[40px] break-keep rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] font-bold leading-5 text-white/80">{caption[side]}</p>}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] font-bold text-white/55">
        <Swatch color="#38d6ff" label={ui.ev} />
        <Swatch color="#ffcf3f" label={ui.mv} dashed />
      </div>
    </div>
  );
}

export type QuizChoice = { label: string; correct: boolean; text: string; why: string };

export function MomentQuiz({ locale, spec, idx, hl, question, choices }: {
  locale: Loc; spec: ReplaySpec; idx: number; hl: Hl; question: string; choices: QuizChoice[];
}) {
  const ui = UI[locale];
  const [pick, setPick] = useState<number | null>(null);
  const chosen = pick === null ? null : choices[pick];
  return (
    <div className="not-prose rounded-2xl border border-[#ff5c8a]/30 bg-[#ff5c8a]/[0.05] p-3 sm:p-4">
      <p className="mb-3 break-keep text-[14px] font-black leading-6 text-white">{question}</p>
      <Frame spec={spec} idx={idx} hl={{ quiet: true, ...hl }} locale={locale} square={spec.kind !== 'janggi'} />
      <div className="mt-3 grid gap-1.5">
        {choices.map((c, k) => {
          const on = pick === k;
          const tone = on ? (c.correct ? 'border-[#3ddc97] bg-[#3ddc97]/15 text-white' : 'border-[#ff5c8a] bg-[#ff5c8a]/15 text-white') : 'border-white/15 text-white/75 hover:border-white/40';
          return (
            <button key={c.label} type="button" onClick={() => setPick(k)} aria-pressed={on}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-bold leading-5 transition ${tone}`}>
              <span className="mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff5c8a] text-[11px] font-black text-white">{c.label}</span>
              <span className="break-keep">{c.text}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-[44px]" aria-live="polite">
        {chosen && (
          <div className={`break-keep rounded-xl px-3 py-2 text-[13px] leading-5 ${chosen.correct ? 'bg-[#3ddc97]/12 text-white/85' : 'bg-[#ff5c8a]/12 text-white/85'}`}>
            <p className="mb-0.5 inline-flex items-center gap-1 font-black">{chosen.correct ? <Check size={14} /> : <X size={14} />}{chosen.correct ? ui.right : ui.wrong}</p>
            <p>{chosen.why}</p>
            {!chosen.correct && (
              <button type="button" onClick={() => setPick(choices.findIndex((c) => c.correct))} className="mt-1.5 rounded-full border border-white/20 px-2.5 py-1 text-[11.5px] font-black text-white/75 hover:text-white">{ui.show}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
