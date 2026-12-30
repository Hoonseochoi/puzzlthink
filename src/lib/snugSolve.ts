// 퍼즐 스너그: finds a board's answer in the browser, for a match that ended with nobody finishing (every board has one
// answer; the pool scripts prove it with scripts/puzzle-snug/solver.ts). Loaded only when needed.
import { cellsOf, distinctOrients, placeCells, type Letter } from './snug';

/** The board string with every loose piece in its place, or null if the search passes `cap` steps. */
export function solveSnug(board: string, pieces: string, cap = 400_000): string | null {
  const n = Math.round(Math.sqrt(board.length));
  // An exact cover: every open cell and every loose piece exactly once. Each option is one placement of one piece.
  const cellCol = new Map<number, number>();
  for (let i = 0; i < board.length; i++) if (board[i] === '.') cellCol.set(i, cellCol.size);
  const loose = pieces.split('') as Letter[], cells = cellCol.size;
  if (loose.reduce((s, p) => s + cellsOf(p, 0).length, 0) !== cells) return null;
  const options: { p: Letter; at: number[]; cols: number[] }[] = [];
  loose.forEach((p, k) => {
    for (const o of distinctOrients(p)) for (let a = 0; a < n * n; a++) {
      const at = placeCells(n, p, o, Math.floor(a / n), a % n);
      if (at?.every((i) => cellCol.has(i))) options.push({ p, at, cols: [...at.map((i) => cellCol.get(i)!), cells + k] });
    }
  });
  const byCol: number[][] = Array.from({ length: cells + loose.length }, () => []);
  options.forEach((o, i) => o.cols.forEach((c) => byCol[c].push(i)));
  const covered = new Uint8Array(byCol.length), blocked = new Int32Array(options.length), open = byCol.map((l) => l.length);
  const chosen: number[] = [];
  let steps = 0;
  /** Takes an option in or out: its columns are covered, and every option sharing one of them is blocked. */
  const put = (i: number, by: 1 | -1) => {
    for (const c of options[i].cols) covered[c] = by === 1 ? 1 : 0;
    for (const c of options[i].cols) for (const j of byCol[c]) {
      const before = blocked[j];
      blocked[j] += by;
      if ((by === 1 && before === 0) || (by === -1 && blocked[j] === 0)) for (const d of options[j].cols) open[d] -= by;
    }
  };
  const go = (): boolean => {
    let best = -1;
    for (let c = 0; c < open.length; c++) if (!covered[c] && (best < 0 || open[c] < open[best])) best = c;
    if (best < 0) return true;
    if (!open[best]) return false;
    for (const i of byCol[best]) {
      if (blocked[i]) continue;
      if (++steps > cap) return false;
      put(i, 1); chosen.push(i);
      if (go()) return true;
      chosen.pop(); put(i, -1);
    }
    return false;
  };
  if (!go()) return null;
  const out = board.split('');
  for (const i of chosen) for (const cell of options[i].at) out[cell] = options[i].p;
  return out.join('');
}
