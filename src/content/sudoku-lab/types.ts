// Schema for 스도쿠 연구소 (Sudoku Lab): /[locale]/lab/sudoku and /[locale]/lab/sudoku/<variant>.
// One file per variant in ./variants exports a `LabVariant` with both locales; ./index.ts is the registry.
// Example puzzles and every number in the data tables come from scripts/sudoku-lab (→ ./data, generated).
//
// Text strings use the game-theory conventions: **bold** and [label](/path) links (src/components/game-theory/GTBlocks).
import type { GTReference, GTSection } from '@/content/game-theory/types';

export type LabLocale = 'ko' | 'en';

/** What a grid figure draws. Cells are numbered row * cols + col. */
export type GridFig = {
  rows: number;
  cols: number;
  /** Region id per cell (thick borders between different ids); -1 = void (not part of the puzzle). */
  regions: number[];
  /** One character per cell: digit, '.' empty, '#' void. */
  givens: string;
  /** Same format; shown by the answer view. Optional for small diagrams. */
  solution?: string;
  cages?: { cells: number[]; sum: number }[];
  /** Each thermometer: bulb first. */
  thermos?: number[][];
  arrows?: { circle: number; path: number[] }[];
  /** Kropki dots on the border of two cells: w = consecutive, b = one is double the other. */
  dots?: { a: number; b: number; color: 'w' | 'b' }[];
  /** Consecutive bars on the border of two cells. */
  bars?: { a: number; b: number }[];
  /** Inequality signs: lt = digit in a is smaller than digit in b (a is above or left of b). */
  ineq?: { a: number; b: number; lt: boolean }[];
  /** Shaded (even) cells. */
  even?: number[];
  diagonals?: boolean;
  /** Tinted cells (windoku windows, …). */
  windows?: number[];
  /** Sandwich sums outside the grid; null = no clue. */
  sandwich?: { rows: (number | null)[]; cols: (number | null)[] };
  /** Worked-step markup: highlighted cells, digits placed in this step, pencil marks. */
  highlight?: number[];
  /** Second highlight colour (e.g. cells a deduction removes candidates from). */
  highlight2?: number[];
  placed?: { cell: number; digit: number }[];
  notes?: { cell: number; text: string }[];
};

export type LabFamily = 'classic' | 'region' | 'sum' | 'relation' | 'shape';

export type LabCopy = {
  meta: { title: string; description: string; keywords: string[] };
  /** Short name, e.g. 킬러 스도쿠. */
  name: string;
  /** The page's <h1>. */
  title: string;
  lead: string;
  /** One line for the index card and the 게임 연구소 hub. */
  summary: string;
  /** Comparison table: what the variant adds to classic sudoku, in a few words. */
  adds: string;
  /** Comparison table: grid size, e.g. 9×9. */
  grid: string;
  intro: string[];
  /** The rules, one sentence each. */
  rules: string[];
  /** Under the example puzzle. */
  exampleNote: string;
  /** Techniques, worked steps, data, difficulty, history … */
  sections: GTSection[];
  refs: GTReference[];
};

export type LabVariant = {
  slug: string;
  family: LabFamily;
  /** 'YYYY-MM-DD'. */
  updated: string;
  /** Key in data/puzzles.ts EXAMPLES. */
  example: string;
  /** Second example shown under the first (the mini page shows 6×6 and 4×4). */
  example2?: string;
  /** Recommended learning order on the index (1 = first). */
  step: number;
  /** For the comparison table: 1 (gentle) … 5 (demanding), our judgement explained on the index. */
  effort: number;
  related: string[];
  ko: LabCopy;
  en: LabCopy;
};
