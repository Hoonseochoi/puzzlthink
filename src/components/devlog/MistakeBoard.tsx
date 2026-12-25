"use client";

// The board of a 「왜 질까」 column: the same position in two or three tabs (the position, the common mistake, the better
// play), each with its own highlights and caption. Boards and lazy loading are KeyMoment's.
import { useState } from 'react';
import type { Hl, Loc, ReplaySpec } from './boards';
import { Frame, Swatch } from './KeyMoment';

export type MistakeView = { label: string; spec: ReplaySpec; idx: number; hl?: Hl; caption: string; tone?: 'bad' | 'good' };

const KEY = { ko: ['눈여겨볼 곳', '이번 수'], en: ['Look here', 'The move'] } as const;
const ON = { bad: 'border-[#ff5c8a] bg-[#ff5c8a] text-[#1b0a10]', good: 'border-[#3ddc97] bg-[#3ddc97] text-[#06140d]', none: 'border-white bg-white text-[#0a0b10]' } as const;

export default function MistakeBoard({ locale, views }: { locale: Loc; views: MistakeView[] }) {
  const [k, setK] = useState(0);
  const v = views[k];
  return (
    <div className="not-prose rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="mb-3 flex gap-1.5" role="tablist">
        {views.map((x, i) => (
          <button key={x.label} type="button" role="tab" aria-selected={k === i} onClick={() => setK(i)}
            className={`min-w-0 flex-1 break-keep rounded-full border px-2 py-1.5 text-[12.5px] font-black leading-4 transition ${k === i ? ON[x.tone ?? 'none'] : 'border-white/15 text-white/60 hover:text-white'}`}>{x.label}</button>
        ))}
      </div>
      <Frame spec={v.spec} idx={v.idx} hl={{ quiet: true, ...v.hl }} locale={locale} square={v.spec.kind !== 'janggi'} />
      {/* every caption keeps its place, so switching tabs never moves the page */}
      <div className="mt-3 grid">
        {views.map((x, i) => <p key={x.label} aria-hidden={k !== i} className={`col-start-1 row-start-1 break-keep rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] font-bold leading-5 text-white/80 ${k === i ? '' : 'invisible'}`}>{x.caption}</p>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] font-bold text-white/55">
        <Swatch color="#38d6ff" label={KEY[locale][0]} />
        <Swatch color="#ffcf3f" label={KEY[locale][1]} dashed />
      </div>
    </div>
  );
}
