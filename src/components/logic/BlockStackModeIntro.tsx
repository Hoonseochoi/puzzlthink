"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Boxes, Gem, Timer } from 'lucide-react';
import GameRankCard from '@/components/GameRankCard';
import { formatClock } from '@/lib/logicPuzzles';
import { type BlockTimeRow, fetchBlockTimes } from '@/lib/logicChallenge';
import { type BlockMode, setBlockMode, takePickedInGame, useBlockMode } from './blockStackMode';

const MEDALS = ['🥇', '🥈', '🥉'];

/**
 * 블록쌓기's entry screen under the title (GameIntroHero): the 기본 / 유리 블록 switch, then only the picked mode's
 * description, its map ranking (보유 맵) and its fastest times. The bottom bar's start follows the same switch
 * (useBlockStackStart).
 */
export default function BlockStackModeIntro() {
  const t = useTranslations('Logic');
  const mode = useBlockMode();
  const [times, setTimes] = useState<BlockTimeRow[] | null>(null);

  // Back from the game after switching modes there: the entry screen takes that mode too.
  useEffect(() => { const m = takePickedInGame(); if (m) setBlockMode(m); }, []);
  useEffect(() => {
    let alive = true;
    setTimes(null); // eslint-disable-line react-hooks/set-state-in-effect -- the switched mode's times load fresh
    fetchBlockTimes(mode, 3).then(({ data }) => { if (alive) setTimes(data ?? []); });
    return () => { alive = false; };
  }, [mode]);

  const tab = (m: BlockMode, icon: React.ReactNode, title: string, sub: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => setBlockMode(m)}
      className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-[11px] px-3 py-2.5 text-left transition ${mode === m ? 'bg-white/10 text-white ring-1 ring-(--accent) shadow-[0_0_18px_var(--accent-glow)]' : 'text-white/45 hover:text-white/80'}`}>
      {icon}
      <span className="min-w-0"><span className="block truncate text-[14px] font-black leading-[18px]">{title}</span><span className="block truncate text-[10.5px] font-bold leading-[14px] text-white/45">{sub}</span></span>
    </button>
  );

  return (
    <div className="mt-4">
      <div role="tablist" aria-label={t('bs_modeSwitch')} className="flex max-w-md gap-1 rounded-[14px] border border-white/10 bg-black/35 p-1">
        {tab('blockstack', <Boxes size={18} className="shrink-0 text-[#b9a6ff]" />, t('bs_modeBase'), t('bs_modeBaseSub'))}
        {tab('blockglass', <Gem size={18} className="shrink-0 text-[#7fdcff]" />, t('bs_modeGlass'), t('bs_modeGlassSub'))}
      </div>

      <p className="mt-3.5 max-w-2xl break-keep text-[15px] leading-[1.75] text-white/70 sm:text-[17px]">{t(mode === 'blockglass' ? 'bs_introGlass' : 'bs_introBase')}</p>
      <p className="mt-2 max-w-2xl break-keep text-[13px] leading-6 text-white/50">{t(mode === 'blockglass' ? 'bs_introGlassMaps' : 'bs_introBaseMaps')}</p>

      <div className="mt-5"><GameRankCard game="blockstack" board={mode} /></div>

      {/* The picked mode's fastest counted clears (기본 = both boards on one clock). */}
      <section className="mt-3 rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3">
        <h3 className="flex items-center gap-2 text-[13px] font-black"><Timer size={15} className="text-(--accent)" />{t('bs_timesTitle', { boards: mode === 'blockstack' ? 2 : 1 })}</h3>
        {times === null ? <p className="mt-2 text-[11px] font-bold text-white/40">…</p>
          : !times.length ? <p className="mt-2 text-[11px] font-bold text-white/45">{t('bs_timesEmpty')}</p>
          : <ol className="mt-2 grid gap-1.5 @min-[560px]:grid-cols-3">{times.map((row, i) => (
            <li key={`${row.rank}-${row.nickname}`} className={`flex h-9 min-w-0 items-center gap-2 rounded-xl px-3 text-[12px] ${row.is_me ? 'bg-(--accent)/15 ring-1 ring-(--accent)/40' : 'bg-white/[0.05]'}`}>
              <span className="w-5 text-center text-[14px] leading-none">{MEDALS[i]}</span>
              <span className="min-w-0 flex-1 truncate font-extrabold">{row.nickname}</span>
              <span className="shrink-0 font-mono font-black text-white/75">{formatClock(row.ms)}</span>
            </li>))}</ol>}
      </section>
    </div>
  );
}
