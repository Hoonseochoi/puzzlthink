"use client";

// EP.3: the suspect board, the one sheet the whole case is read off. The COLUMNS come from the run as evidence raises
// each question (Ep3Reveal.suspects, merged in SleeplessGame), but every ○ and ✕ in them is the player's own tap: the
// game used to fill them in, which meant it crossed people off before the player had reasoned anything. A tap cycles
// ○ → ✕ → blank, and the badges beside a face work the same way. Nothing is checked until the warrant is filed.
// This file knows no answers either way: it draws the columns it is handed and the marks the player made.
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

export default function SuspectBoard3({ board, people, onWho, onMark, onBadge }: {
  board: Board3State;
  /** The suspects, in the order they should be listed. */
  people: Character[];
  onWho?: (id: CharId) => void;
  /** A cell was tapped: the next mark, or null to rub it out. */
  onMark?: (who: CharId, col: string, mark: 'o' | 'x' | null) => void;
  /** A badge beside a face was tapped. */
  onBadge?: (who: CharId, badge: string, on: boolean) => void;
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
        <p className="text-[11px] font-bold text-white/40">{onMark ? '눌러서 직접 채워요' : '증거로만 채워져요'} · {filled}/{people.length * cols.length}</p>
      </div>
      <div className="mt-2 overflow-x-auto">
        {/* the width the columns need, not a fixed one: with only a couple of columns a fixed 352px pushed the
            last header past the right edge and clipped it. */}
        <table className="w-full border-separate border-spacing-y-1 text-center" style={{ minWidth: 150 + cols.length * 40 }}>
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
                    <div className="flex w-full flex-col items-start gap-1">
                      <button type="button" disabled={!onWho} onClick={() => { if (!onWho) return; play('tap'); onWho(p.id); }} className="ms-press flex w-full items-center gap-2 text-left">
                        <SleeplessPortrait id={p.id} size={44} />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-black">{p.name}</span>
                      </button>
                      {!!badges.length && <span className="flex w-full gap-0.5">
                        {badges.map((b) => {
                          const isOn = on.includes(b.id);
                          const cls = `whitespace-nowrap rounded px-1 text-[9px] font-black leading-[15px] ${isOn ? 'bg-[#ffd56a] text-[#1d160f]' : 'bg-white/[0.07] text-white/25'}`;
                          if (!onBadge) return <span key={b.id} title={b.label} data-badge={isOn ? b.id : undefined} className={cls}>{b.label}</span>;
                          return <button key={b.id} type="button" title={b.label} data-badge={isOn ? b.id : undefined} data-badge-btn={`${p.id}:${b.id}`}
                            aria-pressed={isOn} aria-label={`${p.name} ${b.label}`} onClick={() => { play('tap'); onBadge(p.id, b.id, !isOn); }}
                            className={`ms-press ${cls}`}>{b.label}</button>;
                        })}
                      </span>}
                    </div>
                  </th>
                  {cols.map((c, i) => {
                    const m = marks[p.id]?.[c.id];
                    const k = m ? MARK[m] : null;
                    const body = k ? k.text : <span className="text-white/15">·</span>;
                    return <td key={c.id} data-cell={`${p.id}:${c.id}`} className={`bg-white/[0.04] p-0 align-middle text-[15px] font-black ${i === cols.length - 1 ? 'rounded-r-xl' : ''}`}
                      style={k ? { color: k.tint } : undefined}>
                      {onMark
                        ? <button type="button" data-mark={`${p.id}:${c.id}`} aria-label={`${p.name} · ${c.label}`}
                            onClick={() => { play('tap'); onMark(p.id, c.id, m === 'o' ? 'x' : m === 'x' ? null : 'o'); }}
                            className="ms-press grid h-11 w-full place-items-center">{body}</button>
                        : <span className="grid h-11 w-full place-items-center">{body}</span>}
                    </td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!!badges.length && <p className="mt-2 px-1 text-[10.5px] font-bold leading-4 text-white/35">
        {badges.map((b) => b.label).join(' · ')} — {onMark ? '칸과 표를 눌러 직접 적어요. 틀려도 되고, 다시 눌러 지울 수 있어요.' : '얼굴 옆 표도 증거로만 켜져요.'}
      </p>}
    </section>
  );
}
