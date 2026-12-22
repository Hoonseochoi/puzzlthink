"use client";

// 퍼즐띵크 큐브 tutorial: the touch zones drawn over the real cube, tried one by one — top, bottom, left, right, then the
// centre, then the flick that brings up the bottom. About twenty seconds; can be skipped at any point and opened again from the "?" window.
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, X } from 'lucide-react';
import { faceInView, moveFace, moveOnScreen, solvedCube, type Move, type View, viewOfFace } from '@/lib/cube/engine';
import { CUBE_TUTORIAL_KEY, type CubeSettings } from '@/lib/cubeApi';
import CubeStage, { type CubeCtl } from './CubeStage';
import { Brand, CubeScreen, Dot, Sheet, useShort } from './CubeScreen';
import { SwipeHint, ZoneLines, type Swipe } from './CubeHints';
import { tune } from './cubeSound';
import type { CubeT } from './CubeChallenge';

type Lesson = { key: 'top' | 'bottom' | 'left' | 'right' | 'centre' | 'tip'; face: number | null; swipe: Swipe; code: string };
const LESSONS: Lesson[] = [
  { key: 'top', face: 0, swipe: { zone: 'top', dir: 'left' }, code: 'U' },
  { key: 'bottom', face: 3, swipe: { zone: 'bottom', dir: 'right' }, code: 'D' },
  { key: 'left', face: 4, swipe: { zone: 'left', dir: 'down' }, code: 'L' },
  { key: 'right', face: 1, swipe: { zone: 'right', dir: 'up' }, code: 'R' },
  { key: 'centre', face: null, swipe: { zone: 'centre', dir: 'left' }, code: '' },
  { key: 'tip', face: null, swipe: { zone: 'bottom', dir: 'up' }, code: '' },
];

export default function CubeTutorial({ t, settings, onClose, onPractice, onChallenge }: { t: CubeT; settings: CubeSettings; onClose: () => void; onPractice: () => void; onChallenge: () => void }) {
  const [at, setAt] = useState(0);
  const [good, setGood] = useState(false);
  const [keys, setKeys] = useState(false);
  const ctl = useRef<CubeCtl>(null), timer = useRef(0), view = useRef<View>(0);
  const over = at >= LESSONS.length, l = LESSONS[Math.min(at, LESSONS.length - 1)];
  useEffect(() => { setKeys(window.matchMedia('(hover: hover) and (pointer: fine)').matches); return () => window.clearTimeout(timer.current); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- the kind of device, read once
  const seen = () => { try { localStorage.setItem(CUBE_TUTORIAL_KEY, '1'); } catch { /* optional */ } };

  const right = () => {
    if (good || over) return;
    setGood(true); tune('step');
    timer.current = window.setTimeout(() => { setGood(false); setAt((x) => x + 1); if (at === LESSONS.length - 1) { seen(); tune('solved'); ctl.current?.celebrate(); } }, 620);
  };
  const turned = (m: Move) => { if (l.face !== null && moveFace(moveOnScreen(ctl.current?.view() ?? 0, m)) === l.face) right(); };
  const looked = (v: View) => {
    const was = view.current; view.current = v;
    if (l.key === 'centre' || (l.key === 'tip' && viewOfFace(v, faceInView(was, 3)) === 2)) right(); // the bottom has come to the front
  };
  const close = () => { seen(); onClose(); };
  const short = useShort();
  const night = settings.design === 'starlight';

  return (
    <CubeScreen design={settings.design} label={t('tutorial')}>
      <CubeStage ref={ctl} design={settings.design} marks={settings.marks} sensitivity={settings.sensitivity} live={!over} keys={!over} onTurn={turned} onLook={looked}
        label={t('stageLabel')} className="absolute inset-0" top={short ? 8 : 96} bottom={short ? 8 : 96} noGL={<p className="absolute inset-x-6 top-1/2 text-center text-[14px] font-bold">{t('noGL')}</p>}>
        {!over && <><ZoneLines />{!good && <SwipeHint swipe={l.swipe} />}</>}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-[max(10px,env(safe-area-inset-top))]">
          <Dot label={t('leave')} onClick={close}><X size={19} /></Dot>
          <div className="flex items-center gap-1.5" aria-hidden>{LESSONS.map((x, i) => <i key={x.key} className={`h-2 rounded-full transition-all ${i < at ? 'w-2 bg-[#12a150]' : i === at ? 'w-5 bg-[#e8337a]' : 'w-2 bg-current/20'}`} />)}</div>
          <button type="button" onClick={() => { seen(); setAt(LESSONS.length); }} className="pc-dot pointer-events-auto h-11 rounded-full px-4 text-[13px] font-black">{t('skip')}</button>
        </div>
        {!over && (
          <div className={`pointer-events-none absolute text-center ${short ? 'left-3 top-[66px] w-[230px]' : l.key === 'top' ? 'inset-x-0 bottom-[max(66px,9dvh)] px-5' : 'inset-x-0 top-[max(66px,9dvh)] px-5'}`}>
            <div key={at} className={`pc-rise mx-auto max-w-[360px] rounded-[20px] px-4 py-3 shadow-[0_10px_34px_rgba(20,30,60,.16)] ${night ? 'bg-[#1a1640]/92' : 'bg-white/92'}`} aria-live="polite">
              <p className="flex items-center justify-center gap-1.5 text-[17px] font-black tracking-[-0.03em]">{good ? <><Check size={18} strokeWidth={3.4} className="text-[#12a150]" />{t('good')}</> : t(`lesson.${l.key}`)}</p>
              <p className="mt-0.5 break-keep text-[12.5px] leading-[18px] opacity-70">{t(`lessonLead.${l.key}`)}</p>
              {keys && <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[12px] font-black opacity-80">{l.code ? <><Key>{l.code}</Key><span className="opacity-60">{t('or')}</span><Key>Shift</Key>+<Key>{l.code}</Key></> : <><Key><ArrowLeft size={12} /></Key><Key><ArrowUp size={12} /></Key><Key><ArrowDown size={12} /></Key><Key><ArrowRight size={12} /></Key></>}</p>}
            </div>
          </div>
        )}
        <Brand className={`absolute bottom-[max(14px,calc(env(safe-area-inset-bottom)-18px))] ${short ? 'left-4' : 'inset-x-0'}`} />
      </CubeStage>
      {over && (
        <Sheet label={t('tutDone')} night={night}>
          <h2 className="text-[20px] font-black tracking-[-0.03em]">{t('tutDone')}</h2>
          <p className="mt-1.5 break-keep text-[13.5px] leading-6 opacity-70">{t('tutDoneLead')}</p>
          <button type="button" onClick={onPractice} className="pc-cta mt-4 w-full rounded-2xl py-3.5 text-[14.5px] font-black">{t('guidedPractice')}</button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={onChallenge} className="pc-btn rounded-2xl py-3 text-[13.5px] font-black">{t('toChallenge')}</button>
            <button type="button" onClick={() => { ctl.current?.set(solvedCube(), 0); view.current = 0; setAt(0); }} className="pc-btn rounded-2xl py-3 text-[13.5px] font-black">{t('tutAgain')}</button>
          </div>
          <button type="button" onClick={onClose} className="mt-3 w-full text-center text-[12.5px] font-bold opacity-60">{t('toLobby')}</button>
        </Sheet>
      )}
    </CubeScreen>
  );
}

export function Key({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-md border border-current/25 bg-current/5 px-1.5 font-mono text-[11.5px] font-black">{children}</kbd>;
}
