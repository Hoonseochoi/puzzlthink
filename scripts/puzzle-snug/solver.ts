// 퍼즐 스너그 solver (pool scripts only, never shipped to the page): exact cover by dancing links.
// Columns: every open cell of the board ('.'), and every loose piece (each used exactly once). Rows: each loose
// piece in each of its distinct orientations at each place it fits. countSolutions stops at `limit` solutions; a
// board is a puzzle only when the count with limit 2 is exactly 1 (the same proof the logic pools use).
import { cellsOf, distinctOrients, type Letter } from '../../src/lib/snug.ts';

export type Solution = Map<Letter, number[]>; // piece → its board cells
export type SolveResult = { count: number; nodes: number; solutions: Solution[]; aborted: boolean };

export function countSolutions(board: string, loose: Letter[], limit = 2, nodeCap = 50_000_000): SolveResult {
  const N = board.length, n = Math.round(Math.sqrt(N));
  const cellCol = new Int32Array(N).fill(-1);
  let C = 0;
  for (let i = 0; i < N; i++) if (board[i] === '.') cellCol[i] = C++;
  const cellCols = C;
  if (loose.reduce((s, p) => s + cellsOf(p, 0).length, 0) !== cellCols) return { count: 0, nodes: 0, solutions: [], aborted: false };
  C += loose.length;

  // rows
  const rows: { piece: number; cells: number[] }[] = [];
  loose.forEach((p, pi) => {
    for (const o of distinctOrients(p)) {
      const shape = cellsOf(p, o);
      let h = 0, w = 0;
      for (const [r, c] of shape) { if (r > h) h = r; if (c > w) w = c; }
      for (let r0 = 0; r0 + h < n; r0++) for (let c0 = 0; c0 + w < n; c0++) {
        const cells: number[] = [];
        let ok = true;
        for (const [r, c] of shape) { const i = (r0 + r) * n + c0 + c; if (cellCol[i] < 0) { ok = false; break; } cells.push(i); }
        if (ok) rows.push({ piece: pi, cells });
      }
    }
  });

  // dancing links: node 0 = root, 1..C = column headers
  const total = 1 + C + rows.reduce((s, r) => s + r.cells.length + 1, 0);
  const L = new Int32Array(total), R = new Int32Array(total), U = new Int32Array(total), D = new Int32Array(total);
  const COL = new Int32Array(total), ROW = new Int32Array(total), S = new Int32Array(C + 1);
  for (let i = 0; i <= C; i++) { L[i] = i - 1; R[i] = i + 1; U[i] = i; D[i] = i; COL[i] = i; }
  L[0] = C; R[C] = 0;
  let k = C + 1;
  rows.forEach((row, ri) => {
    const cols = row.cells.map((i) => 1 + cellCol[i]).concat(1 + cellCols + row.piece);
    const first = k;
    for (const c of cols) {
      COL[k] = c; ROW[k] = ri; S[c]++;
      U[k] = U[c]; D[k] = c; D[U[c]] = k; U[c] = k;
      L[k] = k - 1; R[k] = k + 1;
      k++;
    }
    L[first] = k - 1; R[k - 1] = first;
  });

  const cover = (c: number) => {
    R[L[c]] = R[c]; L[R[c]] = L[c];
    for (let i = D[c]; i !== c; i = D[i]) for (let j = R[i]; j !== i; j = R[j]) { D[U[j]] = D[j]; U[D[j]] = U[j]; S[COL[j]]--; }
  };
  const uncover = (c: number) => {
    for (let i = U[c]; i !== c; i = U[i]) for (let j = L[i]; j !== i; j = L[j]) { S[COL[j]]++; D[U[j]] = j; U[D[j]] = j; }
    R[L[c]] = c; L[R[c]] = c;
  };

  const res: SolveResult = { count: 0, nodes: 0, solutions: [], aborted: false };
  const stack: number[] = [];
  const search = (): boolean => {
    if (R[0] === 0) {
      res.count++;
      const sol: Solution = new Map();
      for (const ri of stack) sol.set(loose[rows[ri].piece], rows[ri].cells);
      res.solutions.push(sol);
      return res.count >= limit;
    }
    if (++res.nodes > nodeCap) { res.aborted = true; return true; }
    let c = R[0], best = S[c];
    for (let j = R[c]; j !== 0; j = R[j]) if (S[j] < best) { best = S[j]; c = j; if (best <= 1) break; }
    if (best === 0) return false;
    cover(c);
    for (let r = D[c]; r !== c; r = D[r]) {
      stack.push(ROW[r]);
      for (let j = R[r]; j !== r; j = R[j]) cover(COL[j]);
      const stop = search();
      for (let j = L[r]; j !== r; j = L[j]) uncover(COL[j]);
      stack.pop();
      if (stop) { uncover(c); return true; }
    }
    uncover(c);
    return false;
  };
  search();
  return res;
}
