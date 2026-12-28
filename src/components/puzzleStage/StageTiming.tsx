'use client';
// 박자 조절: 5ms씩 손으로 옮겨요. 음반 화면과 결과 화면에 같은 것이 있어요. onPractice 가 있으면 15초 연습으로도 맞출 수 있어요.
import { useTranslations } from 'next-intl';
import { TOUCH_MAX, TOUCH_MIN, setTouch } from './stageStore';

const STEP = 5;
export default function StageTiming({ value, onChange, onPractice, className = '' }: { onPractice?: () => void; value: number; onChange: () => void; className?: string }) {
  const t = useTranslations('PuzzleStage'), move = (by: number) => { setTouch(value + by); onChange(); };
  const key = 'h-11 w-12 shrink-0 rounded-xl bg-white text-xl font-black text-(--cool) shadow-sm disabled:opacity-40';
  return (
    <div className={`rounded-2xl bg-(--soft) p-2.5 text-left ${className}`}>
      <div className="flex items-center gap-2">
        <span className="flex-1 pl-1.5 text-sm font-black text-(--cool)">{t('timing')}</span>
        <button type="button" aria-label={t('timingLess')} disabled={value <= TOUCH_MIN} onClick={() => move(-STEP)} className={key}>−</button>
        <output className="w-16 text-center text-sm font-black tabular-nums">{value > 0 ? '+' : ''}{value}ms</output>
        <button type="button" aria-label={t('timingMore')} disabled={value >= TOUCH_MAX} onClick={() => move(STEP)} className={key}>+</button>
      </div>
      <p className="mt-1.5 px-1.5 text-xs leading-relaxed text-(--sub)">{t('timingHint')}</p>
      {onPractice && <button type="button" onClick={onPractice} className="mt-2 h-11 w-full rounded-xl bg-white text-sm font-black text-(--cool) shadow-sm">{t('practice')}</button>}
    </div>
  );
}
