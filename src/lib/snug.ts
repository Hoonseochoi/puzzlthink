// 퍼즐 스너그 (Puzzle Snug, /puzzle-snug): fill a board completely with pieces made of balls. Shared by the page,
// the pool scripts (scripts/puzzle-snug) and, rule for rule, the server's replay (snug_replay in
// supabase/migrations/20280101000000_puzzle_snug.sql). Keep the three in step.
//
// Pieces: every free polyomino of 1–5 cells, 1 + 1 + 2 + 5 + 12 = 21, letters a–u (PIECES below). A board uses each
// shape at most once.
// Board: an n×n string, row by row: '#' not part of the board (outside the outline, or a hole), '.' a cell to fill,
// 'a'–'u' a cell of a piece already placed (fixed). The loose pieces are a string of letters (the tray).
// Orientation o (0–7) of a piece's base cells: bit 4 swaps rows and columns, then bit 1 negates rows, bit 2 negates
// columns; the result is moved so its smallest row and column are 0. A placement = piece, anchor cell (the top-left
// of that box) and o; the server accepts any o.

export type Cell = readonly [number, number];
export type Letter = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm' | 'n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u';

/** The 21 shapes, in their base orientation. */
export const PIECES: Record<Letter, Cell[]> = {
  a: [[0, 0]],
  b: [[0, 0], [0, 1]],
  c: [[0, 0], [0, 1], [0, 2]],
  d: [[0, 0], [1, 0], [1, 1]],
  e: [[0, 0], [0, 1], [0, 2], [0, 3]],
  f: [[0, 0], [0, 1], [1, 0], [1, 1]],
  g: [[0, 0], [0, 1], [0, 2], [1, 1]],
  h: [[0, 0], [1, 0], [2, 0], [2, 1]],
  i: [[0, 1], [0, 2], [1, 0], [1, 1]],
  j: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]],
  k: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  l: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
  m: [[0, 1], [1, 1], [2, 1], [2, 0], [3, 0]],
  n: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]],
  o: [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]],
  p: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]],
  q: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
  r: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
  s: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]],
  t: [[0, 1], [1, 0], [1, 1], [2, 1], [3, 1]],
  u: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
};
export const LETTERS = Object.keys(PIECES) as Letter[];
export const isLetter = (ch: string): ch is Letter => ch.length === 1 && ch >= 'a' && ch <= 'u';
export const pieceIndex = (p: Letter) => p.charCodeAt(0) - 97;
export const letterAt = (i: number) => String.fromCharCode(97 + i) as Letter;

/** Moves cells so the smallest row and column are 0, sorted row by row. */
export function normalize(cells: readonly Cell[]): Cell[] {
  let r0 = Infinity, c0 = Infinity;
  for (const [r, c] of cells) { if (r < r0) r0 = r; if (c < c0) c0 = c; }
  return cells.map(([r, c]) => [r - r0, c - c0] as Cell).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
export const keyOf = (cells: readonly Cell[]) => normalize(cells).map(([r, c]) => `${r},${c}`).join(' ');

/** One of the 8 orientations of raw cells (not normalized). */
export function transformRaw(cells: readonly Cell[], o: number): Cell[] {
  return cells.map(([r0, c0]) => {
    let r = r0, c = c0;
    if (o & 4) { const t = r; r = c; c = t; }
    if (o & 1) r = -r;
    if (o & 2) c = -c;
    return [r, c] as Cell;
  });
}

const ORIENT_CACHE = new Map<string, Cell[]>();
/** A piece's cells in orientation o, normalized. */
export function cellsOf(p: Letter, o: number): Cell[] {
  const k = p + o;
  let v = ORIENT_CACHE.get(k);
  if (!v) { v = normalize(transformRaw(PIECES[p], o)); ORIENT_CACHE.set(k, v); }
  return v;
}

/** The orientations of a piece that differ from each other (first o of each distinct shape). */
export function distinctOrients(p: Letter): number[] {
  const seen = new Set<string>(), out: number[] = [];
  for (let o = 0; o < 8; o++) { const k = keyOf(cellsOf(p, o)); if (!seen.has(k)) { seen.add(k); out.push(o); } }
  return out;
}

/** The orientation whose shape is these cells (normalized compare), or -1. */
export function orientOf(p: Letter, cells: readonly Cell[]): number {
  const k = keyOf(cells);
  for (let o = 0; o < 8; o++) if (keyOf(cellsOf(p, o)) === k) return o;
  return -1;
}

/** Turning a placed shape: 'cw' a quarter turn clockwise, 'flipV' top↔bottom, 'flipH' left↔right. Raw cells. */
export function turnRaw(cells: readonly Cell[], how: 'cw' | 'flipV' | 'flipH'): Cell[] {
  return cells.map(([r, c]) => (how === 'cw' ? [c, -r] : how === 'flipV' ? [-r, c] : [r, -c]) as Cell);
}

export type Board = { n: number; cells: string[] };
export function parseBoard(s: string): Board | null {
  const n = Math.round(Math.sqrt(s.length));
  if (n * n !== s.length || n < 3 || n > 12 || !/^[#.a-u]+$/.test(s)) return null;
  return { n, cells: s.split('') };
}

/** Board cells a placement covers, or null when any falls off the n×n grid. */
export function placeCells(n: number, p: Letter, o: number, r0: number, c0: number): number[] | null {
  const out: number[] = [];
  for (const [r, c] of cellsOf(p, o)) {
    const rr = r0 + r, cc = c0 + c;
    if (rr < 0 || cc < 0 || rr >= n || cc >= n) return null;
    out.push(rr * n + cc);
  }
  return out;
}

/** Placements: piece → where it sits. */
export type Placed = Partial<Record<Letter, { o: number; r: number; c: number }>>;

/** Which piece covers each cell under these placements ('' none). Overlaps are not checked here. */
export function occupancy(b: Board, placed: Placed): string[] {
  const occ = b.cells.map((ch) => (isLetter(ch) ? ch : ''));
  for (const p of Object.keys(placed) as Letter[]) {
    const at = placed[p]; if (!at) continue;
    for (const i of placeCells(b.n, p, at.o, at.r, at.c) ?? []) occ[i] = p;
  }
  return occ;
}

/** Whether piece p fits at (o, r, c): on open cells ('.'), covering none taken by another piece (p itself may move). */
export function fits(b: Board, occ: string[], p: Letter, o: number, r: number, c: number): boolean {
  const cs = placeCells(b.n, p, o, r, c);
  if (!cs) return false;
  for (const i of cs) { if (b.cells[i] !== '.') return false; if (occ[i] && occ[i] !== p) return false; }
  return true;
}

export const solved = (b: Board, loose: string, placed: Placed) => {
  const occ = occupancy(b, placed);
  return loose.split('').every((p) => placed[p as Letter]) && b.cells.every((ch, i) => ch === '#' || occ[i] !== '');
};

/** A board turned by one of the 8 symmetries of the square (same rule as the server's snug_orient). */
export function orientBoard(s: string, sym: number): string {
  const n = Math.round(Math.sqrt(s.length));
  const out = new Array<string>(n * n);
  for (let i = 0; i < n * n; i++) {
    let r = Math.floor(i / n), c = i % n;
    if (sym & 4) { const t = r; r = c; c = t; }
    if (sym & 1) r = n - 1 - r;
    if (sym & 2) c = n - 1 - c;
    out[r * n + c] = s[i];
  }
  return out.join('');
}

/** A step of the placement log the server replays: [op, piece index, anchor cell, o, ms since the start].
 *  op 1 = place (moves the piece if it is already down), 0 = lift it back to the tray. */
export type Step = [number, number, number, number, number];

/** Replays a log like the server (snug_replay): null if any step is illegal; else the placements and whether full. */
export function replay(board: string, loose: string, steps: Step[]): { placed: Placed; solved: boolean } | null {
  const b = parseBoard(board); if (!b) return null;
  const placed: Placed = {};
  for (const [op, pi, at, o, ] of steps) {
    const p = letterAt(pi);
    if (!loose.includes(p)) return null;
    // lifted first, as the server does: a place moves a piece that is already down
    delete placed[p];
    if (op === 0) continue;
    if (op !== 1 || o < 0 || o > 7 || at < 0 || at >= b.n * b.n) return null;
    const occ = occupancy(b, placed);
    const r = Math.floor(at / b.n), c = at % b.n;
    if (!fits(b, occ, p, o, r, c)) return null;
    placed[p] = { o, r, c };
  }
  return { placed, solved: solved(b, loose, placed) };
}

export const fmtMs = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 100)) / 10;
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return m ? `${m}:${rest.toFixed(1).padStart(4, '0')}` : `${rest.toFixed(1)}`;
};
