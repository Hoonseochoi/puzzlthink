// The stem of a 취업띵크 question (everything between the 발문 and the choices). No hooks: the player, the articles, the
// mock and the printed paper all draw it from here. The player swaps in its own interactive parts through `slots`.
import { Fragment, type ReactNode } from 'react';
import type { Fig, JobQ, JobTable } from '@/content/job/types';
import { ChartView, FlowView, MatrixView } from './figures';

export const MARKS = ['①', '②', '③', '④', '⑤'];
export const KO = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ'];

/** Short choices (numbers, names, letter strings) go two to a row, so that the question and its choices fit one phone screen. */
export const choiceGrid = (q: JobQ) => (q.figs ? 'grid grid-cols-5 gap-1.5' : q.choices.every((c) => c.length <= 10) ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5');

/** `**bold**` in explanations. */
export const rich = (t: string): ReactNode => t.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <strong key={i} className="font-black text-[#14203a]">{p}</strong> : <Fragment key={i}>{p}</Fragment>));
const cellText = (v: string | number) => (typeof v === 'number' ? v.toLocaleString('en-US') : v.replace(/만 원$/, '만\u00a0원'));
/** A column head breaks before its unit, never inside it: 매출액 / (억 원). */
const headText = (h: string) => h.replace(/\(([^)]*)\)/g, (u) => `\u200b${u.replace(/ /g, '\u00a0')}`);

export function TableView({ table, marked, onMark }: { table: JobTable; marked?: Set<string>; onMark?: (cell: string) => void }) {
  return (
    <figure className="rounded-2xl border border-black/10 bg-white p-2 sm:p-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-[13px] font-black">
        <span>{table.caption}</span>{table.unit && <span className="text-[12px] font-bold text-black/60">(단위: {table.unit})</span>}
      </figcaption>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-[13px] leading-[1.45] tabular-nums">
          <thead><tr>{table.head.map((h, i) => <th key={i} scope="col" className="break-keep border-y-2 border-black/70 bg-[#e9effb] px-1 py-1.5 text-center font-black sm:px-1.5">{headText(h)}</th>)}</tr></thead>
          <tbody>
            {table.rows.map((r, y) => (
              <tr key={y}>
                {r.map((c, x) => {
                  const id = `${y}:${x}`, on = marked?.has(id);
                  const cls = `break-keep border-b border-black/15 px-1 py-2 text-center sm:px-1.5 ${on ? 'bg-[#ffe38a]' : ''}`;
                  return x === 0 ? <th key={x} scope="row" className={`${cls} font-black`} onClick={onMark && (() => onMark(id))}>{cellText(c)}</th> : <td key={x} className={cls} onClick={onMark && (() => onMark(id))}>{cellText(c)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.note && <p className="mt-2 break-keep px-1 text-[12.5px] font-bold leading-[1.6] text-black/65">※ {table.note}</p>}
    </figure>
  );
}

export default function QuestionBody({ q, uid, slots = {}, put }: { q: JobQ; uid: string; put?: Fig; slots?: { given?: ReactNode; code?: ReactNode; series?: ReactNode; tables?: ReactNode; lines?: ReactNode } }) {
  return (
    <div className="space-y-3 text-[14px] leading-[1.75]">
      {q.intro && <p className="break-keep">{rich(q.intro)}</p>}
      {q.passage && (
        <div className="space-y-1.5 rounded-2xl border border-black/10 bg-white p-4">
          {q.passage.map((p, i) => <p key={i} className={`break-keep ${p.startsWith('<보기>') ? 'border-t border-dashed border-black/20 pt-2' : ''}`}>{p}</p>)}
        </div>
      )}
      {q.given && (slots.given ?? (
        <ul className="space-y-1.5 rounded-2xl border border-black/10 bg-white p-4">
          {q.given.map((g, i) => <li key={i} className="flex gap-2 break-keep"><span className="mt-[11px] h-1 w-1 shrink-0 rounded-full bg-[#14203a]" />{g}</li>)}
        </ul>
      ))}
      {q.tables && (slots.tables ?? q.tables.map((t, i) => <TableView key={i} table={t} />))}
      {q.charts?.map((c, i) => <ChartView key={i} chart={c} uid={`${uid}-${i}`} />)}
      {q.matrix && <MatrixView cells={q.matrix} put={put} className="mx-auto max-w-[270px]" />}
      {q.code && (slots.code ?? (
        <div className="space-y-2 rounded-2xl border border-black/10 bg-[#f1f5fd] p-3">
          {q.code.flows.map((f, i) => <FlowView key={i} flow={f} />)}
          <FlowView flow={q.code.ask} ask />
        </div>
      ))}
      {q.series && (slots.series ?? <SeriesView terms={q.series} />)}
      {q.lines && (slots.lines ?? (
        <ul className="space-y-1.5 rounded-2xl border border-black/10 bg-white p-4">
          {q.lines.map((l, i) => <li key={i} className="flex gap-2 break-keep"><b className="font-black">{KO[i]}.</b>{l}</li>)}
        </ul>
      ))}
    </div>
  );
}

export function SeriesView({ terms, gaps }: { terms: string[]; gaps?: string[] }) {
  const rows = terms.some((t) => t.includes(' '));
  return (
    <div className={rows ? 'space-y-1.5' : 'flex flex-wrap items-center justify-center gap-x-1 gap-y-2'}>
      {terms.map((t, i) => (rows
        ? <div key={i} className="flex justify-center gap-1.5">{t.split(' ').map((x, k) => <Term key={k} t={x} />)}</div>
        : <Fragment key={i}>{i > 0 && gaps && <span className="min-w-6 text-center font-mono text-[11px] font-black text-[#2349b3]">{gaps[i - 1]}</span>}<Term t={t} /></Fragment>))}
    </div>
  );
}
const Term = ({ t }: { t: string }) => <span className={`flex h-10 min-w-10 items-center justify-center rounded-lg border px-2 font-mono text-[15px] font-black ${t === '?' ? 'border-2 border-dashed border-[#2f5bd3] text-[#2349b3]' : 'border-black/15 bg-white'}`}>{t}</span>;
