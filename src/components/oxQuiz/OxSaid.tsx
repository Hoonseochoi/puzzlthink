"use client";

// After an answer: what was right, the story behind it, what the others chose, and how many of today's players are behind now.
// No clock runs here. On the middle question of each stage an ad has its place well under the button; it never moves anything.
import { useEffect, useState } from 'react';
import { ChevronRight, Flag } from 'lucide-react';
import AdSlot from '@/components/AdSlot';
import HalfConfetti from '@/components/puzzleHalf/HalfConfetti';
import { beatLine, crowdLine, opensWorld, percents, picksOf, type Beat } from '@/lib/ox/rules';
import { accText } from '@/lib/ox/share';
import { oxReport, type OxAnswer, type OxMode, type OxQuestion } from '@/lib/oxApi';
import { OxMark, type World } from './OxArt';
import type { OxT } from './OxRun';

/** The right answers that carry an ad under the button: one a stage. The card a run ends on has none: the result comes next. */
const AD_AT = new Set([3, 6, 10, 14, 18]);
/** 솔로 has no stages and no end: an ad after every seventh answer, right or wrong. */
const SOLO_AD = 7;
/** The ad comes when the paper has landed: nothing may fall over an ad. Its room is held from the start. */
const AD_WAIT_MS = 2300;
const WHY = ['wrong', 'unclear', 'old', 'typo'] as const;

export default function OxSaid({ t, en, world, mode, total, q, answer, before, streak, onNext, onQuit }: { t: OxT; en: boolean; world: World; mode: OxMode; total: number; q: OxQuestion; answer: OxAnswer; before: Beat | null; streak: number; onNext: () => void; onQuit: () => void }) {
  const solo = mode.kind === 'solo', out = mode.kind === 'daily' && !answer.ok, hasAd = solo ? q.idx % SOLO_AD === 0 : AD_AT.has(q.idx) && !out, [ad, setAd] = useState(false);
  useEffect(() => { if (!hasAd) return; const id = window.setTimeout(() => setAd(true), AD_WAIT_MS); return () => window.clearTimeout(id); }, [hasAd]);
  const [report, setReport] = useState<'no' | 'ask' | 'done'>('no');
  const last = !!q.choices, end = out || (!solo && q.idx >= total), picks = picksOf(last), pct = percents(answer.shares.counts), line = answer.beat ? beatLine(answer.beat, before) : null, me = answer.me, at = picks.indexOf(answer.answer), crowd = crowdLine(answer.shares.counts, at, answer.pick === null ? -1 : picks.indexOf(answer.pick));
  const label = (i: number) => (last ? (en ? q.choices?.[i].en : q.choices?.[i].ko) : picks[i]);
  return (
    <div className="ox-said" data-ok={answer.ok}>
      <div className="ox-sheet">
        <div className="ox-verdict"><p>{answer.ok ? t('right') : t(answer.gone ? 'goneWord' : answer.pick === null ? 'timeout' : 'wrong')}{answer.ok && streak >= 2 && <span>{t('streak', { n: streak })}</span>}</p><div className="ox-truth"><span>{t('answerIs')}</span>{last ? <b>{label(at)}</b> : <OxMark world={world} kind={answer.answer as 'O' | 'X'} className="ox-truth-mark" />}</div></div>
        <p className="ox-again">{en ? q.text.en : q.text.ko}</p>
        <div className="ox-note"><b>{t('fact')}</b><p>{en ? answer.note.en : answer.note.ko}</p></div>
        {!(crowd.kind === 'few' && crowd.n === 0) && <p className="ox-crowd" data-kind={crowd.kind}>{crowd.kind === 'few' ? t('fewShareNow', { n: crowd.n }) : t.rich(`crowd.${crowd.kind}`, { n: crowd.pct, b: (c) => <b>{c}</b> })}</p>}
        {pct && <div className="ox-bars" aria-label={t('others')}>{picks.map((p, i) => <span key={p} data-right={i === at || undefined} data-mine={p === answer.pick || undefined} style={{ flexGrow: Math.max(last ? 17 : 14, pct[i]) }}><em>{last ? `${p}) ` : `${p} `}{pct[i]}%</em></span>)}</div>}
      </div>
      {out && <p className="ox-out">{t('outHere')}</p>}
      {me && <div className="ox-beat" data-kind="solo"><p key={me.n}>{t('soloAcc', { n: accText(me.acc ?? 0) })}</p><small>{t('soloN', { n: me.n })} · {me.rank ? t('soloRank', { n: me.rank, all: me.players }) : me.need > 0 ? t('soloNeed', { n: me.need }) : t('soloHidden')}</small></div>}
      {line && answer.beat && <div className="ox-beat" data-kind={line.kind}>
        {line.kind === 'beaten' ? <><p key={line.beaten}>{t('beat.beaten', { n: line.beaten })}</p>{line.up > 0 && before && answer.ok && <span className="ox-up">▲ {t('beat.up', { n: line.up })}</span>}<small>{t('beat.of', { n: answer.beat.players })}{!out && <> · {t('beat.past', { n: answer.beat.past })}</>}</small></>
          : <p>{line.kind === 'first' ? t('beat.first') : t('beat.none', { n: line.players })}</p>}
      </div>}
      <button type="button" className="ox-go" onClick={onNext} data-ox-next>{t(end ? 'seeResult' : solo ? 'next' : q.idx + 1 === total ? 'toLast' : opensWorld(q.idx + 1) ? 'toStage' : 'next')}<ChevronRight size={20} /></button>
      {solo && <button type="button" className="ox-quit" onClick={onQuit} data-ox-quit>{t('soloQuit')}</button>}
      {report === 'no' ? <button type="button" className="ox-flag" onClick={() => setReport('ask')}><Flag size={12} />{t('report')}</button>
        : report === 'ask' ? <div className="ox-why">{WHY.map((w) => <button key={w} type="button" onClick={() => { oxReport(answer.q, w); setReport('done'); }}>{t(`reportWhy.${w}`)}</button>)}</div>
          : <p className="ox-flag" role="status">{t('reported')}</p>}
      {hasAd && <div className="ox-ad">{ad && <AdSlot placement="lobby" tone={world === 1 || world === 6 ? 'light' : 'dark'} thin size="mx-auto h-[250px] w-[300px]" keepInFocus margin="0px" />}</div>}
      <HalfConfetti burst={line?.kind === 'beaten' && (line.up > 0 || !before) && answer.ok ? q.idx : 0} />
    </div>
  );
}
