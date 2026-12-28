"use client";

// The end of a run: how far it got, how much of that was skill (1–12) and how much luck (13–20), the five stages with how many
// got to each of them today (real counts), the place among today's players, and a text or a picture to share that gives no
// question away. After practice or a day gone by: the same without a place and without sharing.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AtSign, Check, ImageDown, Infinity as Endless, Link2, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import GuideNudge from '@/components/GuideNudge';
import { MomentCard } from '@/components/MomentShare';
import ResultAd from '@/components/ResultAd';
import HalfConfetti from '@/components/puzzleHalf/HalfConfetti';
import GameReviews from '@/components/reviews/GameReviews';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { copyText, countShareEvent } from '@/lib/kakaoShare';
import { STAGES, TOTAL, fmtSecs, pointsOf, reachOf, squares } from '@/lib/ox/rules';
import { beatUrl, dayLabel } from '@/lib/ox/share';
import { drawOxCard } from '@/lib/ox/shareCard';
import type { OxMark, OxMode, OxOutcome, OxReach } from '@/lib/oxApi';
import { shareSocial } from '@/lib/socialShare';
import type { World } from './OxArt';
import type { OxT } from './OxRun';

export default function OxSummary({ t, mode, day, marks, total, outcome, reach, fresh, onSolo, onClose }: { t: OxT; mode: OxMode; day: string | null; marks: OxMark[]; total: number; outcome: OxOutcome | null; reach: OxReach | null; fresh: boolean; onSolo?: () => void; onClose: () => void }) {
  const en = useLocale() === 'en', { user } = useAuth(), ts = useTranslations('ShareEvent');
  const daily = mode.kind === 'daily', [shown, setShown] = useState(fresh ? 0 : marks.length), [copied, setCopied] = useState(false);
  const score = marks.filter((m) => m.ok).length, skill = marks.slice(0, 12).filter((m) => m.ok).length, luck = score - skill, ms = marks.reduce((a, m) => a + m.ms, 0), done = shown >= marks.length, all = score === TOTAL;
  useEffect(() => {
    if (!fresh) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let n = 0; const end = marks.length;
    const id = window.setInterval(() => { n = calm ? end : n + 1; setShown(n); if (n >= end) window.clearInterval(id); }, Math.min(140, 1500 / Math.max(1, end)));
    return () => window.clearInterval(id);
  }, [fresh, marks.length]);
  const rank = outcome?.rank ?? null, beaten = rank && outcome ? outcome.players - rank : 0, kind = t(`type.${reachOf(score)}`);
  const text = [t('shareLine', { n: score }), t('shareSplit', { a: skill, b: luck }), rank ? t('rankNow', { n: rank }) : '', squares(marks.map((m) => m.ok))].filter(Boolean).join('\n');
  const url = beatUrl(en ? 'en' : 'ko', score);
  const copy = async () => { if (!(await copyText(`${text}\n${new URL(url, window.location.origin).href}`))) return; countShareEvent('copied', 'play', url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const picture = async () => {
    try {
      const blob = await drawOxCard(marks.map((m) => m.ok), { title: t('title'), sub: en ? 'Skill & Luck' : '실력과운', score: String(score), of: `/${TOTAL}`, kind, line: day ? dayLabel(day, en) : '', levels: STAGES.map((s) => t(`level.${s.id}`)), url: `puzzlthink.com${en ? '/en' : ''}/ox-quiz` }, getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif');
      const file = new File([blob], 'ox-quiz.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${t('shareLine', { n: score })} ${new URL(url, window.location.origin).href}` }); } catch { /* closed again */ } return; }
      const a = document.createElement('a'), src = URL.createObjectURL(blob); a.href = src; a.download = 'ox-quiz.png'; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(src), 4000);
    } catch { /* no picture in this browser: the text is still there */ }
  };
  const social = (c: 'x' | 'threads', name: string) => <button type="button" onClick={() => shareSocial(c, { text, url, kind: 'play' })} data-ox-share={c}>{c === 'threads' && <AtSign size={14} strokeWidth={2.6} aria-hidden />}{name}</button>;
  return (
    <div className="ox-end" data-ox-summary={score}>
      <div className="ox-end-col">
        <header className="ox-top"><button type="button" className="ox-dot" aria-label={t('close')} onClick={onClose}><X size={19} /></button><p className="ox-where"><b>{daily ? (day ? t('resultDay', { date: dayLabel(day, en) }) : t('resultTitle')) : t('resultSet')}</b></p><span className="ox-dot ox-none" /></header>
        <section className="ox-end-hero">
          {daily && <p className="ox-end-kind" data-on={done || undefined}>{kind}</p>}
          <p className="ox-end-score"><b>{marks.slice(0, shown).filter((m) => m.ok).length}</b><span>/{total}</span></p>
          <p className="ox-end-stop">{!daily ? t('setDone', { n: score }) : all ? t('stopAll') : t('stopAt', { n: marks.length })}</p>
          {rank && outcome ? <p className="ox-end-rank" data-on={done || undefined} data-ox-rank={rank}><b>{t('rankNow', { n: rank })}</b> {t('rankOf', { all: outcome.players })}{beaten > 0 && <> · {t('passed', { n: beaten })}</>}</p> : daily && outcome && <p className="ox-end-rank" data-on={done || undefined}>{t('noRank')}</p>}
          {rank && pointsOf(rank, score) > 0 && <p className="ox-end-points" data-on={done || undefined} data-ox-pending={pointsOf(rank, score)}>{t('pointsPending', { n: pointsOf(rank, score) })}</p>}
        </section>
        <section className="ox-scale" aria-label={`${t('skill')} ${skill}/12, ${t('luck')} ${luck}/8`}>
          {([['skill', skill, 12, 'skillNote'], ['luck', luck, 8, 'luckNote']] as const).map(([k, n, of, note]) => <div key={k} data-k={k}><p><b>{t(k)}</b><small>{t(note)}</small><span>{n}<i>/{of}</i></span></p><div className="ox-scale-bar"><i style={{ width: done ? `${(n / of) * 100}%` : 0 }} /></div></div>)}
        </section>
        {reach && <p className="ox-reach-title">{t('reachTitle')}</p>}
        <ol className="ox-strata" data-reach={!!reach || undefined}>
          {STAGES.map((s, i) => { const row = Array.from({ length: s.to - s.from + 1 }, (_, k) => ({ idx: s.from + k, m: marks[s.from + k - 1] as OxMark | undefined })), world = s.id as World; return (
            <li key={s.id} data-w={world} data-far={!row[0].m || undefined}><span className="ox-strata-name">{t(`level.${world}`)}</span><span className="ox-strata-marks">{row.map(({ idx, m }) => <i key={idx} data-ok={m ? m.ok : 'none'} data-last={idx === TOTAL || undefined} data-on={!m || idx <= shown || undefined}>{!m ? '' : idx === TOTAL && m.ok ? '♛' : m.ok ? <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.4" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg> : <svg viewBox="0 0 20 20"><path d="M4 4 16 16M16 4 4 16" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></svg>}</i>)}</span><b className="ox-strata-n" data-ox-reach={reach?.[i]}>{reach ? t('peopleN', { n: reach[i] ?? 0 }) : `${row.filter((r) => r.m?.ok).length}/${row.length}`}</b></li>); })}
        </ol>
        {reach && <p className="ox-reach-last">{t('reachLast', { a: reach[5] ?? 0, b: reach[6] ?? 0 })}</p>}
        <dl className="ox-facts"><div><dt>{t('time')}</dt><dd>{ms < 60_000 ? t('secs', { n: fmtSecs(ms) }) : fmtSecs(ms)}</dd></div><div><dt>{t('avg')}</dt><dd>{t('secs', { n: fmtSecs(ms / Math.max(1, marks.length)) })}</dd></div></dl>
        {daily && (
          <div className="ox-share-row">
            <KakaoShareButton label={t('shareKakao')} className="w-full !rounded-2xl !py-3.5 !text-[15px]" get={() => ({ title: t('shareLine', { n: score }), description: t('cardDesc'), url, buttonTitle: t('cardButton'), kind: 'play' })} />
            <div>{social('x', 'X')}{social('threads', t('threads'))}<button type="button" onClick={() => void picture()} data-ox-share="picture"><ImageDown size={14} aria-hidden />{t('picture')}</button><button type="button" onClick={() => void copy()} aria-live="polite" data-ox-share="copy">{copied ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}{t(copied ? 'copied' : 'copyLink')}</button></div>
          </div>)}
        <ResultAd placement="puzzle" delayMs={fresh ? 3600 : 0 /* after the confetti: nothing may fall over an ad */} className="mt-3" />
        {!user && <div className="ox-guest"><p>{t('guestDone')}</p><AuthButton full source="ox_quiz" /></div>}
        {user && onSolo && <button type="button" className="ox-share-btn" onClick={onSolo} data-ox-to-solo><Endless size={19} />{t('toSolo')}</button>}
        <button type="button" className="ox-lobby-btn" onClick={onClose}>{t('toLobby')}</button>
        {daily && <p className="ox-sample">{t('tomorrow')}</p>}
        <GuideNudge path="/ox-quiz" className="mt-3" />
        {fresh && daily && rank && score >= 7 && <MomentCard className="mt-4" moment={{ kind: 'record', game: 'ox-quiz', url: `/${en ? 'en' : 'ko'}/ox-quiz`, text: ts('momentRecord', { game: t('title'), score: `${score}/${TOTAL}` }) }} />}
        <GameReviews game="ox_quiz" className="mt-4" />
      </div>
      <HalfConfetti burst={fresh && done && score >= (daily ? 7 : 15) ? 1 : 0} />
    </div>
  );
}
