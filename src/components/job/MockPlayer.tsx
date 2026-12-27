'use client';

// The mock exam on screen: a full-screen sheet over the page (no header, one ad: ExamAd), one clock per section, no way back to
// a finished section, then a result report on the page. State is kept in localStorage, clock included, so a reload or a
// dropped tab does not lose the test.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Flag, Grid3X3, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import { useAuth } from '@/components/AuthProvider';
import { jobMockFinish, jobMockStart, type JobMockResult } from '@/lib/jobApi';
import { countJobLogin } from '@/lib/jobLogin';
import { markSignupSource } from '@/lib/signupSource';
import type { JobMock, JobQ, JobTypeId } from '@/content/job/types';
import CutLine from './CutLine';
import { ExamSideAd, ExamTopAd, pickExamAd } from './ExamAd';
import PaperButtons from './PaperButtons';
import MemoPad, { MemoButton } from './MemoPad';
import QuestionBody, { MARKS, choiceGrid, rich } from './QuestionBody';
import { FigureView } from './figures';
import { addMockDone, clock, loadMock, saveMock, type MockState } from './store';

type TypeName = Partial<Record<JobTypeId, string>>;

type Next = { id: string; round: number };

export default function MockPlayer({ mock, typeNames, next }: { mock: JobMock; typeNames: TypeName; next?: Next }) {
  const [st, setSt] = useState<MockState | null>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { queueMicrotask(() => { setSt(loadMock(mock.id)); setReady(true); }); }, [mock.id]);
  const update = useCallback((next: MockState | null) => { setSt(next); saveMock(mock.id, next); }, [mock.id]);
  const { user, ready: known, configured, signIn } = useAuth();
  const [rank, setRank] = useState<JobMockResult | 'sending' | 'failed' | null>(null);
  // The server's clock starts with the page's; the exam does not wait for it.
  const run = useRef<Promise<string | null> | null>(null);
  const begin = () => {
    setRank(null);
    update({ sec: 0, endsAt: Date.now() + mock.sections[0].minutes * 60000, ans: {}, spent: {}, used: [], flag: [], done: false, at: new Date().toISOString() });
    run.current = user ? jobMockStart(mock.id) : null;
    void run.current?.then((id) => { if (id) setSt((s) => { const next = s && { ...s, run: id }; saveMock(mock.id, next); return next; }); });
    setOpen(true);
  };
  const finish = (s: MockState) => {
    const score = mock.sections.map((x) => x.questions.filter((q) => s.ans[q.id] === q.answer).length);
    addMockDone({ mock: mock.id, at: new Date().toISOString(), score: score.reduce((a, b) => a + b, 0), total, sections: score, sec: s.used.reduce((a, b) => a + b, 0) });
    if (!s.run) { if (user) setRank('failed'); return; }
    setRank('sending');
    void jobMockFinish(s.run, mock.sections.flatMap((x) => x.questions.map((q) => s.ans[q.id] ?? -1))).then((r) => setRank(r ?? 'failed'));
  };
  const total = mock.sections.reduce((n, s) => n + s.questions.length, 0), minutes = mock.sections.reduce((n, s) => n + s.minutes, 0);
  const running = st && !st.done;
  const guest = known && configured && !user, shown = st?.done ? 'job_mock_result' : 'job_mock_start';
  useEffect(() => { if (ready && guest) countJobLogin('shown', shown); }, [ready, guest, shown]);

  return (
    <>
      {st?.done ? <MockReport mock={mock} st={st} typeNames={typeNames} next={next} onAgain={begin} rank={rank} guest={guest ? () => { markSignupSource('job_mock_result'); return signIn(); } : undefined} /> : (<>
        <div className="rounded-[24px] border-2 border-[#14203a] bg-white p-5 sm:p-7">
          <dl className="grid grid-cols-3 divide-x divide-black/10 text-center">
            {[['문항', `${total}문항`], ['시간', `${minutes}분`], [mock.sections.length === 1 ? '유형' : '영역', `${mock.sections.length === 1 ? new Set(mock.sections[0].questions.map((q) => q.type)).size : mock.sections.length}개`]].map(([k, v]) => <div key={k}><dt className="text-[11.5px] font-bold text-black/50">{k}</dt><dd className="mt-0.5 text-[20px] font-black tracking-[-0.03em]">{v}</dd></div>)}
          </dl>
          <ul className="mt-5 space-y-1.5 border-t border-black/10 pt-4 text-[13px] font-bold leading-[1.7] text-black/65">
            <li>시작하면 화면 전체가 시험지로 바뀌고 시계가 흘러요. 멈출 수는 없어요.</li>
            {mock.sections.length > 1 && <li>한 영역을 끝내면 앞 영역으로 돌아갈 수 없어요. 시간이 다 되면 자동으로 다음 영역으로 넘어가요.</li>}
            <li>정답과 해설은 끝난 다음에 보여 드려요. 계산기는 없어요.</li>
            <li className="text-[#2349b3]">실제 시험처럼 재 보려면 PC로 보거나 A4로 인쇄하고, 종이와 펜을 옆에 두세요. 휴대폰에서는 화면의 메모지에 계산할 수 있어요.</li>
            <li>{guest ? <><button type="button" onClick={() => { markSignupSource('job_mock_start'); void signIn(); }} className="font-black text-[#2349b3] underline underline-offset-2">로그인</button>하고 시작하면 랭킹에 올라가요. 처음 응시한 한 번만 올라가요.</> : '처음 응시한 한 번이 랭킹에 올라가요. 다시 풀면 내 기록에만 남아요.'}</li>
          </ul>
          <button type="button" disabled={!ready} onClick={() => (running ? setOpen(true) : begin())} className="mt-5 h-14 w-full rounded-2xl bg-[#2f5bd3] text-[17px] font-black text-white active:scale-[.99] disabled:opacity-60">{running ? '이어서 풀기' : '시험 시작'}</button>
          {running && <p className="mt-2 text-center text-[12px] font-bold text-black/50">풀던 시험이 남아 있어요. 그동안에도 시계는 흘렀어요. <button type="button" onClick={begin} className="font-black underline underline-offset-2">처음부터 다시</button></p>}
          <PaperButtons mock={mock.id} pdf={mock.pdf} look="card" />
        </div>
        {/* 160px under the PDF button. Someone who has finished gets the report, with its own ad, in the card's place: until
            that is known only the room is held, so no ad is asked for that nobody would see. */}
        {ready ? <AdBand placement="inline" className="pt-40" /> : <div aria-hidden data-play-hide="ads" className="ad-row h-[461.5px]" />}
      </>)}
      {open && running && createPortal(<Exam mock={mock} st={st} update={update} onDone={finish} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Exam({ mock, st, update, onDone, onClose }: { mock: JobMock; st: MockState; update: (s: MockState) => void; onDone: (s: MockState) => void; onClose: () => void }) {
  const section = mock.sections[st.sec];
  const [i, setI] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [panel, setPanel] = useState<'sheet' | 'end' | 'leave' | null>(null);
  const [memo, setMemo] = useState(false);
  const [ad] = useState(pickExamAd);
  const body = useRef<HTMLDivElement>(null);
  const live = useRef(st);
  const doneFn = useRef(onDone);
  useEffect(() => { live.current = st; doneFn.current = onDone; }, [st, onDone]);
  const q = section.questions[Math.min(i, section.questions.length - 1)];
  const left = Math.ceil((st.endsAt - now) / 1000);
  const answered = section.questions.filter((x) => st.ans[x.id] != null).length;

  const endSection = useCallback((atTime: number) => {
    const s = live.current, sec = mock.sections[s.sec];
    const used = [...s.used, Math.min(sec.minutes * 60, Math.max(0, Math.round(sec.minutes * 60 - (s.endsAt - atTime) / 1000)))];
    const last = s.sec + 1 >= mock.sections.length;
    const next = last ? { ...s, used, done: true } : { ...s, used, sec: s.sec + 1, endsAt: atTime + mock.sections[s.sec + 1].minutes * 60000 };
    live.current = next;
    update(next); setI(0); setPanel(null); body.current?.scrollTo(0, 0);
    if (last) doneFn.current(next);
    if (last) requestAnimationFrame(() => document.getElementById('mock-report')?.scrollIntoView());
  }, [mock.sections, update]);

  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now(); setNow(n);
      const s = live.current;
      if (s.done) return;
      if (n >= s.endsAt) { endSection(s.endsAt); return; }
      if (!document.hidden) { s.spent[q.id] = (s.spent[q.id] ?? 0) + 1; }
    }, 1000);
    return () => clearInterval(t);
  }, [q.id, endSection]);
  // data-exam also takes the page's own side ad away: it would lie loaded under this screen (globals.css)
  useEffect(() => { const h = document.documentElement, o = h.style.overflow; h.style.overflow = 'hidden'; h.dataset.exam = ''; return () => { h.style.overflow = o; delete h.dataset.exam; }; }, []);

  const go = (n: number) => { setI(Math.max(0, Math.min(section.questions.length - 1, n))); setPanel(null); body.current?.scrollTo(0, 0); update({ ...live.current }); };
  const mark = (k: number) => { const ans = { ...st.ans }; if (ans[q.id] === k) delete ans[q.id]; else ans[q.id] = k; update({ ...st, ans }); };
  const flag = () => update({ ...st, flag: st.flag.includes(q.id) ? st.flag.filter((x) => x !== q.id) : [...st.flag, q.id] });
  const last = i >= section.questions.length - 1;
  const lastSection = st.sec + 1 >= mock.sections.length;

  return (
    <div role="dialog" aria-modal="true" aria-label={mock.title} className="fixed inset-0 z-[400] flex flex-col bg-[#eaf0fb] text-[#14203a]">
      <header className="border-b border-black/10 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-3">
          <button type="button" aria-label="시험 화면 닫기" onClick={() => setPanel('leave')} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"><X size={18} /></button>
          <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[14px] font-black">{section.name}</b><span className="text-[11px] font-bold text-black/50">{answered} / {section.questions.length} 답함</span></span>
          <span className={`font-mono text-[22px] font-black tabular-nums ${left <= 60 ? 'text-[#c93a2c]' : ''}`} aria-label={`남은 시간 ${clock(left)}`}>{clock(left)}</span>
          <button type="button" aria-label="답안지 보기" onClick={() => setPanel(panel === 'sheet' ? null : 'sheet')} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#14203a] text-white"><Grid3X3 size={16} /></button>
        </div>
        <span className="block h-1 bg-black/10"><span className="block h-full bg-[#2f5bd3] transition-[width] duration-1000 ease-linear" style={{ width: `${Math.max(0, Math.min(100, (left / (section.minutes * 60)) * 100))}%` }} /></span>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={body} className="flex-1 overflow-y-auto overscroll-contain">
          <div className={`mx-auto max-w-3xl px-4 pb-10 ${ad === 'top' ? 'pt-6' : 'pt-4'}`}>
            {ad === 'top' && <ExamTopAd />}
            {/* under the banner a one-line question keeps its height, so the first choice is 150px or more from the ad */}
            <div className={ad === 'top' ? 'min-h-[102px]' : ''}>
              <h2 className="break-keep text-[16.5px] font-black leading-[1.6] tracking-[-0.02em]"><span className="mr-2 font-mono text-[#2349b3]">{i + 1}.</span>{q.ask}</h2>
              <div className="mt-3"><QuestionBody q={q} uid={`m-${q.id}`} /></div>
            </div>
            <div role="radiogroup" aria-label="보기" className={`mt-4 ${choiceGrid(q)}`}>
              {(q.figs ?? q.choices).map((c, k) => {
                const on = st.ans[q.id] === k;
                const cls = `rounded-xl border-2 ${on ? 'border-[#14203a] bg-white ring-2 ring-[#14203a]/15' : 'border-black/10 bg-white'}`;
                return typeof c === 'string'
                  ? <button key={k} type="button" role="radio" aria-checked={on} onClick={() => mark(k)} className={`flex min-h-[46px] w-full items-center gap-2.5 px-3 py-2 text-left ${cls}`}><Bubble n={k + 1} on={on} /><span className="min-w-0 flex-1 break-keep text-[14px] font-bold leading-[1.55]">{c}</span></button>
                  : <button key={k} type="button" role="radio" aria-checked={on} aria-label={`${k + 1}번 도형`} onClick={() => mark(k)} className={`p-1.5 ${cls}`}><FigureView fig={c} className="w-full" /><span className="mt-1.5 flex justify-center"><Bubble n={k + 1} on={on} /></span></button>;
              })}
            </div>
          </div>
        </div>

        {memo && <MemoPad key={q.id} id={`m-${q.id}`} onClose={() => setMemo(false)} />}
        {ad !== 'top' && <ExamSideAd spot={ad} />}
      </div>

      <footer className="border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-2 px-3">
          <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-black/15 px-3 text-[14px] font-black disabled:opacity-35"><ArrowLeft size={16} />이전</button>
          <MemoButton on={memo} onClick={() => setMemo((v) => !v)} className="h-11" />
          <button type="button" onClick={flag} aria-pressed={st.flag.includes(q.id)} aria-label="다시 볼 문제로 표시" className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-black ${st.flag.includes(q.id) ? 'border-[#2f5bd3] bg-[#2f5bd3]/10 text-[#2349b3]' : 'border-black/15'}`}><Flag size={14} /><span className="hidden sm:inline">다시 볼 문제</span></button>
          {last
            ? <button type="button" onClick={() => setPanel('end')} className="ml-auto h-11 rounded-xl bg-[#2f5bd3] px-4 text-[14px] font-black text-white">{lastSection ? '제출' : `${section.name} 끝내기`}</button>
            : <button type="button" onClick={() => go(i + 1)} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#14203a] px-5 text-[14px] font-black text-white">다음<ArrowRight size={16} /></button>}
        </div>
      </footer>

      {panel && (
        <div className="absolute inset-0 z-10 flex items-end justify-center bg-black/45 sm:items-center" onClick={() => setPanel(null)}>
          <div className="max-h-[80%] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
            {panel === 'sheet' ? <>
              <p className="text-[15px] font-black">{section.name} 답안지</p>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {section.questions.map((x, k) => <button key={x.id} type="button" onClick={() => go(k)} aria-label={`${k + 1}번${st.ans[x.id] != null ? ', 답함' : ', 비어 있음'}`} className={`relative flex h-12 flex-col items-center justify-center rounded-xl border-2 text-[12px] font-black ${k === i ? 'border-[#2f5bd3]' : 'border-black/10'} ${st.ans[x.id] != null ? 'bg-[#14203a] text-white' : 'bg-white'}`}>{k + 1}<span className="text-[11px] leading-none">{st.ans[x.id] != null ? MARKS[st.ans[x.id]] : '·'}</span>{st.flag.includes(x.id) && <Flag size={11} className="absolute right-1 top-1 text-[#2f5bd3]" fill="currentColor" />}</button>)}
              </div>
              <button type="button" onClick={() => setPanel('end')} className="mt-4 h-12 w-full rounded-2xl bg-[#2f5bd3] text-[14px] font-black text-white">{lastSection ? '제출하기' : `${section.name} 끝내기`}</button>
            </> : panel === 'end' ? <>
              <p className="text-[16px] font-black">{lastSection ? '시험을 제출할까요?' : `${section.name}을 끝낼까요?`}</p>
              <p className="mt-1.5 break-keep text-[13.5px] font-bold leading-[1.7] text-black/60">{answered < section.questions.length ? `아직 답하지 않은 문제가 ${section.questions.length - answered}개 있어요. ` : ''}{lastSection ? '제출하면 답을 고칠 수 없어요.' : '끝내면 이 영역으로 돌아올 수 없고, 다음 영역의 시계가 바로 시작돼요.'}</p>
              <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setPanel(null)} className="h-12 rounded-2xl border border-black/20 text-[14px] font-black">더 볼게요</button><button type="button" onClick={() => endSection(Date.now())} className="h-12 rounded-2xl bg-[#2f5bd3] text-[14px] font-black text-white">{lastSection ? '제출하기' : '끝내기'}</button></div>
            </> : <>
              <p className="text-[16px] font-black">시험 화면을 닫을까요?</p>
              <p className="mt-1.5 break-keep text-[13.5px] font-bold leading-[1.7] text-black/60">답은 이 브라우저에 남지만 시계는 계속 흘러요. ‘이어서 풀기’로 돌아올 수 있어요.</p>
              <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setPanel(null)} className="h-12 rounded-2xl bg-[#14203a] text-[14px] font-black text-white">계속 풀기</button><button type="button" onClick={onClose} className="h-12 rounded-2xl border border-black/20 text-[14px] font-black">닫기</button></div>
            </>}
          </div>
        </div>
      )}
    </div>
  );
}

const Bubble = ({ n, on }: { n: number; on: boolean }) => <span className={`flex h-6 w-[18px] shrink-0 items-center justify-center rounded-full border-2 font-mono text-[11px] font-black ${on ? 'border-[#14203a] bg-[#14203a] text-white' : 'border-black/30 text-black/60'}`}>{n}</span>;

type Row = { name: string; type?: JobTypeId; right: number; n: number; spent: number; guide: number };
const tally = (qs: JobQ[], st: MockState): Omit<Row, 'name'> => ({ right: qs.filter((q) => st.ans[q.id] === q.answer).length, n: qs.length, spent: qs.reduce((n, q) => n + (st.spent[q.id] ?? 0), 0), guide: qs.reduce((n, q) => n + q.sec, 0) });

function MockReport({ mock, st, typeNames, next, onAgain, rank, guest }: { mock: JobMock; st: MockState; typeNames: TypeName; next?: Next; onAgain: () => void; rank: JobMockResult | 'sending' | 'failed' | null; guest?: () => Promise<void> }) {
  const all = useMemo(() => mock.sections.flatMap((s) => s.questions), [mock]);
  const sum = tally(all, st);
  const types = useMemo(() => [...new Set(all.map((q) => q.type))].map((t): Row => ({ name: typeNames[t] ?? t, type: t, ...tally(all.filter((q) => q.type === t), st) })), [all, st, typeNames]);
  const weak = [...types].sort((a, b) => a.right / a.n - b.right / b.n).filter((t) => t.right / t.n < 0.7).slice(0, 3);
  const [only, setOnly] = useState(true);
  return (
    <div id="mock-report" className="scroll-mt-20">
      <div className="rounded-[24px] border-2 border-[#14203a] bg-white p-5 sm:p-7">
        <p className="text-[12.5px] font-black text-[#2349b3]">{mock.title} 성적표</p>
        <p className="mt-1 text-[40px] font-black leading-none tracking-[-0.05em]">{sum.right}<span className="text-[22px] text-black/45"> / {sum.n}</span></p>
        <p className="mt-2 text-[13px] font-bold text-black/60">답하지 않은 문제 {all.filter((q) => st.ans[q.id] == null).length}개 · 쓴 시간 {clock(st.used.reduce((a, b) => a + b, 0))} / {mock.sections.reduce((n, s) => n + s.minutes, 0)}:00</p>
        {(rank || guest) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-[#17306f] px-4 py-3 text-white">
            <p className="break-keep text-[14px] font-bold leading-[1.6]" aria-live="polite">
              {rank === 'sending' ? '랭킹에 올리는 중이에요'
                : rank === 'failed' ? '이번 결과는 랭킹에 올리지 못했어요. 점수는 이 브라우저에 남아 있어요.'
                  : rank ? rank.counted && rank.rank ? <>랭킹 <b className="text-[20px] font-black">{rank.rank}위</b> / {rank.players}명</> : rank.flag === 'fast' ? '너무 빨리 끝난 시험은 랭킹에 올리지 않아요.' : '내 기록에 남겼어요. 랭킹에는 처음 응시한 기록이 올라가 있어요.'
                    : <><button type="button" onClick={() => void guest?.()} className="font-black underline underline-offset-2">로그인</button>하고 시작한 시험은 랭킹에 올라가요.</>}
            </p>
            <Link href="/job/records" className="inline-flex h-10 items-center gap-1 rounded-xl bg-white/15 px-3 text-[13.5px] font-black">기록실<ArrowRight size={14} /></Link>
          </div>
        )}
        {mock.exam === 'gsat' && <CutLine right={sum.right} wrong={all.filter((q) => st.ans[q.id] != null && st.ans[q.id] !== q.answer).length} />}
        <div className="mt-5">
          <table className="w-full border-collapse text-[13px] tabular-nums">
            <thead><tr className="text-left text-[11.5px] text-black/50"><th className="pb-2 font-bold">{mock.sections.length > 1 ? '영역과 유형' : '영역'}</th><th className="pb-2 font-bold">맞은 수</th><th className="pb-2 text-right font-bold">쓴 시간 / 기준</th></tr></thead>
            <tbody>
              {mock.sections.map((s, k) => {
                const mine = types.filter((t) => s.questions.some((q) => q.type === t.type)), t = tally(s.questions, st);
                return [
                  mock.sections.length > 1 && <tr key={s.name} className="border-t-2 border-[#14203a]"><th className="py-2 text-left text-[15px] font-black">{s.name}</th><td className="py-2 text-[15px] font-black">{t.right} / {t.n}</td><td className="py-2 text-right font-black">{clock(st.used[k] ?? 0)} / {s.minutes}:00</td></tr>,
                  ...mine.map((r) => <tr key={r.name} className="border-t border-black/10"><th className="py-2 pr-2 text-left font-bold">{r.name}</th><td className="py-2 pr-2"><span className="flex items-center gap-2"><span className="h-2 w-16 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#14203a]" style={{ width: `${(r.right / r.n) * 100}%` }} /></span><b className="font-black">{r.right}/{r.n}</b></span></td><td className={`py-2 text-right ${r.spent > r.guide ? 'font-black text-[#c93a2c]' : 'text-black/60'}`}>{clock(r.spent)} / {clock(r.guide)}</td></tr>),
                ];
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 break-keep text-[11.5px] font-bold leading-[1.6] text-black/50">‘기준’은 문항마다 우리가 정한 풀이 시간을 더한 값이에요. 실제 시험의 합격선이나 채점 방식과는 관계가 없어요.</p>
        {weak.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#2f5bd3]/[0.07] p-4">
            <p className="text-[14px] font-black">먼저 보강할 유형</p>
            <ul className="mt-2 flex flex-wrap gap-2">{weak.map((w) => <li key={w.name}><Link href={`/job/${mock.exam}/${w.type}`} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[13.5px] font-black ring-1 ring-black/10">{w.name} 연습 <ArrowRight size={14} /></Link></li>)}</ul>
          </div>
        )}
      </div>

      <AdBand placement="list" className="pb-28 pt-40" />

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[20px] font-black tracking-[-0.03em]">문제별 해설</h2>
        <label className="flex items-center gap-2 text-[13px] font-bold"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="h-4 w-4 accent-[#2f5bd3]" />틀린 문제만</label>
      </div>
      {mock.sections.map((s) => (
        <div key={s.name} className="mt-4 space-y-2">
          {mock.sections.length > 1 && <h3 className="text-[14px] font-black text-black/60">{s.name}</h3>}
          {s.questions.map((q, k) => {
            const mine = st.ans[q.id], good = mine === q.answer;
            if (only && good) return null;
            return (
              <details key={q.id} className="group rounded-2xl border border-black/10 bg-white">
                <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 text-[13.5px] font-bold"><b className={`w-6 font-mono ${good ? '' : 'text-[#c93a2c]'}`}>{k + 1}</b><span className="min-w-0 flex-1 truncate">{q.ask}</span><span className="shrink-0 text-[12px] text-black/55">{mine == null ? '빈칸' : `내 답 ${MARKS[mine]}`} · 정답 {MARKS[q.answer]}</span></summary>
                <div className="border-t border-black/10 p-4">
                  <p className="mb-3 break-keep text-[15px] font-black leading-[1.6]">{q.ask}</p>
                  <QuestionBody q={q} uid={`r-${q.id}`} put={q.figs?.[q.answer]} />
                  {q.figs ? <div className="mt-3 grid max-w-sm grid-cols-5 gap-1.5">{q.figs.map((f, n) => <span key={n} className={`rounded-lg border-2 p-1 text-center text-[12px] font-black ${n === q.answer ? 'border-[#0c7a5f]' : n === mine ? 'border-[#c93a2c]' : 'border-black/10'}`}><FigureView fig={f} className="w-full" />{MARKS[n]}</span>)}</div>
                    : <ol className="mt-3 space-y-1 text-[13.5px]">{q.choices.map((c, n) => <li key={n} className={`break-keep rounded-lg px-2.5 py-1.5 ${n === q.answer ? 'bg-[#0c7a5f]/10 font-black' : n === mine ? 'bg-[#c93a2c]/10' : ''}`}>{MARKS[n]} {c}</li>)}</ol>}
                  <div className="mt-3 space-y-2 border-t border-dashed border-black/15 pt-3 text-[13.5px] leading-[1.8]">{q.why.map((w, n) => <p key={n} className="break-keep">{rich(w)}</p>)}</div>
                </div>
              </details>
            );
          })}
        </div>
      ))}
      {next && <Link href={`/job/mock/${next.id}`} className="mt-8 flex h-13 items-center justify-center gap-2 rounded-2xl bg-[#2f5bd3] text-[15px] font-black text-white">제{next.round}회 모의고사로 가기<ArrowRight size={17} /></Link>}
      <button type="button" onClick={onAgain} className={`${next ? 'mt-2.5' : 'mt-8'} h-12 w-full rounded-2xl border border-black/20 bg-white text-[14px] font-black`}>이 모의고사 처음부터 다시 풀기</button>
    </div>
  );
}
