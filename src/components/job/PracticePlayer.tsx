'use client';

// A practice set: one question at a time, an answer sheet to jump around, and a summary at the end.
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, RotateCcw, Shuffle } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { JobQ, JobSetId } from '@/content/job/types';
import MemoPad, { MemoButton } from './MemoPad';
import QuestionCard from './QuestionCard';
import { clock, jobRecords, recordAnswer, shuffled } from './store';

/** Types worked out on paper: these get the 메모지. The others are solved by eye. */
const MEMO: ReadonlySet<string> = new Set(['math', 'data', 'problem', 'condition', 'sequence', 'code']);
type Done = { right: boolean; sec: number };

/** `packs`: the set in 묶음 of about ten, each solved as one run. */
export default function PracticePlayer({ set, packs, next, mock }: { set: JobSetId; packs: JobQ[][]; next: { href: string; name: string }; mock: { href: string; name: string } }) {
  const [pack, setPack] = useState(0);
  const questions = packs[pack];
  const [run, setRun] = useState<{ qs: JobQ[]; n: number }>({ qs: questions, n: 0 });
  const [at, setAt] = useState(0);
  const [done, setDone] = useState<Record<string, Done>>({});
  const [memo, setMemo] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const store = useSyncExternalStore(jobRecords.subscribe, jobRecords.get, jobRecords.server);
  const kept = useMemo(() => packs.map((qs) => qs.map((q) => store[set]?.[q.id]).filter((r) => r !== undefined)), [store, set, packs]);
  const { qs } = run;
  const start = (list: JobQ[]) => { setRun((r) => ({ qs: list, n: r.n + 1 })); setAt(0); setDone({}); top.current?.scrollIntoView({ block: 'start' }); };
  const turn = (i: number) => { setPack(i); start(packs[i]); };
  const go = (i: number) => { setAt(i); top.current?.scrollIntoView({ block: 'start' }); };
  const finished = at >= qs.length;
  const results = qs.map((q) => done[q.id]);
  const ok = results.filter((r) => r?.right).length, tried = results.filter(Boolean).length;
  const nextOpen = () => { for (let k = 1; k <= qs.length; k++) { const i = (at + k) % qs.length; if (!done[qs[i].id]) return i; } return qs.length; };

  return (
    <div ref={top} className="scroll-mt-20">
      {packs.length > 1 && (
        <div role="group" aria-label="묶음 고르기" className="mb-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${packs.length}, minmax(0, 1fr))` }}>
          {packs.map((qs, i) => (
            <button key={qs[0].id} type="button" aria-pressed={i === pack} onClick={() => { if (i !== pack) turn(i); }} className={`flex min-h-13 flex-col items-center justify-center rounded-2xl py-1.5 leading-tight ${i === pack ? 'bg-[#17306f] text-white' : 'bg-white text-[#14203a]/75 ring-1 ring-black/10'}`}>
              <b className="text-[15px] font-black tracking-[-0.03em]">{i + 1}묶음</b>
              <span className="mt-0.5 text-[12px] font-bold tabular-nums opacity-80">{kept[i].length ? `${qs.length}문제 중 ${kept[i].filter((r) => r.r).length}개 정답` : `${qs.length}문제`}</span>
            </button>
          ))}
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="답안지">
        {qs.map((q, i) => {
          const r = done[q.id];
          return <button key={q.id} type="button" onClick={() => go(i)} aria-label={`${i + 1}번 문제${r ? (r.right ? ', 맞음' : ', 틀림') : ''}`} aria-current={i === at || undefined} className={`flex h-9 w-7 items-center justify-center rounded-full border-2 font-mono text-[12px] font-black ${r ? (r.right ? 'border-[#14203a] bg-[#14203a] text-white' : 'border-[#c93a2c] bg-[#c93a2c] text-white') : 'border-black/25 bg-white'} ${i === at ? 'ring-2 ring-[#2f5bd3]/50 ring-offset-2 ring-offset-[#eaf0fb]' : ''}`}>{i + 1}</button>;
        })}
        <button type="button" onClick={(e) => start(shuffled(questions, Math.round(e.timeStamp * 1000)))} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 text-[12px] font-black"><Shuffle size={13} />섞어 풀기</button>
      </div>

      {/* Every question stays mounted once opened, so going back to one keeps its board and its explanation. */}
      {qs.map((q, i) => (i === at || done[q.id]) && (
        <div key={`${run.n}-${q.id}`} hidden={i !== at}>
          <QuestionCard q={q} tools={MEMO.has(q.type) && <MemoButton on={memo} onClick={() => setMemo((v) => !v)} className="!h-9" />} no={`${String(i + 1).padStart(2, '0')} / ${qs.length}`} onDone={(right, sec) => { setDone((d) => ({ ...d, [q.id]: { right, sec } })); recordAnswer(set, q.id, right, sec); }}
            footer={<button type="button" onClick={() => go(nextOpen())} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#2f5bd3] text-[15px] font-black text-white active:scale-[.99]">{tried >= qs.length ? '결과 보기' : '다음 문제'}<ArrowRight size={17} /></button>} />
        </div>
      ))}

      {/* The sheet folds away while the explanation is read and is back with the next question. */}
      {memo && !finished && MEMO.has(qs[at].type) && !done[qs[at].id] && <><div className="h-[38dvh]" aria-hidden="true" /><MemoPad key={qs[at].id} id={qs[at].id} fixed onClose={() => setMemo(false)} /></>}

      {finished && (
        <div className="rounded-[24px] border border-black/10 bg-white p-5 sm:p-7">
          <p className="text-[13px] font-black text-[#2349b3]">채점 결과</p>
          <p className="mt-1 text-[34px] font-black leading-tight tracking-[-0.04em]">{qs.length}문제 중 {ok}개</p>
          <p className="mt-1 text-[13.5px] font-bold text-black/60">한 문제에 평균 {clock(results.reduce((n, r) => n + (r?.sec ?? 0), 0) / Math.max(1, tried))}, 기준은 평균 {clock(qs.reduce((n, q) => n + q.sec, 0) / qs.length)}이에요.</p>
          <ol className="mt-4 grid gap-1.5 sm:grid-cols-2">
            {qs.map((q, i) => { const r = done[q.id]; return <li key={q.id}><button type="button" onClick={() => go(i)} className="flex w-full items-center gap-2.5 rounded-xl border border-black/10 px-3 py-2.5 text-left text-[13px] font-bold"><b className={`font-mono ${r?.right ? '' : 'text-[#c93a2c]'}`}>{i + 1}</b><span className="min-w-0 flex-1">{r?.right ? '맞음' : '틀림'}</span><span className={`tabular-nums ${r && r.sec > q.sec ? 'text-[#c93a2c]' : 'text-black/50'}`}>{clock(r?.sec ?? 0)} / {clock(q.sec)}</span></button></li>; })}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            {ok < qs.length && <button type="button" onClick={() => start(qs.filter((q) => !done[q.id]?.right))} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#14203a] px-4 text-[14px] font-black text-white"><RotateCcw size={15} />틀린 문제만 다시</button>}
            {pack + 1 < packs.length && <button type="button" onClick={() => turn(pack + 1)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#2f5bd3] px-4 text-[14px] font-black text-white">{pack + 2}묶음 이어서 풀기<ArrowRight size={15} /></button>}
            <button type="button" onClick={() => start(questions)} className="h-11 rounded-2xl border border-black/20 px-4 text-[14px] font-black">처음부터 다시</button>
            <Link href={next.href} className="inline-flex h-11 items-center gap-2 rounded-2xl border border-black/20 px-4 text-[14px] font-black">다음 유형: {next.name}<ArrowRight size={15} /></Link>
            <Link href={mock.href} className="inline-flex h-11 items-center gap-2 rounded-2xl border border-black/20 px-4 text-[14px] font-black">{mock.name}<ArrowRight size={15} /></Link>
          </div>
        </div>
      )}
    </div>
  );
}
