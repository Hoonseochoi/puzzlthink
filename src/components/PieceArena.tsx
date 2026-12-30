"use client";

import { useEffect, useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Timer } from 'lucide-react';
import { Piece } from './Piece';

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

/** 「[피스] 42」: a number of pieces in the 기록실's own digits. */
export const Pieces = ({ n, size = 10 }: { n: number; size?: number }) => <span className="inline-flex items-center gap-1.5 tabular-nums"><Piece size={size} />{n}</span>;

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
  if (left === 0) return <span>{t('over')}</span>;
  const two = (v: number) => String(v).padStart(2, '0');
  const cells = left === null ? ['-', '--', '--', '--'] : [String(Math.floor(left / 86400)), two(Math.floor(left / 3600) % 24), two(Math.floor(left / 60) % 60), two(left % 60)];
  return (
    <span role="timer" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/35 px-2.5 py-1 text-[#ffd76a]">
      <Timer size={13} aria-hidden />{t('closes')}
      <span className="flex gap-1 text-[13px] font-black tabular-nums text-white">{cells.map((c, i) => <span key={i}>{c}<span className="text-[11px] font-bold text-white/75">{t((['day', 'hour', 'min', 'sec'] as const)[i])}</span></span>)}</span>
    </span>
  );
}
