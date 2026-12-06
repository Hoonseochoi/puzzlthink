// Exact solution of a small two-player zero-sum matrix game (row player maximises) by the simplex method.
// Returns the value and both optimal mixed strategies.
export function solveZeroSum(M: number[][]): { value: number; row: number[]; col: number[] } {
  const m = M.length, n = M[0].length;
  let lo = Infinity;
  for (const r of M) for (const v of r) lo = Math.min(lo, v);
  const shift = 1 - lo; // make every payoff ≥ 1
  // maximise Σq s.t. (M + shift) q ≤ 1, q ≥ 0. Tableau rows 0..m-1, objective row m; columns: q (n), slack (m), rhs.
  const T: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = new Array<number>(n + m + 1).fill(0);
    for (let j = 0; j < n; j++) row[j] = M[i][j] + shift;
    row[n + i] = 1; row[n + m] = 1;
    T.push(row);
  }
  const obj = new Array<number>(n + m + 1).fill(0);
  for (let j = 0; j < n; j++) obj[j] = -1;
  T.push(obj);
  const basis = Array.from({ length: m }, (_, i) => n + i);
  for (let guard = 0; guard < 500; guard++) {
    let pc = -1;
    for (let j = 0; j < n + m; j++) if (T[m][j] < -1e-12) { pc = j; break; } // Bland's rule
    if (pc < 0) break;
    let pr = -1, best = Infinity;
    for (let i = 0; i < m; i++) if (T[i][pc] > 1e-12) {
      const ratio = T[i][n + m] / T[i][pc];
      if (ratio < best - 1e-12 || (Math.abs(ratio - best) <= 1e-12 && basis[i] < basis[pr])) { best = ratio; pr = i; }
    }
    if (pr < 0) throw new Error('unbounded');
    const pv = T[pr][pc];
    for (let j = 0; j <= n + m; j++) T[pr][j] /= pv;
    for (let i = 0; i <= m; i++) if (i !== pr && Math.abs(T[i][pc]) > 0) {
      const f = T[i][pc];
      for (let j = 0; j <= n + m; j++) T[i][j] -= f * T[pr][j];
    }
    basis[pr] = pc;
  }
  const z = T[m][n + m];
  const col = new Array<number>(n).fill(0);
  basis.forEach((b, i) => { if (b < n) col[b] = T[i][n + m] / z; });
  const row = Array.from({ length: m }, (_, i) => T[m][n + i] / z);
  return { value: 1 / z - shift, row, col };
}
