'use client';

import { useRef } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Link } from '@/i18n/routing';

const PARTS = [['paper', '문제지'], ['omr', '답안지'], ['key', '정답과 해설']] as const;

/** Picks what goes to the printer: writes data-paper / data-omr / data-key on the .jp root, which the print styles read. */
export default function PrintBar({ mock }: { mock: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const set = (part: string, on: boolean) => bar.current?.closest('.jp')?.setAttribute(`data-${part}`, on ? 'on' : 'off');
  return (
    <div ref={bar} className="mx-auto mb-6 max-w-[210mm] px-4 font-sans text-[14px] text-[#17201e] print:hidden">
      <Link href={`/job/mock/${mock}`} className="inline-flex items-center gap-1.5 text-[13px] font-black text-black/60"><ArrowLeft size={14} />모의고사로 돌아가기</Link>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-black/10 bg-white p-4">
        <span className="font-black">인쇄할 부분</span>
        {PARTS.map(([id, name]) => <label key={id} className="flex min-h-11 items-center gap-2 font-bold"><input type="checkbox" defaultChecked onChange={(e) => set(id, e.target.checked)} className="h-5 w-5 accent-[#e4572e]" />{name}</label>)}
        <button type="button" onClick={() => window.print()} className="ml-auto inline-flex h-12 items-center gap-2 rounded-2xl bg-[#17201e] px-5 font-black text-white"><Printer size={17} />인쇄하거나 PDF로 저장</button>
      </div>
      <p className="mt-2 text-[12.5px] font-bold text-black/55">해설은 채점할 때 따로 뽑는 걸 권해요. 용지는 A4, 배율은 100%로 두세요.</p>
    </div>
  );
}
