"use client";

// 퍼즐띵크 큐브 챌린지: today's cube (or, before the daily cube starts, a numbered one) against the clock, nothing on the
// screen but the cube, the clock and our name. The server deals the cube and will replay every turn; this page only
// keeps the turns with their times. The clock is drawn outside React, so a turn never waits for a render. A daily try
// is spent once the cube is shown; the result says how many are left and offers the KakaoTalk card.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Clock3, Crown, Loader2, RotateCcw, Trophy, TrendingUp, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { MomentCard } from '@/components/MomentShare';
import GameReviews from '@/components/reviews/GameReviews';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import { fromFacelets, solvedCube, type Move } from '@/lib/cube/engine';
import { countCubePlay, cubeFinish, cubeGiveup, cubeGo, cubeStart, fmtCube, type CubeOutcome, type CubeSettings } from '@/lib/cubeApi';
import { beatUrl, cubeDayLabel, cubeDayShort, nextKstMidnight, spanText } from '@/lib/cube/daily';
import { CubeKakaoButton } from './CubeShare';
import GuideNudge from '@/components/GuideNudge';
import CubeStage, { type CubeCtl } from './CubeStage';
import { Brand, CubeScreen, Dot, FrontTurn, Sheet, useShort } from './CubeScreen';
import { tune } from './cubeSound';

type Phase = 'dealing' | 'look' | 'run' | 'sending' | 'done' | 'closed';
type Closed = { why: string; wait?: number };
export type CubeT = ReturnType<typeof useTranslations<'PuzzleCube'>>;

/** A daily try as the server dealt it: the day, the tries of a day, how many are left after this one, given back open. */
type Today = { day: string; tries: number; left: number; resume: boolean };

export default function CubeChallenge({ t, settings, onClose, onPractice, onPractiseToday }: {
  t: CubeT; settings: CubeSettings; onClose: () => void; onPractice: () => void;
  /** today's cube again, no record (once the day's tries are used up) */
  onPractiseToday: () => void;
}) {
  const en = useLocale() === 'en';
  const tc = useTranslations('Common'), ts = useTranslations('ShareEvent');
  const [phase, setPhase] = useState<Phase>('dealing');
  const [no, setNo] = useState<number | null>(null);
  const [today, setToday] = useState<Today | null>(null);
  const [doneAt, setDoneAt] = useState(0); // when the result came: the time to the next cube is told from it
  const [closed, setClosed] = useState<Closed | null>(null);
  const [outcome, setOutcome] = useState<CubeOutcome | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [resend, setResend] = useState(false);
  const [sheet, setSheet] = useState(false);
  const ctl = useRef<CubeCtl>(null), clock = useRef<HTMLSpanElement>(null), look = useRef<HTMLSpanElement>(null), ring = useRef<SVGCircleElement>(null);
  // the run, outside React: `t0` = the clock's start, `steps` = [move, ms, …]
  const run = useRef({ id: '', lookEnd: 0, lookMs: 15000, t0: 0, steps: [] as number[], state: 'idle' as 'idle' | 'look' | 'run' | 'over', ms: 0, secs: 99 });
  useFocusPlay(false, phase === 'look' || phase === 'run' ? 'challenge' : false);

  const begin = useCallback((at: number) => {
    const r = run.current;
    if (r.state !== 'look') return;
    r.state = 'run'; r.t0 = at;
    void cubeGo(r.id, at);
    setPhase('run');
  }, []);

  const deal = useCallback(async () => {
    setPhase('dealing'); setOutcome(null); setClosed(null); setSheet(false); setResend(false); setNo(null); setToday(null);
    run.current.state = 'idle';
    ctl.current?.set(solvedCube(), 0);
    const { data, error } = await cubeStart();
    const cube = data && !data.error ? fromFacelets((data as { state: string }).state) : null;
    if (!data || data.error || !cube) {
      // a guest may not call cube_start at all: the server says "permission denied" before it can say sign_in
      const why = data?.error ?? (/sign_in|permission denied|JWT/.test(error ?? '') ? 'sign_in' : error?.includes('not_ready') ? 'not_ready' : error?.includes('rate') ? 'rate' : 'network');
      if (data?.error === 'day_limit' && data.day) setToday({ day: data.day, tries: data.tries ?? 0, left: 0, resume: false });
      setClosed({ why, wait: data?.error ? data.wait : undefined }); setPhase('closed');
      return;
    }
    const d = data as { id: string; no: number | null; lookMs: number; day?: string; tries?: number; left?: number; resume?: boolean };
    if (d.day) setToday({ day: d.day, tries: d.tries ?? 0, left: d.left ?? 0, resume: !!d.resume });
    ctl.current?.set(cube, 0);
    run.current = { id: d.id, lookEnd: performance.now() + d.lookMs, lookMs: d.lookMs, t0: 0, steps: [], state: 'look', ms: 0, secs: 99 };
    setNo(d.no); setPhase('look');
    countCubePlay();
  }, []);
  const dealt = useRef(false); // one cube a screen: a start asked for twice would leave the first one unfinished
   
  useEffect(() => { if (!dealt.current) { dealt.current = true; void deal(); } }, [deal]);

  // the look's countdown and the clock: written straight into the page
  useEffect(() => {
    if (phase !== 'look' && phase !== 'run') return;
    let id = 0, shown = 0;
    const draw = (now: number) => {
      const r = run.current;
      if (r.state === 'look') {
        const left = Math.max(0, r.lookEnd - now), secs = Math.ceil(left / 1000);
        if (secs !== r.secs) { r.secs = secs; if (look.current) look.current.textContent = String(secs); if (secs <= 3 && secs > 0) tune('tick'); }
        ring.current?.setAttribute('stroke-dashoffset', String(100 - (left / r.lookMs) * 100));
        if (left <= 0) { tune('go'); begin(r.lookEnd); }
      } else if (r.state === 'run' && now - shown > 30) { shown = now; if (clock.current) clock.current.textContent = fmtCube(now - r.t0); }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [phase, begin]);

  const send = useCallback(async () => {
    const r = run.current;
    setResend(false); setPhase('sending');
    let res = await cubeFinish(r.id, r.steps);
    if (res.error && !res.data) res = await cubeFinish(r.id, r.steps); // once more at once: a dropped connection
    if (!res.data) { setResend(true); return; }
    const o = res.data;
    setOutcome(o); setPhase('done'); setDoneAt(Date.now());
    if (o.ok && clock.current) clock.current.textContent = fmtCube(o.ms);
    if (o.ok && o.badges.length) checkNewIcons(2600);
    announceGameFinished(o.ok && !o.flag ? 'win' : 'loss', 1200);
    if (o.left !== undefined && (o.ok || o.left === 0)) offerPush('cube-done', 1200);
  }, []);

  const turned = (m: Move, at: number, by: 'hand' | 'page') => {
    const r = run.current;
    if (by !== 'hand') return;
    if (r.state === 'look') begin(at);
    if (r.state === 'run') r.steps.push(m, Math.max(0, Math.round(at - r.t0)));
  };
  const solved = (at: number) => {
    const r = run.current;
    if (r.state !== 'run') return;
    r.state = 'over'; r.ms = Math.round(at - r.t0);
    if (clock.current) clock.current.textContent = fmtCube(r.ms);
    ctl.current?.celebrate(); tune('solved');
    window.setTimeout(() => setSheet(true), 1500);
    void send();
  };

  const leave = () => {
    const r = run.current;
    if (r.state === 'look' || r.state === 'run') { r.state = 'over'; void Promise.race([cubeGiveup(r.id), new Promise((ok) => setTimeout(ok, 900))]).then(onClose, onClose); announceGameFinished('loss', 300); return; }
    onClose();
  };
  const askLeave = () => { if (phase === 'look' || phase === 'run') setLeaving(true); else leave(); };

  const short = useShort();
  const live = phase === 'look' || phase === 'run';
  const night = settings.design === 'starlight';
  const o = outcome?.ok ? outcome : null;
  const url = `/${en ? 'en' : 'ko'}/puzzle-cube`;
  // a daily solve: the day, what is left of it, and the day's best (what the KakaoTalk card and the link carry)
  const dayOut = o?.day ? o : null;
  const dayLabel = today ? cubeDayLabel(today.day, en) : '';
  const leftNow = today ? (outcome && outcome.left !== undefined ? outcome.left : today.left) : null;
  const dayBestMs = dayOut ? (dayOut.dayPrevMs != null ? Math.min(dayOut.ms, dayOut.dayPrevMs) : dayOut.ms) : null;
  const shareUrl = dayOut && dayBestMs !== null ? beatUrl(en ? 'en' : 'ko', dayBestMs) : url;
  const detail = today ? t('dayCube', { date: dayLabel }) : `#${o?.no ?? ''}`;

  return (
    <CubeScreen design={settings.design} label={today ? t('todayTitle') : t('challenge')}>
      <CubeStage ref={ctl} design={settings.design} marks={settings.marks} sensitivity={settings.sensitivity} live={live} keys={!leaving && !sheet && phase !== 'closed'}
        onTurn={turned} onSolved={solved} label={t('stageLabel')} className="absolute inset-0" top={short ? 8 : 132} bottom={short ? 8 : 76} noGL={<p className="absolute inset-x-6 top-1/2 text-center text-[14px] font-bold">{t('noGL')}</p>}>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-3 pt-[max(10px,env(safe-area-inset-top))]">
          <Dot label={t('leave')} onClick={askLeave}><X size={19} /></Dot>
          <p className="mt-2.5 min-w-11 text-right font-mono text-[14px] font-black opacity-60">{today ? cubeDayShort(today.day) : no ? `#${no}` : ''}</p>
        </div>
        <div className={`pointer-events-none absolute text-center ${short ? 'left-[max(12px,env(safe-area-inset-left))] top-[30%] w-[22%]' : 'inset-x-0 top-[max(58px,8dvh)]'}`}>
          {phase === 'look' ? (
            <div className="flex flex-col items-center">
              <span className="relative grid h-[74px] w-[74px] place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="2.6" /><circle ref={ring} cx="18" cy="18" r="15.9" fill="none" stroke="#e8337a" strokeWidth="2.6" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset="0" /></svg>
                <span ref={look} className="font-mono text-[30px] font-black leading-none">15</span>
              </span>
              <p className="mt-2 break-keep text-[13px] font-bold opacity-75 px-2">{today?.resume ? t('resumed') : t('lookLead')}</p>
            </div>
          ) : (
            <p className={`font-mono ${short ? 'text-[34px]' : 'text-[clamp(44px,13vw,68px)]'} font-black leading-none tracking-[-0.05em] tabular-nums`}><span ref={clock} data-cube-clock>{'0.00'}</span></p>
          )}
          {phase === 'dealing' && <p className="mt-3 flex items-center justify-center gap-2 text-[13px] font-bold opacity-70"><Loader2 size={15} className="animate-spin" />{t('dealing')}</p>}
          {phase === 'sending' && !resend && !sheet && <p className="mt-3 flex items-center justify-center gap-2 text-[13px] font-bold opacity-70"><Loader2 size={15} className="animate-spin" />{t('checking')}</p>}
        </div>
        <Brand className={`absolute bottom-[max(14px,calc(env(safe-area-inset-bottom)-18px))] ${short ? 'left-[max(16px,env(safe-area-inset-left))]' : 'inset-x-0'}`} />
        {phase === 'run' && <FrontTurn onTurn={(q) => ctl.current?.front(q)} ccw={t('frontCcw')} cw={t('frontCw')} />}
      </CubeStage>

      {leaving && (
        <Sheet label={t('leaveTitle')} onClose={() => setLeaving(false)} night={night}>
          <h2 className="text-[19px] font-black tracking-[-0.03em]">{t('leaveTitle')}</h2>
          <p className="mt-1.5 break-keep text-[13.5px] leading-6 opacity-70">{today ? t('leaveLeadDaily', { n: today.left }) : t('leaveLead')}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setLeaving(false)} className="pc-cta rounded-2xl py-3.5 text-[14px] font-black">{t('keepGoing')}</button>
            <button type="button" onClick={leave} className="pc-btn rounded-2xl py-3.5 text-[14px] font-black">{t('leave')}</button>
          </div>
        </Sheet>
      )}

      {phase === 'closed' && closed && (
        <Sheet label={t(`closed.${closed.why}`)} night={night}>
          <Clock3 size={26} className="text-[#1668e8]" />
          <h2 className="mt-2 break-keep text-[19px] font-black tracking-[-0.03em]">{t(`closed.${closed.why}`)}</h2>
          <p className="mt-1.5 break-keep text-[13.5px] leading-6 opacity-70">{t(`closedLead.${closed.why}`)}</p>
          {closed.why === 'cooldown' && <Wait key={closed.wait} secs={closed.wait ?? 60} onDone={() => void deal()} label={(n) => t('waitN', { n })} />}
          {closed.why === 'sign_in' && <div className="mt-3"><AuthButton full source="puzzle_cube" /></div>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {closed.why === 'network' || closed.why === 'rate' ? <button type="button" onClick={() => void deal()} className="pc-cta rounded-2xl py-3.5 text-[14px] font-black">{t('retry')}</button>
              : today && closed.why === 'day_limit' ? <button type="button" onClick={onPractiseToday} className="pc-cta rounded-2xl py-3.5 text-[13.5px] font-black">{t('todayAgain')}</button>
              : <button type="button" onClick={onPractice} className="pc-cta rounded-2xl py-3.5 text-[14px] font-black">{t('toPractice')}</button>}
            <button type="button" onClick={onClose} className="pc-btn rounded-2xl py-3.5 text-[14px] font-black">{t('toLobby')}</button>
          </div>
        </Sheet>
      )}

      {sheet && (
        <Sheet label={t('resultLabel')} night>
          {resend ? (
            <>
              <h2 className="text-[19px] font-black">{t('resendTitle')}</h2>
              <p className="mt-1.5 break-keep text-[13.5px] leading-6 text-white/65">{t('resendLead')}</p>
              <button type="button" onClick={() => void send()} className="pc-cta mt-4 w-full rounded-2xl py-3.5 text-[14px] font-black">{t('resend')}</button>
            </>
          ) : !outcome ? <p className="flex items-center justify-center gap-2 py-8 text-[14px] font-bold text-white/70"><Loader2 size={17} className="animate-spin" />{t('checking')}</p> : (
            <>
              <p className="text-center text-[12.5px] font-black text-white/50">{today ? t('dayCube', { date: dayLabel }) : t('cubeNo', { n: no ?? 0 })}</p>
              {o ? (
                <>
                  <p className="mt-1 text-center font-mono text-[46px] font-black leading-none tracking-[-0.05em]" data-cube-result>{fmtCube(o.ms)}</p>
                  <p className="mt-2.5 break-keep text-center text-[14px] font-black text-[#ffd76a]">{o.flag ? t('resFlag') : dayOut ? (dayOut.dayRank === 1 ? t('resTodayFirst') : dayOut.dayBest ? t('resTodayBest') : t('resDone')) : o.rank === 1 ? t('resFirst') : o.best ? t('resBest') : t('resDone')}</p>
                  {o.flag ? <p className="mt-1.5 break-keep text-center text-[12.5px] leading-5 text-white/60">{t('resFlagLead')}</p> : dayOut ? (
                    <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[12.5px] font-bold text-white/75" data-cube-ranks>
                      {dayOut.dayRank && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Trophy size={13} className="text-[#ffd76a]" />{dayOut.today ? t('dayRankOf', { n: dayOut.dayRank, all: dayOut.dayPlayers ?? 0 }) : t('lateRankOf', { date: dayLabel, n: dayOut.dayRank, all: dayOut.dayPlayers ?? 0 })}</span>}
                      {dayOut.dayBest && dayOut.dayPrevRank && dayOut.dayRank && dayOut.dayPrevRank > dayOut.dayRank && <span className="inline-flex items-center gap-1 rounded-full bg-[#19d38a]/20 px-3 py-1 text-[#7df0bf]"><TrendingUp size={13} />{t('rankMove', { from: dayOut.dayPrevRank, to: dayOut.dayRank })}</span>}
                      {o.rank && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Crown size={13} className="text-[#ffd76a]" />{t('periodRankN', { n: o.rank })}</span>}
                    </p>
                  ) : (
                    <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[12.5px] font-bold text-white/75">
                      {o.rank && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Trophy size={13} className="text-[#ffd76a]" />{t('rankOf', { n: o.rank, all: o.players })}</span>}
                      {o.best && o.prevRank && o.rank && o.prevRank > o.rank && <span className="inline-flex items-center gap-1 rounded-full bg-[#19d38a]/20 px-3 py-1 text-[#7df0bf]"><TrendingUp size={13} />{t('rankMove', { from: o.prevRank, to: o.rank })}</span>}
                      {o.record && <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd76a]/15 px-3 py-1 text-[#ffd76a]"><Crown size={13} />{t('cubeRecord', { n: o.no ?? 0 })}</span>}
                    </p>
                  )}
                  <dl className="mt-4 grid grid-cols-3 gap-1.5 text-center">
                    {[[t('statTurns'), String(o.turns)], [t('statTps'), (o.turns / Math.max(0.1, o.ms / 1000)).toFixed(1)],
                      dayOut ? [t('statTodayBest'), o.flag ? (dayOut.dayPrevMs != null ? fmtCube(dayOut.dayPrevMs) : '—') : fmtCube(dayBestMs ?? o.ms)]
                        : [t('statBest'), fmtCube(o.flag ? o.prevMs ?? 0 : Math.min(o.ms, o.prevMs ?? o.ms))]].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-white/[0.07] px-1 py-2.5"><dt className="text-[11px] font-bold text-white/50">{k}</dt><dd className="mt-0.5 font-mono text-[17px] font-black">{v}</dd></div>
                    ))}
                  </dl>
                  {dayOut && !dayOut.today && <p className="mt-2.5 break-keep text-center text-[12px] font-bold text-white/55">{t('lateNote', { date: dayLabel })}</p>}
                  {!dayOut && !o.record && o.recordMs !== null && !o.flag && <p className="mt-2.5 text-center text-[12px] text-white/50">{t('recordBy', { n: o.no ?? 0, name: o.recordBy ?? '', time: fmtCube(o.recordMs) })}</p>}
                </>
              ) : (
                <>
                  <h2 className="mt-1 text-center text-[20px] font-black">{t('resBad')}</h2>
                  <p className="mt-1.5 break-keep text-center text-[13px] leading-6 text-white/65">{t(today ? 'resBadLeadDaily' : 'resBadLead')}</p>
                </>
              )}
              {dayOut && !o?.flag && dayBestMs !== null && <CubeKakaoButton ms={dayBestMs} day={dayOut.day!} className="mt-4" />}
              {today && leftNow !== null && (
                <p className="mt-3 break-keep text-center text-[12.5px] font-black text-white/70" data-cube-left>{leftNow > 0 ? t('triesLeft', { n: leftNow }) : `${t('triesDone')} · ${t('nextIn', { time: spanText(nextKstMidnight(doneAt) - doneAt, t) })}`}</p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {today && leftNow !== null && leftNow <= 0
                  ? <button type="button" onClick={onPractiseToday} className="pc-cta flex flex-col items-center justify-center rounded-2xl px-2 py-2 text-[13.5px] font-black leading-tight"><span className="flex items-center gap-1.5"><RotateCcw size={15} />{t('todayAgain')}</span><span className="text-[11px] font-bold opacity-70">{t('noRecord')}</span></button>
                  : <button type="button" onClick={() => void deal()} className="pc-cta flex items-center justify-center gap-1.5 rounded-2xl py-3.5 text-[14px] font-black"><RotateCcw size={15} />{today && leftNow !== null ? t('againLeft', { n: leftNow }) : t('nextCube')}</button>}
                <button type="button" onClick={onClose} className="rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t('toLobby')}</button>
              </div>
              <GuideNudge path="/puzzle-cube" className="mt-2" clear={o && !o.flag ? { game: 'puzzle_cube', ms: o.ms } : null} />
              <GameReviews game="puzzle_cube" className="mt-4" />
              {o && !o.flag && (
                <MomentCard className="mt-4" moment={(dayOut ? dayOut.dayRank === 1 || (o.best && o.rank && o.rank <= 10) : o.best && o.rank && o.rank <= 10)
                  ? { kind: 'rank', game: 'puzzle-cube', url: shareUrl, text: `${ts('momentTimed', { game: tc('puzzleCube'), detail, time: fmtCube(o.ms) })}${ts('momentRankTail', { rank: dayOut?.dayRank ?? o.rank ?? 0 })}` }
                  : { kind: 'clear', game: 'puzzle-cube', url: shareUrl, text: ts('momentTimed', { game: tc('puzzleCube'), detail, time: fmtCube(o.ms) }) }} />
              )}
            </>
          )}
        </Sheet>
      )}
    </CubeScreen>
  );
}

function Wait({ secs, onDone, label }: { secs: number; onDone: () => void; label: (n: number) => string }) {
  const [left, setLeft] = useState(secs);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const id = window.setInterval(() => setLeft((x) => { if (x <= 1) { window.clearInterval(id); window.setTimeout(() => done.current(), 0); return 0; } return x - 1; }), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <p className="mt-3 text-[24px] font-black tabular-nums tracking-[-0.03em]">{label(left)}</p>;
}
