'use client';

// 퍼즐의 탑: a logic floor's board. The board is the floor's pool board (built here from its seed with the game's own
// generator); the player gets the game's own board and tools, plain undo and clear, and nothing else (no hints, no
// answer). Every change is kept as [mark, value, ms] for the server, which replays them against its answer.
// On a 실수 없이 floor the first move that contradicts the answer ends the floor at once (the server finds it too).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eraser, PaintBucket, PenLine, Trash2, Undo2, X } from 'lucide-react';
import type { Mark } from '@/lib/slitherlink';
import { type TowerBoard, towerAnswer, towerEmptyMarks, towerEncode, towerFixed, towerMiss, towerSolved, towerStartSteps } from '@/lib/puzzleTower/boards';
import SlitherBoard, { useUndoKey } from '@/components/slitherlink/SlitherBoard';
import KakuroBoard, { type KakuroNotes } from '@/components/kakuro/KakuroBoard';
import MasyuBoard from '@/components/logic/MasyuBoard';
import NonogramBoard, { type NonoTool } from '@/components/logic/NonogramBoard';
import StarBoard from '@/components/logic/StarBoard';
import NurikabeBoard from '@/components/logic/NurikabeBoard';
import HitoriBoard from '@/components/logic/HitoriBoard';
import KenKenBoard from '@/components/logic/KenKenBoard';
import LightUpBoard from '@/components/logic/LightUpBoard';
import HexSlitherBoard from '@/components/logic/HexSlitherBoard';
import BinairoBoard from '@/components/logic/BinairoBoard';
import OneStrokeBoard from '@/components/logic/OneStrokeBoard';
import ColorLinkBoard from '@/components/logic/ColorLinkBoard';

export type TowerStep = [number, number, number];
type Move = { gesture: number; undo: [number, number][] };
type LineTool = 'pen' | 'eraser' | 'marker';

const seg = (on: boolean) => `rounded-md text-xs font-extrabold transition ${on ? 'bg-[#f5c451] text-[#1a1204]' : 'bg-white/[0.06] text-white/70 hover:bg-white/10'}`;

/**
 * `startedAt` is the moment the server handed the floor out (performance.now() clock of this page), so move times count
 * from the same moment as the server's. `onSolved` gets the moves and the board clock; `onMiss` the wrong move.
 */
export default function TowerLogicPlayer({ board, startedAt, nomiss, over, onSolved, onMiss }: {
  board: TowerBoard; startedAt: number; nomiss: boolean; over: boolean;
  onSolved: (steps: TowerStep[], clock: number) => void;
  onMiss: (steps: TowerStep[], clock: number) => void;
}) {
  const t = useTranslations('Logic');
  const want = useMemo(() => towerEncode(board, towerAnswer(board)), [board]);
  const [marks, setMarks] = useState<number[]>(() => towerEmptyMarks(board));
  const marksRef = useRef(marks);
  const stepsRef = useRef<TowerStep[]>(towerStartSteps(board));
  const movesRef = useRef<Move[]>([]);
  const doneRef = useRef(false);
  const [undoCount, setUndoCount] = useState(0);
  const [tool, setTool] = useState<NonoTool>('fill');
  const [line, setLine] = useState<LineTool>('pen');
  const [confirmClear, setConfirmClear] = useState(false);
  const [notes, setNotes] = useState<KakuroNotes>({});
  const [solvedNow, setSolvedNow] = useState(false);
  const locked = over || solvedNow;

  useEffect(() => { if (!confirmClear) return; const id = window.setTimeout(() => setConfirmClear(false), 2500); return () => window.clearTimeout(id); }, [confirmClear]);

  const clock = () => Math.max(0, Math.round(performance.now() - startedAt));

  const apply = (changes: [number, number][], gesture: number, undoing = false) => {
    if (doneRef.current || over) return;
    const prev = marksRef.current;
    const real = changes.filter(([i, v]) => prev[i] !== v && !towerFixed(board, i));
    if (!real.length) return;
    const next = [...prev];
    const last = stepsRef.current[stepsRef.current.length - 1];
    const at = Math.max(clock(), last ? last[2] : 0);
    let missed = false;
    for (const [i, v] of real) {
      next[i] = v;
      stepsRef.current.push([i, v, at]);
      if (nomiss && !undoing && towerMiss(board, want, i, v)) missed = true;
    }
    if (!undoing) {
      const top = movesRef.current[movesRef.current.length - 1];
      const inverse = real.map(([i]) => [i, prev[i]] as [number, number]);
      // A drag sends several batches: one move, keeping each mark's value from before the drag.
      if (top && top.gesture === gesture && gesture >= 0) { for (const [i, v] of inverse) if (!top.undo.some(([j]) => j === i)) top.undo.push([i, v]); }
      else movesRef.current.push({ gesture, undo: inverse });
      setUndoCount(movesRef.current.length);
    }
    marksRef.current = next;
    setMarks(next);
    if (missed) { doneRef.current = true; onMiss(stepsRef.current, at); return; }
    if (towerSolved(board, next)) { doneRef.current = true; setSolvedNow(true); onSolved(stepsRef.current, at); }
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
    const base = towerEmptyMarks(board);
    apply(marksRef.current.map((m, i) => [i, base[i] ?? 0] as [number, number]).filter(([i, v]) => marksRef.current[i] !== v), -2);
  };

  // A gesture id for boards that report single changes (슬리더링크 strokes, 카쿠로 digits): each call is its own move.
  const gid = useRef(1_000_000);
  const one = (changes: [number, number][]) => apply(changes, gid.current++);

  const onMarks = (c: [number, number][], g: number) => apply(c, g);
  let view: React.ReactNode;
  if (board.kind === 'slither') {
    view = <SlitherBoard puzzle={board.puzzle} marks={marks as Mark[]} tool={line} onEdges={(c) => one(c)} readOnly={locked} celebrate={solvedNow} />;
  } else if (board.kind === 'kakuro') {
    view = <KakuroBoard puzzle={board.puzzle} answer={board.answer} marks={marks} notes={notes} onNotes={setNotes} onMarks={(c, v) => one([[c, v]])} readOnly={locked} solved={solvedNow} />;
  } else {
    const b = board.board;
    const common = { marks, onMarks, readOnly: locked, solved: solvedNow };
    switch (b.kind) {
      case 'masyu': view = <MasyuBoard board={b} {...common} />; break;
      case 'nonogram': view = <NonogramBoard board={b} marks={marks} tool={tool} onMarks={onMarks} readOnly={locked} solvedGlow={solvedNow} />; break;
      case 'starbattle': view = <StarBoard board={b} {...common} />; break;
      case 'nurikabe': view = <NurikabeBoard board={b} {...common} />; break;
      case 'hitori': view = <HitoriBoard board={b} {...common} />; break;
      case 'kenken': view = <KenKenBoard board={b} {...common} />; break;
      case 'lightup': view = <LightUpBoard board={b} {...common} />; break;
      case 'hexslither': view = <HexSlitherBoard board={b} tool={line} {...common} />; break;
      case 'binairo': view = <BinairoBoard board={b} {...common} />; break;
      case 'onestroke': view = <OneStrokeBoard board={b} {...common} />; break;
      case 'colorlink': view = <ColorLinkBoard board={b} {...common} />; break;
      default: view = null;
    }
  }

  const lineTools = board.kind === 'slither' || board.game === 'hexslither';
  const cols = lineTools ? 'grid-cols-5' : board.game === 'nonogram' ? 'grid-cols-4' : 'grid-cols-2';
  return (
    <div data-testid="tower-logic">
      <div className="mx-auto w-full max-w-[560px]">{view}</div>
      <div className={`mx-auto mt-3 grid max-w-[560px] gap-1.5 ${cols}`}>
        {lineTools && ([['pen', PenLine, 'toolPen'], ['eraser', Eraser, 'toolEraser'], ['marker', X, 'toolMarker']] as const).map(([id, Icon, key]) => (
          <button key={id} type="button" onClick={() => setLine(id)} aria-pressed={line === id} data-testid={`tower-tool-${id}`} className={`flex flex-col items-center gap-1 py-2.5 ${seg(line === id)}`}><Icon size={17} />{t(key)}</button>
        ))}
        {board.game === 'nonogram' && <>
          <button type="button" onClick={() => setTool('fill')} aria-pressed={tool === 'fill'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'fill')}`}><PaintBucket size={17} />{t('toolFill')}</button>
          <button type="button" onClick={() => setTool('cross')} aria-pressed={tool === 'cross'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'cross')}`}><X size={17} />{t('toolCross')}</button>
        </>}
        <button type="button" onClick={undo} disabled={!undoCount || locked} title={t('undoKey')} className={`flex flex-col items-center gap-1 py-2.5 ${seg(false)} disabled:opacity-35`}><Undo2 size={17} />{t('toolUndo')}</button>
        <button type="button" onClick={clearAll} disabled={locked} className={`flex flex-col items-center gap-1 py-2.5 disabled:opacity-35 ${confirmClear ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : seg(false)}`}><Trash2 size={17} />{confirmClear ? t('clearConfirm') : t('toolClear')}</button>
      </div>
    </div>
  );
}
