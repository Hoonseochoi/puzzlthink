"use client";

// HELL, inside solo and apart from it: ten monsters to pick from, a few tries a day over all of them, one a shape. Opening one
// spends the try; the server turns it to a new angle every time, measures the cut and keeps the best of each shape
// (half_hell_* in …_half_hell.sql). 50.0 : 50.0 gives the icon hf-radiant. Nothing here counts in the solo ranking.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, Flame, Loader2, LogOut, Music2, Scissors, Sparkles } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import type { LoopMusic } from '@/components/loopMusic';
import { FULL, type Cut, type Split } from '@/lib/half/geometry';
import { countHalfPlay, halfHell, halfHellCut, halfHellList, halfHellTake, readTool, saveTool, type HalfHellShape, type HalfHellState, type HalfShape } from '@/lib/halfApi';
import type { Tool } from './scene';
import HalfStage, { type StageCtl } from './HalfStage';
import HalfConfetti from './HalfConfetti';
import HalfScreen, { Dot, HalfSheet, useBack } from './HalfScreen';
import HalfThumb from './HalfThumb';
import { CutControls, NextButton, Verdict, type HalfT } from './HalfControls';
import { HfIconStone } from './HalfIcons';
import { passSound, wakeHalfSound } from './halfSound';

/** How far off a cut was, to the hundredth: there is always something left to improve. Never 0.05 or less for a cut that is not exact. */
export const offBy = (err: number) => (Math.ceil(err / 10) / 100).toFixed(2);

export default function HalfHell({ t, music, onClose }: { t: HalfT; music: LoopMusic; onClose: () => void }) {
  const en = useLocale() === 'en', { user, ready } = useAuth();
  const [list, setList] = useState<HalfHellShape[] | null>(null);
  const [me, setMe] = useState<HalfHellState | null>(null);
  const [why, setWhy] = useState('');
  const [pick, setPick] = useState<HalfHellShape | null>(null), [opening, setOpening] = useState(false);
  const [on, setOn] = useState<{ id: string; shape: HalfShape } | null>(null);
  const [phase, setPhase] = useState<'aim' | 'cut' | 'said'>('aim');
  const [last, setLast] = useState<{ cut: Cut; by: Tool; share: number; err: number; was: number | null } | null>(null);
  const [answer, setAnswer] = useState<'wait' | 'ok' | 'fail'>('wait');
  const [tool, setTool] = useState<Tool>(readTool);
  const [toast, setToast] = useState<string | null>(null), [burst, setBurst] = useState(0);
  const ctl = useRef<StageCtl>(null), busy = useRef(false);
  useFocusPlay(false, false);

  const reason = useCallback((e: string) => t(/sign_in|JWT|permission/.test(e) ? 'errSignIn' : /rate/.test(e) ? 'errRate' : /closed/.test(e) ? 'hellNone' : /not_ready/.test(e) ? 'errNotReady' : 'errNetwork'), [t]);
  const load = useCallback(async () => {
    setWhy('');
    const [shapes, state] = await Promise.all([halfHellList(), halfHell()]);
    if (shapes.length && state.data?.open) { setList(shapes); setMe(state.data); } else setWhy(t(state.data && !state.data.open ? 'errNotReady' : 'errNetwork'));
  }, [t]);
  useEffect(() => { if (ready) void load(); }, [ready, user?.id, load]); // eslint-disable-line react-hooks/set-state-in-effect -- the screen's own data

  const toList = useCallback(() => { setOn(null); setLast(null); setPick(null); setPhase('aim'); void halfHell().then((r) => { if (r.data) setMe(r.data); }); }, []); // midnight may have passed
  const leave = useCallback(() => { if (pick && !on) setPick(null); else if (on) toList(); else onClose(); }, [pick, on, toList, onClose]);
  useBack(leave);

  const mine = (id: number) => me?.mine.find((m) => m.id === id);
  const take = async () => {
    if (!pick || busy.current) return;
    wakeHalfSound(); busy.current = true; setOpening(true);
    const { data, error } = await halfHellTake(pick.id);
    busy.current = false; setOpening(false);
    if (!data) { setWhy(reason(error ?? '')); if (/closed/.test(error ?? '')) toList(); return; }
    countHalfPlay(); setWhy(''); setMe(data); setPick(null); setLast(null); setPhase('aim'); setOn({ id: data.try, shape: data.shape });
  };
  const send = async (id: string, cut: Cut, by: Tool) => {
    setAnswer('wait');
    const { data, error } = await halfHellCut(id, cut, by);
    if (!data || !data.ok) { setWhy(reason(data ? data.why : error ?? '')); setAnswer('fail'); return; }
    setLast((l) => l && { ...l, share: data.share, err: data.err, was: data.was }); setMe(data); setAnswer('ok');
    if (data.badges.length) checkNewIcons(3200);
  };
  const onCut = (cut: Cut, r: Split) => { if (!on || phase !== 'aim') return; setPhase('cut'); setLast({ cut, by: tool, share: r.share, err: r.err, was: null }); void send(on.id, cut, tool); };
  const onReveal = () => { setPhase('said'); if (last && me && last.err < me.tol) { setBurst((b) => b + 1); passSound(); } };
  const next = async () => {
    if (busy.current || !on || !last) return;
    if (answer === 'fail') { void send(on.id, last.cut, last.by); return; }
    if (answer === 'wait') return;
    busy.current = true; await ctl.current?.leave(); busy.current = false; toList();
  };
  const name = (s: { ko: string; en: string }) => (en ? s.en : s.ko), left = me?.left ?? null, exact = !!last && !!me && last.err < me.tol, best = last && answer === 'ok' && (last.was === null || last.err < last.was);
  const tries = me && left !== null && <span className="flex items-center gap-1" data-half-hell-left={left} aria-label={t('hellLeft', { n: left })}>{Array.from({ length: me.tries }, (_, i) => <Flame key={i} size={17} className={i < left ? 'text-[#ffb02e]' : 'text-white/20'} fill={i < left ? '#ff5a1f' : 'none'} />)}</span>;

  if (on) return (
    <HalfScreen label={t('hell')} tone="hell">
      <div className="mx-auto flex h-full max-w-[620px] flex-col pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-hell-run>
        <div className="flex items-center gap-2 px-3">
          <button type="button" onClick={leave} data-half-hell-back className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/12 pl-3 pr-3.5 text-[13.5px] font-black transition active:scale-95"><LogOut size={16} className="-scale-x-100" />{t('leaveGo')}</button>
          <div className="min-w-0 flex-1 text-center"><p className="truncate text-[17px] font-black tracking-[-0.03em]" data-half-name>{name(on.shape)}</p><p className="mt-1 flex items-center justify-center gap-1 text-[11.5px] font-black text-[#ffb02e]"><Flame size={12} fill="currentColor" />HELL</p></div>
          <Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot>
        </div>
        <div className="relative mt-1 min-h-0 flex-1">
          <HalfStage ref={ctl} shape={{ key: `hell-${on.id}`, rings: on.shape.rings, skin: on.shape.skin, art: on.shape.art, seed: on.shape.idx }} tool={tool} live={phase === 'aim'} tol={me?.tol ?? 50} onCut={onCut} onReveal={onReveal} label={t('stageLabel', { name: name(on.shape) })}
            onMiss={() => { const s = t('missed'); setToast(s); window.setTimeout(() => setToast((x) => (x === s ? null : x)), 2200); }} />
          {phase === 'said' && last && answer === 'ok' && <p role="status" data-half-hell-best={!!best} className={`${exact ? 'hf-passed bg-[#ffd84a] text-[#1c1228] shadow-[0_10px_34px_rgba(255,216,74,.45)]' : `hf-pop ${best ? 'bg-[#ffb02e] text-[#2a0a08]' : 'bg-white/15 text-white'}`} pointer-events-none absolute inset-x-0 top-2 z-10 mx-auto flex w-fit max-w-[92%] items-center gap-1.5 break-keep rounded-full px-4 py-2 text-[14px] font-black`}>{exact ? <Sparkles size={17} /> : best ? <Check size={16} strokeWidth={3.5} /> : null}{exact ? t('hellExact') : best ? (last.was === null ? t('hellFirst', { n: offBy(last.err) }) : t('hellBetter', { n: offBy(last.err), was: offBy(last.was) })) : t('hellWas', { n: offBy(last.was ?? FULL / 2) })}</p>}
          {toast && <p role="status" className="hf-rise pointer-events-none absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-[13px] font-bold">{toast}</p>}
        </div>
        <div className="h-[112px] shrink-0 px-4">
          {phase === 'aim' && <CutControls t={t} tool={tool} setTool={(v) => { setTool(v); saveTool(v); }} ctl={ctl} live />}
          {phase === 'said' && last && me && <Verdict t={t} share={last.share} err={last.err} tol={me.tol} seed={last.share}>
            {answer === 'fail' ? <button type="button" onClick={() => void next()} className="hf-cta h-[52px] w-full rounded-2xl text-[14px] font-black">{why} · {t('resend')}</button> : <NextButton label={t(left ? 'hellMore' : 'hellBack')} busy={answer === 'wait'} onClick={() => void next()} />}
          </Verdict>}
        </div>
        <p className="mt-2 shrink-0 text-center text-[11.5px] font-bold leading-[15px] text-white/50">{t(phase === 'aim' ? 'hellKeep' : 'hellApart')}</p>
      </div>
      <HalfConfetti burst={burst} />
    </HalfScreen>
  );

  const today = pick && mine(pick.id)?.today;
  return (
    <HalfScreen label={t('hell')} tone="hell" scroll>
      <div className="mx-auto max-w-[620px] px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-hell>
        <div className="-mx-1 flex items-center gap-2">
          <button type="button" onClick={onClose} data-half-hell-exit className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/12 pl-3 pr-3.5 text-[13.5px] font-black transition active:scale-95"><LogOut size={16} className="-scale-x-100" />{t('leaveGo')}</button>
          <span className="flex-1" />{tries}
          <Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <div className="min-w-0 flex-1"><h2 className="flex items-center gap-1.5 text-[34px] font-black leading-none tracking-[-0.05em] text-[#ffd84a]"><Flame size={30} fill="#ff5a1f" className="text-[#ffb02e]" />HELL</h2><p className="mt-2 break-keep text-[14px] font-bold leading-[21px] text-white/85">{t('hellLead', { n: list?.length ?? 10 })}</p></div>
          <span className="shrink-0 text-center"><HfIconStone id="hellgoal" name={t('icon.radiant')} size={74} tier="radiant" /><span className="mt-1.5 block text-[11.5px] font-black text-[#ffe27a]">{t('icon.radiant')}</span></span>
        </div>
        <p className="mt-3 break-keep rounded-2xl bg-black/30 px-3.5 py-2.5 text-[12.5px] font-bold leading-[19px] text-white/75">{t('hellRule', { n: me?.tries ?? 3 })}{left === 0 && <b className="mt-1 block text-[#ffb02e]" data-half-hell-none>{t('hellNone')}</b>}</p>
        {!list ? (why ? <div className="py-16 text-center"><p className="text-[14px] font-bold text-white/70">{why}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-full bg-white/10 px-5 py-2.5 text-[13px] font-black">{t('retry')}</button></div> : <Loader2 size={26} className="mx-auto my-24 animate-spin text-white/50" />) : (
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">{list.map((s) => { const m = mine(s.id), won = m && m.best !== null && me && m.best < me.tol; return (
            <li key={s.id}><button type="button" data-half-hell-shape={s.id} data-today={m?.today ?? ''} onClick={() => { wakeHalfSound(); setWhy(''); setPick(s); }} className={`flex h-full w-full flex-col items-center rounded-[22px] border px-2 pb-3 pt-2.5 text-center transition active:scale-[.97] ${won ? 'border-[#ffd84a]/70 bg-[#ffd84a]/15' : m?.today === 'open' ? 'border-[#ffb02e]/60 bg-[#ff5a1f]/20' : 'border-white/10 bg-black/25'} ${m?.today === 'cut' ? 'opacity-60' : ''}`}>
              <HalfThumb rings={s.rings} skin={s.skin} art={s.art} seed={s.id} size={116} />
              <span className="mt-1.5 break-keep text-[13.5px] font-black leading-[17px]">{name(s)}</span>
              <span className={`mt-1 text-[12px] font-black tabular-nums ${won ? 'text-[#ffe27a]' : 'text-white/60'}`}>{won ? '50.0 : 50.0' : m && m.best !== null ? t('hellBest', { n: offBy(m.best) }) : t('hellNever')}</span>
              {m?.today && <span className={`mt-1.5 rounded-full px-2 py-1 text-[11px] font-black leading-none ${m.today === 'open' ? 'bg-[#ffb02e] text-[#2a0a08]' : 'bg-white/12 text-white/70'}`}>{t(m.today === 'open' ? 'hellGoOn' : 'hellDone')}</span>}
            </button></li>); })}</ul>)}
        <p className="mt-4 break-keep text-center text-[11.5px] font-bold leading-[17px] text-white/45">{t('hellApart')}</p>
      </div>
      {pick && (
        <HalfSheet label={name(pick)} onClose={() => setPick(null)}>
          <div className="text-center" data-half-hell-sheet>
            <HalfThumb rings={pick.rings} skin={pick.skin} art={pick.art} seed={pick.id} size={210} className="mx-auto" />
            <h3 className="mt-1 text-[21px] font-black tracking-[-0.04em]">{name(pick)}</h3>
            <p className="mt-2 break-keep text-[13px] font-medium leading-[20px] text-white/70">{t(!user ? 'hellSignIn' : today === 'cut' ? 'hellCutToday' : today === 'open' ? 'hellKeep' : left === 0 ? 'hellNone' : 'hellSpend')}</p>
            {why && <p role="alert" className="mt-2 text-[13px] font-black text-[#ffb3a6]">{why}</p>}
            <div className="mt-4 space-y-2">
              {!user ? ready && <AuthButton full source="puzzle_half" /> : (today === 'open' || (!today && left !== 0)) && <button type="button" disabled={opening} onClick={() => void take()} data-half-hell-go className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black disabled:opacity-60">{opening ? <Loader2 size={18} className="animate-spin" /> : <Scissors size={18} />}{today === 'open' ? t('hellGoOn') : t('hellGo', { n: left ?? 0 })}</button>}
              <button type="button" onClick={() => setPick(null)} className="w-full rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t('hellMore')}</button>
            </div>
          </div>
        </HalfSheet>)}
    </HalfScreen>
  );
}
