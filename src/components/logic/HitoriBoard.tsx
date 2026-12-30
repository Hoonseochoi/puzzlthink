"use client";

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Volume2, VolumeX } from 'lucide-react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { feedback, isSolved } from '@/lib/hitori';
import type { HitoriBoard as Board } from '@/lib/logicPuzzles';
import { logicSoundOn, playLogicChime, playLogicTok, setLogicSound } from '@/lib/gameAudio';
import { LeftRing, WrongCell } from './AnswerMarks';
import { StoneDefs, StoneFace } from './StoneFace';
import { NumberStone } from './NuriStone';

/** 히토리's accent: the ring on a kept number and the mark under a number still repeated. */
export const HITORI_ORCHID = '#d977ff';
const TILE = '#2b2234';
const TILE_ALT = '#261e2f';
const EDGE = '#150f1b';

/**
 * The 히토리 board: every cell is a white number stone. The player covers repeats with black stones and rings the
 * numbers that stay. Tap a cell to cycle stone → ring → empty; drag from it to paint the same across cells that were
 * like it. A covered number shows faintly on its stone. Numbers still repeated in their row or column get an orchid
 * bar; touching stones, rings sharing a number, and stones that wall off part of the board frown. Kept numbers smile
 * with an orchid ring, and everything smiles once the board is solved.
 * `onMarks` gets [cell, value] pairs with a gesture id (one undo step per tap or drag).
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function HitoriBoard({ board, marks, onMarks, readOnly = false, solved = false, showAnswer = false, embedded = false, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean;
  /** The screen around it plays the sound and shows the switch (see gameAudio.setLogicSoundHost). */
  embedded?: boolean;
  check?: AnswerCheck | null;
}) {
  const t = useTranslations('Logic');
  const n = board.size;
  const prefix = `ht${useId().replace(/[:«»]/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const live = useRef(marks);
  useEffect(() => { live.current = marks; }, [marks]);
  const gestures = useRef(0);
  const press = useRef<{ from: number; value: number; last: number; gesture: number } | null>(null);
  const [sound, setSound] = useState(true);
  useEffect(() => { setSound(logicSoundOn()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- read the saved choice once
  const shown = showAnswer ? board.answer : marks;
  const { bad, dup } = useMemo(() => feedback({ size: n, grid: board.grid }, shown), [board, shown, n]);

  // A chime when a row or column has no repeat left for the first time, and a bigger one when the board is solved.
  const clearLines = useMemo(() => {
    let k = 0;
    for (let line = 0; line < 2 * n; line++) {
      let clean = true;
      for (let j = 0; j < n && clean; j++) { const cell = line < n ? line * n + j : j * n + (line - n); if (dup.has(cell)) clean = false; }
      if (clean) k++;
    }
    return k;
  }, [dup, n]);
  const lineCount = useRef(clearLines);
  useEffect(() => {
    if (!readOnly && clearLines > lineCount.current && bad.size === 0) playLogicChime('ding');
    lineCount.current = clearLines;
  }, [clearLines, bad, readOnly]);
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
    if (cell < 0) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
    const from = live.current[cell];
    const value = from === 0 ? 1 : from === 1 ? 2 : 0;
    press.current = { from, value, last: cell, gesture: ++gestures.current };
    send([[cell, value]], press.current.gesture);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = press.current;
    if (!d || readOnly) return;
    const cell = cellAt(e);
    if (cell < 0 || cell === d.last) return;
    d.last = cell;
    if (live.current[cell] !== d.from) return;
    send([[cell, d.value]], d.gesture);
  };
  const onUp = () => { press.current = null; };

  const allHappy = solved || showAnswer || (!readOnly && isSolved({ size: n, grid: board.grid }, marks));

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,calc(100svh-300px))] lg:max-w-[min(100%,calc(100svh-250px))]">
      <svg
        ref={svgRef} viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} role="img" aria-label="board" data-testid="hitori-board" data-size={n}
        className={`block aspect-square w-full touch-none select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45)] ${readOnly ? '' : 'cursor-pointer'}`}
        style={{ background: EDGE }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      >
        <StoneDefs prefix={prefix} />
        {Array.from({ length: n * n }, (_, cell) => {
          const r = Math.floor(cell / n), c = cell % n;
          return <rect key={`c${cell}`} x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? TILE_ALT : TILE} data-cell={cell} data-num={board.grid[cell]} />;
        })}
        {Array.from({ length: n - 1 }, (_, i) => (
          <g key={`g${i}`} stroke="rgba(0,0,0,.35)" strokeWidth={0.025}>
            <line x1={i + 1} y1={0} x2={i + 1} y2={n} />
            <line x1={0} y1={i + 1} x2={n} y2={i + 1} />
          </g>
        ))}
        <rect x={0} y={0} width={n} height={n} fill="none" stroke={EDGE} strokeWidth={0.12} />
        {board.grid.map((v, cell) => {
          const cx = (cell % n) + 0.5, cy = Math.floor(cell / n) + 0.5;
          const m = shown[cell];
          const worried = !showAnswer && bad.has(cell);
          if (m === 1) {
            const left = check?.left.has(cell), missed = showAnswer && !check && marks[cell] !== 1;
            return (
              <g key={`s${cell}`} pointerEvents="none" opacity={left ? 0.8 : undefined}>
                {left && <LeftRing cx={cx} cy={cy} r={0.45} color={HITORI_ORCHID} />}
                {missed && <circle cx={cx} cy={cy} r={0.46} fill="none" stroke={HITORI_ORCHID} strokeWidth={0.06} />}
                <StoneFace prefix={prefix} kind="black" cx={cx} cy={cy} r={0.4} mood={worried ? 'worried' : allHappy && !left ? 'happy' : 'idle'} />
                <text x={cx} y={cy + 0.25} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#ffffff" opacity={0.38} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
              </g>
            );
          }
          const repeated = !showAnswer && dup.has(cell);
          return (
            <g key={`n${cell}`}>
              <NumberStone prefix={prefix} cx={cx} cy={cy} value={v} ring={HITORI_ORCHID} ink={repeated ? '#8a2fb8' : '#241a2c'}
                mood={worried ? 'worried' : (check ? marks[cell] === 2 : allHappy || m === 2) ? 'happy' : 'idle'} />
              {repeated && !worried && <rect x={cx - 0.16} y={cy + 0.4} width={0.32} height={0.055} rx={0.03} fill={HITORI_ORCHID} pointerEvents="none" />}
            </g>
          );
        })}
        {check && [...check.wrong].map((cell) => <WrongCell key={`w${cell}`} x={cell % n} y={Math.floor(cell / n)} was={marks[cell] === 1 ? 'black' : 'ring'} />)}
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
