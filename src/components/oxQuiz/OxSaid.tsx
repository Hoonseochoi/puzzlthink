"use client";

// After an answer: what was right, the story behind it, what the others chose, and how many of today's players are behind now.
// No clock runs here. On the middle question of each stage an ad has its place well under the button; it never moves anything.
import { useEffect, useState } from 'react';
import { ChevronRight, Flag } from 'lucide-react';
import AdSlot from '@/components/AdSlot';
import HalfConfetti from '@/components/puzzleHalf/HalfConfetti';
import { TOTAL, beatLine, crowdLine, opensWorld, percents, picksOf, type Beat } from '@/lib/ox/rules';
import { oxReport, type OxAnswer, type OxQuestion } from '@/lib/oxApi';
import { OxMark, type World } from './OxArt';
import type { OxT } from './OxRun';

/** The right answers that carry an ad under the button: one a stage. The card a run ends on has none: the result comes next. */
const AD_AT = new Set([3, 6, 10, 14, 18]);
/** The ad comes when the paper has landed: nothing may fall over an ad. Its room is held from the start. */
const AD_WAIT_MS = 2300;
const WHY = ['wrong', 'unclear', 'old', 'typo'] as const;

export default function OxSaid({ t, en, world, q, answer, before, streak, run, onNext }: { t: OxT; en: boolean; world: World; q: OxQuestion; answer: OxAnswer; before: Beat | null; streak: number; run: string; onNext: () => void }) {
  const out = !answer.ok, hasAd = AD_AT.has(q.idx) && !out, [ad, setAd] = useState(false);
  useEffect(() => { if (!hasAd) return; const id = window.setTimeout(() => setAd(true), AD_WAIT_MS); return () => window.clearTimeout(id); }, [hasAd]);
  const [report, setReport] = useState<'no' | 'ask' | 'done'>('no');
  const last = q.idx === TOTAL, picks = picksOf(q.idx), pct = percents(answer.shares.counts), line = beatLine(answer.beat, before), at = picks.indexOf(answer.answer), crowd = crowdLine(answer.shares.counts, at, answer.pick === null ? -1 : picks.indexOf(answer.pick));
  const label = (i: number) => (last ? (en ? q.choices?.[i].en : q.choices?.[i].ko) : picks[i]);
  return (
    <div className="ox-said" data-ok={answer.ok}>
      <div className="ox-sheet">
        <div className="ox-verdict"><p>{answer.ok ? t('right') : t(answer.pick === null ? 'timeout' : 'wrong')}{answer.ok && streak >= 2 && <span>{t('streak', { n: streak })}</span>}</p><div className="ox-truth"><span>{t('answerIs')}</span>{last ? <b>{label(at)}</b> : <OxMark world={world} kind={answer.answer as 'O' | 'X'} className="ox-truth-mark" />}</div></div>
        <p className="ox-again">{en ? q.text.en : q.text.ko}</p>
        <div className="ox-note"><b>{t('fact')}</b><p>{en ? answer.note.en : answer.note.ko}</p></div>
        <p className="ox-crowd" data-kind={crowd.kind}>{crowd.kind === 'few' ? t('fewShareNow', { n: crowd.n }) : t.rich(`crowd.${crowd.kind}`, { n: crowd.pct, b: (c) => <b>{c}</b> })}</p>
        {pct && <div className="ox-bars" aria-label={t('others')}>{picks.map((p, i) => <span key={p} data-right={i === at || undefined} data-mine={p === answer.pick || undefined} style={{ flexGrow: Math.max(last ? 17 : 14, pct[i]) }}><em>{last ? `${p}) ` : `${p} `}{pct[i]}%</em></span>)}</div>}
      </div>
      {out && <p className="ox-out">{t('outHere')}</p>}
      <div className="ox-beat" data-kind={line.kind}>
        {line.kind === 'beaten' ? <><p key={line.beaten}>{t('beat.beaten', { n: line.beaten })}</p>{line.up > 0 && before && answer.ok && <span className="ox-up">▲ {t('beat.up', { n: line.up })}</span>}<small>{t('beat.of', { n: answer.beat.players })}{!out && <> · {t('beat.past', { n: answer.beat.past })}</>}</small></>
          : <p>{line.kind === 'first' ? t('beat.first') : t('beat.none', { n: line.players })}</p>}
      </div>
      <button type="button" className="ox-go" onClick={onNext} data-ox-next>{t(last || out ? 'seeResult' : q.idx + 1 === TOTAL ? 'toLast' : opensWorld(q.idx + 1) ? 'toStage' : 'next')}<ChevronRight size={20} /></button>
      {report === 'no' ? <button type="button" className="ox-flag" onClick={() => setReport('ask')}><Flag size={12} />{t('report')}</button>
        : report === 'ask' ? <div className="ox-why">{WHY.map((w) => <button key={w} type="button" onClick={() => { void oxReport(run, q.idx, w); setReport('done'); }}>{t(`reportWhy.${w}`)}</button>)}</div>
          : <p className="ox-flag" role="status">{t('reported')}</p>}
      {hasAd && <div className="ox-ad">{ad && <AdSlot placement="lobby" tone={world === 1 || world === 6 ? 'light' : 'dark'} thin size="mx-auto h-[250px] w-[300px]" keepInFocus margin="0px" />}</div>}
      <HalfConfetti burst={line.kind === 'beaten' && (line.up > 0 || !before) && answer.ok ? q.idx : 0} />
    </div>
  );
}
