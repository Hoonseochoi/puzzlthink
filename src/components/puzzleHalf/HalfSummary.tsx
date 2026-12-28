"use client";

// The day's place first, as it is now, with the buttons to dare friends right under it; then the ten cuts as small halves
// popping up one by one with their numbers, the score, and the way to practice. Without a place (a guest, a flagged run, a
// member hidden from the hall) the ten cuts lead and the share buttons come last.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AtSign, Check, Clock3, Crown, Link2, Shuffle, Trophy, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { MomentCard } from '@/components/MomentShare';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { useFocusResult } from '@/components/focus/focusStore';
import { shareSocial } from '@/lib/socialShare';
import { copyText, countShareEvent } from '@/lib/kakaoShare';
import { pct, tenths } from '@/lib/half/geometry';
import { accOf, beatUrl, dayLabel, fmtSecs, runAcc, sides, squares } from '@/lib/half/share';
import type { HalfCut, HalfOutcome } from '@/lib/halfApi';
import HalfThumb from './HalfThumb';
import HalfConfetti from './HalfConfetti';
import HalfScreen, { Dot } from './HalfScreen';
import { GRADE_COLOR, useTween } from './HalfMeter';
import { pointsOf } from './HalfRanking';
import { gradeWith, type HalfT } from './HalfControls';
import { buzz, endSound, tapSound } from './halfSound';

export default function HalfSummary({ t, cuts, outcome, day, tol, guest, fresh, onClose, onPractice }: { t: HalfT; cuts: HalfCut[]; outcome: HalfOutcome | null; day: string | null; tol: number; guest: boolean; fresh: boolean; onClose: () => void; onPractice: () => void }) {
  const en = useLocale() === 'en', ts = useTranslations('ShareEvent'), tc = useTranslations('Common');
  const sum = cuts.reduce((a, c) => a + c.err, 0), acc = runAcc(sum, 10), exact = cuts.filter((c) => c.err < tol).length, ms = outcome?.ms ?? cuts.reduce((a, c) => a + c.ms, 0);
  const [shown, setShown] = useState(fresh ? 0 : 10);
  const rank = !guest && !outcome?.flag ? outcome?.rank ?? null : null, [copied, setCopied] = useState(false);
  const num = useTween(shown >= 10 ? acc : fresh ? 0 : acc, 1100);
  useFocusResult();
  useEffect(() => {
    if (!fresh) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = 0;
    const id = window.setInterval(() => { n = calm ? 10 : n + 1; setShown(n); if (n >= 10) { window.clearInterval(id); endSound(); buzz([15, 40, 15]); } else tapSound(); }, 150);
    return () => window.clearInterval(id);
  }, [fresh]);
  const text = [t('shareLine', { avg: sides(sum / 10), acc: accOf(acc) }), rank ? t('shareRank', { n: rank }) : '', squares(cuts.map((c) => c.err)), exact ? t('shareExact', { n: exact }) : ''].filter(Boolean).join('\n');
  const url = beatUrl(en ? 'en' : 'ko', acc), best = outcome?.prevAcc != null && acc > outcome.prevAcc;
  const small = 'flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap rounded-2xl bg-white/10 px-1 text-[13px] font-black transition active:scale-[.98]';
  const copy = async () => { if (!(await copyText(`${text}\n${new URL(url, window.location.origin).href}`))) return; countShareEvent('copied', 'play', url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const social = (c: 'x' | 'threads', name: string) => <button type="button" onClick={() => shareSocial(c, { text: `${text} #퍼즐하프`, url, kind: 'play' })} className={small} data-half-share={c}>{c === 'threads' && <AtSign size={14} strokeWidth={2.6} aria-hidden className="shrink-0" />}{name}</button>;
  const share = (
    <div className="space-y-2" data-half-share-row>
      <KakaoShareButton label={t('shareKakao')} className="w-full !rounded-2xl !py-3.5 !text-[14px]" get={() => ({ title: rank ? t('cardTitleRank', { n: rank, acc: accOf(acc) }) : t('cardTitle', { avg: sides(sum / 10) }), description: t('cardDesc'), url, buttonTitle: t('cardButton'), kind: 'play' })} />
      <div className="grid grid-cols-3 gap-2">{social('x', 'X')}{social('threads', t('threads'))}<button type="button" onClick={() => void copy()} aria-live="polite" className={small} data-half-share="copy">{copied ? <Check size={14} className="shrink-0" /> : <Link2 size={14} className="shrink-0" />}{t(copied ? 'copied' : 'copyLink')}</button></div>
    </div>);
  return (
    <HalfScreen label={t('resultTitle')} scroll>
      <div className="mx-auto max-w-[560px] px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-summary>
        <div className="flex items-center justify-between"><Dot label={t('close')} onClick={onClose}><X size={19} /></Dot><p className="text-[14px] font-black">{day ? t(guest ? 'resultGuestDay' : 'resultDay', { date: dayLabel(day, en) }) : t('resultTitle')}</p><span className="w-10" /></div>

        {rank && (
          <section className="mt-3 text-center" data-half-rank-now={rank}>
            <p className={`${fresh ? 'hf-stamp !origin-center' : ''} text-[38px] font-black leading-[44px] tracking-[-0.05em] text-[#ffd84a]`}>{rank === 1 && <Crown size={32} fill="currentColor" className="-mt-2 mr-1.5 inline" />}{t('nowRank', { n: rank })}</p>
            <p className="mt-0.5 text-[13px] font-bold text-white/65">{t('nowOf', { all: outcome!.players, acc: accOf(acc) })}</p>
            {pointsOf(rank) > 0 && <p className="mx-auto mt-2 w-fit break-keep rounded-full bg-[#ffd84a]/15 px-3.5 py-1.5 text-[12.5px] font-black text-[#ffd84a]" data-half-pending={pointsOf(rank)}>{t('pointsPending', { n: pointsOf(rank) })}</p>}
            <div className="mt-3.5 rounded-[24px] border border-white/[.08] bg-white/[.06] p-3.5">
              <p className="mb-2.5 break-keep text-[15px] font-black leading-[21px]">{t('dareFriends')}</p>
              {share}
            </div>
          </section>)}

        <ol className="mt-3 grid grid-cols-5 gap-1.5">
          {cuts.map((c, i) => { const g = gradeWith(c.err, tol), [a, b] = tenths(c.share); return (
            <li key={c.shape.idx} className={`rounded-2xl bg-white/[.06] px-0.5 pb-1.5 pt-1 text-center ${i < shown ? 'hf-pop' : 'opacity-0'}`} style={g === 'perfect' ? { boxShadow: `inset 0 0 0 2px ${GRADE_COLOR.perfect}` } : undefined}>
              <HalfThumb rings={c.shape.rings} skin={c.shape.skin} art={c.shape.art} cut={c.cut} seed={c.shape.idx} size={58} className="mx-auto" />
              <p className="mt-0.5 truncate px-0.5 text-[9.5px] font-bold text-white/60">{en ? c.shape.en : c.shape.ko}</p>
              <p className="font-mono text-[11px] font-black tabular-nums" style={{ color: GRADE_COLOR[g] }}>{pct(Math.max(a, b))}</p>
              {outcome?.avgs?.[i] != null && <p className="text-[8.5px] font-bold text-white/40">{t('others', { n: pct(500 + Math.round(outcome.avgs[i]! / 100)) })}</p>}
            </li>); })}
        </ol>

        <div className="mt-4 text-center">
          <p className="text-[12.5px] font-bold text-white/60">{t('avg')}</p>
          <p className="mt-0.5 font-mono text-[34px] font-black leading-none tracking-[-0.04em] tabular-nums"><span className="text-[#ff8f7f]">{sides(sum / 10).split(' : ')[0]}</span><span className="mx-1.5 text-white/40">:</span><span className="text-[#7db2ff]">{sides(sum / 10).split(' : ')[1]}</span></p>
          <p className="mt-2 inline-flex items-baseline gap-1.5 rounded-full bg-[#ffd84a] px-4 py-1.5 text-[#1c1228]"><span className="text-[12px] font-black">{t('accuracy')}</span><span className="font-mono text-[20px] font-black tabular-nums">{accOf(Math.round(num))}</span></p>
          {best && <p className="mt-1.5 text-[12.5px] font-black text-[#ffd84a]">{t('newBest', { n: accOf(outcome!.prevAcc!) })}</p>}
        </div>
        <dl className={`mt-3 grid gap-1.5 text-center ${rank ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {[...(rank ? [] : [[<Trophy key="r" size={13} />, t('rank'), '—']]), [<Crown key="e" size={13} />, t('exactCount'), t('exactN', { n: exact })], [<Clock3 key="c" size={13} />, t('time'), fmtSecs(ms)]].map(([icon, k, v], i) => <div key={i} className="rounded-2xl bg-white/[.07] px-1 py-2.5"><dt className="flex items-center justify-center gap-1 text-[11px] font-bold text-white/55">{icon}{k}</dt><dd className="mt-1 font-mono text-[15px] font-black">{v}</dd></div>)}
        </dl>
        {outcome?.flag && <p className="mt-2 break-keep rounded-2xl bg-white/[.06] px-3 py-2 text-center text-[12px] font-bold text-white/70">{t('flagged')}</p>}

        <ResultAd placement="puzzle" delayMs={fresh ? (rank ? 2400 : 1600) : 0 /* after the confetti: nothing may fall over an ad */} className="mt-3" />
        <div className="space-y-2">
          {guest && <div className="rounded-2xl bg-white/[.07] p-3.5"><p className="mb-2.5 break-keep text-center text-[13px] font-bold leading-[19px] text-white/80">{t('guestDone')}</p><AuthButton full source="puzzle_half" /></div>}
          <button type="button" onClick={onPractice} data-half-practice className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black"><Shuffle size={18} />{t('toPractice')}</button>
          {!rank && share}
          <button type="button" onClick={onClose} className="w-full rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t('toLobby')}</button>
        </div>
        {!guest && <p className="mt-3 text-center text-[12px] font-bold text-white/50">{t('tomorrow')}</p>}
        <GuideNudge path="/puzzle-half" className="mt-3" />
        {fresh && !guest && !outcome?.flag && <MomentCard className="mt-4" moment={{ kind: 'record', game: 'puzzle-half', url: `/${en ? 'en' : 'ko'}/puzzle-half`, text: ts('momentRecord', { game: tc('puzzleHalf'), score: accOf(acc) }) }} />}
        <GameReviews game="puzzle_half" className="mt-4" />
      </div>
      <HalfConfetti burst={fresh && rank ? 1 : 0} />
    </HalfScreen>
  );
}
