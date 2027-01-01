'use client';
// 작업실 (오너 12/28): 위는 내 무대, 아래는 전체 보기, 오른쪽 위 톱니바퀴는 설정. 화면마다 studio/ 에 파일이 하나씩 있어요.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Settings } from 'lucide-react';
import type { Reward } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import { previewImage, stagePath } from '@/lib/stage/share';
import StageShareSheet from './StageShareSheet';
import { dropSheets } from './stageSheet';
import { getLook, getOpened, getWins, hasReward, setLook } from './stageStore';
import StudioGallery from './studio/StudioGallery';
import StudioItem from './studio/StudioItem';
import StudioMine, { type Part } from './studio/StudioMine';
import StudioSettings from './studio/StudioSettings';

export default function StageStudio({ song, onPractice, onChange }: { song: Song; onPractice: () => void; onChange: () => void }) {
  const t = useTranslations('PuzzleStage'), en = useLocale() === 'en', [item, setItem] = useState<Reward | null>(null), [settings, setSettings] = useState(false);
  const opened = getOpened(), wins = getWins(), look = getLook();
  useEffect(() => dropSheets, []);
  const wear = (part: Part, id: string) => { setLook({ ...look, [part]: id }); onChange(); };
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-8 pt-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 flex-1 truncate text-[26px] font-black">{t('studio')}</h1>
        <StageShareSheet get={() => ({ url: stagePath(en), text: t('shareStudioText', { n: opened.size }), image: previewImage(null) })} />
        <button type="button" aria-label={t('rwSettings')} aria-haspopup="dialog" onClick={() => setSettings(true)} className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-(--ink) shadow-sm active:scale-95"><Settings size={23} aria-hidden /></button>
      </div>
      <StudioMine song={song} look={look} opened={opened} rest={settings || !!item} onWear={wear} />
      <StudioGallery song={song} look={look} opened={opened} wins={wins} onOpen={setItem} />
      {item && <StudioItem item={item} song={song} look={look} own={hasReward(item, opened)} wins={wins} onWear={wear} onClose={() => setItem(null)} />}
      {settings && <StudioSettings song={song} onChange={onChange} onPractice={onPractice} onClose={() => setSettings(false)} />}
    </div>
  );
}
