"use client";

import { useId, useMemo, useRef } from 'react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { conflicts } from '@/lib/binairo';
import type { BinairoBoard as Board } from '@/lib/logicPuzzles';
import { Carrot, SantaHat } from '@/components/xmas/XmasPieces';
import { Corona, Craters, GalaxyDefs } from '@/components/galaxy/GalaxyPieces';
import { XMAS, XMAS_FRAME } from '@/lib/xmasTheme';
import type { BoardSkin } from '@/lib/boardSkin';
import { LEFT_OPACITY, LeftRing, WrongCell } from './AnswerMarks';
import { StoneDefs, StoneFace } from './StoneFace';

/**
 * The 비나이로 board: black and white PUZZLTHINK stones on a light board. Starting stones sit on darker squares and
 * cannot change; "=" / "×" badges between cells mean same / different colour.
 * Tap a cell to cycle black → white → empty. Stones breaking a rule frown; all smile when solved.
 * `festive` draws the Christmas look, `skin` a picked one (looks only).
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function BinairoBoard({ board, marks, onMarks, readOnly = false, solved = false, festive = false, skin = null, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; festive?: boolean; skin?: BoardSkin | null; check?: AnswerCheck | null;
}) {
  const n = board.size;
  const sign = festive ? { ring: XMAS.pine, text: XMAS.pineDark } : skin ? { ring: skin.binairo.ring, text: '#17201e' } : { ring: '#3f8cff', text: '#1b56b8' };
  const cells = skin?.binairo ?? { bg: '#dfe8f5', cells: ['#f6f9fd', '#eef3fa'], fixed: '#c3d2e8' };
  const galaxy = skin?.id === 'galaxy';
  const prefix = `bn${useId().replace(/[:«»]/g, '')}`;
  const shown = check ? board.answer : marks;
  const bad = useMemo(() => conflicts({ size: n, givens: board.givens, signs: board.signs }, shown), [board, shown, n]);
  const gestures = useRef(0);

  const tap = (cell: number) => {
    if (readOnly || board.givens[cell]) return;
    const now = marks[cell];
    onMarks?.([[cell, now === 0 ? 1 : now === 1 ? 2 : 0]], ++gestures.current);
  };

  return (
    <svg
      viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} role="img" aria-label="board"
      className={`mx-auto block aspect-square w-full max-w-[min(100%,calc(100svh-300px))] touch-manipulation select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45)] lg:max-w-[min(100%,calc(100svh-250px))] ${readOnly ? '' : 'cursor-pointer'}`}
      style={{ background: cells.bg, ...(festive ? { boxShadow: XMAS_FRAME } : skin ? { boxShadow: skin.frame } : {}) }}
    >
      <StoneDefs prefix={prefix} />
      {galaxy && <GalaxyDefs prefix={prefix} />}
      {Array.from({ length: n * n }, (_, cell) => {
        const r = Math.floor(cell / n), c = cell % n;
        const fixed = board.givens[cell] !== 0;
        return (
          <rect key={`c${cell}`} x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.16}
            fill={fixed ? cells.fixed : cells.cells[(r + c) % 2]} onPointerDown={(e) => { e.preventDefault(); tap(cell); }} />
        );
      })}
      {Array.from({ length: n * n }, (_, cell) => {
        const v = shown[cell];
        if (!v) return null;
        const left = check?.left.has(cell);
        const cx = (cell % n) + 0.5, cy = Math.floor(cell / n) + 0.5;
        return (
          <g key={`s${cell}`} className={readOnly || board.givens[cell] ? undefined : 'bd-pop'} pointerEvents="none" opacity={left ? LEFT_OPACITY : undefined}>
            {left && <LeftRing cx={cx} cy={cy} r={0.41} color={sign.ring} />}
            {galaxy && !bad.has(cell) && <Corona prefix={prefix} cx={cx} cy={cy} r={0.34} kind={v === 1 ? 'black' : 'white'} />}
            <StoneFace prefix={prefix} kind={v === 1 ? 'black' : 'white'} cx={cx} cy={cy} r={0.34} mood={bad.has(cell) ? 'worried' : solved || (check && !left) ? 'happy' : 'idle'} rim={skin?.rim} ringCase={galaxy ? '#12052e' : undefined} />
            {festive && (v === 1 ? <SantaHat cx={cx} cy={cy} r={0.34} /> : <Carrot cx={cx} cy={cy} r={0.34} />)}
            {galaxy && v !== 1 && <Craters cx={cx} cy={cy} r={0.34} />}
            {board.givens[cell] !== 0 && <circle cx={cx + 0.27} cy={cy + 0.27} r={0.07} fill={sign.ring} stroke="#ffffff" strokeWidth={0.025} />}
          </g>
        );
      })}
      {check && [...check.wrong].map((cell) => <WrongCell key={`w${cell}`} x={cell % n} y={Math.floor(cell / n)} was={marks[cell] === 1 ? 'black' : 'white'} />)}
      {board.signs.map((s) => {
        const ar = Math.floor(s.a / n), ac = s.a % n, br = Math.floor(s.b / n), bc = s.b % n;
        const cx = (ac + bc) / 2 + 0.5, cy = (ar + br) / 2 + 0.5;
        return (
          <g key={`g${s.a}-${s.b}`} pointerEvents="none">
            <circle cx={cx} cy={cy} r={0.17} fill="#ffffff" stroke={sign.ring} strokeWidth={0.03} />
            <text x={cx} y={cy + 0.09} textAnchor="middle" fontSize={0.27} fontWeight={900} fill={sign.text} fontFamily="ui-rounded, system-ui, sans-serif">{s.same ? '=' : '×'}</text>
          </g>
        );
      })}
    </svg>
  );
}
