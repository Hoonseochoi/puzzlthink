// 퍼즐의 탑: the logic-puzzle floors' boards, built from (game, size, seed) with each game's own generator, so the
// browser and the pool script (scripts/puzzle-tower/pool.ts) build the same board. The server keeps only the answer
// (public.tower_pool) and judges a clear by replaying the moves the page sends (tower_finish_pool).
//
// Marks are a flat array, as everywhere else: edges for the loop games (1 line, 2 ✕), cells for the others
// (1 filled / stone / bulb, 2 ✕ / dot; 비나이로 1 black, 2 white; 켄켄 / 카쿠로 the digit).
import { type LogicBoard, type LogicGameId, buildBoard, emptyMarks, encodeMarks, isFixed, markCount, solved } from '../logicPuzzles';
import * as slither from '../slitherlink';
import * as kakuro from '../kakuro';
import type { PoolGame } from './floors';

export type TowerBoard =
  | { kind: 'logic'; game: PoolGame; size: number; seed: number; board: LogicBoard }
  | { kind: 'slither'; game: 'slitherlink'; size: number; seed: number; puzzle: slither.Puzzle }
  | { kind: 'kakuro'; game: 'kakuro'; size: number; seed: number; puzzle: kakuro.KakuroPuzzle; answer: number[] };

/** Logic engine id for the pool games that live in logicPuzzles. */
const LOGIC_ID: Partial<Record<PoolGame, LogicGameId>> = {
  nonogram: 'nonogram', starbattle: 'starbattle', hexslither: 'hexslither', colorlink: 'colorlink', onestroke: 'onestroke',
  binairo: 'binairo', masyu: 'masyu', nurikabe: 'nurikabe', hitori: 'hitori', kenken: 'kenken', lightup: 'lightup',
};

/** 슬리더링크's size in the tower counts cells per side; its generator counts dots (one more). */
export function buildTowerBoard(game: PoolGame, size: number, seed: number): TowerBoard {
  if (game === 'slitherlink') return { kind: 'slither', game, size, seed, puzzle: slither.generatePuzzle(size + 1, seed) };
  if (game === 'kakuro') { const { puzzle, answer } = kakuro.generate(size, seed); return { kind: 'kakuro', game, size, seed, puzzle, answer }; }
  return { kind: 'logic', game, size, seed, board: buildBoard(LOGIC_ID[game]!, size, seed) };
}

export const towerMarkCount = (b: TowerBoard) =>
  b.kind === 'slither' ? b.puzzle.solution.length : b.kind === 'kakuro' ? b.size * b.size : markCount(b.board);

/** A fresh board's marks (비나이로 starts with its given stones). */
export const towerEmptyMarks = (b: TowerBoard): number[] => (b.kind === 'logic' ? emptyMarks(b.board) : new Array<number>(towerMarkCount(b)).fill(0));

/** The given stones as moves at 0 ms, so the server's replay (from an empty board) sees them too. */
export const towerStartSteps = (b: TowerBoard): [number, number, number][] =>
  b.kind === 'logic' && b.board.kind === 'binairo' ? b.board.givens.flatMap((v, i) => (v ? [[i, v, 0] as [number, number, number]] : [])) : [];

/** Cells the player may not change. */
export const towerFixed = (b: TowerBoard, i: number) => (b.kind === 'logic' ? isFixed(b.board, i) : b.kind === 'kakuro' ? b.puzzle.black[i] : false);

export function towerSolved(b: TowerBoard, marks: ArrayLike<number>): boolean {
  if (b.kind === 'slither') return slither.isSolved(b.puzzle, marks);
  if (b.kind === 'kakuro') return kakuro.isSolved(b.puzzle, marks);
  return solved(b.board, marks);
}

/** The answer as marks. */
export function towerAnswer(b: TowerBoard): number[] {
  if (b.kind === 'slither') return b.puzzle.solution.slice();
  if (b.kind === 'kakuro') return b.answer.slice();
  return b.board.kind === 'blockstack' ? b.board.answer : Array.from(b.board.answer);
}

/** The string the server stores and compares with: one character per mark (as logic_finish's pool answers). */
export function towerEncode(b: TowerBoard, marks: ArrayLike<number>): string {
  if (b.kind === 'slither') return Array.from({ length: towerMarkCount(b) }, (_, i) => (marks[i] === 1 ? '1' : '0')).join('');
  if (b.kind === 'kakuro') return kakuro.encodeCells(Array.from({ length: towerMarkCount(b) }, (_, i) => marks[i] ?? 0));
  return encodeMarks(b.board, marks);
}

/** Games whose marks are digits (the answer compares digit by digit). */
export const DIGIT_GAMES: readonly PoolGame[] = ['kenken', 'kakuro'];

/**
 * A move that contradicts the answer, for the 실수 없이 challenge. The server applies the same rule to the replayed
 * moves (tower_finish_pool): a digit that is not the answer's; a stone of the wrong colour (비나이로); elsewhere a line,
 * filled cell, stone or bulb (1) where the answer has none. ✕ / dots and clearing a mark are never mistakes.
 */
export function towerMiss(b: TowerBoard, want: string, i: number, v: number): boolean {
  if (v === 0) return false;
  const w = want[i];
  if (DIGIT_GAMES.includes(b.game)) return String(v) !== w;
  if (b.kind === 'logic' && b.board.kind === 'binairo') return (v === 1 || v === 2) && String(v) !== w;
  return v === 1 && w !== '1';
}
