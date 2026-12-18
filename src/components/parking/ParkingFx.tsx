"use client";
// 주차장 뺏기: the moments over the lot — confetti, the 최소수 lock stamp, the 뺏었어요 banner. CSS only (globals.css
// pk-*), switched off by prefers-reduced-motion. Also the special stage's full-screen moment and the expired notice.
import { useEffect, useState } from 'react';
import { Crown, Lock, Sparkles, Timer } from 'lucide-react';

const COLORS = ['#3ee8ff', '#ff4fd8', '#ffd23e', '#7bff9e', '#ff7ab8', '#a78bfa', '#ffffff'];

/** A burst of paper over the lot (positions fixed per piece, so every render draws the same burst). */
export function Confetti({ gold = false }: { gold?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[28px]">
      {Array.from({ length: 34 }, (_, i) => {
        const x = (i * 37) % 100, drift = ((i * 53) % 60) - 30, delay = (i % 9) * 0.07, spin = (i * 97) % 720 - 360;
        const color = gold ? (i % 3 ? '#ffc83d' : i % 2 ? '#fff1b8' : '#ffffff') : COLORS[i % COLORS.length];
        return <span key={i} className="pk-confetti absolute top-0 block" style={{ left: `${x}%`, width: i % 4 ? 7 : 10, height: i % 3 ? 12 : 7, background: color, borderRadius: i % 5 ? 2 : 6,
          animationDelay: `${delay}s`, ['--dx' as string]: `${drift}px`, ['--spin' as string]: `${spin}deg` }} />;
      })}
    </div>
  );
}

/** The 최소수 lock: a padlock drops onto the lot and a gold stamp lands with a ring. */
export function LockStamp({ text, sub }: { text: string; sub: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <div className="pk-ring absolute h-40 w-40 rounded-full border-4 border-[#ffc83d]" />
      <div className="pk-stamp flex -rotate-[8deg] flex-col items-center rounded-[22px] border-[5px] border-[#ffc83d] bg-[#1b1606]/85 px-6 py-3 shadow-[0_0_60px_rgba(255,200,61,0.45)] backdrop-blur-sm">
        <span className="pk-padlock mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-[#ffc83d] text-[#1d1606]"><Lock size={24} strokeWidth={2.6} /></span>
        <span className="text-[30px] font-black leading-8 tracking-[-0.04em] text-[#ffc83d]">{text}</span>
        <span className="mt-0.5 text-[11.5px] font-black text-[#fff1c2]/85">{sub}</span>
      </div>
    </div>
  );
}

/** 뺏었어요 / 주인이 됐어요: a ticket-like banner with a crown that drops in. */
export function StealBanner({ text, sub }: { text: string; sub: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30%] z-20 flex justify-center">
      <div className="pk-banner relative flex items-center gap-3 rounded-[20px] bg-[#ff4d5e] px-5 py-3 text-white shadow-[0_18px_50px_rgba(255,77,94,0.45)]">
        <span className="pk-crown flex h-11 w-11 items-center justify-center rounded-full bg-[#ffc83d] text-[#1d1606]"><Crown size={24} strokeWidth={2.6} /></span>
        <span>
          <span className="block text-[22px] font-black leading-7 tracking-[-0.04em]">{text}</span>
          <span className="block text-[11.5px] font-bold text-white/85">{sub}</span>
        </span>
        <span className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#15171d]" />
        <span className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#15171d]" />
      </div>
    </div>
  );
}

/** 스페셜 스테이지: a full-screen burst with the holographic hypercar, then the popup that says what a clear is worth. */
export function SpecialIntro({ title, popTitle, popLead, popNote, start, onStart, children }: {
  title: string; popTitle: string; popLead: string; popNote: string; start: string; onStart: () => void; children: React.ReactNode;
}) {
  const [step, setStep] = useState<'burst' | 'pop'>('burst');
  useEffect(() => { const id = window.setTimeout(() => setStep('pop'), 2100); return () => window.clearTimeout(id); }, []);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="pk-sp-veil fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#05040c]/92 px-5 backdrop-blur-sm"
      onClick={() => step === 'burst' && setStep('pop')}>
      <div aria-hidden className="pk-sp-burst absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(155,123,255,0.45), rgba(62,232,255,0.12) 35%, transparent 65%)' }} />
      <Confetti gold />
      <div className="relative flex w-full max-w-[420px] flex-col items-center text-center">
        <p className="pk-sp-title pk-sp-title-move break-keep text-[34px] font-black leading-[1.15] tracking-[-0.04em] sm:text-[42px]">{title}</p>
        <div className="pk-sp-car mt-4 w-[78%]">{children}</div>
        {step === 'pop' && (
          <div className="pk-pop mt-5 w-full rounded-[24px] border border-white/15 bg-[#0d0b18]/95 p-5 shadow-[0_0_80px_rgba(155,123,255,0.35)]">
            <p className="flex items-center justify-center gap-1.5 text-[13px] font-black text-[#fff36b]"><Sparkles size={15} />{popTitle}</p>
            <p className="mt-2 break-keep text-[17px] font-black leading-6 text-white">{popLead}</p>
            <p className="mt-1.5 break-keep text-[12px] font-bold text-white/55">{popNote}</p>
            <button type="button" autoFocus onClick={onStart} className="mt-4 w-full rounded-2xl bg-[linear-gradient(90deg,#5ef1ff,#ff6bf0,#fff36b)] py-3 text-[15px] font-black text-[#120a1c] active:scale-[0.98]">{start}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The 30 minutes ran out: the lot went back to nobody. */
export function ExpiredNotice({ title, lead, back, onBack }: { title: string; lead: string; back: string; onBack: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center rounded-[28px] bg-[#05060b]/80 p-6 backdrop-blur-[2px]">
      <div className="pk-pop max-w-[320px] rounded-[22px] border border-[#ff2d55]/40 bg-[#160a10] p-5 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ff2d55]/15 text-[#ff5c7a]"><Timer size={24} /></span>
        <p className="mt-3 break-keep text-[16px] font-black text-white">{title}</p>
        <p className="mt-1.5 break-keep text-[12px] font-bold leading-5 text-white/60">{lead}</p>
        <button type="button" onClick={onBack} className="mt-4 w-full rounded-2xl bg-white py-2.5 text-[13px] font-black text-[#0b0c10] active:scale-[0.98]">{back}</button>
      </div>
    </div>
  );
}
