'use client';
// 결과 화면의 「새로 열렸어요」. 이 판으로 열린 꾸미기만 보여 줘요 (아이콘은 서버가 주고, 사이트의 아이콘 알림이 따로 떠요).
import { useTranslations } from 'next-intl';
import { keyOf, type Reward, type Slot } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import StageTile from './StageTile';
import { useRewardText } from './useRewardText';

type Shown = Reward & { slot: Exclude<Slot, 'icon'> };
export default function StageUnlocked({ items, song, onStudio }: { items: readonly Reward[]; song: Song; onStudio: () => void }) {
  const t = useTranslations('PuzzleStage'), text = useRewardText(), shown = items.filter((r): r is Shown => r.slot !== 'icon');
  if (!shown.length) return null;
  return (
    <section className="mt-4 rounded-2xl bg-[#1b1030] p-4 text-left text-white shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-[#ffd45e]">{t('rwNew')}</h2>
        <button type="button" onClick={onStudio} className="h-11 shrink-0 rounded-xl bg-white px-4 text-sm font-black text-[#6a22b8]">{t('rwGo')}</button>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2.5">
        {shown.map((r) => (
          <li key={keyOf(r)}>
            <span className="flex aspect-[3/4] items-center overflow-hidden rounded-xl bg-[#0b0f1e]"><StageTile slot={r.slot} id={r.id} song={song} /></span>
            <p className="mt-1.5 text-xs font-bold text-white/65">{text.slot(r.slot)}</p><p className="text-sm font-black leading-tight">{text.name(r)}</p>
          </li>))}
      </ul>
    </section>
  );
}
