'use client';
// 자세히 보기: 크게 미리 보고(평소 · 피버), 여는 방법과 획득한 사람들을 보고, 가진 것이면 바로 끼어요. 아이콘은 프로필에서 쓰는 거라 끼는 단추가 없어요.
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Lock } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { STAGE_ICONS_OPEN } from '@/lib/stage/open';
import type { Reward, Win } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import { StageIconStone, type StageTier } from '../StageIcons';
import type { Look } from '../stageDraw';
import { useRewardText } from '../useRewardText';
import StudioEarners from './StudioEarners';
import type { Part } from './StudioMine';
import StudioSheet from './StudioSheet';
import StudioStage from './StudioStage';

export default function StudioItem({ item, song, look, own, wins, onWear, onClose }: { item: Reward; song: Song; look: Look; own: boolean; wins: readonly Win[]; onWear: (part: Part, id: string) => void; onClose: () => void }) {
  const t = useTranslations('PuzzleStage'), ti = useTranslations('Icons'), text = useRewardText(), [fever, setFever] = useState(false);
  const { slot, id, need } = item, tier = id.slice(3) as StageTier, on = slot !== 'icon' && own && look[slot] === id;
  return (
    <StudioSheet song={song} title={text.name(item)} onClose={onClose}>
      {slot === 'icon' ? (
        <div className="flex flex-col items-center rounded-2xl bg-[#ece7f6] px-4 pb-4 pt-7 text-center"><StageIconStone id="item" name={text.name(item)} size={132} tier={tier} /><p className="mt-4 text-pretty text-[15px] font-bold text-[#3a2c57]">{ti(`stLine_${tier}`)}</p></div>
      ) : <StudioStage song={song} look={{ ...look, [slot]: id }} fever={fever} onFever={setFever} className="h-[min(48dvh,420px)] rounded-2xl" />}

      {slot === 'icon' ? <>
        <p className="mt-3 text-pretty text-[15px] leading-relaxed">{t('rwIconUse')}</p>
        {STAGE_ICONS_OPEN && <Link href={{ pathname: '/records', hash: 'my-icon' }} className="mt-3 flex h-14 w-full items-center justify-center rounded-2xl bg-[#6a22b8] text-[17px] font-black text-white">{t('rwIconGo')}</Link>}
      </> : own && <button type="button" disabled={on} onClick={() => onWear(slot, id)} className={`mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-black ${on ? 'bg-[#e6d8f7] text-[#5a1a9c]' : 'bg-[#6a22b8] text-white active:scale-[.98]'}`}>{on && <Check size={19} strokeWidth={3.5} aria-hidden />}{t(on ? 'rwUsing' : 'rwWear')}</button>}

      {need && <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="flex items-center gap-1.5 text-[15px] font-black">{own ? <Check size={16} strokeWidth={3.5} className="text-[#14663f]" aria-hidden /> : <Lock size={15} strokeWidth={3} aria-hidden />}{t(own ? 'rwOwnedHow' : 'rwHow')}</h3>
        <p className="mt-1 text-pretty text-[15px] font-bold leading-relaxed">{text.how(need, slot === 'icon' ? undefined : wins)}</p>
        {'stages' in need && <p className="mt-1 text-pretty text-sm leading-relaxed text-(--sub)">{t('rwStagesNote')}</p>}
        {'hard' in need && <p className="mt-1 text-pretty text-sm leading-relaxed text-(--sub)">{t('rwHardNote')}</p>}
      </section>}
      {need && <StudioEarners reward={`${slot}:${id}`} />}
    </StudioSheet>
  );
}
