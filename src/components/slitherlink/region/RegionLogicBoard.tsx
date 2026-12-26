"use client";

// A 지역대전 cell of 라이트업, 노노그램, 컬러 잇기 or 육각 슬리더링크: the game's own board and tools with undo and clear, and
// nothing else (no hints, no answer: the page never had one). Every change is kept as [mark, value, ms] for the server's
// replay (rw_board_finish). The same moves as in 퍼즐의 탑 (TowerLogicPlayer), plus carrying on from saved moves.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eraser, PaintBucket, PenLine, Trash2, Undo2, X } from 'lucide-react';
import { type LogicBoard, isFixed, markCount, solved } from '@/lib/logicPuzzles';
import type { BoardRun } from '@/lib/regionWar';
import { useUndoKey } from '@/components/slitherlink/SlitherBoard';
import NonogramBoard, { type NonoTool } from '@/components/logic/NonogramBoard';
import LightUpBoard from '@/components/logic/LightUpBoard';
import HexSlitherBoard from '@/components/logic/HexSlitherBoard';
import ColorLinkBoard from '@/components/logic/ColorLinkBoard';
import { seg } from '@/components/ui/gameUi';

export type BoardStep = [number, number, number];
type Move = { gesture: number; undo: [number, number][] };
type LineTool = 'pen' | 'eraser' | 'marker';

/** The run's puzzle as the board components take it: no seed, no answer. */
export function boardOf(run: Pick<BoardRun, 'game' | 'dots' | 'puzzle'>): LogicBoard {
  const base = { size: run.dots, seed: 0, answer: [] as number[] }, p = run.puzzle;
  if (run.game === 'lightup') return { kind: 'lightup', ...base, cells: p.cells ?? [] };
  if (run.game === 'nonogram') return { kind: 'nonogram', ...base, clues: p.clues as { rows: number[][]; cols: number[][] } };
  if (run.game === 'hexslither') return { kind: 'hexslither', ...base, clues: p.clues as number[] };
  return { kind: 'colorlink', ...base, ends: p.ends ?? [] };
}

/** `startedAt`: the performance.now() moment the server's clock started. `onSteps` gets every change with the whole log. */
export default function RegionLogicBoard({ run, startedAt, locked, initialSteps, onSteps, onSolved }: {
  run: BoardRun; startedAt: number; locked: boolean; initialSteps: BoardStep[];
  onSteps: (steps: BoardStep[]) => void; onSolved: (steps: BoardStep[], clock: number) => void;
}) {
  const t = useTranslations('Logic');
  const board = useMemo(() => boardOf(run), [run]);
  const [marks, setMarks] = useState<number[]>(() => {
    const m = new Array<number>(markCount(board)).fill(0);
    for (const [i, v] of initialSteps) if (i >= 0 && i < m.length) m[i] = v;
    return m;
  });
  const marksRef = useRef(marks);
  const stepsRef = useRef<BoardStep[]>(initialSteps.slice());
  const movesRef = useRef<Move[]>([]);
  const doneRef = useRef(false);
  const [undoCount, setUndoCount] = useState(0);
  const [tool, setTool] = useState<NonoTool>('fill');
  const [line, setLine] = useState<LineTool>('pen');
  const [confirmClear, setConfirmClear] = useState(false);
  const [solvedNow, setSolvedNow] = useState(false);
  const readOnly = locked || solvedNow;

  useEffect(() => { if (!confirmClear) return; const id = window.setTimeout(() => setConfirmClear(false), 2500); return () => window.clearTimeout(id); }, [confirmClear]);

  const apply = (changes: [number, number][], gesture: number, undoing = false) => {
    if (doneRef.current || locked) return;
    const prev = marksRef.current;
    const real = changes.filter(([i, v]) => prev[i] !== v && !isFixed(board, i));
    if (!real.length) return;
    const next = [...prev], last = stepsRef.current[stepsRef.current.length - 1];
    const at = Math.max(Math.round(performance.now() - startedAt), last ? last[2] : 0, 0);
    for (const [i, v] of real) { next[i] = v; stepsRef.current.push([i, v, at]); }
    if (!undoing) {
      const top = movesRef.current[movesRef.current.length - 1];
      const inverse = real.map(([i]) => [i, prev[i]] as [number, number]);
      // a drag sends several batches: one move, keeping each mark's value from before the drag
      if (top && top.gesture === gesture && gesture >= 0) { for (const [i, v] of inverse) if (!top.undo.some(([j]) => j === i)) top.undo.push([i, v]); }
      else movesRef.current.push({ gesture, undo: inverse });
      setUndoCount(movesRef.current.length);
    }
    marksRef.current = next;
    setMarks(next);
    onSteps(stepsRef.current);
    if (solved(board, next)) { doneRef.current = true; setSolvedNow(true); onSolved(stepsRef.current, at); }
  };
  const undo = () => {
    const move = movesRef.current.pop();
    setUndoCount(movesRef.current.length);
    if (move) apply(move.undo, -1, true);
  };
  useUndoKey(undo);
  const clearAll = () => {
    if (!confirmClear) { setConfirmClear(true); return; }
    setConfirmClear(false);
    apply(marksRef.current.map((m, i) => [i, m] as [number, number]).filter(([, m]) => m !== 0).map(([i]) => [i, 0]), -2);
  };

  const common = { marks, onMarks: (c: [number, number][], g: number) => apply(c, g), readOnly, solved: solvedNow };
  const hex = board.kind === 'hexslither', nono = board.kind === 'nonogram';
  const btn = (on: boolean) => `flex flex-col items-center gap-1 py-2.5 ${seg(on)}`;
  return (
    <div data-testid="rw-logic" data-game={run.game}>
      <div className="mx-auto w-full max-w-[600px]">
        {board.kind === 'lightup' ? <LightUpBoard board={board} {...common} />
          : board.kind === 'hexslither' ? <HexSlitherBoard board={board} tool={line} {...common} />
          : board.kind === 'colorlink' ? <ColorLinkBoard board={board} {...common} />
          : board.kind === 'nonogram' ? <NonogramBoard board={board} marks={marks} tool={tool} onMarks={common.onMarks} readOnly={readOnly} solvedGlow={solvedNow} /> : null}
      </div>
      <div className={`mt-3 grid gap-1.5 ${hex ? 'grid-cols-5' : nono ? 'grid-cols-4' : 'grid-cols-2'}`}>
        {hex && ([['pen', PenLine, 'toolPen'], ['eraser', Eraser, 'toolEraser'], ['marker', X, 'toolMarker']] as const).map(([id, Icon, key]) => (
          <button key={id} type="button" onClick={() => setLine(id)} aria-pressed={line === id} className={btn(line === id)}><Icon size={17} />{t(key)}</button>
        ))}
        {nono && <>
          <button type="button" onClick={() => setTool('fill')} aria-pressed={tool === 'fill'} className={btn(tool === 'fill')}><PaintBucket size={17} />{t('toolFill')}</button>
          <button type="button" onClick={() => setTool('cross')} aria-pressed={tool === 'cross'} className={btn(tool === 'cross')}><X size={17} />{t('toolCross')}</button>
        </>}
        <button type="button" onClick={undo} disabled={!undoCount || readOnly} title={t('undoKey')} className={`${btn(false)} disabled:opacity-35`}><Undo2 size={17} />{t('toolUndo')}</button>
        <button type="button" onClick={clearAll} disabled={readOnly} className={`disabled:opacity-35 ${confirmClear ? 'flex flex-col items-center gap-1 rounded-md bg-[#e5484d]/20 py-2.5 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : btn(false)}`}><Trash2 size={17} />{confirmClear ? t('clearConfirm') : t('toolClear')}</button>
      </div>
    </div>
  );
}
