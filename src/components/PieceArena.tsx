"use client";

import { type ReactNode, useEffect, useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Timer } from 'lucide-react';

/** A frieze of 피스: the race's gold zigzag, one after another. */
export function Meander({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg aria-hidden className={`block h-[11px] w-full ${className}`}>
      <defs><pattern id={`md-${id}`} width="24" height="11" patternUnits="userSpaceOnUse"><path d="M0 9.5 H3 V1.5 H12 V9.5 H15 V9.5 H24" fill="none" stroke="currentColor" strokeWidth="2" /></pattern></defs>
      <rect width="100%" height="11" fill={`url(#md-${id})`} />
    </svg>
  );
}

/** The 피스 board's own stage: bright gold with dark ink, beside 퍼즐피스's violet and 종합's dark hall. */
export function GoldPanel({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[26px] border border-[#c98a1c]/60 bg-[radial-gradient(120%_80%_at_50%_0%,#fff3c4_0%,#ffdc6e_38%,#f5bb3d_78%,#e8a42a_100%)] text-[#2b1a04]">
      <Meander className="mt-2 text-[#b87a14]/55" />
      {children}
    </div>
  );
}

/** What is left of the week, to the second. Its own clock, so only this part draws again each second. */
export function RaceClock({ ends }: { ends: number }) {
  const t = useTranslations('PieceRace');
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0), timer = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  const left = now ? Math.max(0, Math.floor((ends - now) / 1000)) : null;
  if (left === 0) return <p className="mt-3 text-[13px] font-black">{t('over')}</p>;
  const two = (v: number) => String(v).padStart(2, '0');
  const cells = left === null ? ['-', '--', '--', '--'] : [String(Math.floor(left / 86400)), two(Math.floor(left / 3600) % 24), two(Math.floor(left / 60) % 60), two(left % 60)];
  return (
    <p role="timer" className="mx-auto mt-3 inline-flex max-w-full items-center gap-2.5 rounded-2xl bg-[#2b1a04] px-4 py-2 text-white">
      <span className="flex shrink-0 items-center gap-1 text-[11.5px] font-black text-[#ffd76a]"><Timer size={13} />{t('closes')}</span>
      <span className="flex items-baseline gap-1.5 whitespace-nowrap font-mono text-[19px] font-black leading-none tabular-nums">
        {cells.map((c, i) => <span key={i}>{c}<span className="ml-0.5 font-sans text-[11px] font-bold text-white/70">{t((['day', 'hour', 'min', 'sec'] as const)[i])}</span></span>)}
      </span>
    </p>
  );
}
