"use client";

// EP.3: the card that opens an act. Once the act's opening scene has played, it says which act it is and what the act
// is after (the goal comes with the act's opening reveal), lists what opened with it (a phone handed over, a room of the
// yacht photographed, a place to go) as buttons that go there, and points at the notebook's new questions. Shown once
// per act; everything on it comes from the reveals.
import { MessageCircle, ChevronRight, Clock } from 'lucide-react';
import type { CharId, Icon3 } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';
import { Icon3View } from './Phone3';

/** One thing that opened with the act. */
export type ActItem = { key: string; label: string; sub?: string; who?: CharId; icon?: Icon3; onGo: () => void };

export function ActCard3({ act, title, clock, goal, items, asks, onNotebook, onDone }: {
  act: number; title: string; clock: string; goal?: string; items: ActItem[]; asks: number;
  onNotebook: () => void; onDone: () => void;
}) {
  return (
    <div data-act-card={act} className="ms-fade-up fixed inset-0 z-[96] flex items-center justify-center overflow-y-auto bg-[#050912]/92 p-5 backdrop-blur-sm">
      <div className="my-auto w-full min-w-0 max-w-[420px]">
        <p className="font-mono text-[12px] font-black tracking-[0.35em] text-[#7fd8ff]/80">ACT {act}</p>
        <p className="mt-1 text-[28px] font-black leading-tight">「{title}」</p>
        <p className="mt-1 flex items-center gap-1 font-mono text-[13px] font-black text-white/55"><Clock size={13} />01-17 {clock}</p>
        {goal && <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-white/[0.05] p-3 ring-1 ring-white/10">
          <Portrait id="seoyun" size={34} />
          <p className="min-w-0 flex-1 break-keep text-[14px] font-bold leading-snug text-white/90">{goal}</p>
        </div>}
        {items.length > 0 && <>
          <p className="mt-5 text-[12px] font-black text-[#ffd56a]">새로 열린 것</p>
          <div className="mt-1.5 grid min-w-0 grid-cols-1 gap-1.5">{items.map((it) => (
            <button key={it.key} type="button" data-act-go={it.key} onClick={() => { play('tap'); it.onGo(); }} className="ms-press flex w-full min-w-0 items-center gap-2.5 rounded-2xl bg-[#101c30] p-2.5 text-left ring-1 ring-[#ffd56a]/25">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10">{it.who ? <Portrait id={it.who} size={30} /> : it.icon ? <Icon3View icon={it.icon} size={18} /> : null}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-black">{it.label}</span>
                {it.sub && <span className="block truncate text-[11.5px] font-bold text-white/50">{it.sub}</span>}</span>
              <span className="ms-twinkle h-2 w-2 shrink-0 rounded-full bg-[#ffe29a]" />
              <ChevronRight size={16} className="text-white/35" />
            </button>))}</div>
        </>}
        <div className="mt-5 flex gap-2">
          {asks > 0 && <button type="button" onClick={() => { play('tap'); onNotebook(); }} className="ms-press flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-3 text-[13.5px] font-black"><MessageCircle size={15} className="text-[#7fd8ff]" />다음 단서 {asks}</button>}
          <button type="button" data-act-start onClick={() => { play('tap'); onDone(); }} className="ms-press flex-1 rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">둘러보기</button>
        </div>
      </div>
    </div>
  );
}
