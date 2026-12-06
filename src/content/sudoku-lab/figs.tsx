// Small helpers for the worked-step diagrams in ./variants (drawn by src/components/sudoku-lab/SudokuGrid).
// Coordinates in the helpers are 1-based (r1c1 = top-left), like the text of the articles.
import type { ReactNode } from 'react';
import SudokuGrid from '@/components/sudoku-lab/SudokuGrid';
import { EXAMPLES } from './data/puzzles';
import type { GridFig } from './types';

/** Cell index of row r, column c (1-based) in a grid `cols` wide. */
export const at = (r: number, c: number, cols = 9) => (r - 1) * cols + (c - 1);

/** Region ids for boxes of boxR × boxC (fragments: pass the box offset of the first row/col to keep borders right). */
export function boxes(rows: number, cols: number, boxR: number, boxC: number, rowOff = 0, colOff = 0) {
  return Array.from({ length: rows * cols }, (_, i) => {
    const r = Math.floor(i / cols) + rowOff, c = (i % cols) + colOff;
    return Math.floor(r / boxR) * 100 + Math.floor(c / boxC);
  });
}

/** A blank fragment of `rows` × `cols` cells with the usual 3×3 box borders. */
export function frag(rows: number, cols: number, givens: string, extra: Partial<GridFig> = {}, rowOff = 0, colOff = 0): GridFig {
  const g = givens.replace(/\s+/g, '');
  if (g.length !== rows * cols) throw new Error(`frag: expected ${rows * cols} cells, got ${g.length}`);
  return { rows, cols, regions: boxes(rows, cols, 3, 3, rowOff, colOff), givens: g, ...extra };
}

/** One of the generated example puzzles with step markup on top. */
export const exampleWith = (id: string, extra: Partial<GridFig>): GridFig => ({ ...EXAMPLES[id].fig, ...extra });

/** A diagram node for a `figure` block. */
export function draw(fig: GridFig, label: string, maxWidth = 380): ReactNode {
  return (
    <div className="mx-auto w-full" style={{ maxWidth }}>
      <SudokuGrid fig={fig} label={label} />
    </div>
  );
}

export const UPDATED = '2026-12-07';

/** The scripts behind every page, cited last. */
export const OUR_SCRIPTS = {
  ko: { title: 'PUZZLTHINK 스도쿠 연구소 스크립트 (scripts/sudoku-lab: engine.ts, examples.ts, stats.ts)', note: '이 페이지의 예제 퍼즐과 숫자를 만든 프로그램. 시드가 고정되어 있어 다시 돌리면 같은 결과가 나와요' },
  en: { title: 'PUZZLTHINK Sudoku Lab scripts (scripts/sudoku-lab: engine.ts, examples.ts, stats.ts)', note: 'the program that made this page’s example and numbers; seeds are fixed, so a rerun gives the same results' },
};
