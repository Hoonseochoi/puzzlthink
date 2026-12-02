"use client";

// 사건 해설 after EP.1's TRUE END: the whole case told in story order, page by page (the pages come from the server
// with the TRUE ending only, ms_result). A progress row on top, a skip button, tap to turn the page; the last page
// leads to the result card, which can open it again.
import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import type { Ending } from '@/lib/missingStudy/types';
import { SceneBg } from './Scenes';
import { play } from '@/lib/missingStudy/sfx';

export function CaseExplain({ pages, onDone }: { pages: NonNullable<Ending['explain']>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const p = pages[i];
  const last = i + 1 >= pages.length;
  const next = () => { play('flip'); if (last) onDone(); else setI(i + 1); };
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden text-[#f3ece0]">
      <div key={`bg-${i}`} className="ms-fade absolute inset-0"><SceneBg bg={p.bg} /></div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,15,11,.55),rgba(20,15,11,.15)_35%,rgba(20,15,11,.9))]" />
      <div className="relative z-10 px-4 pt-[max(env(safe-area-inset-top),14px)]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-black tracking-[0.3em] text-[#ffd98a]">사건 해설 · {i + 1} / {pages.length}</p>
          <button type="button" onClick={onDone} className="ms-press rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/20">건너뛰기</button>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden>{pages.map((_, k) => <span key={k} className={`h-1 flex-1 rounded-full ${k <= i ? 'bg-[#ffd98a]' : 'bg-white/20'}`} />)}</div>
      </div>
      <div className="relative z-10 mt-auto px-3 pb-[max(env(safe-area-inset-bottom),14px)]">
        <button type="button" onClick={next} className="block w-full text-left" aria-label={last ? '해설 마치기' : '다음 쪽'}>
          <div key={i} className="ms-fade-up mx-auto max-h-[64dvh] max-w-[560px] overflow-y-auto rounded-3xl bg-[#1b1510]/94 p-5 ring-1 ring-[#d4b06a]/30 backdrop-blur">
            <p className="text-[19px] font-black leading-snug">{p.title}</p>
            <div className="mt-2.5 space-y-2">{p.lines.map((l, k) => <p key={k} className="break-keep text-[14.5px] font-bold leading-7 text-white/85">{l}</p>)}</div>
            <p className="mt-3 text-right text-[11.5px] font-bold text-white/45">{last ? '눌러서 마치기' : '눌러서 다음 쪽'} ▸</p>
          </div>
        </button>
        {i > 0 && <button type="button" onClick={() => { play('tap'); setI(i - 1); }} className="ms-press mx-auto mt-2 flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-black text-white/70 ring-1 ring-white/15"><ChevronLeft size={14} />앞 쪽</button>}
      </div>
    </div>
  );
}
