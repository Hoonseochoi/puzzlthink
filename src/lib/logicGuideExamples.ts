// The worked examples of the logic-puzzle guides (라이트업 · 누리카베 · 히토리 · 켄켄 · 육각 슬리더링크 · 카쿠로):
// one real board per game and what each step of the walkthrough decides. Every board came out of the game's own
// generator (seed noted) and scripts/guides/check-examples.ts proves it: exactly one answer by the game's search,
// every step agrees with that answer, and the steps together fill the whole board.
// Pure data with no runtime imports, so the check script can load it in plain Node. The pictures are built from it in
// src/components/logic/LogicGuidePage.tsx (and src/content/guides/kakuro.tsx); the step text lives with each guide's copy.

/** [row, col, value]. 라이트업: 1 bulb, 2 dot (no bulb). 누리카베: 1 stone (sea), 2 land. 히토리: 1 stone, 2 kept. 켄켄 · 카쿠로: the digit. */
export type Mark = [number, number, number];
/** One step: the marks it adds, and (켄켄 · 카쿠로) small candidate notes [row, col, digits] it writes. */
export type ExampleStep = { marks: Mark[]; notes?: [number, number, string][] };

/** 라이트업 6×6 = lightup.generate(6, 17). Rows: '.' white, '#' black without a number, '0'–'4' a numbered black cell. */
export const LIGHTUP_EXAMPLE = {
  rows: ['..0.1#', '#....#', '......', '......', '1....1', '#0.1..'],
  steps: [
    { marks: [[0, 1, 2], [0, 3, 2], [1, 2, 2], [4, 1, 2], [5, 2, 2]] },
    { marks: [[3, 0, 1]] },
    { marks: [[1, 4, 1]] },
    { marks: [[4, 3, 1], [5, 5, 1]] },
    { marks: [[0, 0, 1]] },
    { marks: [[2, 2, 1]] },
  ] as ExampleStep[],
};

/** 누리카베 6×6 = nurikabe.generate(6, 11). Rows: a digit is a numbered island, '_' an open cell. */
export const NURIKABE_EXAMPLE = {
  rows: ['___2__', '_1____', '______', '___2__', '_____3', '4_2___'],
  steps: [
    { marks: [[0, 1, 1], [1, 0, 1], [1, 2, 1], [2, 1, 1], [5, 1, 1]] },
    { marks: [[0, 0, 1], [0, 5, 1], [1, 4, 1], [1, 5, 1], [2, 2, 1], [2, 4, 1]] },
    { marks: [[4, 0, 2], [0, 4, 2], [0, 2, 1], [1, 3, 1]] },
    { marks: [[2, 3, 2], [3, 2, 1], [3, 4, 1], [4, 3, 1]] },
    { marks: [[2, 5, 2], [3, 5, 2], [4, 4, 1], [5, 5, 1]] },
    { marks: [[5, 4, 1], [3, 1, 2], [5, 3, 2], [4, 2, 1], [4, 1, 1]] },
    { marks: [[3, 0, 2], [2, 0, 1]] },
  ] as ExampleStep[],
};

/** 히토리 6×6 = hitori.generate(6, 20). */
export const HITORI_EXAMPLE = {
  nums: ['143235', '263153', '321134', '453326', '112646', '131464'],
  steps: [
    { marks: [[0, 1, 2], [0, 3, 2], [0, 5, 2], [1, 0, 2], [1, 1, 2], [1, 4, 2], [2, 1, 2], [3, 0, 2], [3, 1, 2], [3, 4, 2], [4, 2, 2], [4, 4, 2], [5, 1, 2], [5, 4, 2]] },
    { marks: [[0, 0, 1]] },
    { marks: [[2, 2, 2], [2, 3, 1], [5, 2, 1], [1, 3, 2], [3, 3, 2], [2, 4, 2], [5, 3, 2]] },
    { marks: [[2, 0, 1], [0, 4, 1], [3, 2, 1]] },
    { marks: [[5, 5, 1], [4, 5, 2], [4, 3, 1], [3, 5, 1], [2, 5, 2]] },
    { marks: [[1, 5, 2], [1, 2, 1], [0, 2, 2]] },
    { marks: [[4, 1, 2], [4, 0, 1], [5, 0, 2]] },
  ] as ExampleStep[],
};

/** 켄켄 4×4 = kenken.generate(4, 19). Cages: cells as [row, col], op '+' '−' '×' '÷' or '=' (one cell, the number given). */
export const KENKEN_EXAMPLE = {
  size: 4,
  cages: [
    { cells: [[0, 0], [1, 0]], op: '+', target: 4 },
    { cells: [[0, 1], [0, 2]], op: '-', target: 1 },
    { cells: [[0, 3]], op: '=', target: 4 },
    { cells: [[1, 1], [1, 2], [2, 1]], op: '+', target: 9 },
    { cells: [[1, 3], [2, 2], [2, 3], [3, 3]], op: '×', target: 6 },
    { cells: [[2, 0], [3, 0], [3, 1]], op: '×', target: 8 },
    { cells: [[3, 2]], op: '=', target: 4 },
  ] as { cells: [number, number][]; op: '+' | '-' | '×' | '÷' | '='; target: number }[],
  steps: [
    { marks: [[0, 3, 4], [3, 2, 4]] },
    { marks: [[2, 0, 4]], notes: [[3, 0, '12'], [3, 1, '12']] },
    { marks: [[1, 1, 4]], notes: [[1, 2, '23'], [2, 1, '23']] },
    { marks: [[2, 2, 1]], notes: [[1, 3, '123'], [2, 3, '23'], [3, 3, '123']] },
    { marks: [[3, 3, 3]], notes: [[1, 3, '12'], [2, 3, '2']] },
    { marks: [[2, 3, 2], [1, 3, 1]] },
    { marks: [[1, 0, 3], [0, 0, 1]] },
    { marks: [[1, 2, 2], [2, 1, 3], [0, 2, 3], [0, 1, 2], [3, 0, 2], [3, 1, 1]] },
  ] as ExampleStep[],
};

/**
 * 육각 슬리더링크 ⬡4 = hexslither.generate(4, 10). `clues` per cell in the order of hexslither.geometry(4).cells
 * (rows from the top, left to right; -1 = no number). Each step colours cells: [cell, 1 inside | 2 outside].
 */
export const HEX_EXAMPLE = {
  size: 4,
  clues: [-1, -1, -1, -1, 1, 5, -1, 5, -1, -1, 1, 3, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, -1, -1, 4, -1, 3, -1, -1, -1, 2, 3, -1, -1, 0, 1, 5],
  steps: [
    [[4, 2], [15, 2], [34, 2], [35, 2], [36, 1]],
    [[9, 2], [16, 2], [22, 2], [29, 2], [30, 2], [33, 2]],
    [[31, 2], [32, 1]],
    [[10, 2], [24, 1], [25, 1], [26, 2]],
    [[5, 1], [0, 2], [11, 2], [17, 2]],
    [[27, 1], [19, 2], [20, 2]],
    [[21, 1], [14, 1], [18, 1], [12, 1]],
    [[6, 2], [23, 2], [1, 1], [2, 1], [28, 2]],
    [[7, 2], [3, 1], [8, 1], [13, 1]],
  ] as [number, 1 | 2][][],
};

/**
 * 카쿠로 6×6 = kakuro.generate(6, 1). Rows of cells: '.' white, '#' black with no sum, 'down/across' a clue cell
 * ('10/17': 10 down, 17 across; '/16': across only; '10/': down only).
 */
export const KAKURO_EXAMPLE = {
  rows: [
    ['#', '#', '#', '10/', '15/', '#'],
    ['#', '10/', '10/17', '.', '.', '#'],
    ['/16', '.', '.', '.', '.', '14/'],
    ['/3', '.', '.', '13/13', '.', '.'],
    ['#', '/18', '.', '.', '.', '.'],
    ['#', '/5', '.', '.', '#', '#'],
  ],
  steps: [
    { marks: [], notes: [[1, 3, '89'], [1, 4, '89'], [3, 1, '12'], [3, 2, '12'], [2, 2, '1234'], [4, 2, '1234'], [5, 2, '1234']] },
    { marks: [[3, 4, 4], [3, 5, 9]], notes: [[2, 4, '1234'], [4, 4, '1234']] },
    { marks: [[1, 4, 8], [1, 3, 9], [2, 3, 1]], notes: [[2, 4, '12'], [4, 4, '12']] },
    { marks: [[4, 5, 5], [2, 4, 2], [4, 4, 1]] },
    { marks: [[2, 1, 9], [2, 2, 4], [3, 1, 1], [3, 2, 2]] },
    { marks: [[4, 2, 3], [4, 3, 9], [5, 2, 1], [5, 3, 4]] },
  ] as ExampleStep[],
};

/** KAKURO_EXAMPLE as the game's puzzle shape (size, black, across, down). */
export function kakuroPuzzleOf(rows: string[][]) {
  const n = rows.length, black: boolean[] = [], across: number[] = [], down: number[] = [];
  rows.forEach((line) => line.forEach((tok) => {
    if (tok === '.') { black.push(false); across.push(0); down.push(0); return; }
    const [d, a] = tok === '#' ? ['', ''] : tok.split('/');
    black.push(true); down.push(Number(d) || 0); across.push(Number(a) || 0);
  }));
  return { size: n, black, across, down };
}
