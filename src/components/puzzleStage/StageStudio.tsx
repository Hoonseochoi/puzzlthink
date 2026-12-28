'use client';
// 작업실: 내 무대를 꾸미는 곳 (오너 12/28). 지금은 소리·진동·박자이고, 스킨과 노트 디자인이 여기로 들어와요.
import { useTranslations } from 'next-intl';
import StageTiming from './StageTiming';
import { canBuzz, getBuzz, getTick, getTouch, setBuzz, setTick } from './stageStore';

export default function StageStudio({ onPractice, onChange }: { onPractice: () => void; onChange: () => void }) {
  const t = useTranslations('PuzzleStage'), tick = getTick(), buzz = getBuzz();
  const row = (label: string, on: boolean, flip: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={() => { flip(); onChange(); }} className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 font-black shadow-sm">
      {label}<span aria-hidden className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-[#6a22b8]' : 'bg-black/20'}`}><i className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} /></span>
    </button>
  );
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-8 pt-7">
      <h1 className="text-[26px] font-black">{t('studio')}</h1>
      <p className="mt-1 text-[15px] text-(--sub)">{t('studioLead')}</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {row(t('tick'), tick, () => setTick(!tick))}
        {canBuzz() && row(t('buzz'), buzz, () => { setBuzz(!buzz); if (!buzz) navigator.vibrate(12); })}
        <StageTiming value={getTouch()} onChange={onChange} onPractice={onPractice} />
      </div>
    </div>
  );
}
