"use client";

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Volume2, VolumeX } from 'lucide-react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { WHITE, feedback, isSolved } from '@/lib/lightup';
import type { LightUpBoard as Board } from '@/lib/logicPuzzles';
import { logicSoundOn, playLogicChime, playLogicTok, setLogicSound } from '@/lib/gameAudio';
import { GhostStone, LEFT_OPACITY, LeftRing, WrongCell } from './AnswerMarks';
import { StoneDefs, StoneFace } from './StoneFace';

/** 라이트업's accent: the lamp light on lit cells and the ring of a number that has all its bulbs. */
export const LAMP = '#ffd45e';
const RED = '#ff4d5e';
const DARK = '#1c2030';
const DARK_ALT = '#191c2b';
const WALL_FILL = '#07080c';
const EDGE = '#0b0c12';

/**
 * The 라이트업 board. White cells are dark tiles; bulbs are PUZZLTHINK stones with a lamp glow. A bulb lights its row
 * and column up to a black cell, and lit tiles turn warm. Tap a white cell to cycle bulb → dot (no bulb here) → empty;
 * drag from a dot or an empty cell to paint the same across cells that were like it. Two bulbs that light each other
 * frown with a red ring and the light between them turns red; a number with too many bulbs (or too few free cells
 * left) turns red, and a number with exactly its bulbs gets a lamp ring. Everything smiles once the board is solved.
 * `onMarks` gets [cell, value] pairs with a gesture id (one undo step per tap or drag).
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function LightUpBoard({ board, marks, onMarks, readOnly = false, solved = false, showAnswer = false, embedded = false, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean;
  /** The screen around it plays the sound and shows the switch (see gameAudio.setLogicSoundHost). */
  embedded?: boolean;
  check?: AnswerCheck | null;
}) {
  const t = useTranslations('Logic');
  const n = board.size;
  const prefix = `lu${useId().replace(/[:«»]/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const live = useRef(marks);
  useEffect(() => { live.current = marks; }, [marks]);
  const gestures = useRef(0);
  const press = useRef<{ from: number; value: number; last: number; gesture: number } | null>(null);
  const [sound, setSound] = useState(true);
  useEffect(() => { setSound(logicSoundOn()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- read the saved choice once
  const shown = showAnswer ? board.answer : marks;
  const puzzle = useMemo(() => ({ size: n, cells: board.cells }), [n, board.cells]);
  const { lit, clash, bad, done } = useMemo(() => feedback(puzzle, shown), [puzzle, shown]);

  // Light between two bulbs that see each other: red.
  const redLight = useMemo(() => {
    const out = new Set<number>();
    for (const a of clash) {
      const ra = Math.floor(a / n), ca = a % n;
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const run = [a];
        for (let r = ra + dr, c = ca + dc; r < n && c < n && board.cells[r * n + c] === WHITE; r += dr, c += dc) {
          run.push(r * n + c);
          if (shown[r * n + c] === 1) { run.forEach((i) => out.add(i)); break; }
        }
      }
    }
    return out;
  }, [clash, n, board.cells, shown]);

  // A chime each time another number gets exactly its bulbs, and a bigger one when the board is solved.
  const doneCount = done.size;
  const doneRef = useRef(doneCount);
  useEffect(() => {
    if (!readOnly && doneCount > doneRef.current && bad.size === 0 && clash.size === 0) playLogicChime('ding');
    doneRef.current = doneCount;
  }, [doneCount, bad, clash, readOnly]);
  const wasSolved = useRef(solved);
  useEffect(() => { if (solved && !wasSolved.current && !showAnswer) playLogicChime('cheer'); wasSolved.current = solved; }, [solved, showAnswer]);

  const cellAt = (e: React.PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - box.left) / box.width) * n), r = Math.floor(((e.clientY - box.top) / box.height) * n);
    return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
  };

  const send = (out: [number, number][], gesture: number) => {
    if (!out.length) return;
    const v = out[0][1];
    playLogicTok(v === 1 ? 0 : v === 2 ? 2 : 1, v === 0);
    onMarks?.(out, gesture);
  };

  const onDown = (e: React.PointerEvent) => {
    if (readOnly) return;
    const cell = cellAt(e);
    if (cell < 0 || board.cells[cell] !== WHITE) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
    const from = live.current[cell];
    const value = from === 0 ? 1 : from === 1 ? 2 : 0;
    press.current = { from, value, last: cell, gesture: ++gestures.current };
    send([[cell, value]], press.current.gesture);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = press.current;
    if (!d || readOnly || d.value === 1) return; // a drag paints dots or clears; bulbs go one tap at a time
    const cell = cellAt(e);
    if (cell < 0 || cell === d.last) return;
    d.last = cell;
    if (board.cells[cell] !== WHITE || live.current[cell] !== d.from) return;
    send([[cell, d.value]], d.gesture);
  };
  const onUp = () => { press.current = null; };

  const allHappy = solved || showAnswer || (!readOnly && isSolved(puzzle, marks));

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,calc(100svh-300px))] lg:max-w-[min(100%,calc(100svh-250px))]">
      <svg
        ref={svgRef} viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} role="img" aria-label="board" data-testid="lightup-board" data-size={n} data-seed={board.seed}
        className={`block aspect-square w-full touch-none select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45)] ${readOnly ? '' : 'cursor-pointer'}`}
        style={{ background: EDGE }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      >
        <StoneDefs prefix={prefix} />
        <defs>
          <radialGradient id={`${prefix}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={LAMP} stopOpacity={0.75} />
            <stop offset="55%" stopColor={LAMP} stopOpacity={0.22} />
            <stop offset="100%" stopColor={LAMP} stopOpacity={0} />
          </radialGradient>
        </defs>
        {board.cells.map((v, cell) => {
          const r = Math.floor(cell / n), c = cell % n;
          if (v !== WHITE) return <rect key={`c${cell}`} x={c} y={r} width={1} height={1} fill={WALL_FILL} data-cell={cell} data-wall={v} />;
          return (
            <g key={`c${cell}`} data-cell={cell} data-lit={lit[cell] ? 1 : 0}>
              <rect x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? DARK_ALT : DARK} />
              {lit[cell] ? <rect x={c} y={r} width={1} height={1} fill={redLight.has(cell) && !showAnswer ? RED : LAMP} opacity={redLight.has(cell) && !showAnswer ? 0.36 : allHappy ? 0.42 : 0.32} /> : null}
            </g>
          );
        })}
        {Array.from({ length: n - 1 }, (_, i) => (
          <g key={`g${i}`} stroke="rgba(0,0,0,.4)" strokeWidth={0.025}>
            <line x1={i + 1} y1={0} x2={i + 1} y2={n} />
            <line x1={0} y1={i + 1} x2={n} y2={i + 1} />
          </g>
        ))}
        <rect x={0} y={0} width={n} height={n} fill="none" stroke={EDGE} strokeWidth={0.12} />
        {/* Black cells: a slab with a soft top edge, its number in white (lamp ring when full, red when broken). */}
        {board.cells.map((v, cell) => {
          if (v === WHITE) return null;
          const x = cell % n, y = Math.floor(cell / n), cx = x + 0.5, cy = y + 0.5;
          const broken = !showAnswer && bad.has(cell), full = done.has(cell);
          return (
            <g key={`w${cell}`} pointerEvents="none">
              <rect x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.12} fill="#14161e" stroke="rgba(255,255,255,.07)" strokeWidth={0.03} />
              {v >= 0 && <>
                {(broken || full) && <circle cx={cx} cy={cy} r={0.34} fill="none" stroke={broken ? RED : LAMP} strokeWidth={0.05} opacity={0.95} />}
                <text x={cx} y={cy + 0.15} textAnchor="middle" fontSize={0.44} fontWeight={900} fill={broken ? RED : full ? LAMP : '#f2f3f7'} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
              </>}
            </g>
          );
        })}
        {/* Bulbs and dots. */}
        {shown.map((m, cell) => {
          if (board.cells[cell] !== WHITE || (m !== 1 && m !== 2)) return null;
          const cx = (cell % n) + 0.5, cy = Math.floor(cell / n) + 0.5;
          if (m === 2) return showAnswer ? null : <circle key={`d${cell}`} cx={cx} cy={cy} r={0.08} fill="rgba(255,255,255,.55)" pointerEvents="none" />;
          const worried = !showAnswer && clash.has(cell);
          const left = check?.left.has(cell), missed = showAnswer && !check && marks[cell] !== 1;
          return (
            <g key={`b${cell}`} pointerEvents="none" opacity={left ? LEFT_OPACITY : undefined}>
              {left && <LeftRing cx={cx} cy={cy} r={0.43} color="#ffffff" />}
              <circle cx={cx} cy={cy} r={0.56} fill={`url(#${prefix}-glow)`} />
              {missed && <circle cx={cx} cy={cy} r={0.45} fill="none" stroke={LAMP} strokeWidth={0.06} strokeDasharray="0.12 0.08" />}
              <StoneFace prefix={prefix} kind="white" cx={cx} cy={cy} r={0.34} mood={worried ? 'worried' : allHappy && !left ? 'happy' : 'idle'} />
            </g>
          );
        })}
        {/* After a match: my right dots stay, my wrong bulbs and dots are boxed. */}
        {check && marks.map((m, cell) => (m === 2 && !check.wrong.has(cell) ? <circle key={`o${cell}`} cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.5} r={0.08} fill="rgba(255,255,255,.55)" pointerEvents="none" /> : null))}
        {check && [...check.wrong].map((cell) => {
          const x = cell % n, y = Math.floor(cell / n), mine = marks[cell] === 1;
          return <g key={`w${cell}`}>{mine && <GhostStone prefix={prefix} kind="white" cx={x + 0.5} cy={y + 0.5} r={0.31} />}<WrongCell x={x} y={y} was={mine ? undefined : 'dot'} /></g>;
        })}
      </svg>
      {!readOnly && !embedded && (
        <button type="button" onClick={() => { setLogicSound(!sound); setSound(!sound); }} aria-label={t(sound ? 'vs_soundOff' : 'vs_soundOn')} aria-pressed={sound}
          className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white/60 ring-1 ring-white/15">
          {sound ? <Volume2 size={13} /> : <VolumeX size={13} />}
        </button>
      )}
    </div>
  );
}
