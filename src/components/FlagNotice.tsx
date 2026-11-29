"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Send, ShieldAlert } from 'lucide-react';
import { BugReportDialog } from './BugReport';

/**
 * Why the anti-cheat checks did not count a run: too fast, left the board 3+ times, not confirmed as played on the
 * board, or moves whose timing did not look like a person playing them (challenge run validation: flag 'pace').
 */
export type FlagReason = 'fast' | 'away' | 'board' | 'pace';

/** What the review needs to find and check the run; empty values are left out. `ms` is shown as m:ss.s and in ms. */
export type FlagFacts = { mode?: string | null; run?: string | null; board?: string | null; ms?: number | null; score?: number | string | null; flag?: string | null; [key: string]: string | number | null | undefined };

const kst = (d: Date) => `${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(d)} KST`;
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;

/** The run's facts as plain `key: value` lines (language-neutral: the owner reads them in the report). */
export function flagFactsText(game: string, reason: FlagReason, facts: FlagFacts, at: Date) {
  const { ms, ...rest } = facts;
  const lines: [string, string | number | null | undefined][] = [
    ['game', game], ...Object.entries(rest).filter(([k]) => k !== 'flag'),
    ['time', typeof ms === 'number' ? `${clock(ms)} (${ms} ms)` : null],
    ['reason', facts.flag && facts.flag !== reason ? `${reason} (${facts.flag})` : reason],
    ['at', kst(at)],
  ];
  return lines.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `${k}: ${v}`).join('\n');
}

/**
 * Shown on every result the anti-cheat checks did not count: says so without accusing, gives the reason, and opens a
 * prefilled error report (category `flag`) so the owner can review the run and give the record back
 * (docs/flag-appeal.md). `game`: the bug-report id (as in BugReport's list); `name`: the game's name.
 */
export default function FlagNotice({ game, name, reason, reasonText, facts, className = '' }: {
  game: string; name: string; reason: FlagReason; reasonText?: string; facts: FlagFacts; className?: string;
}) {
  const t = useTranslations('FlagNotice');
  const [at] = useState(() => new Date()); // when the result came back, for finding the run
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <div className={`rounded-2xl border border-[#ffb35c]/35 bg-[#ffb35c]/[0.08] px-4 py-3.5 text-left ${className}`} data-testid="flag-notice">
      <p className="flex items-center gap-2 text-[15px] font-black text-[#ffd29a]"><ShieldAlert size={18} className="shrink-0" />{t('title')}</p>
      <p className="mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/80">{t('body')}</p>
      <p className="mt-1 break-keep text-[11px] leading-4 text-white/45">{reasonText ?? t(`reason_${reason}`)}</p>
      {sent ? (
        <p className="mt-3 flex items-center gap-1.5 break-keep text-xs font-black text-[#7ee2ae]" data-testid="flag-notice-sent"><CheckCircle2 size={15} className="shrink-0" />{t('sent')}</p>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#ffb35c] px-3.5 py-2 text-xs font-black text-[#2a1600] transition hover:bg-[#ffc27a]">
          <Send size={13} />{t('button')}
        </button>
      )}
      <BugReportDialog open={open} game={{ id: game, name }} prefill={{ category: 'flag', facts: flagFactsText(game, reason, facts, at) }}
        onClose={() => setOpen(false)} onSent={() => setSent(true)} />
    </div>
  );
}
