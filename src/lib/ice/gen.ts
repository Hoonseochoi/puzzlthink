// 산타의 빙판 배달: makes candidate boards and keeps the good ones. Used off-line for the challenge pool
// (scripts/ice-delivery/pool.ts; the pool stays out of the repository) and in the browser for endless practice.
import { orient as orientB, prepare, slide as slideOf, solve, type Board, type Solution } from './engine';

export type Level = 'easy' | 'normal' | 'hard' | 'space';
export type Spec = { w: number; h: number; trees: [number, number]; houses: number; thin: [number, number]; target: [number, number]; ways: number };

export const SPECS: Record<Level, Spec[]> = {
  easy: [{ w: 6, h: 7, trees: [5, 7], houses: 2, thin: [0, 0], target: [4, 6], ways: 1 }],
  normal: [{ w: 7, h: 8, trees: [7, 9], houses: 3, thin: [0, 2], target: [7, 10], ways: 1 }],
  hard: [{ w: 8, h: 9, trees: [7, 9], houses: 4, thin: [3, 5], target: [11, 19], ways: 1 }],
  space: [
    { w: 8, h: 10, trees: [8, 10], houses: 5, thin: [5, 7], target: [20, 40], ways: 2 },
    { w: 9, h: 10, trees: [9, 11], houses: 5, thin: [6, 8], target: [20, 40], ways: 2 },
    { w: 9, h: 11, trees: [9, 11], houses: 5, thin: [6, 8], target: [20, 40], ways: 2 },
  ],
};

export function rng(a: number) {
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function randomBoard(r: () => number, s: Spec): Board {
  const n = s.w * s.h, g = new Array<string>(n).fill('.');
  const pick = () => { let i; do i = Math.floor(r() * n); while (g[i] !== '.'); return i; };
  const between = ([a, b]: [number, number]) => a + Math.floor(r() * (b - a + 1));
  const put = (c: string, k: number) => { for (let j = 0; j < k; j++) g[pick()] = c; };
  put('T', between(s.trees)); put('H', s.houses); put('X', between(s.thin));
  const start = pick();
  return { w: s.w, h: s.h, cells: g.join(''), start };
}

const swap = (b: Board, i: number, c: string): Board => ({ ...b, cells: b.cells.slice(0, i) + c + b.cells.slice(i + 1) });

/** Cells the shortest answer stands on or bumps into (stop cells and the obstacles that stopped him). */
function touched(b: Board, sol: Solution) {
  const m = prepare(b);
  const used = new Set<number>();
  let s = { p: b.start, done: 0, broken: 0 };
  const crossed = new Set<number>();
  for (const d of sol.moves) {
    const r = slideOf(m, s, d);
    if (r.at >= 0) used.add(r.at);
    for (const c of r.path) crossed.add(c);
    s = r.state;
  }
  return { used, crossed };
}

export type Verdict = { ok: true; sol: Solution; plain: number | null } | { ok: false; why: string };

/** Everything a kept board must pass. */
export function judge(b: Board, s: Spec, cap = 300_000): Verdict {
  // obstacles not in big clumps
  let adj = 0;
  for (let i = 0; i < b.cells.length; i++) {
    if (b.cells[i] !== 'T' && b.cells[i] !== 'H') continue;
    if ((i + 1) % b.w && 'TH'.includes(b.cells[i + 1])) adj++;
    if (i + b.w < b.cells.length && 'TH'.includes(b.cells[i + b.w])) adj++;
  }
  if (adj > 3) return { ok: false, why: 'clump' };
  const sol = solve(b, cap);
  if (!sol) return { ok: false, why: 'unsolved' };
  if (sol.min < s.target[0] || sol.min > s.target[1]) return { ok: false, why: 'target' };
  if (sol.ways > s.ways) return { ok: false, why: 'ways' };
  const thins = [...b.cells].map((c, i) => (c === 'X' ? i : -1)).filter((i) => i >= 0);
  let plain: number | null = null;
  if (thins.length) {
    // thin ice must matter: the same board with plain ice instead has a shorter answer
    const p = solve({ ...b, cells: b.cells.replaceAll('X', '.') }, cap);
    plain = p ? p.min : null;
    if (p && p.min >= sol.min) return { ok: false, why: 'thin-useless' };
  }
  // no clutter: every tree and every thin ice is used by the answer, or taking it away changes the fewest pushes
  const { used, crossed } = touched(b, sol);
  for (let i = 0; i < b.cells.length; i++) {
    const c = b.cells[i];
    if (c === 'T' && !used.has(i)) {
      const r = solve(swap(b, i, '.'), cap);
      if (r && r.min === sol.min) return { ok: false, why: 'tree-clutter' };
    }
    if (c === 'X' && !crossed.has(i) && !used.has(i)) {
      const r = solve(swap(b, i, '.'), cap);
      if (r && r.min === sol.min) return { ok: false, why: 'thin-clutter' };
    }
  }
  return { ok: true, sol, plain };
}

/** The same board up to the 8 symmetries (for lookalikes and duplicates). */
export function canonical(b: Board): string {
  let best = '';
  for (let sym = 0; sym < 8; sym++) {
    const o = orientB(b, sym);
    const k = `${o.w}x${o.h}:${o.cells}:${o.start}`;
    if (!best || k < best) best = k;
  }
  return best;
}

/** How alike two boards look: the smallest number of differing cells over the symmetries (same size only). */
export function distance(a: Board, b: Board): number {
  if (a.w * a.h !== b.w * b.h) return 999;
  let best = 999;
  for (let sym = 0; sym < 8; sym++) {
    const o = orientB(b, sym);
    if (o.w !== a.w) continue;
    let d = 0;
    for (let i = 0; i < a.cells.length; i++) if (a.cells[i] !== o.cells[i]) d++;
    best = Math.min(best, d);
  }
  return best;
}
