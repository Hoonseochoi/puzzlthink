'use client';
// 전면 광고가 준비된 판에만, 곡과 결과 사이에 나오는 화면 (stageBreak.ts). 기록은 이미 보냈어요.
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Song } from '@/lib/stage/songs';
import StageCover from './StageCover';
import { showBreak } from './stageBreak';

/** 마지막 노트를 치던 손가락이 단추를 누르지 않게 잠깐 쉬어요 (ms). */
const REST = 700;

export default function StageClear({ song, title, onDone }: { song: Song; title: string; onDone: () => void }) {
  const t = useTranslations('PuzzleStage'), [open, setOpen] = useState(false), called = useRef(false);
  useEffect(() => { const id = window.setTimeout(() => setOpen(true), REST); return () => window.clearTimeout(id); }, []);
  // 두 번째로 누르면 기다리지 않고 결과로: 무슨 일이 있어도 여기 갇히지 않아요
  const see = () => { if (called.current) onDone(); else { called.current = true; showBreak(onDone); } };
  return (
    <div data-stage-clear className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-5 py-10 text-center">
      <StageCover song={song} className="block w-32 rounded-2xl shadow-lg" />
      <h1 className="mt-5 text-2xl font-black">{t('clearTitle')}</h1>
      <p className="mt-1.5 text-[15px] font-bold text-(--sub)">{title}</p>
      <button type="button" onClick={see} disabled={!open} className="mt-6 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white transition-opacity disabled:opacity-40">{t('clearSee')}</button>
    </div>);
}
