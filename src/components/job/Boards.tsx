'use client';

// What the solver can fill in beside a question: seats, ○✕ tables, contrapositive cards, symbol rules. They are scratch
// paper — nothing here is marked right or wrong against the key, except the symbol rules, which are tried on the
// worked flows printed in the question.
import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CodeFlow, JobBoard } from '@/content/job/types';
import { FlowView } from './figures';

const btn = 'rounded-lg border font-black transition active:scale-95';
export const JobTool = ({ title, onReset, children }: { title: string; onReset?: () => void; children: React.ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-black/25 bg-[#f1f5fd] p-2.5 sm:p-3">
    <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px] font-black text-black/65">
      <span className="break-keep">{title}</span>
      {onReset && <button type="button" onClick={onReset} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 hover:bg-black/5"><RotateCcw size={12} />비우기</button>}
    </div>
    {children}
  </div>
);

type Slots = Extract<JobBoard, { kind: 'slots' }>;
type Grid = Extract<JobBoard, { kind: 'grid' }>;

export function BoardPlay({ board, reveal }: { board: JobBoard; reveal: boolean }) {
  return board.kind === 'slots' ? <SlotsPlay board={board} reveal={reveal} /> : <GridPlay board={board} reveal={reveal} />;
}

function SlotsPlay({ board, reveal }: { board: Slots; reveal: boolean }) {
  const [put, setPut] = useState<(string | null)[]>(() => board.slots.map(() => null));
  const [held, setHeld] = useState<string | null>(null);
  const shown = reveal && board.done ? board.done : put;
  const tap = (i: number) => {
    if (reveal) return;
    setPut((p) => {
      const n = [...p];
      if (held) { const from = n.indexOf(held); if (from >= 0) n[from] = null; n[i] = held; } else n[i] = null;
      return n;
    });
    setHeld(null);
  };
  const slot = (i: number, cls = '', style?: React.CSSProperties) => (
    <button key={i} type="button" onClick={() => tap(i)} style={style} aria-label={`${board.slots[i]} 자리${shown[i] ? `, ${shown[i]}` : ', 비어 있음'}`}
      className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl border-2 px-1 py-1 ${shown[i] ? 'border-[#14203a] bg-white' : held ? 'border-[#2f5bd3] bg-[#2f5bd3]/[0.06]' : 'border-dashed border-black/25 bg-white/60'} ${cls}`}>
      <span className="text-[12px] font-bold leading-none text-black/60">{board.slots[i]}</span>
      <b className="mt-1 text-[13.5px] font-black leading-none">{shown[i] ?? '\u00a0'}</b>
    </button>
  );
  const n = board.slots.length;
  return (
    <JobTool title={reveal ? '완성한 모습이에요' : '이름을 누르고 자리를 누르면 놓여요. 자리를 다시 누르면 빠져요.'} onReset={reveal ? undefined : () => { setPut(board.slots.map(() => null)); setHeld(null); }}>
      {board.layout === 'round' ? (
        <div className="relative mx-auto aspect-square w-full max-w-[250px]">
          <span className="absolute inset-[27%] rounded-full border-2 border-black/15 bg-white" />
          {board.slots.map((_, i) => { const a = (i / n) * Math.PI * 2; return slot(i, 'absolute h-[50px] w-[58px] -translate-x-1/2 -translate-y-1/2 !bg-white', { left: `${50 + 38 * Math.sin(a)}%`, top: `${50 - 38 * Math.cos(a)}%` }); })}
        </div>
      ) : board.layout === 'stack' ? (
        <div className="mx-auto grid max-w-[190px] gap-1">{board.slots.map((_, i) => slot(i, '!min-h-10 !flex-row !justify-start gap-3 px-3 [&>b]:mt-0'))}</div>
      ) : (
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${board.layout === 'rows' ? board.cols : n > 6 ? Math.ceil(n / 2) : n},minmax(0,1fr))` }}>{board.slots.map((_, i) => slot(i))}</div>
      )}
      {!reveal && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {board.tokens.map((t) => { const used = put.includes(t); return <button key={t} type="button" aria-pressed={held === t} onClick={() => setHeld(held === t ? null : t)} className={`${btn} min-h-10 min-w-10 px-3 text-[13px] ${held === t ? 'border-[#2f5bd3] bg-[#2f5bd3] text-white' : used ? 'border-black/10 bg-black/5 text-black/40' : 'border-black/20 bg-white'}`}>{t}</button>; })}
        </div>
      )}
    </JobTool>
  );
}

function GridPlay({ board, reveal }: { board: Grid; reveal: boolean }) {
  const [v, setV] = useState<Record<string, 'O' | 'X' | undefined>>({});
  const n = board.cols.length;
  return (
    <JobTool title={reveal ? '완성한 표예요' : '칸을 누를 때마다 ○ → ✕ → 빈칸으로 바뀌어요.'} onReset={reveal ? undefined : () => setV({})}>
      <div className="overflow-x-auto">
        <table className={`mx-auto border-separate text-center text-[12.5px] ${n > 5 ? 'w-full max-w-md table-fixed border-spacing-[3px]' : 'border-spacing-1'}`}>
          <thead><tr><th className={n > 5 ? 'w-[46px]' : undefined} />{board.cols.map((c) => <th key={c} scope="col" className="break-keep px-0.5 font-black">{c}</th>)}</tr></thead>
          <tbody>
            {board.rows.map((r, y) => (
              <tr key={r}>
                <th scope="row" className="whitespace-nowrap pr-1 text-right font-black">{r}</th>
                {board.cols.map((c, x) => {
                  const id = `${y}:${x}`, s = reveal && board.done ? board.done[y * n + x] : v[id];
                  return <td key={c} className="p-0"><button type="button" disabled={reveal} aria-label={`${r} ${c} ${s === 'O' ? '맞음' : s === 'X' ? '아님' : '빈칸'}`} onClick={() => setV((o) => ({ ...o, [id]: o[id] === 'O' ? 'X' : o[id] === 'X' ? undefined : 'O' }))} className={`flex h-9 ${n > 5 ? 'w-full' : 'w-9'} items-center justify-center rounded-lg border text-[15px] font-black ${s === 'O' ? 'border-[#14203a] bg-[#14203a] text-white' : s === 'X' ? 'border-black/10 bg-white text-black/35' : 'border-black/20 bg-white'}`}>{s === 'O' ? '○' : s === 'X' ? '✕' : ''}</button></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </JobTool>
  );
}

/** 명제 cards: a tap turns 모든 into its contrapositive and 어떤 into its converse, both always equally true. */
export function FlipCards({ given, flip }: { given: string[]; flip: (string | null)[] }) {
  const [on, setOn] = useState<Record<number, boolean>>({});
  return (
    <div className="space-y-2">
      {given.map((g, i) => {
        const other = flip[i], back = on[i] && other;
        const some = g.includes('어떤');
        return other ? (
          <button key={i} type="button" onClick={() => setOn((o) => ({ ...o, [i]: !o[i] }))} className={`block w-full break-keep rounded-2xl border-2 px-4 py-3 text-left transition active:scale-[.99] ${back ? 'border-[#14203a] bg-[#14203a] text-white' : 'border-black/10 bg-white'}`}>
            <span className={`mb-1 flex items-center justify-between text-[12px] font-black ${back ? 'text-[#8fb2ff]' : 'text-black/60'}`}><span>{back ? (some ? '앞뒤를 바꾼 말 (뜻이 같아요)' : '대우 (뜻이 같아요)') : g.startsWith('결론') ? '결론' : `전제 ${i + 1}`}</span><span>↻ 뒤집기</span></span>
            {back ? other : g.replace(/^결론: /, '')}
          </button>
        ) : <p key={i} className={`break-keep rounded-2xl border-2 px-4 py-3 ${g.startsWith('결론') ? 'border-[#2f5bd3]/40 bg-[#2f5bd3]/[0.05]' : 'border-black/10 bg-white'}`}>{g}</p>;
      })}
    </div>
  );
}

// ── 도식추리 ──
const MOVES: { name: string; p: number[] }[] = [
  { name: '통째로 뒤집기 (4321)', p: [3, 2, 1, 0] }, { name: '앞 둘 ↔ 뒤 둘 (3412)', p: [2, 3, 0, 1] }, { name: '첫째를 맨 뒤로 (2341)', p: [1, 2, 3, 0] }, { name: '넷째를 맨 앞으로 (4123)', p: [3, 0, 1, 2] },
  { name: '첫째↔둘째, 셋째↔넷째 (2143)', p: [1, 0, 3, 2] }, { name: '첫째 ↔ 넷째 (4231)', p: [3, 1, 2, 0] }, { name: '둘째 ↔ 셋째 (1324)', p: [0, 2, 1, 3] }, { name: '첫째 ↔ 둘째 (2134)', p: [1, 0, 2, 3] }, { name: '셋째 ↔ 넷째 (1243)', p: [0, 1, 3, 2] },
];
type R = { move: number } | { add: number[] };
const shift = (c: string, d: number) => (/\d/.test(c) ? String((+c + d + 100) % 10) : String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + d + 260) % 26)));
const run = (r: R, s: string) => ('move' in r ? MOVES[r.move].p.map((i) => s[i]).join('') : [...s].map((c, i) => shift(c, r.add[i])).join(''));

export function CodeLab({ flows, ask }: { flows: CodeFlow[]; ask: CodeFlow }) {
  const syms = [...new Set(flows.flatMap((f) => f.ops))].sort();
  const [rules, setRules] = useState<Record<string, R | undefined>>({});
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-2xl border border-black/10 bg-[#f1f5fd] p-3">
        {flows.map((f, i) => {
          const ready = f.ops.every((o) => rules[o]), got = ready ? f.ops.reduce((s, o) => run(rules[o]!, s), f.from) : null;
          return <div key={i} className="flex flex-wrap items-center gap-2"><FlowView flow={f} />{got && <span className={`font-mono text-[12.5px] font-black ${got === f.to ? 'text-[#0c7a5f]' : 'text-[#c93a2c]'}`}>{got === f.to ? '✓ 맞아요' : `✕ ${got}`}</span>}</div>;
        })}
        <FlowView flow={ask} ask />
      </div>
      <JobTool title="기호의 규칙을 짐작해 넣으면, 위의 예시 흐름과 맞는지 바로 보여 줘요." onReset={() => setRules({})}>
        <div className="space-y-2">
          {syms.map((s) => {
            const r = rules[s];
            return (
              <div key={s} className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-2.5 py-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#14203a] text-[15px]">{s}</span>
                <select aria-label={`${s}의 규칙`} value={!r ? '' : 'move' in r ? String(r.move) : 'add'} onChange={(e) => { const v = e.target.value; setRules((o) => ({ ...o, [s]: v === '' ? undefined : v === 'add' ? { add: [0, 0, 0, 0] } : { move: +v } })); }} className="h-10 min-w-0 flex-1 rounded-lg border border-black/20 bg-white px-2 text-[16px] font-bold sm:text-[13px]">
                  <option value="">규칙 고르기</option>
                  <option value="add">자리마다 더하고 빼기</option>
                  {MOVES.map((m, i) => <option key={i} value={i}>{m.name}</option>)}
                </select>
                {r && 'add' in r && (
                  <span className="grid w-full grid-cols-4 gap-1.5">
                    {r.add.map((d, i) => {
                      const set = (n: number) => setRules((o) => ({ ...o, [s]: { add: r.add.map((x, k) => (k === i ? Math.max(-3, Math.min(3, n)) : x)) } }));
                      return <span key={i} className="flex items-center justify-between rounded-lg border border-black/15"><button type="button" aria-label={`${i + 1}번째 자리 하나 빼기`} onClick={() => set(d - 1)} className="h-9 w-7 font-black">−</button><b className="font-mono text-[13px]">{d > 0 ? `+${d}` : d}</b><button type="button" aria-label={`${i + 1}번째 자리 하나 더하기`} onClick={() => set(d + 1)} className="h-9 w-7 font-black">+</button></span>;
                    })}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </JobTool>
    </div>
  );
}
