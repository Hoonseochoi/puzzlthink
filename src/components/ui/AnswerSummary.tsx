"use client";

import { useTranslations } from 'next-intl';
import type { AnswerCheck } from '@/lib/answerCheck';

/**
 * The line under a finished match's board: how many places I had wrong and how many were left, with the board's own
 * marks as the legend. `track`: a line puzzle, whose answer is drawn as a road of this colour ('' = each pair's own).
 */
export default function AnswerSummary({ check, track, className = '' }: { check: AnswerCheck; track?: string; className?: string }) {
  const t = useTranslations('AnswerCheck');
  const line = track !== undefined;
  const road = line && <span className="flex items-center gap-1.5"><i aria-hidden className="h-2 w-5 rounded-full" style={{ background: track || 'linear-gradient(90deg, #ff4d5e, #ffc23d, #3fcf6a, #3f8cff)', opacity: check.touched ? 0.7 : 1 }} />{t('answer')}</span>;
  return (
    <p role="status" data-testid="answer-summary" className={`flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 break-keep text-[12.5px] font-black leading-5 text-white/80 ${className}`}>
      {!check.touched ? road || t('answerShown') : check.done ? t('allRight') : <>
        {road}
        {check.wrong.size === 0 ? <span className="text-[#7ee2ae]">{t('noneWrong')}</span>
          : <span className="flex items-center gap-1.5 text-[#ff9a9a]">
            {line ? <i aria-hidden className="h-0 w-5 border-t-[3px] border-dashed border-[#ff6b72]" /> : <i aria-hidden className="h-3.5 w-3.5 rounded-[4px] border-2 border-[#ff6b72] bg-[#e5484d]/25" />}
            {t('wrongN', { n: check.wrong.size })}
          </span>}
        {check.left.size > 0 && <span className="flex items-center gap-1.5">
          {!line && <i aria-hidden className="h-3.5 w-3.5 rounded-full border-2 border-dashed border-white/70" />}
          {t('leftN', { n: check.left.size })}
        </span>}
      </>}
    </p>
  );
}
