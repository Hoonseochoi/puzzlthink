'use client';

// 「인쇄하기」 and 「PDF 내려받기」 of a mock. Members go straight on; a guest gets the sign-in sheet, and what they asked for
// goes on by itself once they are signed in, on this same page.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useRouter } from '@/i18n/routing';
import type { JobMock } from '@/content/job/types';
import { jobPdfUrl } from '@/lib/jobApi';
import { countJobLogin, forgetPaper, markPrintVia, takeWantedPaper, wantPaper, type PaperAct } from '@/lib/jobLogin';
import PaperGate from './PaperGate';

const size = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)}MB` : `${kb}KB`);
const LOOK = {
  cover: { box: 'grid grid-cols-2 gap-2', btn: 'min-h-14 rounded-2xl border-2 border-(--cink) px-1.5 text-[13px] whitespace-nowrap min-[390px]:text-[14px]', print: 'A4로 인쇄하기' },
  card: { box: 'mt-2 grid gap-2', btn: 'min-h-13 w-full rounded-2xl border border-black/20 px-3 text-[14px]', print: '종이로 풀기 (A4 문제지·답안지·해설)' },
};

export default function PaperButtons({ mock, pdf, look }: { mock: string; pdf: JobMock['pdf']; look: keyof typeof LOOK }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [ask, setAsk] = useState<PaperAct | null>(null);
  const [say, setSay] = useState<'wait' | 'done' | 'failed' | null>(null);
  const uid = user?.id;

  const go = useCallback(async (act: PaperAct, gated: boolean) => {
    if (act === 'print') { if (gated) markPrintVia(); router.push(`/job/mock/${mock}/print`); return; }
    setSay('wait');
    const url = await jobPdfUrl(pdf.file, pdf.name);
    setSay(url ? 'done' : 'failed');
    if (!url) return;
    countJobLogin('downloaded', gated ? 'job_pdf' : 'job_member', mock);
    window.location.assign(url); // an attachment: the page stays
  }, [mock, pdf.file, pdf.name, router]);

  // Signed in, by Google's pop-up or back from its page: on with what the sheet was opened for.
  useEffect(() => {
    if (!uid) return;
    const act = takeWantedPaper(mock);
    if (act) queueMicrotask(() => { setAsk(null); void go(act, true); });
  }, [uid, mock, go]);

  const press = (act: PaperAct) => {
    if (user) { void go(act, false); return; }
    wantPaper(act, mock);
    setAsk(act);
  };
  const close = useCallback(() => { forgetPaper(); setAsk(null); }, []);
  const c = LOOK[look], btn = `flex items-center justify-center gap-1.5 py-2 font-black leading-tight active:scale-[.99] ${c.btn}`;
  const guest = !(ready && user) && <span className="mt-0.5 block text-[11.5px] font-bold opacity-65">로그인 후 이용</span>;
  return (
    <div className={look === 'cover' ? 'col-span-2' : ''}>
      <div className={c.box}>
        <button type="button" onClick={() => press('print')} className={btn}><Printer size={17} className="shrink-0" /><span>{c.print}{guest}</span></button>
        <button type="button" disabled={say === 'wait'} onClick={() => press('pdf')} className={btn}><Download size={17} className="shrink-0" /><span>PDF 내려받기{guest || <span className="ml-1 text-[12px] font-bold opacity-70">{size(pdf.kb)}</span>}</span></button>
      </div>
      {say && <p aria-live="polite" className="mt-2 break-keep text-center text-[12.5px] font-bold leading-[1.6] opacity-75">{say === 'wait' ? 'PDF를 준비하고 있어요.' : say === 'done' ? 'PDF 내려받기를 시작했어요. 저장되지 않으면 버튼을 한 번 더 눌러 주세요.' : '지금은 PDF를 받을 수 없어요. 인쇄 화면에서 PDF로 저장할 수 있어요.'}</p>}
      {ask && !user && createPortal(<Sheet act={ask} pages={pdf.pages} onClose={close} />, document.body)}
    </div>
  );
}

function Sheet({ act, pages, onClose }: { act: PaperAct; pages: number; onClose: () => void }) {
  const id = useId(), shut = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null, root = document.documentElement, was = root.style.overflow;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    shut.current?.focus();
    root.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); root.style.overflow = was; from?.focus?.({ preventScroll: true }); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[400] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.stopPropagation()} className="relative max-h-[90%] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-7 text-[#14203a] sm:rounded-[24px] sm:p-7">
        <button ref={shut} type="button" onClick={onClose} aria-label="닫기" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-black/50 hover:bg-black/5"><X size={19} /></button>
        <div className="pr-0 [&>h2]:pr-10"><PaperGate act={act} pages={pages} id={id} /></div>
      </div>
    </div>
  );
}
