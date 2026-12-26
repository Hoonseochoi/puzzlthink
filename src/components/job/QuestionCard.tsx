'use client';

// One question to solve on the page: the stem with its tools, the choices, 정답 확인, then the worked explanation.
// Used by the practice sets (PracticePlayer) and inside articles. Light card on any background.
import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { JobQ } from '@/content/job/types';
import QuestionBody, { KO, MARKS, choiceGrid, SeriesView, TableView, rich } from './QuestionBody';
import { BoardPlay, CodeLab, FlipCards } from './Boards';
import { FigureView } from './figures';
import { clock } from './store';

const LEVEL = ['', '기본', '실전', '도전'];

/** Seconds since the question came up, paused while the tab is hidden. */
function useSeconds(running: boolean) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => { if (!document.hidden) setS((x) => x + 1); }, 1000);
    return () => clearInterval(t);
  }, [running]);
  return s;
}

export default function QuestionCard({ q, no, tools, onDone, footer }: { q: JobQ; no?: string; /** Beside the choices while the question is open (메모지). */ tools?: React.ReactNode; onDone?: (right: boolean, sec: number) => void; footer?: React.ReactNode }) {
  const [pick, setPick] = useState<number | null>(null);
  const [out, setOut] = useState<Record<number, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [memo, setMemo] = useState<Record<number, 'O' | 'X' | undefined>>({});
  const [gaps, setGaps] = useState(false);
  const sec = useSeconds(!checked);
  const result = useRef<HTMLDivElement>(null);
  const right = pick === q.answer;
  const over = sec > q.sec;

  const confirm = () => {
    if (pick === null || checked) return;
    setChecked(true);
    onDone?.(right, sec);
    requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  };
  const numeric = q.series && q.series.every((t) => /^(\?|-?\d+)$/.test(t));
  const gapText = numeric ? q.series!.slice(1).map((t, i) => { const a = q.series![i]; if (a === '?' || t === '?') return '?'; const d = Number(t) - Number(a); return d > 0 ? `+${d}` : String(d); }) : undefined;
  const toggle = (id: string) => setMarked((m) => { const n = new Set(m); if (!n.delete(id)) n.add(id); return n; });

  const slots = {
    given: q.flip ? <FlipCards given={q.given!} flip={q.flip} /> : undefined,
    code: q.code ? <CodeLab flows={q.code.flows} ask={q.code.ask} /> : undefined,
    series: q.series ? <div className="space-y-2.5"><SeriesView terms={q.series} gaps={gaps ? gapText : undefined} />{gapText && <p className="text-center"><button type="button" onClick={() => setGaps((g) => !g)} className="rounded-full border border-black/20 bg-white px-3 py-1.5 text-[12px] font-black">{gaps ? '차이 숨기기' : '차이 보기'}</button></p>}</div> : undefined,
    tables: q.tables ? <>{q.tables.map((t, i) => <TableView key={i} table={t} marked={new Set([...marked].filter((m) => m.startsWith(`${i}/`)).map((m) => m.slice(2)))} onMark={(c) => toggle(`${i}/${c}`)} />)}</> : undefined,
    lines: q.lines ? (
      <ul className="space-y-1 rounded-2xl border border-black/10 bg-white p-2.5">
        {q.lines.map((l, i) => (
          <li key={i}><button type="button" onClick={() => setMemo((m) => ({ ...m, [i]: m[i] === 'O' ? 'X' : m[i] === 'X' ? undefined : 'O' }))} className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-black/[0.03]" aria-label={`${KO[i]}. ${l} (메모: ${memo[i] === 'O' ? '맞음' : memo[i] === 'X' ? '틀림' : '없음'})`}>
            <b className="font-black">{KO[i]}.</b><span className="min-w-0 flex-1 break-keep">{l}</span>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[12px] font-black ${memo[i] === 'O' ? 'border-[#14203a] bg-[#14203a] text-white' : memo[i] === 'X' ? 'border-[#2f5bd3] text-[#2349b3]' : 'border-dashed border-black/25 text-transparent'}`}>{memo[i] === 'O' ? '○' : memo[i] === 'X' ? '✕' : '·'}</span>
          </button></li>
        ))}
      </ul>
    ) : undefined,
  };
  const state = (i: number) => (checked ? (i === q.answer ? 'right' : i === pick ? 'wrong' : 'rest') : i === pick ? 'pick' : 'open');
  const look = { right: 'border-[#0c7a5f] bg-[#0c7a5f]/[0.08]', wrong: 'border-[#c93a2c] bg-[#c93a2c]/[0.07]', rest: 'border-black/10 bg-white opacity-60', pick: 'border-[#14203a] bg-white ring-2 ring-[#14203a]/15', open: 'border-black/10 bg-white hover:border-black/30' };

  return (
    <div className="rounded-[24px] border border-black/10 bg-[#f8faff] p-3 text-[#14203a] sm:p-6" data-job-q={q.id}>
      <div className="flex items-center gap-2 text-[11.5px] font-black">
        {no && <span className="font-mono text-[#2349b3]">{no}</span>}
        <span className="rounded-full bg-black/[0.06] px-2 py-0.5">{LEVEL[q.level]}</span>
        <span className="ml-auto flex items-center gap-2 tabular-nums" aria-label={`걸린 시간 ${clock(sec)}, 기준 ${q.sec}초`}>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-black/10"><span className={`block h-full rounded-full transition-[width] duration-1000 ease-linear ${over ? 'bg-[#c93a2c]' : 'bg-[#2f5bd3]'}`} style={{ width: `${Math.min(100, (sec / q.sec) * 100)}%` }} /></span>
          <span className={over ? 'text-[#c93a2c]' : ''}>{clock(sec)}</span><span className="text-black/45">/ 기준 {clock(q.sec)}</span>
        </span>
      </div>
      <h3 className="mb-3 mt-3 break-keep text-[16.5px] font-black leading-[1.6] tracking-[-0.02em]">{q.ask}</h3>
      <QuestionBody q={q} uid={`q-${q.id}`} slots={slots} put={q.figs && pick !== null ? q.figs[checked ? q.answer : pick] : undefined} />
      {q.board && <div className="mt-3"><BoardPlay board={q.board} reveal={checked} /></div>}

      {tools && !checked && <div className="-mb-1.5 mt-3 flex justify-end">{tools}</div>}
      <div role="radiogroup" aria-label="보기" className={`mt-4 ${choiceGrid(q)}`}>
        {q.figs ? q.figs.map((f, i) => (
          <button key={i} type="button" role="radio" aria-checked={pick === i} aria-label={`${i + 1}번 도형`} disabled={checked} onClick={() => setPick(i)} className={`rounded-xl border-2 p-1.5 ${look[state(i)]}`}>
            <FigureView fig={f} className="w-full" /><span className="mt-1 block text-[13px] font-black">{MARKS[i]}</span>
          </button>
        )) : q.choices.map((c, i) => (
          <div key={i} className={`flex items-stretch rounded-xl border-2 transition ${look[state(i)]} ${out[i] && !checked ? 'opacity-45' : ''}`}>
            <button type="button" role="radio" aria-checked={pick === i} disabled={checked} onClick={() => { setPick(i); setOut((o) => ({ ...o, [i]: false })); }} className="flex min-h-[46px] min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left">
              <span className="text-[16px] font-black leading-none">{MARKS[i]}</span>
              <span className={`min-w-0 flex-1 break-keep text-[14px] font-bold leading-[1.55] ${out[i] && !checked ? 'line-through' : ''}`}>{c}</span>
              {checked && i === q.answer && <Check size={18} className="shrink-0 text-[#0c7a5f]" aria-label="정답" />}
              {checked && i === pick && i !== q.answer && <X size={18} className="shrink-0 text-[#c93a2c]" aria-label="내가 고른 오답" />}
            </button>
            {!checked && <button type="button" aria-label={`${i + 1}번 보기 ${out[i] ? '되살리기' : '지우기'}`} aria-pressed={!!out[i]} onClick={() => { setOut((o) => ({ ...o, [i]: !o[i] })); if (pick === i) setPick(null); }} className="w-9 shrink-0 text-[13px] font-black text-black/30 hover:text-black/70">✕</button>}
          </div>
        ))}
      </div>

      {!checked ? (
        <button type="button" onClick={confirm} disabled={pick === null} className="mt-4 h-12 w-full rounded-2xl bg-[#14203a] text-[15px] font-black text-white transition active:scale-[.99] disabled:bg-black/15 disabled:text-black/40">{pick === null ? '답을 골라 주세요' : '정답 확인'}</button>
      ) : (
        <div ref={result} className="mt-4 scroll-mb-24 rounded-2xl bg-white p-4 ring-1 ring-black/10" aria-live="polite">
          <p className={`text-[16px] font-black ${right ? 'text-[#0c7a5f]' : 'text-[#c93a2c]'}`}>{right ? '맞았어요' : `정답은 ${MARKS[q.answer]}번이에요`}<span className="ml-2 text-[12px] font-bold text-black/50">{sec <= q.sec ? `기준보다 ${q.sec - sec}초 빨랐어요` : `기준보다 ${sec - q.sec}초 더 걸렸어요`}</span></p>
          <div className="mt-2.5 space-y-2 text-[14px] leading-[1.8] text-[#14203a]/85">{q.why.map((w, i) => <p key={i} className="break-keep">{rich(w)}</p>)}</div>
          {q.tip && <p className="mt-3 break-keep rounded-xl bg-[#2f5bd3]/[0.07] px-3 py-2.5 text-[13px] font-bold leading-[1.7]"><b className="mr-1.5 font-black text-[#2349b3]">함정·요령</b>{q.tip}</p>}
        </div>
      )}
      {checked && footer}
    </div>
  );
}
