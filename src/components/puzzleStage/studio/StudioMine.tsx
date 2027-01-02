'use client';
// 내 무대: 지금 끼고 있는 것을 작은 무대로 보고, 네 칸(마이 스킨 · 노트 · 노트패드 · 글자)을 눌러 가진 것 가운데서 바로 바꿔요.
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { REWARDS, keyOf } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import StageTile from '../StageTile';
import type { Look } from '../stageDraw';
import { useRewardText } from '../useRewardText';
import StudioStage from './StudioStage';

export const PARTS = ['skin', 'note', 'pad', 'count'] as const;
export type Part = (typeof PARTS)[number];
const MY = { skin: 'rwMySkin', note: 'rwMyNote', pad: 'rwMyPad', count: 'rwMyCounts' } as const;

export default function StudioMine({ song, look, opened, rest, onWear }: { song: Song; look: Look; opened: ReadonlySet<string>; rest: boolean; onWear: (part: Part, id: string) => void }) {
  const t = useTranslations('PuzzleStage'), text = useRewardText(), [part, setPart] = useState<Part>('skin'), [fever, setFever] = useState(false);
  const own = REWARDS.filter((r) => r.slot === part && opened.has(keyOf(r)));
  return (
    <section aria-labelledby="studio-mine" className="mt-4 overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(30,12,60,.18)]">
      <h2 id="studio-mine" className="px-4 pb-2.5 pt-3.5 text-lg font-black">{t('rwMine')}</h2>
      <StudioStage song={song} look={look} fever={fever} onFever={setFever} rest={rest} className="h-[min(40dvh,360px)]" />
      <div role="tablist" aria-label={t('rwMine')} className="grid grid-cols-2 gap-2 px-3 pt-3">
        {PARTS.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={p === part} aria-controls="studio-own" onClick={() => setPart(p)} className={`flex flex-col overflow-hidden rounded-2xl border-[3px] text-left ${p === part ? 'border-[#6a22b8] bg-[#f3eafc]' : 'border-transparent bg-(--paper)'}`}>
            <span className="flex aspect-[300/160] w-full items-center overflow-hidden bg-[#0b0f1e]"><StageTile slot={p} id={look[p]} song={song} /></span>
            <span className="block px-2 pb-2 pt-1.5"><span className="block text-[12px] font-bold leading-tight text-(--sub)">{t(MY[p])}</span><b className="mt-0.5 block text-[13.5px] font-black leading-tight">{text.name({ slot: p, id: look[p] })}</b></span>
          </button>))}
      </div>
      <div id="studio-own" role="tabpanel" className="px-3 pb-3.5 pt-3">
        <p className="px-1 text-[13px] font-bold text-(--sub)">{t(own.length > 1 ? 'rwSwap' : 'rwOnlyOne')}</p>
        {own.length > 1 && <ul className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
          {own.map((r) => { const on = look[part] === r.id; return (
            <li key={keyOf(r)} className="w-[92px] shrink-0">
              <button type="button" aria-pressed={on} onClick={() => onWear(part, r.id)} className="block w-full text-left">
                <span className={`relative flex aspect-[4/3] w-full items-center overflow-hidden rounded-xl border-[3px] bg-[#0b0f1e] ${on ? 'border-[#6a22b8]' : 'border-transparent'}`}><StageTile slot={part} id={r.id} song={song} />{on && <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#6a22b8] text-white"><Check size={14} strokeWidth={3.5} aria-label={t('rwUsing')} /></span>}</span>
                <b className="mt-1 block text-[12.5px] font-black leading-tight">{text.name(r)}</b>
              </button>
            </li>); })}
        </ul>}
      </div>
    </section>
  );
}
