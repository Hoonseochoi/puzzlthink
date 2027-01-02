'use client';
// 전체 보기: 스킨 · 노트 · 노트패드 · 글자 · 아이콘을 모두 보여요. 잠긴 것도 여는 방법과 함께 있고, 누르면 자세히 보기가 열려요.
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Lock } from 'lucide-react';
import { REWARDS, keyOf, type Reward, type Slot, type Win } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import { StageIconStone, type StageTier } from '../StageIcons';
import StageTile from '../StageTile';
import type { Look } from '../stageDraw';
import { hasReward } from '../stageStore';
import { useRewardText } from '../useRewardText';

const SLOTS = ['skin', 'note', 'pad', 'count', 'icon'] as const satisfies readonly Slot[];
/** 쓰는 중 · 가진 것 · 잠긴 것을 색과 글로 같이 알려요. */
function Mark({ state }: { state: 'on' | 'own' | 'shut' }) {
  const t = useTranslations('PuzzleStage'), look = { on: 'bg-[#6a22b8] text-white', own: 'bg-white text-[#14663f]', shut: 'bg-black/75 text-[#ffd45e]' }[state];
  return <span className={`absolute left-1.5 top-1.5 flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-black shadow-sm ${look}`}>{state === 'shut' ? <Lock size={11} strokeWidth={3} aria-hidden /> : <Check size={12} strokeWidth={4} aria-hidden />}{t(state === 'on' ? 'rwUsing' : state === 'own' ? 'rwOwned' : 'rwShut')}</span>;
}

export default function StudioGallery({ song, look, opened, wins, onOpen }: { song: Song; look: Look; opened: ReadonlySet<string>; wins: readonly Win[]; onOpen: (r: Reward) => void }) {
  const t = useTranslations('PuzzleStage'), text = useRewardText(), [slot, setSlot] = useState<Slot>('skin');
  const got = (rs: readonly Reward[]) => t('rwCount', { n: rs.filter((r) => hasReward(r, opened)).length, all: rs.length });
  return (
    <section aria-labelledby="studio-all" className="mt-8">
      <div className="flex items-baseline justify-between gap-3"><h2 id="studio-all" className="text-xl font-black">{t('rwAll')}</h2><p className="text-[15px] font-black tabular-nums text-[#6a22b8]">{t('rwGot', { count: got(REWARDS) })}</p></div>
      <div role="tablist" aria-labelledby="studio-all" className="mt-2.5 grid grid-cols-5 gap-1 rounded-2xl bg-white p-1 shadow-sm">
        {SLOTS.map((s) => { const on = s === slot; return <button key={s} type="button" role="tab" aria-selected={on} onClick={() => setSlot(s)} className={`flex h-13 flex-col items-center justify-center rounded-xl text-[14px] font-black leading-tight ${on ? 'bg-[#6a22b8] text-white' : ''}`}>{text.slot(s)}<span className={`mt-0.5 text-[12px] font-bold tabular-nums ${on ? 'text-white/80' : 'text-(--sub)'}`}>{got(REWARDS.filter((r) => r.slot === s))}</span></button>; })}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {REWARDS.filter((r) => r.slot === slot).map((r) => { const own = hasReward(r, opened), on = r.slot !== 'icon' && own && look[r.slot] === r.id, dim = own ? '' : 'opacity-65'; return (
          <li key={keyOf(r)}>
            <button type="button" onClick={() => onOpen(r)} className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border-[3px] text-left shadow-sm active:scale-[.98] ${on ? 'border-[#6a22b8]' : 'border-transparent'} ${own ? 'bg-white' : 'bg-white/65'}`}>
              <span className={`relative flex w-full items-center justify-center overflow-hidden ${r.slot === 'icon' ? 'aspect-[4/3] bg-[#ece7f6] pt-3' : 'bg-[#0b0f1e]'}`}>
                {r.slot === 'icon' ? <span className={dim}><StageIconStone id={`all-${r.id}`} name="" size={78} tier={r.id.slice(3) as StageTier} /></span> : <StageTile slot={r.slot} id={r.id} song={song} className={dim} />}
                <Mark state={on ? 'on' : own ? 'own' : 'shut'} />
              </span>
              <span className="block px-2.5 pb-2.5 pt-2"><b className="block text-[14.5px] font-black leading-tight">{text.name(r)}</b>{!own && <span className="mt-1 block text-pretty text-[12.5px] font-bold leading-snug text-(--sub)">{text.how(r.need, r.slot === 'icon' ? undefined : wins)}</span>}</span>
            </button>
          </li>); })}
      </ul>
    </section>
  );
}
