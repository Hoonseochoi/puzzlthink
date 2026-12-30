"use client";

import { type KeyboardEvent, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { BOARD_SIZE, coordinateLabel, type GomokuMove, type WinningLine } from '@/lib/blindGomoku';
import BlindStone from './BlindStone';
import { STONE_VARS } from './stoneArt';

const N = BOARD_SIZE;
const EDGE = 5.6; // the outer line, in percent of the board
const point = (value: number) => EDGE + value * ((100 - EDGE * 2) / (N - 1));
const cellOf = (m: { row: number; col: number }) => m.row * N + m.col;
const LINES = Array.from({ length: N }, (_, i) => i);
const STARS = [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]];
const BITS = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, far = 300 + (i % 3) * 190; return { '--x': `${Math.round(Math.cos(a) * far)}%`, '--y': `${Math.round(Math.sin(a) * far * 1.4 - 200)}%`, '--r': `${(i % 2 ? 1 : -1) * 200}deg` } as React.CSSProperties; });

/**
 * The board. While `flipped` is false the page holds no owner anywhere: stones are listed by point (never in the order they
 * were played, which would give black and white away), and the truth is only built while it is shown.
 */
export default function BlindGomokuBoard({ moves, flipped, interactive, winningLine, onPlace, aim = null, onAim, clock = false, word, hell = false }: {
  moves: GomokuMove[];
  flipped: boolean;
  interactive: boolean;
  winningLine?: WinningLine | null;
  onPlace: (row: number, col: number) => void;
  /** Two-tap placing (touch): the point aimed at. Without `onAim` a press places at once. */
  aim?: number | null;
  onAim?: (cell: number) => void;
  /** Shows five seconds running out. */
  clock?: boolean;
  /** Shouted over the board when a game ends. */
  word?: { text: string; tone: 'win' | 'loss' } | null;
  hell?: boolean;
}) {
  const names = useLocale() === 'en' ? { stone: 'stone', black: 'black', white: 'white' } : { stone: '돌', black: '흑', white: '백' };
  const last = moves.at(-1), lastCell = last ? cellOf(last) : -1;
  // Turning over starts at the last stone and spreads; stones added later (복기) turn at once.
  const [open, setOpen] = useState<{ from: number; count: number } | null>(null);
  const [turned, setTurned] = useState(false); // has been open: the blindfolds go back on
  if (flipped && !open) setOpen({ from: lastCell, count: moves.length });
  if (!flipped && open) { setOpen(null); setTurned(true); }
  const [focus, setFocus] = useState(112);
  const cells = useRef<HTMLDivElement>(null);

  const line = flipped && winningLine ? winningLine : null;
  const five = new Map<number, number>();
  if (line) {
    const dr = Math.sign(line.end.row - line.start.row), dc = Math.sign(line.end.col - line.start.col);
    for (let i = 0; i < N; i += 1) {
      const row = line.start.row + dr * i, col = line.start.col + dc * i;
      five.set(row * N + col, i);
      if (row === line.end.row && col === line.end.col) break;
    }
  }
  const stones = moves.map((m) => ({ cell: cellOf(m), row: m.row, col: m.col, owner: flipped ? m.owner : undefined })).sort((a, b) => a.cell - b.cell);
  const at = new Map(stones.map((s) => [s.cell, s]));
  const delay = (s: { row: number; col: number }) => (open && open.from >= 0 && open.count >= moves.length ? Math.min(0.42, Math.hypot(s.row - Math.floor(open.from / N), s.col - (open.from % N)) * 0.036) : 0);

  const press = (cell: number) => {
    if (!interactive || at.has(cell)) return;
    if (onAim && aim !== cell) onAim(cell);
    else onPlace(Math.floor(cell / N), cell % N);
  };
  const arrows = (event: KeyboardEvent) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    let r = Math.floor(focus / N), c = focus % N;
    // Over the stones to the next free point.
    do { r += step[0]; c += step[1]; } while (r >= 0 && r < N && c >= 0 && c < N && at.has(r * N + c));
    if (r < 0 || r >= N || c < 0 || c >= N) return;
    setFocus(r * N + c);
    (cells.current?.children[r * N + c] as HTMLElement | undefined)?.focus();
  };
  const tabStop = at.has(focus) ? LINES.flatMap((r) => LINES.map((c) => r * N + c)).find((c) => !at.has(c)) : focus;

  return (
    <div className="bg-board" data-open={flipped || undefined} data-win={line ? '' : undefined} data-hell={hell || undefined} style={STONE_VARS}>
      <svg viewBox="0 0 100 100" className="bg-lines" aria-hidden>
        {LINES.map((i) => <path key={i} d={`M${point(i)} ${EDGE}V${100 - EDGE}M${EDGE} ${point(i)}H${100 - EDGE}`} stroke="currentColor" strokeWidth={i % (N - 1) ? 0.26 : 0.5} strokeOpacity={i % (N - 1) ? 0.72 : 1} strokeLinecap="square" />)}
        {STARS.map(([r, c]) => <circle key={`${r}:${c}`} cx={point(c)} cy={point(r)} r=".72" fill="currentColor" />)}
      </svg>
      <span className="bg-lamp" />

      <div aria-hidden>
        {stones.map((s) => {
          const fresh = s.cell === lastCell && !line;
          const n = five.get(s.cell);
          return (
            <span key={s.cell} className="bg-stone" data-new={fresh && !flipped ? '' : undefined} data-five={n === undefined ? undefined : ''}
              style={{ left: `${point(s.col)}%`, top: `${point(s.row)}%`, '--d': `${delay(s).toFixed(3)}s`, '--n': n } as React.CSSProperties}>
              {fresh && !flipped && <span className="bg-puff" />}
              <span key={flipped ? 'shut' : 'on'} className="bg-turn" data-anim={flipped ? 'shut' : turned && !fresh ? 'back' : undefined}><BlindStone tie={fresh && !flipped} /></span>
              {s.owner && <span className="bg-turn" data-anim="open"><BlindStone owner={s.owner} /></span>}
              {fresh && <span className="bg-last" />}
            </span>
          );
        })}
      </div>

      {aim !== null && interactive && !at.has(aim) && (
        <div className="bg-aim" aria-hidden>
          <i style={{ left: `${point(aim % N)}%`, top: `${EDGE}%`, bottom: `${EDGE}%`, width: '1.5px', marginLeft: '-.75px' }} />
          <i style={{ top: `${point(Math.floor(aim / N))}%`, left: `${EDGE}%`, right: `${EDGE}%`, height: '1.5px', marginTop: '-.75px' }} />
          <b style={{ left: `${point(aim % N)}%`, top: `${point(Math.floor(aim / N))}%` }} />
        </div>
      )}

      <div ref={cells} className="bg-cells" data-bg-cells="" data-live={interactive || undefined} onKeyDown={arrows}>
        {LINES.flatMap((row) => LINES.map((col) => {
          const cell = row * N + col, s = at.get(cell);
          return <button key={cell} type="button" disabled={!interactive || !!s} tabIndex={cell === tabStop ? 0 : -1} onFocus={() => setFocus(cell)} onClick={() => press(cell)}
            aria-label={`${coordinateLabel(row, col)}${s ? ` ${names[s.owner ?? 'stone']}` : ''}`} />;
        }))}
      </div>

      {line && (
        <svg viewBox="0 0 100 100" className="bg-ribbon" aria-hidden>
          {([['#ff4d6d', 1.5], ['#fff6da', 0.45]] as const).map(([stroke, width]) => <line key={stroke} pathLength={100} x1={point(line.start.col)} y1={point(line.start.row)} x2={point(line.end.col)} y2={point(line.end.row)} stroke={stroke} strokeWidth={width} strokeLinecap="round" />)}
        </svg>
      )}
      {word && (
        <div className="bg-word" data-tone={word.tone} data-at={line ? (line.start.row + line.end.row > N - 1 ? 'top' : 'bottom') : undefined} aria-hidden>
          {word.tone === 'win' && BITS.map((style, i) => <i key={i} className="bg-bit" style={{ ...style, backgroundImage: `var(--bg-${i % 3 === 0 ? 'covered' : i % 3 === 1 ? 'black' : 'white'})` }} />)}
          <span>{word.text}</span>
        </div>
      )}
      {clock && <span className="bg-clock" />}
    </div>
  );
}
