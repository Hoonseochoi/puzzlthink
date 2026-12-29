"use client";

// Practice: an open set of shapes by difficulty, each as often as one likes, with the same cut and the same numbers.
// Nothing is sent anywhere; the best error of each shape is kept in this browser. `first` = the very first cut after the
// rules: one easy shape, then on to where the player was going.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { LayoutGrid, Loader2, Music2, RotateCcw, Shuffle, X } from 'lucide-react';
import { useFocusPlay } from '@/components/focus/focusStore';
import type { LoopMusic } from '@/components/loopMusic';
import type { Cut, Split } from '@/lib/half/geometry';
import type { PracticeShape } from '@/lib/half/practice';
import { countHalfPlay, readPractice, readTool, savePractice, saveTool } from '@/lib/halfApi';
import type { Tool } from './scene';
import HalfStage, { type StageCtl } from './HalfStage';
import { ScreenTopAd } from '@/components/PlayExtraAds';
import HalfScreen, { Dot, useBack } from './HalfScreen';
import HalfThumb from './HalfThumb';
import { CutControls, HALF_LEVELS, LevelBadge, NextButton, Verdict, gradeWith, type HalfT } from './HalfControls';
import { GRADE_COLOR } from './HalfMeter';
import { wakeHalfSound } from './halfSound';

const TOL = 50, FIRST = 'heart-sort-of';

export default function HalfPractice({ t, music, first, onClose, onFirstDone }: { t: HalfT; music: LoopMusic; first?: boolean; onClose: () => void; onFirstDone?: () => void }) {
  const en = useLocale() === 'en';
  const [all, setAll] = useState<PracticeShape[] | null>(null);
  const [shape, setShape] = useState<PracticeShape | null>(null);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'aim' | 'cut' | 'said'>('aim');
  const [last, setLast] = useState<{ share: number; err: number; best: boolean } | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const [level, setLevel] = useState(0);
  const [tool, setTool] = useState<Tool>(readTool);
  const [toast, setToast] = useState<string | null>(null);
  const ctl = useRef<StageCtl>(null), counted = useRef(false);
  useFocusPlay(false, false);
  useEffect(() => { let live = true; void import('@/lib/half/practice').then(({ PRACTICE }) => { if (!live) return; setAll(PRACTICE); setBest(readPractice()); if (first) setShape(PRACTICE.find((p) => p.id === FIRST) ?? PRACTICE[0]); }); return () => { live = false; }; }, [first]);

  const open = useCallback((s: PracticeShape) => { wakeHalfSound(); setShape(s); setRound((r) => r + 1); setLast(null); setPhase('aim'); if (!counted.current) { counted.current = true; countHalfPlay(); } }, []);
  const back = useCallback(() => { if (shape && !first) { setShape(null); setLast(null); setPhase('aim'); } else onClose(); }, [shape, first, onClose]);
  useBack(back);
  const onCut = (_: Cut, r: Split) => { if (!shape) return; setPhase('cut'); const nb = !first && savePractice(shape.id, r.err); if (nb) setBest(readPractice()); setLast({ share: r.share, err: r.err, best: nb }); };
  const another = async () => { if (!all || !shape) return; const same = all.filter((p) => p.level === shape.level && p.id !== shape.id), fresh = same.filter((p) => best[p.id] === undefined), from = fresh.length ? fresh : same; await ctl.current?.leave(); open(from[Math.floor(Math.random() * from.length)]); };

  if (!shape) return (
    <HalfScreen label={t('practice')} scroll>
      <div className="mx-auto max-w-[640px] px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]" data-half-practice-list>
        <div className="flex items-center justify-between"><Dot label={t('close')} onClick={back}><X size={19} /></Dot><h2 className="text-[17px] font-black">{t('practice')}</h2><Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot></div>
        <p className="mt-1 break-keep text-center text-[12.5px] font-bold text-white/60">{t('practiceLead')}</p>
        <div role="tablist" className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-white/[.07] p-1">
          {HALF_LEVELS.map((k, i) => <button key={k} type="button" role="tab" aria-selected={level === i} onClick={() => setLevel(i)} className={`rounded-xl py-2.5 text-[12.5px] font-black tracking-[-0.03em] transition ${level === i ? 'bg-white text-[#1c1228]' : 'text-white/65'}`}>{t(`level.${k}`)}</button>)}
        </div>
        {!all ? <Loader2 size={24} className="mx-auto my-20 animate-spin text-white/50" /> : (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {all.filter((p) => p.level === level).map((p, i) => <li key={p.id}><button type="button" onClick={() => open(p)} data-half-shape={p.id} className="w-full rounded-[20px] bg-white/[.06] p-2 text-center transition hover:bg-white/10 active:scale-[.97]">
              <HalfThumb rings={p.rings} skin={p.skin} seed={i + 1} size={86} className="mx-auto" />
              <span className="mt-1 block truncate text-[12px] font-black">{en ? p.en : p.ko}</span>
              <span className="mt-0.5 block font-mono text-[11px] font-bold" style={{ color: best[p.id] === undefined ? 'rgba(255,255,255,.35)' : GRADE_COLOR[gradeWith(best[p.id], TOL)] }}>{best[p.id] === undefined ? t('notYet') : `±${(Math.floor(best[p.id] / 100 + 0.5) / 10).toFixed(1)}`}</span>
            </button></li>)}
          </ul>)}
      </div>
    </HalfScreen>
  );
  return (
    <HalfScreen label={t('practice')}>
      <div className="mx-auto flex h-full max-w-[620px] flex-col pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]">
        <ScreenTopAd className="mb-1.5" min={700} />
        <div className="flex items-center gap-2 px-3">
          <Dot label={first ? t('close') : t('toList')} onClick={back}>{first ? <X size={19} /> : <LayoutGrid size={17} />}</Dot>
          <div className="min-w-0 flex-1 text-center"><p className="truncate text-[17px] font-black tracking-[-0.03em]" data-half-name>{en ? shape.en : shape.ko}</p><p className="mt-1 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-white/55"><LevelBadge level={shape.level} t={t} />{first ? t('firstTag') : best[shape.id] !== undefined ? t('bestIs', { n: (Math.floor(best[shape.id] / 100 + 0.5) / 10).toFixed(1) }) : t('practice')}</p></div>
          <Dot label={t('music')} on={music.on} onClick={music.toggle} className={music.on ? '' : 'opacity-40'}><Music2 size={17} /></Dot>
        </div>
        <div className="relative mt-1 min-h-0 flex-1">
          <HalfStage ref={ctl} shape={{ key: `${shape.id}-${round}`, rings: shape.rings, skin: shape.skin, seed: 7 }} tool={tool} live={phase === 'aim'} tol={TOL} onCut={onCut} onReveal={() => setPhase('said')} label={t('stageLabel', { name: en ? shape.en : shape.ko })}
            onMiss={() => { const s = t('missedFree'); setToast(s); window.setTimeout(() => setToast((x) => (x === s ? null : x)), 2200); }} />
          {first && phase === 'aim' && tool === 'swipe' && <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 m-auto h-full max-h-[420px] w-full max-w-[420px]"><path d="M57 6 L43 94" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" strokeDasharray="3 2.5" /><g className="hf-hand"><circle r="5.5" fill="#fff" fillOpacity=".35" /><circle r="3" fill="#fff" /></g></svg>}
          {toast && <p role="status" className="hf-rise pointer-events-none absolute inset-x-0 bottom-1 mx-auto w-fit rounded-full bg-black/70 px-4 py-2 text-[13px] font-bold">{toast}</p>}
        </div>
        <div className="h-[112px] shrink-0 px-4">
          {phase === 'aim' && <CutControls t={t} tool={tool} setTool={(v) => { setTool(v); saveTool(v); }} ctl={ctl} live />}
          {phase === 'said' && last && <Verdict t={t} share={last.share} err={last.err} tol={TOL} seed={last.share}>
            {first ? <NextButton label={t('firstGo')} onClick={() => onFirstDone?.()} /> : (
              <div className="grid grid-cols-[1fr_1.4fr] gap-2"><button type="button" onClick={() => open(shape)} data-half-again className="flex h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-white/12 text-[14.5px] font-black"><RotateCcw size={16} />{t('again')}</button><button type="button" onClick={() => void another()} data-half-another className="hf-cta flex h-[52px] items-center justify-center gap-1.5 rounded-2xl text-[15px] font-black"><Shuffle size={17} />{t('another')}</button></div>)}
          </Verdict>}
        </div>
      </div>
    </HalfScreen>
  );
}
