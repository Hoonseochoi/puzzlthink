// 주차장 뺏기: the moments over the lot — confetti, the 최소수 lock stamp, the 뺏었어요 banner. CSS only (globals.css
// pk-*), switched off by prefers-reduced-motion.
import { Crown, Lock } from 'lucide-react';

const COLORS = ['#ffc83d', '#ff4d5e', '#4fd1c5', '#60a5fa', '#a78bfa', '#f9a8d4', '#ffffff'];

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
