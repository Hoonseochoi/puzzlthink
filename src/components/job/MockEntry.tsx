'use client';

// The way in to an exam's full mocks: the cover of the paper, to be sat on screen or printed. One cover for all rounds: the
// row of numbers turns it to another 회차, and shows which ones this browser has finished. Sits on an exam's colours.
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { MockCard } from '@/content/job/types';
import { mockPath } from '@/content/job/paths';
import { wantedMock } from '@/lib/jobLogin';
import PaperButtons from './PaperButtons';
import { mockHistory } from './store';

export default function MockEntry({ mocks, name }: { mocks: MockCard[]; name: string }) {
  const [at, setAt] = useState(0);
  const [best, setBest] = useState<Record<string, number>>({});
  // Opens at the round whose paper was asked for before signing in, else at the first one not finished here.
  useEffect(() => {
    queueMicrotask(() => {
      const b: Record<string, number> = {};
      for (const d of mockHistory()) b[d.mock] = Math.max(b[d.mock] ?? 0, d.score);
      setBest(b);
      const want = wantedMock(), asked = mocks.findIndex((m) => m.id === want);
      const next = asked >= 0 ? asked : mocks.findIndex((m) => b[m.id] === undefined);
      if (next > 0) setAt(next);
    });
  }, [mocks]);
  const m = mocks[at], done = best[m.id];
  return (
    <div className="rounded-[6px] bg-(--card) p-1.5 text-(--cink) shadow-[0_10px_30px_rgba(0,0,0,.22)]">
      <div className="border-2 border-(--cink) px-4 pb-4 pt-3 sm:px-6 sm:pb-6 sm:pt-5">
        <p className="flex items-baseline justify-between border-b-2 border-(--cink) pb-2 text-[12.5px] font-black"><span>PUZZLTHINK 모의고사</span><span>모두 {mocks.length}회</span></p>
        <p className="mt-3 text-[27px] font-black leading-tight tracking-[-0.05em] sm:text-[34px]">{name} 전체 모의고사</p>
        <p className="mt-1 break-keep text-[14px] font-bold opacity-75">한 회에 {m.n}문항 {m.minutes}분{m.sections.length > 1 && ` (${m.sections.join(', ')})`}. 끝나면 약한 유형을 알려 줘요.</p>
        <div role="group" aria-label="회차 고르기" className="mt-4 grid grid-cols-5 border-2 border-(--cink)">
          {mocks.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`flex h-14 flex-col items-center justify-center border-(--cink) leading-tight [&+&]:border-l-2 ${i === at ? 'bg-(--cink) text-(--card)' : ''}`}>
              <b className="text-[17px] font-black tracking-[-0.03em]">{x.round}회</b>
              {best[x.id] !== undefined && <span className="text-[11.5px] font-bold tabular-nums opacity-80">{best[x.id]}/{x.n}</span>}
            </button>
          ))}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Link href={mockPath(m.id)} className="col-span-2 flex h-13 items-center justify-center gap-2 rounded-2xl bg-[#2349b3] px-4 text-[15.5px] font-black text-white active:scale-[.99]">{m.round}회 {done === undefined ? '시간 재고 풀기' : '결과 보기와 다시 풀기'}<ArrowRight size={17} /></Link>
          <PaperButtons key={m.id} mock={m.id} pdf={m.pdf} look="cover" />
        </div>
      </div>
    </div>
  );
}
