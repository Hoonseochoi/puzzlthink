"use client";

// The ten cuts again: small halves popping up one by one with their numbers, then the score, the day's place, the share
// buttons and the way to practice.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Clock3, Crown, Shuffle, Trophy, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { MomentCard } from '@/components/MomentShare';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { useFocusResult } from '@/components/focus/focusStore';
import { shareSocial } from '@/lib/socialShare';
import { pct, tenths } from '@/lib/half/geometry';
import { accOf, beatUrl, dayLabel, fmtSecs, runAcc, sides, squares } from '@/lib/half/share';
import type { HalfCut, HalfOutcome } from '@/lib/halfApi';
import HalfThumb from './HalfThumb';
import HalfScreen, { Dot } from './HalfScreen';
import { GRADE_COLOR, useTween } from './HalfMeter';
import { gradeWith, type HalfT } from './HalfControls';
import { buzz, endSound, tapSound } from './halfSound';

export default function HalfSummary({ t, cuts, outcome, day, tol, guest, fresh, onClose, onPractice }: { t: HalfT; cuts: HalfCut[]; outcome: HalfOutcome | null; day: string | null; tol: number; guest: boolean; fresh: boolean; onClose: () => void; onPractice: () => void }) {
  const en = useLocale() === 'en', ts = useTranslations('ShareEvent'), tc = useTranslations('Common');
  const sum = cuts.reduce((a, c) => a + c.err, 0), acc = runAcc(sum, 10), exact = cuts.filter((c) => c.err < tol).length, ms = outcome?.ms ?? cuts.reduce((a, c) => a + c.ms, 0);
  const [shown, setShown] = useState(fresh ? 0 : 10);
  const num = useTween(shown >= 10 ? acc : fresh ? 0 : acc, 1100);
  useFocusResult();
  useEffect(() => {
    if (!fresh) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = 0;
    const id = window.setInterval(() => { n = calm ? 10 : n + 1; setShown(n); if (n >= 10) { window.clearInterval(id); endSound(); buzz([15, 40, 15]); } else tapSound(); }, 150);
    return () => window.clearInterval(id);
  }, [fresh]);
  const text = [t('shareLine', { avg: sides(sum / 10), acc: accOf(acc) }), squares(cuts.map((c) => c.err)), exact ? t('shareExact', { n: exact }) : ''].filter(Boolean).join('\n');
  const url = beatUrl(en ? 'en' : 'ko', acc), best = outcome?.prevAcc != null && acc > outcome.prevAcc;
  const social = (c: 'x' | 'threads', name: string) => <button type="button" onClick={() => shareSocial(c, { text: `${text} #퍼즐하프`, url, kind: 'play' })} className="rounded-2xl bg-white/10 py-3 text-[13px] font-black" data-half-share={c}>{name}</button>;
  return (
    <HalfScreen label={t('resultTitle')} scroll>
      <div className="mx-auto max-w-[560px] px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-summary>
        <div className="flex items-center justify-between"><Dot label={t('close')} onClick={onClose}><X size={19} /></Dot><p className="text-[14px] font-black">{day ? t(guest ? 'resultGuestDay' : 'resultDay', { date: dayLabel(day, en) }) : t('resultTitle')}</p><span className="w-10" /></div>

        <ol className="mt-3 grid grid-cols-5 gap-1.5">
          {cuts.map((c, i) => { const g = gradeWith(c.err, tol), [a, b] = tenths(c.share); return (
            <li key={c.shape.idx} className={`rounded-2xl bg-white/[.06] px-0.5 pb-1.5 pt-1 text-center ${i < shown ? 'hf-pop' : 'opacity-0'}`} style={g === 'perfect' ? { boxShadow: `inset 0 0 0 2px ${GRADE_COLOR.perfect}` } : undefined}>
              <HalfThumb rings={c.shape.rings} skin={c.shape.skin} cut={c.cut} seed={c.shape.idx} size={58} className="mx-auto" />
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
        <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          {[[<Trophy key="r" size={13} />, t('rank'), outcome?.rank ? t('rankOf', { n: outcome.rank, all: outcome.players }) : '—'], [<Crown key="e" size={13} />, t('exactCount'), t('exactN', { n: exact })], [<Clock3 key="c" size={13} />, t('time'), fmtSecs(ms)]].map(([icon, k, v], i) => <div key={i} className="rounded-2xl bg-white/[.07] px-1 py-2.5"><dt className="flex items-center justify-center gap-1 text-[11px] font-bold text-white/55">{icon}{k}</dt><dd className="mt-1 font-mono text-[15px] font-black">{v}</dd></div>)}
        </dl>
        {outcome?.flag && <p className="mt-2 break-keep rounded-2xl bg-white/[.06] px-3 py-2 text-center text-[12px] font-bold text-white/70">{t('flagged')}</p>}

        <ResultAd placement="puzzle" delayMs={fresh ? 1600 : 0} className="mt-3" />
        <div className="space-y-2">
          {guest && <div className="rounded-2xl bg-white/[.07] p-3.5"><p className="mb-2.5 break-keep text-center text-[13px] font-bold leading-[19px] text-white/80">{t('guestDone')}</p><AuthButton full source="puzzle_half" /></div>}
          <button type="button" onClick={onPractice} data-half-practice className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black"><Shuffle size={18} />{t('toPractice')}</button>
          <div className="grid grid-cols-2 gap-2">{social('x', 'X')}{social('threads', t('threads'))}</div>
          <KakaoShareButton label={t('shareKakao')} className="w-full !rounded-2xl !py-3.5 !text-[14px]" get={() => ({ title: t('cardTitle', { avg: sides(sum / 10) }), description: t('cardDesc'), url, buttonTitle: t('cardButton'), kind: 'play' })} />
          <button type="button" onClick={onClose} className="w-full rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t('toLobby')}</button>
        </div>
        {!guest && <p className="mt-3 text-center text-[12px] font-bold text-white/50">{t('tomorrow')}</p>}
        <GuideNudge path="/puzzle-half" className="mt-3" />
        {fresh && !guest && !outcome?.flag && <MomentCard className="mt-4" moment={{ kind: 'record', game: 'puzzle-half', url: `/${en ? 'en' : 'ko'}/puzzle-half`, text: ts('momentRecord', { game: tc('puzzleHalf'), score: accOf(acc) }) }} />}
        <GameReviews game="puzzle_half" className="mt-4" />
      </div>
    </HalfScreen>
  );
}
