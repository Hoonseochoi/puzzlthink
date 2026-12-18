"use client";

// EP.3: the four tabs along the bottom (owner 12/15: tabs to move between, no sheets stacked on sheets; 12/18: fewer
// screens, the evidence box is where cards are put together). Each tab keeps
// its own place (the room open in 「현장」, the phone open in 「폰」), and the back key only steps back inside the tab
// in front. The badges say where something new is waiting.
import { FolderOpen, Map as MapIcon, Smartphone, Users } from 'lucide-react';
import { play } from '@/lib/missingStudy/sfx';

export type Tab3 = 'scene' | 'phone' | 'box' | 'people';
export const TABS3: { id: Tab3; label: string; icon: typeof MapIcon }[] = [
  { id: 'scene', label: '현장', icon: MapIcon },
  { id: 'phone', label: '폰', icon: Smartphone },
  { id: 'box', label: '증거', icon: FolderOpen },
  { id: 'people', label: '인물', icon: Users },
];

export function TabBar3({ tab, onTab, badges }: { tab: Tab3; onTab: (t: Tab3) => void; badges: Partial<Record<Tab3, number | boolean>> }) {
  return (
    <nav data-tabs className="relative z-[5] flex border-t border-white/10 bg-[#070b14]/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1 backdrop-blur">
      {TABS3.map((t) => {
        const on = t.id === tab;
        const b = badges[t.id];
        return <button key={t.id} type="button" data-tab={t.id} aria-current={on ? 'page' : undefined} onClick={() => { if (!on) play('tap'); onTab(t.id); }}
          className={`ms-press relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 ${on ? 'text-[#7fd8ff]' : 'text-white/55'}`}>
          <span className="relative"><t.icon size={21} strokeWidth={on ? 2.4 : 2} />
            {typeof b === 'number' && b > 0 ? <span className="absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full bg-[#ffe29a] px-1 text-center text-[9.5px] font-black leading-[16px] text-[#1d160f]">{b > 99 ? '99' : b}</span>
              : b ? <span className="ms-twinkle absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[#ffe29a]" /> : null}</span>
          <span className="text-[10.5px] font-black">{t.label}</span>
        </button>;
      })}
    </nav>
  );
}
