// 히토리 (Hitori): an N×N grid of numbers. Cover cells with stones so that
// - no number is left twice in any row or column,
// - stones never touch side by side,
// - the uncovered cells stay one connected piece, and
// - only a repeated number is covered: a stone's number matches a number left uncovered in its row or column.
// The last rule (common in apps; Nikoli's puzzles keep it by construction) makes the answer the only one: without it a
// cell could often be covered "for free". It also gives the classic first step: a number that is alone in its row and
// column stays.
// Boards come from a planted answer: a Latin square for the kept cells, a stone pattern, and each stone given the number
// of a kept cell in its row or column. A board is kept only when the step solver below finishes it within its size's
// budget of "what if" steps; every step is forced, so a finished board has exactly that answer.
//
// Self-contained (no imports) so `scripts/logic-pool.ts` can run it in Node to build the puzzle pool.

/** Board sizes, in cells per side. Challenge boards are HITORI_CHALLENGE_SIZE. */
export const HITORI_SIZES = [6, 8, 10] as const;
export const HITORI_CHALLENGE_SIZE = 10;

/** Marks while playing: 0 empty, 1 stone (covered), 2 ring (kept). */
export type HitoriPuzzle = { size: number; grid: ArrayLike<number> };

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nbCache = new Map<number, number[][]>();
/** Orthogonal neighbours of every cell. */
export function neighbours(n: number): number[][] {
  const hit = nbCache.get(n);
  if (hit) return hit;
  const out: number[][] = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, list: number[] = [];
    if (r > 0) list.push(i - n);
    if (r < n - 1) list.push(i + n);
    if (c > 0) list.push(i - 1);
    if (c < n - 1) list.push(i + 1);
    out.push(list);
  }
  nbCache.set(n, out);
  return out;
}

const lineCache = new Map<number, number[][]>();
/** Every row, then every column, as cell lists. */
export function lines(n: number): number[][] {
  const hit = lineCache.get(n);
  if (hit) return hit;
  const out: number[][] = [];
  for (let r = 0; r < n; r++) out.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) out.push(Array.from({ length: n }, (_, r) => r * n + c));
  lineCache.set(n, out);
  return out;
}
/** The other cells of a cell's row and column. */
const crossCache = new Map<number, number[][]>();
function cross(n: number): number[][] {
  const hit = crossCache.get(n);
  if (hit) return hit;
  const out: number[][] = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, list: number[] = [];
    for (let k = 0; k < n; k++) { if (k !== c) list.push(r * n + k); if (k !== r) list.push(k * n + c); }
    out.push(list);
  }
  crossCache.set(n, out);
  return out;
}

/** Whether the cells where `open(i)` holds are one connected piece (true when there are none). */
function connected(n: number, open: (i: number) => boolean): boolean {
  const N = n * n, nb = neighbours(n);
  let start = -1, total = 0;
  for (let i = 0; i < N; i++) if (open(i)) { total++; if (start < 0) start = i; }
  if (total === 0) return true;
  const seen = new Uint8Array(N);
  const stack = [start]; seen[start] = 1;
  let reached = 1;
  while (stack.length) {
    const c = stack.pop()!;
    for (const j of nb[c]) if (!seen[j] && open(j)) { seen[j] = 1; reached++; stack.push(j); }
  }
  return reached === total;
}

// ─── checking a player's board ────────────────────────────────────────────────────────────────────────────────

/** Whether `marks` (1 = stone) is a full answer: the rules, not a comparison with the stored answer. */
export function isSolved(p: HitoriPuzzle, marks: ArrayLike<number>): boolean {
  const n = p.size, N = n * n, nb = neighbours(n), cr = cross(n);
  const black = (i: number) => marks[i] === 1;
  for (let i = 0; i < N; i++) {
    if (!black(i)) continue;
    if (nb[i].some(black)) return false;
    if (!cr[i].some((j) => !black(j) && p.grid[j] === p.grid[i])) return false;
  }
  for (const line of lines(n)) {
    const seen = new Set<number>();
    for (const i of line) {
      if (black(i)) continue;
      if (seen.has(p.grid[i])) return false;
      seen.add(p.grid[i]);
    }
  }
  return connected(n, (i) => !black(i));
}

/**
 * What the board shows while playing. `bad`: stones touching a stone, rings sharing a number with another ring in their
 * row or column, and the stones walling off part of the kept cells. `dup`: uncovered numbers still repeated in a line.
 */
export function feedback(p: HitoriPuzzle, marks: ArrayLike<number>): { bad: Set<number>; dup: Set<number> } {
  const n = p.size, N = n * n, nb = neighbours(n);
  const bad = new Set<number>(), dup = new Set<number>();
  const black = (i: number) => marks[i] === 1;
  for (let i = 0; i < N; i++) if (black(i) && nb[i].some(black)) bad.add(i);
  for (const line of lines(n)) {
    const by = new Map<number, number[]>();
    for (const i of line) if (!black(i)) by.set(p.grid[i], [...(by.get(p.grid[i]) ?? []), i]);
    for (const cells of by.values()) {
      if (cells.length < 2) continue;
      cells.forEach((i) => dup.add(i));
      const rings = cells.filter((i) => marks[i] === 2);
      if (rings.length > 1) rings.forEach((i) => bad.add(i));
    }
  }
  // Kept cells cut apart: the stones touching any piece but the biggest frown.
  const comp = new Int32Array(N).fill(-1), sizes: number[] = [];
  for (let i = 0; i < N; i++) {
    if (black(i) || comp[i] >= 0) continue;
    const id = sizes.length, stack = [i];
    comp[i] = id; let size = 1;
    while (stack.length) { const c = stack.pop()!; for (const j of nb[c]) if (!black(j) && comp[j] < 0) { comp[j] = id; size++; stack.push(j); } }
    sizes.push(size);
  }
  if (sizes.length > 1) {
    const main = sizes.indexOf(Math.max(...sizes));
    for (let i = 0; i < N; i++) if (black(i) && nb[i].some((j) => !black(j) && comp[j] !== main)) bad.add(i);
  }
  return { bad, dup };
}

// ─── the solver ───────────────────────────────────────────────────────────────────────────────────────────────

const U = 0, B = 1, W = 2;
/** Why a cell was decided (the replay's notes). */
export type HitoriRule = 'alone' | 'sandwich' | 'pair' | 'beside' | 'twin' | 'cut' | 'probe';
export type HitoriStep = { cells: number[]; value: 1 | 2; rule: HitoriRule; at: number };

/** A contradiction in a partly decided board (`st`: 0 open, 1 stone, 2 kept). */
function broken(n: number, grid: ArrayLike<number>, st: Int8Array): boolean {
  const N = n * n, nb = neighbours(n), cr = cross(n);
  for (let i = 0; i < N; i++) {
    if (st[i] === B) {
      if (nb[i].some((j) => st[j] === B)) return true;
      // a stone needs a twin that can still stay
      if (!cr[i].some((j) => st[j] !== B && grid[j] === grid[i])) return true;
    } else if (st[i] === W) {
      if (cr[i].some((j) => st[j] === W && grid[j] === grid[i])) return true;
    }
  }
  return !connectedKept(n, st, -1);
}
/** Whether every kept cell can still reach the others through cells that are not stones (`skip` counted as a stone). */
function connectedKept(n: number, st: Int8Array, skip: number): boolean {
  const N = n * n, nb = neighbours(n);
  let start = -1, kept = 0;
  for (let i = 0; i < N; i++) if (st[i] === W && i !== skip) { kept++; if (start < 0) start = i; }
  if (start < 0) return true;
  const seen = new Uint8Array(N);
  const stack = [start]; seen[start] = 1;
  let reached = 1;
  while (stack.length) {
    const c = stack.pop()!;
    for (const j of nb[c]) if (!seen[j] && j !== skip && st[j] !== B) { seen[j] = 1; if (st[j] === W) reached++; stack.push(j); }
  }
  return reached === kept;
}

/** One deduction on `st`, or null when no rule applies. Rules in the order a person tends to look for them. */
function deduce(n: number, grid: ArrayLike<number>, st: Int8Array): HitoriStep | null {
  const N = n * n, nb = neighbours(n), cr = cross(n);
  // A stone's neighbours stay.
  for (let i = 0; i < N; i++) {
    if (st[i] !== B) continue;
    const out = nb[i].filter((j) => st[j] === U);
    if (out.length) return { cells: out, value: 2, rule: 'beside', at: i };
  }
  // A kept number covers its twins in its row and column.
  for (let i = 0; i < N; i++) {
    if (st[i] !== W) continue;
    const out = cr[i].filter((j) => st[j] === U && grid[j] === grid[i]);
    if (out.length) return { cells: out, value: 1, rule: 'twin', at: i };
  }
  // A number with no twin left that could stay is kept (a stone needs one).
  for (let i = 0; i < N; i++) {
    if (st[i] !== U) continue;
    if (!cr[i].some((j) => st[j] !== B && grid[j] === grid[i])) return { cells: [i], value: 2, rule: 'alone', at: i };
  }
  for (const line of lines(n)) {
    for (let k = 0; k + 2 < n; k++) {
      // A ? A: the middle stays (as a stone it would leave both A's kept).
      const [a, m, b] = [line[k], line[k + 1], line[k + 2]];
      if (st[m] === U && grid[a] === grid[b]) return { cells: [m], value: 2, rule: 'sandwich', at: m };
    }
    for (let k = 0; k + 1 < n; k++) {
      // A A side by side: one of them stays, so every other A in the line is covered.
      const [a, b] = [line[k], line[k + 1]];
      if (grid[a] !== grid[b]) continue;
      const out = line.filter((j) => j !== a && j !== b && st[j] === U && grid[j] === grid[a]);
      if (out.length) return { cells: out, value: 1, rule: 'pair', at: a };
    }
  }
  // A cell whose stone would wall off part of the kept cells stays.
  for (let i = 0; i < N; i++) {
    if (st[i] !== U) continue;
    if (!connectedKept(n, st, i)) return { cells: [i], value: 2, rule: 'cut', at: i };
  }
  return null;
}

function settle(n: number, grid: ArrayLike<number>, st: Int8Array, steps?: HitoriStep[]): boolean {
  for (;;) {
    if (broken(n, grid, st)) return false;
    const s = deduce(n, grid, st);
    if (!s) return true;
    for (const c of s.cells) st[c] = s.value;
    steps?.push(s);
  }
}

/**
 * Solves with human rules. `probe`: when the plain rules stop, try one open cell each way and keep the other choice when
 * one runs into a contradiction under the plain rules (the "what if" move). Returns the steps, the final state, whether
 * every cell was decided, and how many probes were needed (the board's difficulty).
 */
export function solveSteps(n: number, grid: ArrayLike<number>, probe = true, maxProbes = 200): { steps: HitoriStep[]; state: Int8Array; solved: boolean; probes: number } {
  const st = new Int8Array(n * n);
  const steps: HitoriStep[] = [];
  let probes = 0;
  for (;;) {
    if (!settle(n, grid, st, steps)) return { steps, state: st, solved: false, probes };
    if (!st.includes(U)) return { steps, state: st, solved: true, probes };
    if (!probe || probes >= maxProbes) return { steps, state: st, solved: false, probes };
    let found = false;
    for (let i = 0; i < n * n && !found; i++) {
      if (st[i] !== U) continue;
      for (const v of [B, W] as const) {
        const copy = st.slice();
        copy[i] = v;
        if (!settle(n, grid, copy)) {
          const other = v === B ? W : B;
          st[i] = other; probes++;
          steps.push({ cells: [i], value: other as 1 | 2, rule: 'probe', at: i });
          found = true; break;
        }
      }
    }
    if (!found) return { steps, state: st, solved: false, probes };
  }
}

/** Counts answers up to `limit` by search (rules first, then a guess). `cap` bounds the work; hitting it reports `limit`. */
export function countSolutions(n: number, grid: ArrayLike<number>, limit = 2, cap = 50_000): { count: number; sol: number[] | null } {
  let count = 0, nodes = 0, sol: number[] | null = null;
  const go = (st: Int8Array) => {
    if (count >= limit) return;
    if (++nodes > cap) { count = limit; return; }
    if (!settle(n, grid, st)) return;
    const i = st.indexOf(U);
    if (i < 0) {
      const marks = Array.from(st, (v) => (v === B ? 1 : 0));
      if (isSolved({ size: n, grid }, marks)) { count++; sol ??= marks; }
      return;
    }
    for (const v of [B, W]) { const copy = st.slice(); copy[i] = v; go(copy); if (count >= limit) return; }
  };
  go(new Int8Array(n * n));
  return { count, sol };
}

// ─── the generator ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Per size: stone share, the "what if" budget, and whether a board must need a hard step (a wall-off "cut" or a "what
 * if"). 6×6 is plain rules only; 8×8 may need up to 2 "what if" steps; 10×10 always needs a hard step.
 */
const LADDER: Record<number, { stones: [number, number]; probes: number; minProbes: number; hard?: boolean }> = {
  5: { stones: [0.26, 0.32], probes: 0, minProbes: 0 },
  6: { stones: [0.27, 0.33], probes: 0, minProbes: 0 },
  8: { stones: [0.28, 0.34], probes: 2, minProbes: 0 },
  10: { stones: [0.28, 0.34], probes: 8, minProbes: 0, hard: true },
};
const ladderOf = (n: number) => LADDER[n] ?? LADDER[Math.max(...Object.keys(LADDER).map(Number).filter((k) => k <= n), 5)];

/** A random Latin square (row by row, each row a random permutation that fits, with restarts). */
function latin(n: number, r: () => number): number[] {
  for (;;) {
    const g: number[] = [];
    const colUsed = Array.from({ length: n }, () => new Set<number>());
    let ok = true;
    for (let row = 0; row < n && ok; row++) {
      // random fill with backtracking inside the row
      const cells = new Array<number>(n).fill(0);
      const tryCol = (c: number, used: Set<number>): boolean => {
        if (c === n) return true;
        const opts = Array.from({ length: n }, (_, k) => k + 1).filter((v) => !used.has(v) && !colUsed[c].has(v));
        for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
        for (const v of opts) { used.add(v); cells[c] = v; if (tryCol(c + 1, used)) return true; used.delete(v); }
        return false;
      };
      if (!tryCol(0, new Set())) { ok = false; break; }
      cells.forEach((v, c) => colUsed[c].add(v));
      g.push(...cells);
    }
    if (ok) return g;
  }
}

/** A stone pattern: no two touching, kept cells connected, about `share` of the board. */
function pattern(n: number, share: number, r: () => number): Uint8Array {
  const N = n * n, nb = neighbours(n), black = new Uint8Array(N);
  const order = Array.from({ length: N }, (_, i) => i);
  for (let k = N - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  let count = 0;
  for (const i of order) {
    if (count >= share * N) break;
    if (nb[i].some((j) => black[j])) continue;
    black[i] = 1;
    if (!connected(n, (j) => !black[j])) { black[i] = 0; continue; }
    count++;
  }
  return black;
}

/** The numbers of a board: the Latin value on kept cells, a kept twin's number (picked by `pick`) on stones. */
function numbersOf(n: number, base: number[], black: Uint8Array, pick: (opts: number[]) => number): number[] {
  const cr = cross(n);
  return base.map((v, i) => {
    if (!black[i]) return v;
    const opts = [...new Set(cr[i].filter((j) => !black[j]).map((j) => base[j]))];
    return pick(opts);
  });
}

const openAfterRules = (n: number, grid: ArrayLike<number>) => {
  const st = new Int8Array(n * n);
  if (!settle(n, grid, st)) return Infinity;
  let open = 0;
  for (const v of st) if (v === U) open++;
  return open;
};

/**
 * The board for a seed (deterministic). Plants an answer, then repairs it step by step (another twin's number on a
 * stone, or a stone moved) while the cells the plain rules leave open do not grow, until the step solver finishes it
 * within the size's "what if" budget. `answer` is 1 on stones.
 */
export function generate(n: number, seed: number): { grid: number[]; answer: number[] } {
  const r = rng(seed ^ 0x51f15e);
  const L = ladderOf(n);
  const N = n * n, nb = neighbours(n), cr = cross(n);
  for (let attempt = 0; ; attempt++) {
    const base = latin(n, r);
    const black = pattern(n, L.stones[0] + r() * (L.stones[1] - L.stones[0]), r);
    const choose = (opts: number[]) => opts[Math.floor(r() * opts.length)];
    let grid = numbersOf(n, base, black, choose);
    let open = openAfterRules(n, grid);
    for (let step = 0; step < 60 * n; step++) {
      if (open === 0 || (L.probes > 0 && open < N)) {
        const run = solveSteps(n, grid, L.probes > 0, L.probes);
        const hardOk = !L.hard || run.steps.some((s) => s.rule === 'cut' || s.rule === 'probe');
        if (run.solved && hardOk && run.probes >= L.minProbes && run.state.every((v, i) => (v === B) === (black[i] === 1))) {
          return { grid, answer: Array.from(black) };
        }
        if (open === 0 && L.minProbes === 0) break; // solved plainly but off the plan or too easy: start over
      }
      // Mutate: a stone takes another twin's number, or a stone moves to a free spot.
      const next = grid.slice(), nextBlack = black.slice();
      if (r() < 0.6) {
        const stones = Array.from(black.keys()).filter((i) => black[i]);
        const i = stones[Math.floor(r() * stones.length)];
        const opts = [...new Set(cr[i].filter((j) => !black[j]).map((j) => base[j]))];
        next[i] = choose(opts);
      } else {
        const stones = Array.from(black.keys()).filter((i) => black[i]);
        const from = stones[Math.floor(r() * stones.length)];
        const to = Math.floor(r() * N);
        if (black[to] || nb[to].some((j) => j !== from && black[j])) continue;
        nextBlack[from] = 0; nextBlack[to] = 1;
        if (!connected(n, (j) => !nextBlack[j])) continue;
        next[from] = base[from];
        const opts = [...new Set(cr[to].filter((j) => !nextBlack[j]).map((j) => base[j]))];
        next[to] = choose(opts);
        // the moved stone's old twins may now lack a kept twin: give them one again
        for (let i = 0; i < N; i++) if (nextBlack[i] && !cr[i].some((j) => !nextBlack[j] && next[j] === next[i])) {
          next[i] = choose([...new Set(cr[i].filter((j) => !nextBlack[j]).map((j) => base[j]))]);
        }
      }
      const o = openAfterRules(n, next);
      if (o <= open) { grid = next; black.set(nextBlack); open = o; }
    }
    void attempt;
  }
}

/** The pool string of a board's answer: '1' on stones, '0' elsewhere. */
export const encodeCells = (cells: ArrayLike<number>) => Array.from(cells, (v) => (v === 1 ? '1' : '0')).join('');
