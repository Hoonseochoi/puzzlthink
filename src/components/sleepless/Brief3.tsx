"use client";

// EP.3: the briefing the case opens on. Before this the player was handed a locked notebook and a room, with no idea
// who anybody was — they solved puzzles and pressed 합치기 with nothing to hang it on. So: what is known this morning,
// then a card per person with their face, what they do at the contest, how they stood to the dead man, and one line
// that says something was wrong between them without saying what.
//
// It carries FACTS ONLY. Nothing here says what killed him, when he died, or who did it — those are the player's to
// find. The lines come from the run's data (Ep3Reveal.brief), so this file knows no answers; it draws what it is given.
// Openable again from the people tab, because a case you cannot re-read is a case you have to take notes on.
import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Brief3 as Brief3Data, Character } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { SleeplessPortrait } from './Cast3';

export default function Brief3({ brief, people, onClose }: {
  brief: Brief3Data;
  /** The cast, for each card's name and age. */
  people: Character[];
  onClose: () => void;
}) {
  // the case first, then the faces one at a time: five cards at once is the list screen we keep being told off for
  const [at, setAt] = useState(-1);
  const who = at >= 0 ? brief.people[at] : null;
  const char = who ? people.find((p) => p.id === who.id) : null;
  const last = at >= brief.people.length - 1;
  const go = (n: number) => { play('tap'); setAt(n); };

  return (
    <div data-brief className="fixed inset-0 z-[94] flex flex-col bg-[#070d18]">
      <div className="flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        {at >= 0 ? (
          <button type="button" data-brief-back onClick={() => go(at - 1)} aria-label="앞으로"
            className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/70"><ChevronLeft size={16} /></button>
        ) : <span className="h-8 w-8" />}
        <p className="flex-1 truncate text-[12px] font-black text-[#7fd8ff]">사건 개요</p>
        <button type="button" data-brief-close onClick={() => { play('tap'); onClose(); }} aria-label="닫기"
          className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/70"><X size={15} /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {!who ? (
          <div className="ms-fade-up">
            <p className="mt-1 break-keep text-[19px] font-black leading-snug text-white">오늘 아침까지 확실한 것</p>
            <div className="mt-3 grid gap-2.5">
              {brief.head.map((t, i) => (
                <p key={i} className="flex gap-2 break-keep text-[14px] font-bold leading-relaxed text-white/80">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#7fd8ff]" />{t}
                </p>
              ))}
            </div>
            <p className="mt-6 text-[12px] font-black text-[#ffd56a]">조사해야 할 다섯 사람</p>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {brief.people.map((p, i) => {
                const c = people.find((x) => x.id === p.id);
                return (
                  <button key={p.id} type="button" data-brief-face={p.id} onClick={() => go(i)}
                    className="ms-press flex flex-col items-center rounded-xl bg-white/[0.05] p-1.5">
                    <SleeplessPortrait id={p.id} size={44} />
                    <span className="mt-1 truncate text-[10.5px] font-black text-white/85">{c?.name ?? p.id}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div key={who.id} className="ms-fade-up">
            <div className="flex items-end gap-3">
              <SleeplessPortrait id={who.id} size={92} />
              <div className="min-w-0 flex-1 pb-1">
                <p className="truncate text-[20px] font-black leading-tight text-white">{char?.name ?? who.id}
                  {char?.age ? <span className="ml-1.5 text-[13px] font-black text-white/45">{char.age}</span> : null}</p>
                <p className="mt-1 break-keep text-[12.5px] font-black text-[#7fd8ff]">{who.here}</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl bg-white/[0.05] p-3.5 ring-1 ring-white/10">
              <p className="text-[11px] font-black text-white/45">백도겸과의 관계</p>
              <p className="mt-1 break-keep text-[14px] font-bold leading-relaxed text-white/85">{who.tie}</p>
            </div>
            <p className="mt-3.5 break-keep border-l-2 border-[#ffd56a]/60 pl-3 text-[14.5px] font-bold leading-relaxed text-white/75">{who.line}</p>
          </div>
        )}
      </div>

      <div className="px-4 pb-[max(env(safe-area-inset-bottom),14px)]">
        {at < 0 ? (
          <button type="button" data-brief-go onClick={() => go(0)}
            className="ms-press flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3.5 text-[15px] font-black text-[#0b1220]">
            사람들을 봐요<ChevronRight size={16} />
          </button>
        ) : !last ? (
          <button type="button" data-brief-next onClick={() => go(at + 1)}
            className="ms-press flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3.5 text-[15px] font-black text-[#0b1220]">
            다음 사람<ChevronRight size={16} />
          </button>
        ) : (
          <>
            {brief.out && <p className="mb-2.5 break-keep text-center text-[13px] font-bold text-white/55">{brief.out}</p>}
            <button type="button" data-brief-done onClick={() => { play('tap'); onClose(); }}
              className="ms-press w-full rounded-xl bg-[#ffd56a] py-3.5 text-[15px] font-black text-[#2a1d05]">현장으로</button>
          </>
        )}
      </div>
    </div>
  );
}
