"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Boxes, Gem } from 'lucide-react';
import type { LogicGameId } from '@/lib/logicPuzzles';
import LogicGame from './LogicGame';

/** ?v=glass picks 유리 블록 mode; anything else is 기본. */
const readVariant = (): LogicGameId => (new URLSearchParams(window.location.search).get('v') === 'glass' ? 'blockglass' : 'blockstack');

/**
 * 블록쌓기's page: 기본 (two boards a map, coloured cubes only) and 유리 블록 (one board with glass), each with its own
 * maps, holders and ranking. The switch sits on top of the shared logic game; switching keeps the mode (challenge /
 * steal / practice) in the URL.
 */
export default function BlockStackGame() {
  const t = useTranslations('Logic');
  const [game, setGame] = useState<LogicGameId | null>(null); // known after reading the URL, so the game reads ?board= once
  useEffect(() => { setGame(readVariant()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
  const pick = (g: LogicGameId) => {
    if (g === game) return;
    const url = new URL(window.location.href);
    if (g === 'blockglass') url.searchParams.set('v', 'glass'); else url.searchParams.delete('v');
    url.searchParams.delete('board');
    window.history.replaceState(window.history.state, '', url);
    setGame(g);
  };
  const tab = (g: LogicGameId, icon: React.ReactNode, title: string, sub: string) => (
    <button type="button" onClick={() => pick(g)} aria-pressed={game === g}
      className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-2 py-2 text-left transition ${game === g ? 'bg-white/10 text-white ring-1 ring-(--accent)' : 'text-white/45 hover:text-white/80'}`}>
      {icon}
      <span className="min-w-0"><span className="block truncate text-[13px] font-black leading-4">{title}</span><span className="block truncate text-[10px] font-bold leading-3 text-white/45">{sub}</span></span>
    </button>
  );
  const switcher = (
    <div className="mb-2 flex gap-1 rounded-[12px] border border-white/10 bg-black/30 p-1">
      {tab('blockstack', <Boxes size={16} className="shrink-0 text-[#b9a6ff]" />, t('bs_modeBase'), t('bs_modeBaseSub'))}
      {tab('blockglass', <Gem size={16} className="shrink-0 text-[#7fdcff]" />, t('bs_modeGlass'), t('bs_modeGlassSub'))}
    </div>
  );
  return game ? <LogicGame key={game} game={game} topSlot={switcher} /> : <div className="min-h-screen bg-[#0b0b0e]" />;
}
