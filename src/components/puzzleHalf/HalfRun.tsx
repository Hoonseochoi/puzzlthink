"use client";

// Ten shapes, one cut each. 오늘의 하프 for a member: the server hands out each shape and keeps the score; the page shows
// the cut at once and sends it behind the animation. For a guest: the same ten cuts of a day gone by (or of the practice
// list), nothing recorded.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Loader2, Music2, Volume2, VolumeX, X } from 'lucide-react';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import type { Cut, Split } from '@/lib/half/geometry';
import { countHalfPlay, halfCut, halfPast, halfShow, halfStart, readTool, saveTool, type HalfCut, type HalfOutcome, type HalfShape } from '@/lib/halfApi';
import type { LoopMusic } from '@/components/loopMusic';
import type { Tool } from './scene';
import HalfStage, { type StageCtl } from './HalfStage';
import HalfMeter from './HalfMeter';
import HalfSummary from './HalfSummary';
import { ScreenTopAd } from '@/components/PlayExtraAds';
import HalfScreen, { Dot, HalfSheet, useBack } from './HalfScreen';
import { CutControls, LevelBadge, NextButton, Verdict, type HalfT } from './HalfControls';
import { halfSoundOn, setHalfSound, wakeHalfSound } from './halfSound';

export type RunMode = { kind: 'daily'; day?: string } | { kind: 'guest' };
type Phase = 'loading' | 'aim' | 'cut' | 'said' | 'summary' | 'closed';
type Run = { id: string | null; day: string | null; tol: number };
/** Errors that a guest may get for a practice shape: the same tolerance as the server's default. */
const GUEST_TOL = 50;

/** Ten shapes of the practice list in the day's order of difficulty, when there is no day gone by yet. */
async function mixed(): Promise<HalfShape[]> {
  const { PRACTICE } = await import('@/lib/half/practice');
  const out: HalfShape[] = [];
  [2, 3, 3, 2].forEach((n, lv) => { const all = PRACTICE.filter((p) => p.level === lv); for (let i = 0; i < n; i++) { const [p] = all.splice(Math.floor(Math.random() * all.length), 1); out.push({ idx: out.length + 1, ko: p.ko, en: p.en, level: p.level, skin: p.skin, rings: p.rings }); } });
  return out;
}

export default function HalfRun({ t, mode, music, onClose, onPractice }: { t: HalfT; mode: RunMode; music: LoopMusic; onClose: () => void; onPractice: () => void }) {
  const en = useLocale() === 'en';
  const [phase, setPhase] = useState<Phase>('loading');
  const [run, setRun] = useState<Run>({ id: null, day: null, tol: GUEST_TOL });
  const [shape, setShape] = useState<HalfShape | null>(null);
  const [cuts, setCuts] = useState<HalfCut[]>([]);
  const [last, setLast] = useState<HalfCut | null>(null);
  const [counted, setCounted] = useState(0); // cuts whose number has reached the meter
  const [next, setNext] = useState<HalfShape | null>(null);
  const [outcome, setOutcome] = useState<HalfOutcome | null>(null);
  const [answer, setAnswer] = useState<'none' | 'wait' | 'ok' | 'fail'>('none');
  const [why, setWhy] = useState('');
  const [fresh, setFresh] = useState(true); // the ten were just finished, not looked at again
  const [tool, setTool] = useState<Tool>(readTool);
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sound, setSound] = useState(halfSoundOn);
  const ctl = useRef<StageCtl>(null), guest = useRef<HalfShape[]>([]), token = useRef<HTMLDivElement>(null), shownAt = useRef(0), stage = useRef<HTMLDivElement>(null);
  const daily = mode.kind === 'daily', playing = phase === 'aim' || phase === 'cut' || phase === 'said';
  useFocusPlay(false, false);

  const say1 = useCallback((s: string) => { setToast(s); window.setTimeout(() => setToast((x) => (x === s ? null : x)), 2200); }, []);
  const reason = useCallback((e: string) => (/sign_in|permission denied|JWT/.test(e) ? t('errSignIn') : /rate/.test(e) ? t('errRate') : /not_ready|not_found/.test(e) ? t('errNotReady') : /closed/.test(e) ? t('errClosed') : t('errNetwork')), [t]);

  const put = useCallback((s: HalfShape) => { setShape(s); setLast(null); setAnswer('none'); setPhase('aim'); shownAt.current = performance.now(); }, []);
  const load = useCallback(async () => {
    setPhase('loading');
    if (mode.kind === 'guest') {
      const r = await halfPast(), list = r.data?.shapes?.length === 10 ? r.data.shapes : await mixed();
      guest.current = list; setRun({ id: null, day: r.data?.day ?? null, tol: GUEST_TOL }); put(list[0]); countHalfPlay(); return;
    }
    const { data, error } = await halfStart(mode.day);
    if (!data) { setWhy(reason(error ?? '')); setPhase('closed'); return; }
    setRun({ id: data.id, day: data.day, tol: data.tol }); setCuts(data.cuts); setCounted(data.cuts.length); setOutcome(data.outcome);
    if (data.over || !data.next) { setFresh(false); setPhase('summary'); return; }
    if (!data.n) countHalfPlay();
    put(data.next);
  }, [mode, put, reason]);
  const loaded = useRef(false);
  useEffect(() => { if (!loaded.current) { loaded.current = true; void load(); } }, [load]); // the run is asked for once

  // the shape is on the screen: its time starts
  const id = run.id, idx = shape?.idx;
  useEffect(() => { if (daily && id && idx) halfShow(id, idx); }, [daily, id, idx]);

  const send = useCallback(async (s: HalfShape, cut: Cut, by: Tool) => {
    if (!run.id) return;
    setAnswer('wait');
    const { data, error } = await halfCut(run.id, s.idx, cut, by);
    if (!data || !data.ok) { setWhy(reason(data ? data.why : error ?? '')); setAnswer('fail'); return; }
    // the server's own numbers count
    setCuts((c) => c.map((x) => (x.shape.idx === s.idx ? { ...x, share: data.share, err: data.err, ms: data.ms, exact: data.exact } : x)));
    setLast((l) => l && { ...l, share: data.share, err: data.err, ms: data.ms, exact: data.exact });
    setNext(data.next); setOutcome(data.outcome); setAnswer('ok');
    if (data.badges.length) checkNewIcons(s.idx === 10 ? 5200 : 2600);
  }, [run.id, reason]);

  const onCut = (cut: Cut, r: Split) => {
    if (!shape || phase !== 'aim') return;
    const c: HalfCut = { shape, cut, share: r.share, err: r.err, ms: Math.round(performance.now() - shownAt.current), exact: r.err < run.tol };
    setPhase('cut'); setCuts((x) => [...x, c]); setLast(c);
    if (daily) void send(shape, cut, tool); else { setNext(guest.current[shape.idx] ?? null); setAnswer('ok'); }
  };
  /** The numbers have stopped: the error flies up to its place in the meter. */
  const onReveal = () => {
    setPhase('said');
    const el = token.current, pip = document.querySelector(`[data-half-screen] [data-pip="${cuts.length - 1}"]`), box = stage.current?.getBoundingClientRect();
    const land = () => setCounted((n) => Math.max(n, cuts.length));
    if (!el || !pip || !box || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !el.animate) { land(); return; }
    const to = pip.getBoundingClientRect(), x0 = box.left + box.width / 2, y0 = box.top + box.height / 2, x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
    const a = el.animate([{ transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(.3)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 26}px) translate(-50%,-50%) scale(1.15)`, opacity: 1, offset: 0.3 }, { transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(.45)`, opacity: 1 }], { duration: 760, delay: 180, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'backwards' });
    a.onfinish = land; a.oncancel = land;
  };
  const busyNext = useRef(false);
  const go = useCallback(async () => {
    if (busyNext.current || phase !== 'said') return;
    wakeHalfSound();
    if (answer === 'fail') { if (shape && last) void send(shape, last.cut, tool); return; }
    if (answer !== 'ok') return;
    busyNext.current = true; await ctl.current?.leave(); busyNext.current = false;
    if (next) put(next);
    else { setPhase('summary'); setFresh(true); announceGameFinished('win', 2600); }
  }, [phase, answer, shape, last, tool, next, put, send]);
  useEffect(() => {
    if (phase !== 'said') return;
    const key = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); void go(); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, go]);

  // the tenth cut: its numbers have a moment, then the result comes by itself (a tap is quicker)
  const over = phase === 'said' && answer === 'ok' && !next && !asking;
  useEffect(() => { if (!over) return; const id = window.setTimeout(() => void go(), 1900); return () => window.clearTimeout(id); }, [over, go]);

  const leave = useCallback(() => { if (playing && cuts.length > 0) setAsking((a) => !a); else onClose(); }, [playing, cuts.length, onClose]);
  useBack(leave);

  if (phase === 'summary') return <HalfSummary t={t} cuts={cuts} outcome={outcome} day={run.day} tol={run.tol} guest={!daily} fresh={fresh} onClose={onClose} onPractice={onPractice} />;
  return (
    <HalfScreen label={t('title')}>
      <div className="mx-auto flex h-full max-w-[620px] flex-col pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]">
        <ScreenTopAd className="mb-1.5" min={700} />
        <div className="flex items-center gap-2 px-3">
          <Dot label={t('close')} onClick={leave}><X size={19} /></Dot>
          <div className="min-w-0 flex-1 text-center">
            {shape && <p className="truncate text-[17px] font-black tracking-[-0.03em]" data-half-name>{en ? shape.en : shape.ko}</p>}
            {shape && <p className="mt-1 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-white/55"><span className="font-mono">{shape.idx}/10</span><LevelBadge level={shape.level} t={t} />{!daily && <span>{t('guestTag')}</span>}</p>}
          </div>
          <Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot>
          <Dot label={t('sound')} on={sound} onClick={() => { const v = !sound; setSound(v); setHalfSound(v); wakeHalfSound(); }} className="max-[359px]:hidden">{sound ? <Volume2 size={17} /> : <VolumeX size={17} className="opacity-50" />}</Dot>
        </div>
        <div className="mt-2.5"><HalfMeter errs={cuts.slice(0, counted).map((c) => c.err)} now={(shape?.idx ?? 1) - 1} tol={run.tol} labels={{ avg: t('avg'), acc: t('accuracy') }} /></div>
        <div ref={stage} className="relative mt-1 min-h-0 flex-1">
          {phase === 'loading' && <Loader2 size={26} className="absolute inset-0 m-auto animate-spin text-white/50" />}
          {phase === 'closed' && <div className="absolute inset-0 grid place-content-center gap-3 px-8 text-center"><p className="break-keep text-[15px] font-bold leading-[22px]">{why}</p><button type="button" onClick={onClose} className="hf-cta mx-auto rounded-2xl px-6 py-3 text-[14px] font-black">{t('toLobby')}</button></div>}
          <HalfStage ref={ctl} shape={shape && { key: `${shape.idx}`, rings: shape.rings, skin: shape.skin, art: shape.art, seed: shape.idx }} tool={tool} live={phase === 'aim' && !asking} tol={run.tol} onCut={onCut} onMiss={() => say1(t('missed'))} onReveal={onReveal}
            label={shape ? t('stageLabel', { name: en ? shape.en : shape.ko }) : t('title')} />
          {toast && <p role="status" className="hf-rise pointer-events-none absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-[13px] font-bold">{toast}</p>}
        </div>
        <div className="h-[112px] shrink-0 px-4">
          {phase === 'aim' && <CutControls t={t} tool={tool} setTool={(v) => { setTool(v); saveTool(v); }} ctl={ctl} live={!asking} />}
          {phase === 'said' && last && <Verdict t={t} share={last.share} err={last.err} tol={run.tol} seed={last.share}>
            {answer === 'fail' ? <button type="button" onClick={() => void go()} className="hf-cta h-[52px] w-full rounded-2xl text-[14px] font-black">{why} · {t('resend')}</button> : <NextButton label={last.shape.idx >= 10 ? t('seeResult') : t('next')} busy={answer !== 'ok'} onClick={() => void go()} />}
          </Verdict>}
        </div>
      </div>
      <div ref={token} aria-hidden className="pointer-events-none fixed left-0 top-0 z-10 rounded-full bg-[#ffd84a] px-3 py-1.5 font-mono text-[17px] font-black text-[#1c1228] opacity-0">{last ? `±${(Math.round(last.err / 100) / 10).toFixed(1)}` : ''}</div>
      {asking && (
        <HalfSheet label={t('leaveTitle')} onClose={() => setAsking(false)}>
          <h2 className="text-[19px] font-black">{t('leaveTitle')}</h2>
          <p className="mt-1.5 break-keep text-[13.5px] leading-[20px] text-white/70">{t(daily ? 'leaveLead' : 'leaveLeadGuest')}</p>
          <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={onClose} className="rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t('leaveGo')}</button><button type="button" onClick={() => setAsking(false)} className="hf-cta rounded-2xl py-3.5 text-[14px] font-black">{t('leaveStay')}</button></div>
        </HalfSheet>
      )}
    </HalfScreen>
  );
}
