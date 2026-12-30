"use client";

import { useRef, useState } from 'react';
import type { AnswerCheck } from '@/lib/answerCheck';
import type { KakuroBoard as Board } from '@/lib/logicPuzzles';
import KakuroBoard, { type KakuroNotes } from '@/components/kakuro/KakuroBoard';

/**
 * 카쿠로 on the shared logic-puzzle pages (challenge, practice, rooms, replay): the 카쿠로 board with the
 * `onMarks(changes, gesture)` shape the other boards use (one undo step per digit). Pencil marks are page-only, as on
 * 켄켄: kept here, cleared with each new board. `notes` / `onNotes` make them the caller's (practice keeps them saved).
 */
export default function KakuroLogicBoard({ board, marks, onMarks, readOnly = false, solved = false, showAnswer = false, notes, onNotes, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean; notes?: KakuroNotes; onNotes?: (next: KakuroNotes) => void; check?: AnswerCheck | null;
}) {
  const [own, setOwn] = useState<{ key: string; notes: KakuroNotes }>({ key: '', notes: {} });
  const key = `${board.size}-${board.seed}`;
  const gestures = useRef(0);
  const shown = notes ?? (own.key === key ? own.notes : {});
  const change = (next: KakuroNotes) => (onNotes ? onNotes(next) : setOwn({ key, notes: next }));
  return (
    <KakuroBoard puzzle={board.puzzle} answer={board.answer} marks={marks} notes={shown} onNotes={change}
      onMarks={onMarks ? (cell, value) => onMarks([[cell, value]], ++gestures.current) : undefined}
      readOnly={readOnly} solved={solved} showAnswer={showAnswer} check={check} />
  );
}
