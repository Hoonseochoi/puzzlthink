"use client";

// The end of a run: how far it got, how much of that was skill (1–12) and how much luck (13–20), the five stages down to the
// question it fell at, the place among today's players, and a text to share that gives no question away.
import { useEffect, useState } from 'react';
import { Check, Share2, X } from 'lucide-react';
import ResultAd from '@/components/ResultAd';
import HalfConfetti from '@/components/puzzleHalf/HalfConfetti';
import { copyText } from '@/lib/kakaoShare';
import { STAGES, TOTAL, fmtSecs, reachOf, squares } from '@/lib/ox/rules';
import type { OxMark, OxOutcome } from '@/lib/oxApi';
import type { World } from './OxArt';
import type { OxT } from './OxRun';


export default function OxSummary({ t, marks, outcome, fresh, sample, onClose }: { t: OxT; marks: OxMark[]; outcome: OxOutcome | null; fresh: boolean; sample: boolean; onClose: () => void }) {
  const [shown, setShown] = useState(fresh ? 0 : marks.length), [copied, setCopied] = useState(false);
  const score = marks.filter((m) => m.ok).length, skill = marks.slice(0, 12).filter((m) => m.ok).length, luck = score - skill, ms = marks.reduce((a, m) => a + m.ms, 0), done = shown >= marks.length, all = score === TOTAL;
  useEffect(() => {
    if (!fresh) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let n = 0; const end = marks.length;
    const id = window.setInterval(() => { n = calm ? end : n + 1; setShown(n); if (n >= end) window.clearInterval(id); }, Math.min(140, 1500 / end));
    return () => window.clearInterval(id);
  }, [fresh, marks.length]);
  const text = [t('shareLine', { n: score }), t('shareSplit', { a: skill, b: luck }), outcome ? `${t('rankNow', { n: outcome.rank })}` : '', squares(marks.map((m) => m.ok))].filter(Boolean).join('\n');
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    if (await copyText(`${text}\n${url}`)) { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
  };
  const beaten = outcome ? outcome.players - outcome.rank : 0;
  return (
    <div className="ox-end" data-ox-summary>
      <div className="ox-end-col">
        <header className="ox-top"><button type="button" className="ox-dot" aria-label={t('close')} onClick={onClose}><X size={19} /></button><p className="ox-where"><b>{t('resultTitle')}</b></p><span className="ox-dot ox-none" /></header>
        <section className="ox-end-hero">
          <p className="ox-end-kind" data-on={done || undefined}>{t(`type.${reachOf(score)}`)}</p>
          <p className="ox-end-score"><b>{marks.slice(0, shown).filter((m) => m.ok).length}</b><span>/20</span></p>
          <p className="ox-end-stop">{all ? t('stopAll') : t('stopAt', { n: marks.length })}</p>
          {outcome && <p className="ox-end-rank" data-on={done || undefined}><b>{t('rankNow', { n: outcome.rank })}</b> {t('rankOf', { all: outcome.players })}{beaten > 0 && <> · {t('passed', { n: beaten })}</>}</p>}
        </section>
        <section className="ox-scale" aria-label={`${t('skill')} ${skill}/12, ${t('luck')} ${luck}/8`}>
          {([['skill', skill, 12, 'skillNote'], ['luck', luck, 8, 'luckNote']] as const).map(([k, n, all, note]) => <div key={k} data-k={k}><p><b>{t(k)}</b><small>{t(note)}</small><span>{n}<i>/{all}</i></span></p><div className="ox-scale-bar"><i style={{ width: done ? `${(n / all) * 100}%` : 0 }} /></div></div>)}
        </section>
        <ol className="ox-strata">
          {STAGES.map((s) => { const row = Array.from({ length: s.to - s.from + 1 }, (_, i) => ({ idx: s.from + i, m: marks[s.from + i - 1] as OxMark | undefined })), world = s.id as World; return (
            <li key={s.id} data-w={world} data-far={!row[0].m || undefined}><span className="ox-strata-name">{t(`level.${world}`)}</span><span className="ox-strata-marks">{row.map(({ idx, m }) => <i key={idx} data-ok={m ? m.ok : 'none'} data-last={idx === TOTAL || undefined} data-on={!m || idx <= shown || undefined}>{!m ? '' : idx === TOTAL && m.ok ? '♛' : m.ok ? <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.4" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg> : <svg viewBox="0 0 20 20"><path d="M4 4 16 16M16 4 4 16" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></svg>}</i>)}</span><b className="ox-strata-n">{row.filter((r) => r.m?.ok).length}/{row.length}</b></li>); })}
        </ol>
        <dl className="ox-facts"><div><dt>{t('time')}</dt><dd>{ms < 60_000 ? t('secs', { n: fmtSecs(ms) }) : fmtSecs(ms)}</dd></div><div><dt>{t('avg')}</dt><dd>{t('secs', { n: fmtSecs(ms / Math.max(1, marks.length)) })}</dd></div></dl>
        <button type="button" className="ox-share-btn" onClick={() => void share()}>{copied ? <Check size={18} /> : <Share2 size={18} />}{t(copied ? 'copied' : 'share')}</button>
        <ResultAd placement="puzzle" delayMs={fresh ? 3600 : 0 /* after the confetti: nothing may fall over an ad */} className="mt-3" />
        <button type="button" className="ox-lobby-btn" onClick={onClose}>{t('toLobby')}</button>
        {sample && <p className="ox-sample">{t('sampleNote')}</p>}
      </div>
      <HalfConfetti burst={fresh && done && score >= 7 ? 1 : 0} />
    </div>
  );
}
