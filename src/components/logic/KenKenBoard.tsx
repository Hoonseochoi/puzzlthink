"use client";

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eraser, PencilLine, Volume2, VolumeX } from 'lucide-react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { cageIndex, cageLabel, feedback, isSolved } from '@/lib/kenken';
import type { KenKenBoard as Board } from '@/lib/logicPuzzles';
import { logicSoundOn, playLogicChime, playLogicTok, setLogicSound } from '@/lib/gameAudio';
import { LEFT_OPACITY, LeftRing, WrongCell } from './AnswerMarks';
import { StoneDefs } from './StoneFace';
import { NumberStone } from './NuriStone';

/** 켄켄's accent: the selected cell, the cage labels and the ring on a cage that makes its target. */
export const KENKEN_LEMON = '#f2e14a';
const TILE = '#2a2819';
const TILE_ALT = '#26241a';
const EDGE = '#14130c';
const WALL = '#d9cd62';

/**
 * The 켄켄 board: cages with their target in the corner; the player puts a white number stone in every cell.
 * Tap a cell to select it, then a number on the pad (or type it; arrows move, Backspace clears). 메모 mode keeps small
 * candidate notes in the cell instead (on this page only; they are not moves). Numbers repeated in a row or column and
 * cages that miss their target frown; a cage that makes its target smiles with a lemon ring.
 * `onMarks` gets [cell, value] pairs with a gesture id (one undo step per input).
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function KenKenBoard({ board, marks, onMarks, readOnly = false, solved = false, showAnswer = false, embedded = false, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean;
  /** The screen around it plays the sound and shows the switch (see gameAudio.setLogicSoundHost). */
  embedded?: boolean;
  check?: AnswerCheck | null;
}) {
  const t = useTranslations('Logic');
  const n = board.size;
  const prefix = `kk${useId().replace(/[:«»]/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const gestures = useRef(0);
  const [sel, setSel] = useState<number | null>(null);
  const [memo, setMemo] = useState(false);
  const [notes, setNotes] = useState<Record<number, number>>({});
  const [sound, setSound] = useState(true);
  useEffect(() => { setSound(logicSoundOn()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- read the saved choice once
  // A new board: no selection, no notes.
  useEffect(() => { setSel(null); setNotes({}); }, [board]); // eslint-disable-line react-hooks/set-state-in-effect -- reset per board
  const shown = showAnswer ? board.answer : marks;
  const of = useMemo(() => cageIndex({ size: n, cages: board.cages }), [board, n]);
  const { dup, badCage, doneCage } = useMemo(() => feedback({ size: n, cages: board.cages }, shown), [board, shown, n]);

  // A chime when a cage is made, and a bigger one when the board is solved (only for the player's own moves).
  const doneCount = useRef(doneCage.size);
  useEffect(() => {
    if (!readOnly && doneCage.size > doneCount.current) playLogicChime('ding');
    doneCount.current = doneCage.size;
  }, [doneCage, readOnly]);
  const wasSolved = useRef(solved);
  useEffect(() => { if (solved && !wasSolved.current && !showAnswer) playLogicChime('cheer'); wasSolved.current = solved; }, [solved, showAnswer]);

  const put = (value: number) => {
    if (readOnly || sel === null) return;
    if (memo && value > 0) {
      setNotes((m) => ({ ...m, [sel]: (m[sel] ?? 0) ^ (1 << value) }));
      playLogicTok(2, false);
      return;
    }
    if (memo && value === 0) { setNotes((m) => ({ ...m, [sel]: 0 })); }
    if (marks[sel] === value) return;
    playLogicTok(value ? 0 : 1, value === 0);
    onMarks?.([[sel, value]], ++gestures.current);
  };

  const onDown = (e: React.PointerEvent) => {
    if (readOnly) return;
    const box = svgRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - box.left) / box.width) * n), r = Math.floor(((e.clientY - box.top) / box.height) * n);
    if (r >= 0 && r < n && c >= 0 && c < n) setSel(r * n + c);
  };

  // Keyboard: digits, Backspace / Delete / 0, arrows; M toggles notes.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      if (readOnly || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) { e.preventDefault(); put(Number(e.key)); return; }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); put(0); return; }
      if (e.key === 'm' || e.key === 'M') { setMemo((v) => !v); return; }
      const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (move[e.key]) {
        e.preventDefault();
        setSel((s) => {
          if (s === null) return 0;
          const r = Math.min(n - 1, Math.max(0, Math.floor(s / n) + move[e.key][0])), c = Math.min(n - 1, Math.max(0, (s % n) + move[e.key][1]));
          return r * n + c;
        });
      }
    };
  });
  useEffect(() => {
    if (readOnly) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [readOnly]);

  const allHappy = solved || showAnswer || (!readOnly && isSolved({ size: n, cages: board.cages }, marks));
  // Cage walls: a thick line wherever two side-by-side cells are in different cages.
  const walls = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (c < n - 1 && of[i] !== of[i + 1]) out.push([c + 1, r, c + 1, r + 1]);
      if (r < n - 1 && of[i] !== of[i + n]) out.push([c, r + 1, c + 1, r + 1]);
    }
    return out;
  }, [of, n]);
  // 8×8 and up (퍼즐의 탑 only): the cells are small on a phone, so the cage labels take a little more of each cell.
  const labelSize = n >= 8 ? 0.24 : n >= 6 ? 0.2 : 0.22;

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,calc(100svh-360px))] lg:max-w-[min(100%,calc(100svh-300px))]">
      <svg
        ref={svgRef} viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} role="img" aria-label="board" data-testid="kenken-board" data-size={n} data-seed={board.seed}
        className={`block aspect-square w-full touch-none select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45)] ${readOnly ? '' : 'cursor-pointer'}`}
        style={{ background: EDGE }}
        onPointerDown={onDown}
      >
        <StoneDefs prefix={prefix} />
        {Array.from({ length: n * n }, (_, cell) => {
          const r = Math.floor(cell / n), c = cell % n, k = of[cell];
          const tint = !showAnswer && badCage.has(k) ? 'rgba(255,77,94,.16)' : doneCage.has(k) || allHappy ? 'rgba(242,225,74,.10)' : null;
          return (
            <g key={`c${cell}`}>
              <rect x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? TILE_ALT : TILE} data-cell={cell} />
              {tint && <rect x={c} y={r} width={1} height={1} fill={tint} pointerEvents="none" />}
            </g>
          );
        })}
        {Array.from({ length: n - 1 }, (_, i) => (
          <g key={`g${i}`} stroke="rgba(255,255,255,.07)" strokeWidth={0.02}>
            <line x1={i + 1} y1={0} x2={i + 1} y2={n} />
            <line x1={0} y1={i + 1} x2={n} y2={i + 1} />
          </g>
        ))}
        {sel !== null && !readOnly && (
          <rect x={(sel % n) + 0.05} y={Math.floor(sel / n) + 0.05} width={0.9} height={0.9} rx={0.1} fill="rgba(242,225,74,.14)" stroke={KENKEN_LEMON} strokeWidth={0.05} pointerEvents="none" />
        )}
        <g stroke={WALL} strokeWidth={0.06} strokeLinecap="round" opacity={0.85}>
          {walls.map(([x1, y1, x2, y2], k) => <line key={`w${k}`} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </g>
        <rect x={0} y={0} width={n} height={n} fill="none" stroke={WALL} strokeWidth={0.1} opacity={0.9} />
        {board.cages.map((cage, k) => {
          const first = cage.cells[0];
          return (
            <text key={`l${k}`} x={(first % n) + 0.07} y={Math.floor(first / n) + 0.07 + labelSize * 0.85} fontSize={labelSize} fontWeight={900}
              fill={!showAnswer && badCage.has(k) ? '#ff6b78' : KENKEN_LEMON} fontFamily="ui-rounded, system-ui, sans-serif" pointerEvents="none" data-cage={cageLabel(cage)}>
              {cageLabel(cage)}
            </text>
          );
        })}
        {/* Notes (this page only). */}
        {!showAnswer && Object.entries(notes).map(([key, mask]) => {
          const cell = Number(key);
          if (!mask || shown[cell]) return null;
          const cols = n <= 4 ? 2 : 3, r0 = Math.floor(cell / n), c0 = cell % n;
          return Array.from({ length: n }, (_, j) => j + 1).filter((v) => mask & (1 << v)).map((v) => (
            <text key={`m${cell}-${v}`} x={c0 + 0.27 + ((v - 1) % cols) * (0.56 / (cols - 1))} y={r0 + 0.47 + Math.floor((v - 1) / cols) * 0.22} textAnchor="middle"
              fontSize={0.17} fontWeight={800} fill="rgba(255,255,255,.55)" fontFamily="ui-rounded, system-ui, sans-serif" pointerEvents="none">{v}</text>
          ));
        })}
        {shown.map((v, cell) => {
          if (!v) return null;
          const k = of[cell], wrong = !showAnswer && (dup.has(cell) || badCage.has(k));
          const left = check?.left.has(cell), missed = showAnswer && !check && marks[cell] !== v;
          return (
            <g key={`v${cell}`} pointerEvents="none" opacity={left ? LEFT_OPACITY : undefined}>
              {left && <LeftRing cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.58} r={0.37} color={KENKEN_LEMON} />}
              {missed && <circle cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.58} r={0.38} fill="none" stroke={KENKEN_LEMON} strokeWidth={0.05} />}
              <NumberStone prefix={prefix} cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.58} r={0.31} value={v} ring={KENKEN_LEMON} ink="#2a2400"
                mood={wrong ? 'worried' : !left && (allHappy || doneCage.has(k)) ? 'happy' : 'idle'} />
            </g>
          );
        })}
        {check && [...check.wrong].map((cell) => <WrongCell key={`w${cell}`} x={cell % n} y={Math.floor(cell / n)} was={marks[cell]} />)}
      </svg>
      {!readOnly && (
        <>
          {/* 7+ numbers (퍼즐의 탑 boards) share one row on a phone instead of wrapping. */}
          <div className="mt-3 flex flex-wrap items-stretch justify-center gap-1.5" data-testid="kenken-pad">
            {Array.from({ length: n }, (_, j) => j + 1).map((v) => (
              <button key={v} type="button" onClick={() => put(v)} disabled={sel === null} aria-label={String(v)}
                className={`h-12 ${n >= 7 ? 'min-w-0' : 'min-w-11'} flex-1 rounded-xl text-xl font-black transition disabled:opacity-40 ${memo ? 'bg-white/5 text-[#f2e14a] ring-1 ring-[#f2e14a]/50' : 'bg-white/10 text-white hover:bg-white/15'}`}>
                {v}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex gap-1.5">
            <button type="button" onClick={() => put(0)} disabled={sel === null}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/5 text-sm font-bold text-white/75 disabled:opacity-40">
              <Eraser size={15} />{t('kenkenErase')}
            </button>
            <button type="button" onClick={() => setMemo((v) => !v)} aria-pressed={memo}
              className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold ${memo ? 'bg-[#f2e14a] text-[#2a2400]' : 'bg-white/5 text-white/75'}`}>
              <PencilLine size={15} />{t('kenkenMemo')}
            </button>
          </div>
          {!embedded && <button type="button" onClick={() => { setLogicSound(!sound); setSound(!sound); }} aria-label={t(sound ? 'vs_soundOff' : 'vs_soundOn')} aria-pressed={sound}
            className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white/60 ring-1 ring-white/15">
            {sound ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>}
        </>
      )}
    </div>
  );
}
