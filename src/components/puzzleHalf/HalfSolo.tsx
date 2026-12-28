"use client";

// 솔로: every shape there is, one after another in random order, at the player's own pace. Close enough to half clears the
// shape; any other cut leaves it in the pile and it comes again later. The server deals the shapes, measures the cuts and
// keeps the count (half_solo_* in …_puzzle_half.sql, …_half_rivals.sql), so leaving at any moment loses nothing. With every
// cut it also says where I stand and who is next: the place stays pinned on top, and passing somebody is a moment. A few of the
// shapes are HELL: the screen turns to fire, and they come again until they are cut at exactly half (…_half_hell_in_solo.sql).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, ChevronsUp, Flame, Loader2, LogOut, Music2, PartyPopper, Sparkles, Undo2 } from 'lucide-react';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import type { LoopMusic } from '@/components/loopMusic';
import type { Cut, Split } from '@/lib/half/geometry';
import { soloPct } from '@/lib/half/share';
import { countHalfPlay, halfSoloCut, halfSoloStart, readTool, saveTool, type HalfShape, type HalfSolo as Solo } from '@/lib/halfApi';
import type { Tool } from './scene';
import HalfStage, { type StageCtl } from './HalfStage';
import HalfConfetti from './HalfConfetti';
import HalfStanding from './HalfStanding';
import { ScreenTopAd } from '@/components/PlayExtraAds';
import HalfScreen, { Dot, useBack } from './HalfScreen';
import { CutControls, LevelBadge, NextButton, Verdict, type HalfT } from './HalfControls';
import { buzz, passSound, wakeHalfSound } from './halfSound';

export default function HalfSolo({ t, music, onClose }: { t: HalfT; music: LoopMusic; onClose: () => void }) {
  const en = useLocale() === 'en';
  const [me, setMe] = useState<Solo | null>(null);
  const [shape, setShape] = useState<HalfShape | null>(null);
  const [phase, setPhase] = useState<'loading' | 'aim' | 'cut' | 'said' | 'done' | 'closed'>('loading');
  const [last, setLast] = useState<{ cut: Cut; by: Tool; share: number; err: number } | null>(null);
  const [answer, setAnswer] = useState<Solo | 'wait' | 'fail'>('wait');
  const [why, setWhy] = useState('');
  const [tool, setTool] = useState<Tool>(readTool);
  const [toast, setToast] = useState<string | null>(null);
  const [passed, setPassed] = useState<{ n: number; name: string | null; from: number | null } | null>(null), [burst, setBurst] = useState(0);
  const ctl = useRef<StageCtl>(null), busy = useRef(false), asked = useRef(false);
  useFocusPlay(false, false);
  useBack(onClose);

  const reason = useCallback((e: string) => t(/sign_in|JWT|permission/.test(e) ? 'errSignIn' : /rate/.test(e) ? 'errRate' : /not_ready|closed/.test(e) ? 'errNotReady' : 'errNetwork'), [t]);
  /** The state the server gave: its shape on the stage, or the end of the pile. */
  const put = useCallback((s: Solo) => { setMe(s); setLast(null); setPassed(null); setShape(s.next); setPhase(s.next ? 'aim' : 'done'); }, []);
  const load = useCallback(async () => {
    const { data, error } = await halfSoloStart();
    if (data) put(data); else { setWhy(reason(error ?? '')); setPhase('closed'); }
  }, [put, reason]);
  useEffect(() => { if (!asked.current) { asked.current = true; countHalfPlay(); void load(); } }, [load]); // asked for once

  const send = useCallback(async (no: number, cut: Cut, by: Tool) => {
    setAnswer('wait');
    const { data, error } = await halfSoloCut(no, cut, by);
    if (!data || !data.ok) { setWhy(reason(data ? data.why : error ?? '')); setAnswer('fail'); return; }
    setLast((l) => l && { ...l, share: data.share, err: data.err });
    setMe(data); setAnswer(data);
    if (data.badges?.length) checkNewIcons(2600);
  }, [reason]);
  const onCut = (cut: Cut, r: Split) => { if (!shape || phase !== 'aim') return; setPhase('cut'); setLast({ cut, by: tool, share: r.share, err: r.err }); void send(shape.idx, cut, tool); };
  const go = useCallback(async () => {
    if (busy.current || phase !== 'said' || !shape || !last) return;
    wakeHalfSound();
    if (answer === 'fail') { void send(shape.idx, last.cut, last.by); return; }
    if (answer === 'wait') return;
    busy.current = true; await ctl.current?.leave(); busy.current = false;
    put(answer);
  }, [phase, shape, last, answer, send, put]);
  useEffect(() => {
    if (phase !== 'said') return;
    const key = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); void go(); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, go]);

  const said = phase === 'said' || phase === 'done', clear = last && me ? last.err <= me.clear : false, hell = !!shape?.hell, exact = hell && !!last && !!me && last.err < me.tol;
  // the count moves with the numbers on the stage, not before them
  const [seen, setSeen] = useState<Solo | null>(null);
  if (me && (!seen || (said && seen !== me))) {
    if (seen && me.rank && (seen.rank === null || me.rank < seen.rank)) {
      setPassed({ from: seen.rank, n: seen.rank === null ? 0 : seen.rank - me.rank, name: seen.ahead && seen.ahead.name !== me.ahead?.name ? seen.ahead.name : null }); setBurst((b) => b + 1);
    }
    setSeen(me);
  }
  useEffect(() => { if (!burst) return; const id = window.setTimeout(() => { passSound(); buzz([20, 50, 20, 50, 40]); }, 220); return () => window.clearTimeout(id); }, [burst]);
  const name = shape ? (en ? shape.en : shape.ko) : '';
  return (
    <HalfScreen label={t('solo')} tone={shape?.hell ? 'hell' : 'plain'}>
      <div className="mx-auto flex h-full max-w-[620px] flex-col pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-solo>
        <ScreenTopAd className="mb-1.5" min={700} />
        <div className="flex items-center gap-2 px-3">
          <button type="button" onClick={onClose} data-half-solo-exit className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/12 pl-3 pr-3.5 text-[13.5px] font-black transition active:scale-95"><LogOut size={16} className="-scale-x-100" />{t('leaveGo')}</button>
          <div className="min-w-0 flex-1 text-center">{shape && <><p className="truncate text-[17px] font-black tracking-[-0.03em]" data-half-name>{name}</p><p className="mt-1 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-white/55">{shape.hell ? <span className="flex items-center gap-1 rounded-full bg-[#ff5a1f] px-2 py-[3px] text-[11px] font-black leading-none text-white" data-half-solo-hell><Flame size={11} fill="#ffd84a" className="text-[#ffd84a]" />HELL</span> : <LevelBadge level={shape.level} t={t} />}{t('solo')}</p></>}</div>
          <Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot>
        </div>
        {seen && <HalfStanding me={seen} t={t} />}
        {seen && (
          <div className="mt-2 px-4" data-half-solo-count>
            <p className="flex items-baseline justify-between"><span><b key={seen.cleared} className="hf-stamp inline-block font-mono text-[17px] font-black tabular-nums leading-none text-[#ffd84a]">{t('pieces', { n: seen.cleared })}</b><span className="ml-1.5 font-mono text-[12px] font-bold text-white/45">/ {seen.total}</span></span><span className="text-[11.5px] font-bold text-white/55">{t('accuracy')} <b className="font-mono text-[14px] font-black tabular-nums text-white">{soloPct(seen.acc)}</b></span></p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/12"><div className="h-full rounded-full bg-gradient-to-r from-[#ff6b57] via-[#ffd84a] to-[#3f8cff] transition-[width] duration-700" style={{ width: `${Math.max(seen.cleared ? 1.5 : 0, (100 * seen.cleared) / Math.max(1, seen.total))}%` }} /></div>
          </div>)}
        <div className="relative mt-1 min-h-0 flex-1">
          {phase === 'loading' && <Loader2 size={26} className="absolute inset-0 m-auto animate-spin text-white/50" />}
          {phase === 'closed' && <div className="absolute inset-0 grid place-content-center gap-3 px-8 text-center"><p className="break-keep text-[15px] font-bold leading-[22px]">{why}</p><button type="button" onClick={onClose} className="hf-cta mx-auto rounded-2xl px-6 py-3 text-[14px] font-black">{t('toLobby')}</button></div>}
          {phase === 'done' && me && <div className="hf-rise absolute inset-0 grid place-content-center justify-items-center gap-3 px-8 text-center" data-half-solo-done><PartyPopper size={44} className="text-[#ffd84a]" /><p className="text-[24px] font-black tracking-[-0.04em]">{t(me.cleared >= me.total ? 'soloAll' : 'soloNone')}</p><p className="break-keep text-[13.5px] font-bold leading-[20px] text-white/65">{t(me.cleared >= me.total ? 'soloAllLead' : 'soloNoneLead')}</p><button type="button" onClick={onClose} className="hf-cta mt-1 rounded-2xl px-7 py-3.5 text-[15px] font-black">{t('toLobby')}</button></div>}
          <HalfStage ref={ctl} shape={shape && { key: `solo-${shape.idx}`, rings: shape.rings, skin: shape.skin, art: shape.art, seed: shape.idx }} tool={tool} live={phase === 'aim'} tol={me?.tol ?? 50} onCut={onCut} onReveal={() => { setPhase('said'); if (exact) { setBurst((b) => b + 1); } }} label={t('stageLabel', { name })}
            onMiss={() => { const s = t('missed'); setToast(s); window.setTimeout(() => setToast((x) => (x === s ? null : x)), 2200); }} />
          {phase === 'said' && passed && <p role="status" data-half-passed={passed.n} className="hf-passed pointer-events-none absolute inset-x-0 top-2 z-10 mx-auto flex w-fit max-w-[92%] items-center gap-1.5 rounded-full bg-[#ffd84a] px-5 py-2.5 text-[16px] font-black tracking-[-0.02em] text-[#1c1228] shadow-[0_10px_34px_rgba(255,216,74,.45)]"><ChevronsUp size={19} strokeWidth={3} className="shrink-0" /><span className="truncate">{passed.from === null ? t('entered') : me?.rank === 1 ? t('nowFirst') : passed.n === 1 && passed.name ? t('passedOne', { name: passed.name }) : t('passedMany', { n: passed.n })}</span></p>}
          {phase === 'said' && exact && !passed && <p role="status" data-half-hell-exact className="hf-passed pointer-events-none absolute inset-x-0 top-2 z-10 mx-auto flex w-fit max-w-[92%] items-center gap-1.5 break-keep rounded-full bg-[#ffd84a] px-4 py-2 text-[14px] font-black text-[#1c1228] shadow-[0_10px_34px_rgba(255,216,74,.45)]"><Sparkles size={17} />{t('hellExact')}</p>}
          {phase === 'said' && !passed && !exact && last && me && <p role="status" data-half-solo-clear={clear} className={`hf-pop pointer-events-none absolute inset-x-0 top-2 mx-auto flex w-fit items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-black ${clear ? 'bg-[#7ef0a8] text-[#0d2a19]' : 'bg-white/15 text-white'}`}>{clear ? <Check size={16} strokeWidth={3.5} /> : <Undo2 size={15} />}{t(shape?.again ? 'hellAgain' : clear ? 'soloClear' : 'soloLater')}</p>}
          {toast && <p role="status" className="hf-rise pointer-events-none absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-[13px] font-bold">{toast}</p>}
        </div>
        <div className="h-[112px] shrink-0 px-4">
          {phase === 'aim' && <CutControls t={t} tool={tool} setTool={(v) => { setTool(v); saveTool(v); }} ctl={ctl} live />}
          {phase === 'said' && last && me && <Verdict t={t} share={last.share} err={last.err} tol={me.tol} seed={last.share}>
            {answer === 'fail' ? <button type="button" onClick={() => void go()} className="hf-cta h-[52px] w-full rounded-2xl text-[14px] font-black">{why} · {t('resend')}</button> : <NextButton label={t('next')} busy={answer === 'wait'} onClick={() => void go()} />}
          </Verdict>}
        </div>
        <p className="mt-2 shrink-0 text-center text-[11.5px] font-bold leading-[15px] text-white/50" data-half-solo-saved>{t('soloSaved')}</p>
      </div>
      <HalfConfetti burst={burst} />
    </HalfScreen>
  );
}
