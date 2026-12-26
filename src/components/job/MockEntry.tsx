import { ArrowRight, Printer } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { JobMock } from '@/content/job/types';
import { mockPath } from '@/content/job/paths';
import PdfButton from './PdfButton';

/** The way in to an exam's full mock: the cover of the paper, to be sat on screen or printed. Sits on an exam's colours. */
export default function MockEntry({ mock, name }: { mock: JobMock; name: string }) {
  const n = mock.sections.reduce((k, s) => k + s.questions.length, 0), min = mock.sections.reduce((k, s) => k + s.minutes, 0);
  return (
    <div className="rounded-[6px] bg-(--card) p-1.5 text-(--cink) shadow-[0_10px_30px_rgba(0,0,0,.22)]">
      <div className="border-2 border-(--cink) px-4 pb-4 pt-3 sm:px-6 sm:pb-6 sm:pt-5">
        <p className="flex items-baseline justify-between border-b-2 border-(--cink) pb-2 text-[12.5px] font-black"><span>PUZZLTHINK 모의고사</span><span>제{mock.round}회</span></p>
        <p className="mt-3 text-[27px] font-black leading-tight tracking-[-0.05em] sm:text-[34px]">{name} 전체 모의고사</p>
        <p className="mt-1 break-keep text-[14px] font-bold opacity-75">{n}문항 {min}분{mock.sections.length > 1 && ` (${mock.sections.map((s) => `${s.name} ${s.questions.length}`).join(', ')})`}. 끝나면 약한 유형을 알려 줘요.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href={mockPath(mock.id)} className="col-span-2 flex h-13 items-center justify-center gap-2 rounded-2xl bg-[#2349b3] px-4 text-[15.5px] font-black text-white active:scale-[.99]">시간 재고 풀기<ArrowRight size={17} /></Link>
          <Link href={`${mockPath(mock.id)}/print`} className="flex h-13 items-center justify-center gap-1.5 rounded-2xl border-2 border-(--cink) px-2 text-[14px] font-black active:scale-[.99]"><Printer size={16} className="shrink-0" />A4로 인쇄하기</Link>
          <PdfButton pdf={mock.pdf} className="flex h-13 items-center justify-center gap-1.5 rounded-2xl border-2 border-(--cink) px-2 text-[14px] font-black active:scale-[.99]" />
        </div>
      </div>
    </div>
  );
}
