import type { ReactNode } from 'react';
import { Clock3, Timer } from 'lucide-react';

/** The clock of a puzzle being solved: time so far, or time left (`limited`), which pulses in the accent at the end. */
export function ClockPill({ text, limited = false, urgent = false, className = '' }: { text: string; limited?: boolean; urgent?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-black tabular-nums ${urgent ? 'bg-(--accent) text-(--accent-ink) motion-safe:animate-pulse' : 'bg-black/50 text-white/85 ring-1 ring-white/10'} ${className}`}>
      {limited ? <Timer size={14} /> : <Clock3 size={14} />}{text}
    </span>
  );
}

/** Time left against a holder's record (part = 1 full … 0 out of time): a thin bar along the top edge of the board's card (`relative`), so it takes no room and moves nothing. */
export function TimeBar({ part, urgent }: { part: number; urgent: boolean }) {
  return (
    <div aria-hidden className="absolute inset-x-4 top-0 h-1 overflow-hidden rounded-b-full bg-white/10">
      <div className={`h-full origin-left rounded-full transition-transform duration-500 ease-linear motion-reduce:transition-none ${urgent ? 'bg-[#ff6b5a]' : 'bg-(--accent)'}`} style={{ transform: `scaleX(${Math.max(0, Math.min(1, part))})` }} />
    </div>
  );
}

/** A result's headline: the icon on a glossy stone, then the words. As tall as the plain line it replaced, so the ad below stays put. */
export function WinHeadline({ tone, icon, children }: { tone: 'clear' | 'crown'; icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-2.5 text-2xl font-black">
      <span className={`bd-stamp -my-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-[0_4px_14px_rgba(0,0,0,.45)] ${tone === 'crown'
        ? 'bg-[radial-gradient(circle_at_35%_28%,#fff0b8,#f2c14e_55%,#b77d0a)] text-[#3a2600]'
        : 'bg-[radial-gradient(circle_at_35%_28%,#c9f7dc,#46c985_55%,#1c7a4a)] text-[#04250f]'}`}>{icon}</span>
      <span className="min-w-0 break-keep">{children}</span>
    </p>
  );
}
