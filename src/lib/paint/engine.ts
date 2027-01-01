// Paint it (paint_it): the rules, shared by the page, the map tools and the tests. The server has the same rules in SQL
// (paint_slide / paint_replay in supabase/migrations/…_paint_it.sql) and the tests check that both agree.
//
// A board is w×h cells, row by row:
//   '#'          a wall. The painter stops on the cell before it; the edge of the board stops them too.
//   '.'          an empty cell to paint (boards with one colour).
//   'a' 'b' 'c'  은하 boards: a cell that wants that colour.
//   'A' 'B' 'C'  은하 boards: a colour star. Passing over it (or stopping on it) turns the brush to that colour, from this
//                cell on, so the cell itself always gets its own colour.
// One push = one direction; the painter slides until something stops them, and every cell on the way takes the colour of
// the brush. Painting over is fine: the last colour stays. A push that does not move the painter is not a push (nothing
// happens, nothing is counted). Every cell in the colour it wants = done. Fewer pushes are better; the fewest possible is
// the map's target. The start cell is painted from the beginning (on 은하 boards it is a star).

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export const DIR_CHARS = 'URDL';

export type Board = { w: number; h: number; cells: string; start: number };
/** Where the painter is, the brush (0 a, 1 b, 2 c), and the picture so far: one character per cell, '#' wall, '.' bare, 'a'–'c'. */
export type State = { p: number; brush: number; paint: string };
export type Slide = {
  state: State;
  /** The cells passed, the start first and the stop last (only the start when nothing moved). */
  path: number[];
  /** The brush on each cell of the path (the first is the brush before the push). */
  brushes: number[];
  /** What stopped the slide: the wall cell, or -1 for the edge. */
  at: number;
  /** Cells that were bare, and cells whose colour changed, on this push. */
  fresh: number[];
  over: number[];
  /** A real push: the painter moved. */
  ok: boolean;
};
export type Prepared = Board & { floor: number[]; want: string; colors: number };

const COL = 'abc';
/** What the finished picture looks like (walls stay '#'). */
export const wantOf = (cells: string) => cells.replace(/\./g, 'a').toLowerCase();

export function prepare(b: Board): Prepared {
  const floor: number[] = [];
  for (let i = 0; i < b.cells.length; i++) if (b.cells[i] !== '#') floor.push(i);
  const want = wantOf(b.cells);
  return { ...b, floor, want, colors: new Set(want.replace(/#/g, '')).size };
}
export const isMulti = (b: Board) => /[a-cA-C]/.test(b.cells);

export function startState(b: Board): State {
  const c = b.cells[b.start], brush = Math.max(0, 'ABC'.indexOf(c));
  const paint = b.cells.replace(/[^#]/g, '.');
  return { p: b.start, brush, paint: paint.slice(0, b.start) + COL[brush] + paint.slice(b.start + 1) };
}
export const allDone = (m: Prepared, s: State) => s.paint === m.want;
/** Cells not yet in the colour they want. */
export function leftOf(m: Prepared, s: State) {
  let n = 0;
  for (const i of m.floor) if (s.paint[i] !== m.want[i]) n++;
  return n;
}

export function slide(m: Prepared, s: State, d: Dir): Slide {
  let x = s.p % m.w, y = (s.p / m.w) | 0, brush = s.brush, at = -1;
  const path = [s.p], brushes = [s.brush], fresh: number[] = [], over: number[] = [];
  const paint = s.paint.split('');
  for (;;) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) break;
    const n = ny * m.w + nx, c = m.cells[n];
    if (c === '#') { at = n; break; }
    const star = 'ABC'.indexOf(c);
    if (star >= 0) brush = star;
    if (paint[n] === '.') fresh.push(n); else if (paint[n] !== COL[brush]) over.push(n);
    paint[n] = COL[brush];
    x = nx; y = ny;
    path.push(n); brushes.push(brush);
  }
  const ok = path.length > 1;
  return { state: ok ? { p: y * m.w + x, brush, paint: paint.join('') } : s, path, brushes, at, fresh, over, ok };
}

/** Plays pushes from the start. Stops at the first push that is not a real one, or at a push after the picture is done. */
export function replay(b: Board, dirs: readonly Dir[]): { state: State; pushes: number; solved: boolean; bad: number } {
  const m = prepare(b);
  let s = startState(b);
  for (let i = 0; i < dirs.length; i++) {
    if (allDone(m, s)) return { state: s, pushes: i, solved: true, bad: i };
    const r = slide(m, s, dirs[i]);
    if (!r.ok) return { state: s, pushes: i, solved: false, bad: i };
    s = r.state;
  }
  return { state: s, pushes: dirs.length, solved: allDone(m, s), bad: -1 };
}

// ── text forms ──
export const dirsToText = (ds: readonly Dir[]) => ds.map((d) => DIR_CHARS[d]).join('');
export const textToDirs = (s: string): Dir[] | null => {
  const out: Dir[] = [];
  for (const ch of s) { const d = DIR_CHARS.indexOf(ch); if (d < 0) return null; out.push(d as Dir); }
  return out;
};
/** A board from rows of text; 'S' = the start on a one-colour board, or pass the start cell. */
export const board = (rows: string[], start?: number): Board => {
  const s = rows.join(''), at = start ?? s.indexOf('S');
  return { w: rows[0].length, h: rows.length, cells: s.replace('S', '.'), start: at };
};

/** Turns a board by one of the 8 symmetries of the rectangle (bit 4 swaps axes, bit 1 flips rows, bit 2 columns). */
export function orient(b: Board, sym: number): Board {
  const swap = (sym & 4) !== 0;
  const W = swap ? b.h : b.w, H = swap ? b.w : b.h;
  const out = new Array<string>(b.cells.length);
  const map = (i: number) => {
    let x = i % b.w, y = (i / b.w) | 0;
    if (swap) { const t = x; x = y; y = t; }
    if (sym & 1) y = H - 1 - y;
    if (sym & 2) x = W - 1 - x;
    return y * W + x;
  };
  for (let i = 0; i < b.cells.length; i++) out[map(i)] = b.cells[i];
  return { w: W, h: H, cells: out.join(''), start: map(b.start) };
}

/** The score: time plus 5 seconds for every push over the target. Lower is better. */
export const PENALTY_MS = 5000;
export const scoreOf = (ms: number, pushes: number, target: number) => ms + PENALTY_MS * Math.max(0, pushes - target);
