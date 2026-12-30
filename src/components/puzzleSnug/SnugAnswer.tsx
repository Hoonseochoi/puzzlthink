"use client";

// 퍼즐 스너그 대결, over: my board next to the answer, the pieces that sat in the wrong place outlined and crossed.
// Two small boards rather than one over the other: a misplaced piece covers cells of several answer pieces.
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { isLetter, placeCells, replay, type Letter, type Step } from '@/lib/snug';
import type { BattleSeat } from '@/lib/snugApi';
import { BoardPicture } from './SnugArt';

const RED = '#ff4d66';

/** The cells each loose piece covers in a filled board string. */
const cellsIn = (fill: string, p: string) => { const out: number[] = []; for (let i = 0; i < fill.length; i++) if (fill[i] === p) out.push(i); return out; };

/** The board string with the pieces a log leaves on it, and whether that is the whole board. */
function boardOf(board: string, pieces: string, steps: Step[]): { fill: string; solved: boolean } {
  const n = Math.round(Math.sqrt(board.length)), end = replay(board, pieces, steps), out = board.split('');
  for (const [p, v] of Object.entries(end?.placed ?? {})) if (v) for (const i of placeCells(n, p as Letter, v.o, v.r, v.c) ?? []) out[i] = p;
  return { fill: out.join(''), solved: !!end?.solved };
}

/** A misplaced piece: a dashed outline round it and an ✕ on it, in the board picture's units. */
function WrongPiece({ cells, n, cell }: { cells: number[]; n: number; cell: number }) {
  const on = new Set(cells);
  const d = cells.map((i) => {
    const r = Math.floor(i / n), c = i % n, x = c * cell, y = r * cell;
    return `${r > 0 && on.has(i - n) ? '' : `M${x} ${y}h${cell}`}${on.has(i + n) ? '' : `M${x} ${y + cell}h${cell}`}${c > 0 && on.has(i - 1) ? '' : `M${x} ${y}v${cell}`}${c < n - 1 && on.has(i + 1) ? '' : `M${x + cell} ${y}v${cell}`}`;
  }).join('');
  const mid = cells[Math.floor(cells.length / 2)], x = ((mid % n) + 0.5) * cell, y = (Math.floor(mid / n) + 0.5) * cell, s = cell * 0.14;
  return (
    <g data-answer="wrong">
      {cells.map((i) => <rect key={i} x={(i % n) * cell} y={Math.floor(i / n) * cell} width={cell} height={cell} fill={RED} opacity={0.2} />)}
      <path d={d} fill="none" stroke="#ffffff" strokeWidth={cell * 0.13} strokeLinecap="round" />
      <path d={d} fill="none" stroke={RED} strokeWidth={cell * 0.09} strokeDasharray={`${cell * 0.2} ${cell * 0.13}`} />
      <circle cx={x} cy={y} r={cell * 0.3} fill={RED} stroke="#ffffff" strokeWidth={cell * 0.06} />
      <path d={`M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`} stroke="#ffffff" strokeWidth={cell * 0.09} strokeLinecap="round" />
    </g>
  );
}

export type SnugCheck = { fill: string; wrong: Letter[]; left: Letter[]; touched: boolean; done: boolean };

/** The answer (a finisher's board; if nobody finished, solved here) and my last board against it. */
export function useSnugAnswer(replayed: { board: string; pieces: string; logs: Record<string, Step[]> } | null, seats: BattleSeat[], mySeat: number | null): { answer: string; mine: SnugCheck } | null {
  const found = useMemo(() => {
    if (!replayed) return null;
    for (const s of seats) {
      if (s.ms === null) continue;
      const b = boardOf(replayed.board, replayed.pieces, replayed.logs[String(s.seat)] ?? []);
      if (b.solved) return b.fill;
    }
    return null;
  }, [replayed, seats]);
  const [own, setOwn] = useState<{ board: string; fill: string | null } | null>(null);
  const need = replayed && !found ? replayed : null;
  useEffect(() => {
    if (!need) return;
    let gone = false;
    void import('@/lib/snugSolve').then(({ solveSnug }) => { if (!gone) setOwn({ board: need.board, fill: solveSnug(need.board, need.pieces) }); }).catch(() => { /* no answer to show: the replay is still there */ });
    return () => { gone = true; };
  }, [need]);
  const answer = found ?? (own && own.board === replayed?.board ? own.fill : null);
  return useMemo(() => {
    if (!replayed || !answer) return null;
    const { fill, solved } = boardOf(replayed.board, replayed.pieces, mySeat === null ? [] : replayed.logs[String(mySeat)] ?? []);
    const wrong: Letter[] = [], left: Letter[] = [];
    let put = 0;
    for (const p of replayed.pieces) {
      if (!isLetter(p)) continue;
      const at = cellsIn(fill, p);
      if (!at.length) { left.push(p); continue; }
      put += 1;
      if (!solved && at.join() !== cellsIn(answer, p).join()) wrong.push(p);
    }
    return { answer, mine: { fill, wrong, left, touched: put > 0, done: solved } };
  }, [replayed, answer, mySeat]);
}

/** `id` keeps the pictures' gradient ids apart: the room draws the card twice, one for phones and one for wide screens. */
export default function SnugAnswer({ id, board, answer, mine, className = '' }: { id: string; board: string; answer: string; mine: SnugCheck; className?: string }) {
  const t = useTranslations('AnswerCheck');
  const n = Math.round(Math.sqrt(board.length));
  const cap = 'px-1 pb-1 text-[12px] font-black text-white';
  return (
    <section data-testid="snug-answer" className={`ps-rise rounded-[24px] border border-white/10 bg-[#0a0d2c]/80 p-3 sm:p-4 ${className}`} aria-label={t(mine.touched ? 'title' : 'titleAnswer')}>
      <h3 className="mb-2.5 text-[15px] font-black tracking-[-0.02em] text-white">{t(mine.touched ? 'title' : 'titleAnswer')}</h3>
      <div className={mine.touched ? 'grid grid-cols-2 gap-2' : 'mx-auto max-w-[300px]'}>
        {mine.touched && (
          <figure className="rounded-2xl border border-[#b49bff]/45 bg-[#070a24] p-1.5">
            <figcaption className={cap}>{t('myBoard')}</figcaption>
            <BoardPicture board={board} n={n} fill={mine.fill} gid={`psam${id}`} cell={40} pad={6} className="block h-auto w-full">
              {mine.wrong.map((p) => <WrongPiece key={p} cells={cellsIn(mine.fill, p)} n={n} cell={40} />)}
            </BoardPicture>
          </figure>
        )}
        <figure className="rounded-2xl border border-white/10 bg-[#070a24] p-1.5">
          {mine.touched && <figcaption className={cap}>{t('answerBoard')}</figcaption>}
          <BoardPicture board={board} n={n} fill={answer} gid={`psaa${id}`} cell={40} pad={6} className="block h-auto w-full" />
        </figure>
      </div>
      {mine.touched && (
        <p role="status" className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 break-keep text-[12.5px] font-black leading-5">
          {mine.wrong.length > 0
            ? <span className="flex items-center gap-1.5 text-[#ff9db0]"><i aria-hidden className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4d66] text-white"><X size={11} strokeWidth={4} /></i>{t('piecesWrong', { n: mine.wrong.length })}</span>
            : <span className="text-[#7ee2ae]">{t('piecesNoneWrong')}</span>}
          {mine.left.length > 0 && <span className="text-white/75">{t('piecesLeft', { n: mine.left.length })}</span>}
        </p>
      )}
    </section>
  );
}
