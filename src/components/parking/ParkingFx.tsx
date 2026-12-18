"use client";
// 오늘의 주차장: the moments over the lot — confetti, the 최소수 lock stamp, the 뺏었어요 banner. CSS only (globals.css
// pk-*), switched off by prefers-reduced-motion. Also the hidden stage's full-screen moment and the expired notice.
import { useEffect, useState } from 'react';
import { Crown, Lock, Timer } from 'lucide-react';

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

/** 히든 스테이지 : 헬모드, in three beats: the stage switches on (red flash, siren, warning tape, glitching title, the page
 *  turning to hell tone behind it), the hell mode guide (what this board is), then the reward popup (the icon and 3
 *  points). A tap moves the first beat on; the other two wait for their button. */
export function HellIntro({ kicker, on, title, guide, guideNote, next, popTitle, popLead, popNote, pts, start, icon, onStart, children }: {
  kicker: string; on: string; title: string; guide: string; guideNote: string; next: string; popTitle: string; popLead: string; popNote: string;
  pts: string; start: string; icon: React.ReactNode; onStart: () => void; children: React.ReactNode;
}) {
  const [step, setStep] = useState<'on' | 'guide' | 'reward'>('on');
  useEffect(() => { if (step !== 'on') return; const id = window.setTimeout(() => setStep('guide'), 1900); return () => window.clearTimeout(id); }, [step]);
  const tape = (
    <div className="flex whitespace-nowrap font-mono text-[11px] font-black tracking-[0.3em] text-[#14020a]">
      {Array.from({ length: 2 }, (_, k) => <span key={k} className="pk-hell-tape-run shrink-0 pr-6">{Array.from({ length: 8 }, () => `${kicker} ✕ `).join('')}</span>)}
    </div>
  );
  return (
    <div role="dialog" aria-modal="true" aria-label={title} data-step={step}
      className="pk-hell-veil fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#0a0206]/90 px-5 backdrop-blur-sm"
      onClick={() => step === 'on' && setStep('guide')}>
      <div aria-hidden className="pk-hell-flash absolute inset-0 bg-[#ff1f45]" />
      <div aria-hidden className="pk-hell-siren absolute left-1/2 top-1/2 h-[180vmax] w-[180vmax] -translate-x-1/2 -translate-y-1/2" />
      <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 46%, rgba(255,32,72,0.42), rgba(196,18,138,0.14) 38%, transparent 68%)' }} />
      <div aria-hidden className="hell-scan absolute inset-0" />
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} aria-hidden className="pk-hell-ember absolute bottom-[-12px] h-1.5 w-1.5 rounded-full bg-[#ff5470]"
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.35}s`, animationDuration: `${2.6 + (i % 5) * 0.5}s` }} />
      ))}
      <div aria-hidden className="pk-hell-tape absolute left-[-10%] right-[-10%] top-[11%] -rotate-3 overflow-hidden bg-[#ffd23e] py-1">{tape}</div>
      <div aria-hidden className="pk-hell-tape absolute bottom-[12%] left-[-10%] right-[-10%] rotate-2 overflow-hidden bg-[#ff3355] py-1">{tape}</div>

      <div className="relative flex w-full max-w-[420px] flex-col items-center text-center">
        {step === 'on' ? (
          <>
            <p className="pk-hell-kick font-mono text-[13px] font-black tracking-[0.45em] text-[#ff8aa0]">{kicker}</p>
            <p data-text={on} className="pk-hell-title hell-glitch mt-2 break-keep text-[44px] font-black leading-[1.05] tracking-[-0.04em] text-white sm:text-[54px]">{on}</p>
            <div className="pk-hell-car mt-5 w-[82%]">{children}</div>
          </>
        ) : (
          <>
            <p className="font-mono text-[11px] font-black tracking-[0.45em] text-[#ff8aa0]">{kicker}</p>
            <p data-text={title} className="hell-glitch hell-neon mt-1 break-keep text-[27px] font-black leading-[1.15] tracking-[-0.03em] sm:text-[32px]">{title}</p>
            <div className="mt-3 w-[62%]">{children}</div>
            {step === 'guide' ? (
              <div key="guide" className="pk-pop mt-4 w-full rounded-[24px] border border-[#ff3355]/45 bg-[#14050b]/95 p-5 shadow-[0_0_70px_rgba(255,32,72,0.35)]">
                <p className="break-keep text-[17px] font-black leading-6 text-white">{guide}</p>
                <p className="mt-1.5 break-keep text-[12.5px] font-bold leading-5 text-white/60">{guideNote}</p>
                <button type="button" autoFocus onClick={() => setStep('reward')} className="mt-4 w-full rounded-2xl border border-white/15 bg-white/[0.06] py-3 text-[14px] font-black text-white active:scale-[0.98]">{next}</button>
              </div>
            ) : (
              <div key="reward" className="pk-pop mt-4 w-full rounded-[24px] border border-[#ff3355]/45 bg-[#14050b]/95 p-5 shadow-[0_0_70px_rgba(255,32,72,0.4)]">
                <p className="text-[12px] font-black tracking-[0.12em] text-[#ff8aa0]">{popTitle}</p>
                <div className="mt-2 flex items-center justify-center gap-4">
                  <span className="pk-hell-icon">{icon}</span>
                  <span className="pk-hell-pts font-mono text-[40px] font-black leading-none text-white">{pts}</span>
                </div>
                <p className="mt-3 break-keep text-[16px] font-black leading-6 text-white">{popLead}</p>
                <p className="mt-1.5 break-keep text-[12px] font-bold text-white/55">{popNote}</p>
                <button type="button" autoFocus onClick={onStart} className="hell-btn mt-4 w-full rounded-2xl py-3 text-[15px] font-black text-white active:scale-[0.98]">{start}</button>
              </div>
            )}
          </>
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
