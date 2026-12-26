"use client";

// EP.3: the suspect board, the one sheet the whole case is read off. It is filled by evidence only — never by what
// somebody said — and nothing on it is ever rubbed out: a later column asks a different question of the same people.
// What it shows comes from the server as the run goes (Ep3Reveal.suspects, merged in SleeplessGame), so this file
// knows no answers: it draws the marks it is handed.
import type { CharId, Character, Suspects3 } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { SleeplessPortrait } from './Cast3';

/** The board as the run has it: the columns in order, each person's marks, and the small badges beside a face. */
export type Board3State = Required<Pick<Suspects3, 'cols' | 'marks' | 'badges' | 'lit'>>;

export const EMPTY_BOARD3: Board3State = { cols: [], marks: {}, badges: [], lit: {} };

/** Fold a reveal's piece into the board: a column or a badge with an id already there is replaced in place, marks and
 *  lit badges are added to. Nothing is ever removed. */
export function foldSuspects(prev: Board3State, next: Suspects3 | undefined): Board3State {
  if (!next) return prev;
  const cols = [...prev.cols];
  for (const c of next.cols ?? []) {
    const i = cols.findIndex((x) => x.id === c.id);
    if (i >= 0) cols[i] = c; else cols.push(c);
  }
  const badges = [...prev.badges];
  for (const b of next.badges ?? []) {
    const i = badges.findIndex((x) => x.id === b.id);
    if (i >= 0) badges[i] = b; else badges.push(b);
  }
  const marks: Board3State['marks'] = { ...prev.marks };
  for (const [who, cells] of Object.entries(next.marks ?? {})) marks[who] = { ...marks[who], ...cells };
  const lit: Board3State['lit'] = { ...prev.lit };
  for (const [who, ids] of Object.entries(next.lit ?? {})) lit[who] = [...new Set([...(lit[who] ?? []), ...ids])];
  return { cols, marks, badges, lit };
}

const MARK = { o: { text: '○', tint: '#8ff0c0' }, x: { text: '✕', tint: '#ff9a9a' } } as const;

export default function SuspectBoard3({ board, people, onWho }: {
  board: Board3State;
  /** The suspects, in the order they should be listed. */
  people: Character[];
  onWho?: (id: CharId) => void;
}) {
  const { cols, marks, badges, lit } = board;
  const filled = people.reduce((n, p) => n + cols.filter((c) => marks[p.id]?.[c.id]).length, 0);
  if (!cols.length) return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center">
      <p className="text-[12.5px] font-bold text-white/50">아직 채울 칸이 없어요. 증거를 찾으면 여기에 쌓여요.</p>
    </section>
  );
  return (
    <section data-suspect-board className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
      <div className="flex items-baseline gap-2 px-1">
        <h2 className="text-[14px] font-black">용의자 판</h2>
        <p className="text-[11px] font-bold text-white/40">증거로만 채워져요 · {filled}/{people.length * cols.length}</p>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[352px] border-separate border-spacing-y-1 text-center">
          <thead>
            <tr>
              <th className="w-[150px] text-left text-[11px] font-black text-white/45" />
              {cols.map((c) => <th key={c.id} scope="col" className="px-0.5 text-[11px] font-black text-white/55">{c.short ?? c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {people.map((p) => {
              const on = lit[p.id] ?? [];
              return (
                <tr key={p.id} data-suspect-row={p.id}>
                  <th scope="row" className="rounded-l-xl bg-white/[0.04] py-1.5 pl-1.5 pr-1 text-left align-middle">
                    <button type="button" disabled={!onWho} onClick={() => { if (!onWho) return; play('tap'); onWho(p.id); }} className="ms-press flex w-full flex-col items-start gap-1 text-left">
                      <span className="flex w-full items-center gap-2">
                        <SleeplessPortrait id={p.id} size={44} />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-black">{p.name}</span>
                      </span>
                      {!!badges.length && <span className="flex w-full gap-0.5">
                        {badges.map((b) => <span key={b.id} title={b.label} data-badge={on.includes(b.id) ? b.id : undefined}
                          className={`whitespace-nowrap rounded px-1 text-[9px] font-black leading-[15px] ${on.includes(b.id) ? 'bg-[#ffd56a] text-[#1d160f]' : 'bg-white/[0.07] text-white/25'}`}>{b.label}</span>)}
                      </span>}
                    </button>
                  </th>
                  {cols.map((c, i) => {
                    const m = marks[p.id]?.[c.id];
                    const k = m ? MARK[m] : null;
                    return <td key={c.id} data-cell={`${p.id}:${c.id}`} className={`bg-white/[0.04] align-middle text-[15px] font-black ${i === cols.length - 1 ? 'rounded-r-xl' : ''}`}
                      style={k ? { color: k.tint } : undefined}>{k ? k.text : <span className="text-white/15">·</span>}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!!badges.length && <p className="mt-2 px-1 text-[10.5px] font-bold leading-4 text-white/35">
        {badges.map((b) => b.label).join(' · ')} — 얼굴 옆 표도 증거로만 켜져요.
      </p>}
    </section>
  );
}
