'use client';

// The print page: the paper for a member, the sign-in panel for a guest. The paper is not in the page's HTML; it is
// loaded once we know who is here.
import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Link } from '@/i18n/routing';
import { countJobLogin, markPrintVia, takePrintVia } from '@/lib/jobLogin';
import type { MockCard } from '@/content/job/types';
import PaperGate from './PaperGate';

const Wait = () => <p className="py-24 text-center text-[14px] font-bold text-black/50">시험지를 펼치고 있어요</p>;
const Paper = dynamic(() => import('./PrintPaper'), { ssr: false, loading: Wait });

export default function PrintRoom({ mock: card }: { mock: MockCard }) {
  const mock = card.id, pages = card.pdf.pages;
  const { user, ready } = useAuth();
  const counted = useRef(false), guest = ready && !user;
  useEffect(() => {
    if (guest) { markPrintVia(); return; }
    if (!ready || counted.current) return;
    counted.current = true;
    countJobLogin('printed', takePrintVia() ? 'job_print' : 'job_member', mock);
  }, [guest, ready, mock]);
  if (!ready) return <Wait />;
  if (user) return <Paper mock={card} />;
  return (
    <div className="mx-auto max-w-md px-4 text-[#14203a]">
      <Link href={`/job/mock/${mock}`} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-black text-black/60"><ArrowLeft size={14} />모의고사로 돌아가기</Link>
      <div className="mt-2 rounded-[24px] bg-white p-5 py-7 ring-1 ring-black/10 sm:p-7"><PaperGate act="print" pages={pages} /></div>
    </div>
  );
}
