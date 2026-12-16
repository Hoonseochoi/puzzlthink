"use client";

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Timer } from 'lucide-react';
import { timeLeft, useNow } from '@/lib/useNow';

/**
 * 「마감까지 n일 n시간 남음」, or 「마감까지 n시간 n분 남음」 under a day; `short` drops 「마감까지」 (「n일 n시간 남음」) for
 * narrow banners, where the timer icon says it. Nothing before hydration or once `ends` has passed.
 */
export function useDeadlineText(ends: number, short = false) {
  const t = useTranslations('Deadline');
  const now = useNow();
  const left = now ? timeLeft(ends, now) : null;
  if (!left) return null;
  if (left.d) return t(short ? 'daysShort' : 'days', { d: left.d, h: left.h });
  if (left.h) return t(short ? 'hoursShort' : 'hours', { h: left.h, m: left.m });
  return t(short ? 'minutesShort' : 'minutes', { m: left.m });
}

/** A small timer pill with what is left until a race week ends (ms). `className` sets the colours. */
export default function DeadlineLeft({ ends, className = '', style, short = false }: { ends: number; className?: string; style?: CSSProperties; short?: boolean }) {
  const text = useDeadlineText(ends, short);
  if (!text) return null;
  return <span className={`inline-flex min-w-0 items-center gap-1 whitespace-nowrap ${className}`} style={style}><Timer size={12} className="shrink-0" /><span className="truncate">{text}</span></span>;
}
