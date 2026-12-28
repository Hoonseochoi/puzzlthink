"use client";

// 박자 맞추기: 똑 소리에 맞춰 여덟 번 두드리면 이 기기의 손가락·터치 지연을 재요 (stageAudio.ts 의 touch).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { click, now, outLag, timeOf, unlock } from './stageAudio';
import { setTouch } from './stageStore';

const GAP = 0.6, LISTEN = 4, TAPS = 8, CLICKS = 40;
/** 가운뎃값에서 벗어난 정도가 이보다 크면 다시 재요 (ms). */
const LOOSE = 45;
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

export default function StageCalibrate({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const t = useTranslations('PuzzleStage');
  const [step, setStep] = useState<'ready' | 'tap' | 'loose' | 'done'>('ready');
  const [n, setN] = useState(0);
  const [ms, setMs] = useState(0);
  const start = useRef(0), diffs = useRef<number[]>([]), stops = useRef<(() => void)[]>([]), pad = useRef<HTMLButtonElement>(null);

  const hush = useCallback(() => { stops.current.forEach((f) => f()); stops.current = []; }, []);
  useEffect(() => {
    const away = () => { if (document.hidden) { hush(); setStep((s) => (s === 'tap' ? 'ready' : s)); } };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); hush(); };
  }, [hush]);

  const begin = async () => {
    if (!(await unlock())) return;
    hush();
    diffs.current = []; setN(0); setStep('tap');
    start.current = now() + 0.5;
    stops.current = Array.from({ length: CLICKS }, (_, i) => click(start.current + i * GAP, i % 4 === 0));
  };
  const tap = (e: React.PointerEvent) => {
    if (step !== 'tap') return;
    const at = timeOf(e.nativeEvent) - outLag() - start.current, k = Math.round(at / GAP);
    if (k < LISTEN - 1) return;   // 처음 몇 번은 듣는 시간이에요
    pad.current?.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1)' }], 120);
    diffs.current.push((at - k * GAP) * 1000);
    setN(diffs.current.length);
    if (diffs.current.length < TAPS) return;
    hush();
    const m = mid(diffs.current);
    if (mid(diffs.current.map((d) => Math.abs(d - m))) > LOOSE) { setStep('loose'); return; }
    setMs(setTouch(m)); setStep('done');
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-center">
      <button type="button" onClick={onCancel} className="-ml-2 h-11 self-start px-2 text-sm font-bold text-[#6b5a86]">{t('back')}</button>
      <h1 className="mt-2 text-2xl font-black">{t('calTitle')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#5d5075]">{t(step === 'tap' ? (n ? 'calTapping' : 'calListen') : step === 'loose' ? 'calLoose' : step === 'done' ? 'calDone' : 'calLead', { ms })}</p>
      {step === 'tap' ? (
        <button ref={pad} type="button" onPointerDown={tap} className="my-6 flex flex-1 touch-none select-none flex-col items-center justify-center rounded-[32px] bg-[#7b3fd4] text-white [-webkit-touch-callout:none]">
          <span className="text-6xl font-black tabular-nums">{n} / {TAPS}</span>
          <span className="mt-3 font-bold opacity-80">{t('calPad')}</span>
        </button>
      ) : (
        <div className="mt-auto flex flex-col gap-2.5">
          {step === 'done' && <button type="button" onClick={onDone} className="h-14 rounded-2xl bg-[#e6317f] text-lg font-black text-white">{t('calOk')}</button>}
          <button type="button" onClick={begin} className={`h-14 rounded-2xl text-lg font-black ${step === 'done' ? 'bg-white text-[#5d3aa0]' : 'bg-[#e6317f] text-white'}`}>{t(step === 'ready' ? 'calStart' : 'calAgain')}</button>
        </div>
      )}
    </div>
  );
}
