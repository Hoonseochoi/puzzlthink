'use client';

// Printing a mock and downloading its PDF are for signed-in members (free). This is what a guest sees instead: what they
// will get, and the site's own Google sign-in. Shown in a sheet over the page (PaperButtons) or on the print page.
import { useEffect } from 'react';
import { FileCheck2, FileText, ListChecks } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { countJobLogin, type PaperAct } from '@/lib/jobLogin';
import { markSignupSource } from '@/lib/signupSource';

const PARTS = [[FileText, '문제지'], [ListChecks, 'OMR 답안지'], [FileCheck2, '정답과 해설']] as const;

export default function PaperGate({ act, pages, id }: { act: PaperAct; pages: number; id?: string }) {
  const { user, ready, configured } = useAuth();
  const source = act === 'pdf' ? 'job_pdf' : 'job_print';
  const guest = ready && !user;
  useEffect(() => { if (guest) { countJobLogin('shown', source); markSignupSource(source, false); } }, [guest, source]);
  return (
    <>
      <h2 id={id} className="break-keep text-[21px] font-black leading-snug tracking-[-0.04em]">{act === 'pdf' ? 'PDF는 로그인 후 받을 수 있어요' : '인쇄는 로그인 후 할 수 있어요'}</h2>
      <p className="mt-1 text-[14px] font-bold text-black/60">A4 {pages}쪽, 무료예요.</p>
      <ul className="mt-4 grid grid-cols-3 divide-x divide-black/10 rounded-2xl border border-black/10 py-3.5 text-center text-[13px] font-black">
        {PARTS.map(([Icon, name]) => <li key={name}><Icon size={22} className="mx-auto mb-1.5 text-[#2349b3]" aria-hidden />{name}</li>)}
      </ul>
      <div className="mt-5 flex min-h-[44px] items-center justify-center">
        {ready && configured ? <AuthButton full large source={source} /> : <p className="text-[13px] font-bold text-black/55">{ready ? '로그인 버튼을 불러오는 중이에요.' : '잠시만요.'}</p>}
      </div>
      <p className="mt-3 break-keep text-center text-[12.5px] font-bold leading-[1.6] text-black/55">{act === 'pdf' ? '로그인하면 내려받기가 바로 시작돼요.' : '로그인하면 인쇄 화면이 바로 열려요.'}<br />화면에서 푸는 문제와 모의고사는 로그인 없이 쓸 수 있어요.</p>
    </>
  );
}
