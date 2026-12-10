// 누리카베 (Nurikabe, 섬 만들기): an N×N grid with numbers. Fill cells with stones (the sea) so that
// - every number sits in an island of exactly that many empty cells, one number per island,
// - all the stones form one connected sea, and
// - no 2×2 square is all stones.
// Boards are built from a planted answer: a sea grown at random, one number per island. A board is kept only when the
// step solver below finishes it with human rules (no guessing), which also proves the answer is the only one: every rule
// it uses is forced, so a board it completes has exactly that answer.
//
// Self-contained (no imports) so `scripts/logic-pool.ts` can run it in Node to build the puzzle pool.

/** Board sizes, in cells per side. Challenge boards are NURI_CHALLENGE_SIZE. */
export const NURI_SIZES = [6, 8, 10] as const;
export const NURI_CHALLENGE_SIZE = 10;

/** Cell state while playing: 0 empty, 1 stone (sea), 2 dot (marked island). Numbered cells stay 0. */
export type NuriPuzzle = { size: number; clues: ArrayLike<number> };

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

/** Top-left corners of every 2×2 square. */
const squares = (n: number) => {
  const out: [number, number, number, number][] = [];
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) { const i = r * n + c; out.push([i, i + 1, i + n, i + n + 1]); }
  return out;
};

// ─── checking a player's board ────────────────────────────────────────────────────────────────────────────────

/** Whether `marks` (1 = stone) is a full answer: the rules, not a comparison with the stored answer. */
export function isSolved(p: NuriPuzzle, marks: ArrayLike<number>): boolean {
  const n = p.size, N = n * n, nb = neighbours(n);
  const black = (i: number) => marks[i] === 1 && !p.clues[i];
  for (let i = 0; i < N; i++) if (p.clues[i] && marks[i] === 1) return false;
  for (const [a, b, c, d] of squares(n)) if (black(a) && black(b) && black(c) && black(d)) return false;
  const seen = new Uint8Array(N);
  let firstBlack = -1, blacks = 0;
  for (let i = 0; i < N; i++) if (black(i)) { blacks++; if (firstBlack < 0) firstBlack = i; }
  if (firstBlack >= 0) {
    const stack = [firstBlack]; seen[firstBlack] = 1; let k = 0;
    while (stack.length) { const i = stack.pop()!; k++; for (const j of nb[i]) if (!seen[j] && black(j)) { seen[j] = 1; stack.push(j); } }
    if (k !== blacks) return false;
  }
  for (let i = 0; i < N; i++) {
    if (seen[i] || black(i)) continue;
    const cells = [i]; seen[i] = 1; let clue = 0;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (p.clues[c]) { if (clue) return false; clue = p.clues[c]; }
      for (const j of nb[c]) if (!seen[j] && !black(j)) { seen[j] = 1; cells.push(j); }
    }
    if (clue !== cells.length) return false;
  }
  return true;
}

/**
 * What the board shows while playing. `bad`: stones in an all-stone 2×2 square, and numbers whose island (the number with
 * the dots joined to it) is too big or holds another number. `done`: numbers whose island is the right size and walled in.
 */
export function feedback(p: NuriPuzzle, marks: ArrayLike<number>): { bad: Set<number>; done: Set<number> } {
  const n = p.size, N = n * n, nb = neighbours(n);
  const bad = new Set<number>(), done = new Set<number>();
  const black = (i: number) => marks[i] === 1 && !p.clues[i];
  for (const sq of squares(n)) if (sq.every(black)) sq.forEach((i) => bad.add(i));
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (seen[i] || !(p.clues[i] || marks[i] === 2)) continue;
    const cells = [i]; seen[i] = 1;
    const nums: number[] = [];
    let open = false;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (p.clues[c]) nums.push(c);
      for (const j of nb[c]) {
        if (black(j)) continue;
        if (p.clues[j] || marks[j] === 2) { if (!seen[j]) { seen[j] = 1; cells.push(j); } } else open = true;
      }
    }
    if (nums.length > 1 || (nums.length === 1 && cells.length > p.clues[nums[0]])) nums.forEach((c) => bad.add(c));
    else if (nums.length === 1 && !open && cells.length === p.clues[nums[0]]) done.add(nums[0]);
  }
  return { bad, done };
}

// ─── the solver ───────────────────────────────────────────────────────────────────────────────────────────────

const U = 0, B = 1, W = 2;
/** Why a cell was decided (the replay's notes). */
export type NuriRule = 'one' | 'between' | 'full' | 'far' | 'exit' | 'square' | 'sea' | 'count' | 'probe';
export type NuriStep = { cells: number[]; value: 1 | 2; rule: NuriRule; at: number };

type Comp = { cells: number[]; clue: number; v: number };

/**
 * One deduction on `st` (0 open, 1 stone, 2 island). Returns the cells it decided, null when no rule applies, or
 * 'fail' when the board has no answer from here. Rules in the order a person tends to look for them.
 */
function deduce(n: number, clues: ArrayLike<number>, st: Int8Array, totalWhite: number): NuriStep | null | 'fail' {
  const N = n * n, nb = neighbours(n);
  const comp = new Int32Array(N).fill(-1);
  const comps: Comp[] = [];
  for (let i = 0; i < N; i++) {
    if (st[i] !== W || comp[i] >= 0) continue;
    const id = comps.length, cells = [i];
    comp[i] = id;
    let clue = -1;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (clues[c]) { if (clue >= 0) return 'fail'; clue = c; }
      for (const j of nb[c]) if (st[j] === W && comp[j] < 0) { comp[j] = id; cells.push(j); }
    }
    const v = clue >= 0 ? clues[clue] : 0;
    if (clue >= 0 && cells.length > v) return 'fail';
    comps.push({ cells, clue, v });
  }
  const isClue = (id: number) => comps[id].clue >= 0;
  // A finished island: its edge is sea ("1" first: it has no room at all).
  for (const rule of ['one', 'full'] as const) {
    for (const cp of comps) {
      if (cp.clue < 0 || cp.cells.length !== cp.v || (rule === 'one') !== (cp.v === 1)) continue;
      const out = new Set<number>();
      for (const c of cp.cells) for (const j of nb[c]) if (st[j] === U) out.add(j);
      if (out.size) return { cells: [...out], value: 1, rule, at: cp.clue };
    }
  }
  // An open cell between two numbered islands would join them.
  for (let i = 0; i < N; i++) {
    if (st[i] !== U) continue;
    let a = -1;
    for (const j of nb[i]) {
      if (st[j] !== W || !isClue(comp[j])) continue;
      if (a < 0) a = comp[j];
      else if (a !== comp[j]) return { cells: [i], value: 1, rule: 'between', at: i };
    }
  }
  // Counts: all the sea or all the land is known.
  let nB = 0, nW = 0;
  for (let i = 0; i < N; i++) { if (st[i] === B) nB++; else if (st[i] === W) nW++; }
  if (nW > totalWhite || nB > N - totalWhite) return 'fail';
  // Cells no island can reach are sea.
  const reach = new Uint8Array(N);
  const dist = new Int16Array(N);
  for (let id = 0; id < comps.length; id++) {
    const cp = comps[id];
    if (cp.clue < 0) continue;
    const left = cp.v - cp.cells.length;
    dist.fill(-1);
    const queue = cp.cells.slice();
    for (const c of queue) { dist[c] = 0; reach[c] = 1; }
    for (let k = 0; k < queue.length; k++) {
      const c = queue[k];
      if (dist[c] >= left) continue;
      for (const j of nb[c]) {
        if (dist[j] >= 0 || st[j] === B) continue;
        if (st[j] === W && comp[j] !== id && isClue(comp[j])) continue;
        if (st[j] === U && nb[j].some((x) => st[x] === W && comp[x] !== id && isClue(comp[x]))) continue;
        dist[j] = dist[c] + 1; reach[j] = 1; queue.push(j);
      }
    }
  }
  for (let i = 0; i < N; i++) if (st[i] === W && !reach[i]) return 'fail';
  const far: number[] = [];
  for (let i = 0; i < N; i++) if (st[i] === U && !reach[i]) far.push(i);
  if (far.length) return { cells: far, value: 1, rule: 'far', at: far[0] };
  // An island (or a lone piece of land) with one way out must grow through it.
  for (const cp of comps) {
    if (cp.clue >= 0 && cp.cells.length === cp.v) continue;
    const exits = new Set<number>();
    for (const c of cp.cells) for (const j of nb[c]) if (st[j] === U) exits.add(j);
    if (!exits.size) return 'fail';
    if (exits.size === 1) { const [e] = exits; return { cells: [e], value: 2, rule: 'exit', at: e }; }
  }
  // Three stones in a 2×2 square: the fourth is land.
  for (const sq of squares(n)) {
    let b = 0, u = -1, us = 0;
    for (const i of sq) { if (st[i] === B) b++; else if (st[i] === U) { u = i; us++; } }
    if (b === 4) return 'fail';
    if (b === 3 && us === 1) return { cells: [u], value: 2, rule: 'square', at: u };
  }
  // The sea stays in one piece: a sea part with one way out takes it.
  const totalBlack = N - totalWhite;
  if (nB > 0) {
    const seen = new Uint8Array(N);
    let first = -1;
    for (let i = 0; i < N && first < 0; i++) if (st[i] === B) first = i;
    const stack = [first]; seen[first] = 1; let got = 0;
    while (stack.length) { const i = stack.pop()!; if (st[i] === B) got++; for (const j of nb[i]) if (!seen[j] && st[j] !== W) { seen[j] = 1; stack.push(j); } }
    if (got !== nB) return 'fail';
    const bc = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (st[i] !== B || bc[i]) continue;
      const cells = [i]; bc[i] = 1;
      const exits = new Set<number>();
      for (let k = 0; k < cells.length; k++) for (const j of nb[cells[k]]) {
        if (st[j] === B && !bc[j]) { bc[j] = 1; cells.push(j); } else if (st[j] === U) exits.add(j);
      }
      if (cells.length < totalBlack) {
        if (!exits.size) return 'fail';
        if (exits.size === 1) { const [e] = exits; return { cells: [e], value: 1, rule: 'sea', at: e }; }
      }
    }
  }
  if (nB === totalBlack || nW === totalWhite) {
    const rest: number[] = [];
    for (let i = 0; i < N; i++) if (st[i] === U) rest.push(i);
    if (rest.length) return { cells: rest, value: nB === totalBlack ? 2 : 1, rule: 'count', at: rest[0] };
  }
  return null;
}

const sumOf = (clues: ArrayLike<number>) => { let s = 0; for (let i = 0; i < clues.length; i++) s += clues[i]; return s; };

/** Starting state: numbered cells are land. */
const startState = (n: number, clues: ArrayLike<number>) => { const st = new Int8Array(n * n); for (let i = 0; i < n * n; i++) if (clues[i]) st[i] = W; return st; };

/** Runs the plain rules to a standstill. false: no answer from here. */
function settle(n: number, clues: ArrayLike<number>, st: Int8Array, total: number, steps?: NuriStep[]): boolean {
  for (;;) {
    const s = deduce(n, clues, st, total);
    if (s === 'fail') return false;
    if (!s) return true;
    for (const c of s.cells) st[c] = s.value;
    steps?.push(s);
  }
}

/**
 * Solves with human rules. `probe`: when the plain rules stop, try one open cell each way (stone, then land) and keep the
 * other choice when one runs into a contradiction under the plain rules (the "what if" move). Returns the steps, the
 * final state and whether every cell was decided, plus how many probes were needed (the board's difficulty).
 */
export function solveSteps(n: number, clues: ArrayLike<number>, probe = true, maxProbes = 200): { steps: NuriStep[]; state: Int8Array; solved: boolean; probes: number } {
  const total = sumOf(clues);
  const st = startState(n, clues);
  const steps: NuriStep[] = [];
  let probes = 0;
  for (;;) {
    if (!settle(n, clues, st, total, steps)) return { steps, state: st, solved: false, probes };
    if (!st.includes(U)) return { steps, state: st, solved: true, probes };
    if (!probe || probes >= maxProbes) return { steps, state: st, solved: false, probes };
    // Open cells next to land first: that is where a "what if" pays off.
    const order: number[] = [];
    const nb = neighbours(n);
    for (let i = 0; i < n * n; i++) if (st[i] === U && nb[i].some((j) => st[j] === W)) order.push(i);
    for (let i = 0; i < n * n; i++) if (st[i] === U && !order.includes(i)) order.push(i);
    let found = false;
    for (const i of order) {
      for (const v of [B, W] as const) {
        const copy = st.slice();
        copy[i] = v;
        if (!settle(n, clues, copy, total)) {
          const other = v === B ? W : B;
          st[i] = other; probes++;
          steps.push({ cells: [i], value: other as 1 | 2, rule: 'probe', at: i });
          found = true; break;
        }
      }
      if (found) break;
    }
    if (!found) return { steps, state: st, solved: false, probes };
  }
}

/**
 * Counts answers up to `limit` by search (rules first, then a guess on an open cell). Used by the tests to prove the
 * generator's boards have one answer. `cap` bounds the work; a search that hits it reports `limit`.
 */
export function countSolutions(n: number, clues: ArrayLike<number>, limit = 2, cap = 50_000): { count: number; sol: number[] | null } {
  const total = sumOf(clues), nb = neighbours(n);
  let count = 0, nodes = 0;
  let sol: number[] | null = null;
  const rec = (st: Int8Array) => {
    if (count >= limit) return;
    if (++nodes > cap) { count = limit; return; }
    if (!settle(n, clues, st, total)) return;
    let pick = -1;
    for (let i = 0; i < n * n && pick < 0; i++) if (st[i] === U && nb[i].some((j) => st[j] === W)) pick = i;
    for (let i = 0; i < n * n && pick < 0; i++) if (st[i] === U) pick = i;
    if (pick < 0) {
      const black = Array.from(st, (v) => (v === B ? 1 : 0));
      if (isSolved({ size: n, clues }, black)) { count++; sol ??= black; }
      return;
    }
    for (const v of [W, B]) { const copy = st.slice(); copy[pick] = v; rec(copy); if (count >= limit) return; }
  };
  rec(startState(n, clues));
  return { count, sol };
}

// ─── the generator ────────────────────────────────────────────────────────────────────────────────────────────

/** Per size: the biggest island, the share of sea, and how many "what if" moves a board may need (the ladder). */
// `minProbes`: the board must need at least that many (10×10 boards are never solved by the plain rules alone).
// `ones`: at most that many islands of one cell (they are the easy numbers; real boards have few).
const LADDER: Record<number, { maxIsland: number; sea: [number, number]; probes: number; minProbes: number; ones: number }> = {
  5: { maxIsland: 5, sea: [0.5, 0.58], probes: 0, minProbes: 0, ones: 2 },
  6: { maxIsland: 6, sea: [0.48, 0.56], probes: 0, minProbes: 0, ones: 2 },
  7: { maxIsland: 7, sea: [0.54, 0.6], probes: 1, minProbes: 0, ones: 3 },
  8: { maxIsland: 9, sea: [0.5, 0.57], probes: 2, minProbes: 0, ones: 3 },
  10: { maxIsland: 12, sea: [0.5, 0.57], probes: 8, minProbes: 2, ones: 4 },
};
const ladder = (n: number) => LADDER[n] ?? (n < 6 ? LADDER[5] : n < 8 ? LADDER[7] : n < 10 ? LADDER[8] : LADDER[10]);

/** A random sea: grown from one cell, never a 2×2 of stones, until enough of the board is sea and no island is too big. */
function growSea(n: number, rand: () => number): number[] | null {
  const N = n * n, nb = neighbours(n), { maxIsland, sea } = ladder(n);
  const target = Math.round(N * (sea[0] + rand() * (sea[1] - sea[0])));
  const black = new Uint8Array(N), blocked = new Uint8Array(N);
  const start = Math.floor(rand() * N);
  black[start] = 1;
  let count = 1;
  const islands = () => {
    const seen = new Uint8Array(N), out: number[][] = [];
    for (let i = 0; i < N; i++) {
      if (black[i] || seen[i]) continue;
      const cells = [i]; seen[i] = 1;
      for (let k = 0; k < cells.length; k++) for (const j of nb[cells[k]]) if (!black[j] && !seen[j]) { seen[j] = 1; cells.push(j); }
      out.push(cells);
    }
    return out;
  };
  const makesSquare = (i: number) => {
    const r = Math.floor(i / n), c = i % n;
    for (const [dr, dc] of [[-1, -1], [-1, 0], [0, -1], [0, 0]]) {
      const r0 = r + dr, c0 = c + dc;
      if (r0 < 0 || c0 < 0 || r0 >= n - 1 || c0 >= n - 1) continue;
      const a = r0 * n + c0;
      if ([a, a + 1, a + n, a + n + 1].every((x) => x === i || black[x])) return true;
    }
    return false;
  };
  for (let guard = 0; guard < N * 8; guard++) {
    // Past the target, only cells of islands that are still too big.
    let pool: Set<number> | null = null;
    if (count >= target) {
      const big = islands().filter((is) => is.length > maxIsland);
      if (!big.length) break;
      pool = new Set(big.flat());
    }
    const frontier: number[] = [];
    for (let i = 0; i < N; i++) if (!black[i] && !blocked[i] && (!pool || pool.has(i)) && nb[i].some((j) => black[j])) frontier.push(i);
    if (!frontier.length) return null;
    const i = frontier[Math.floor(rand() * frontier.length)];
    if (makesSquare(i)) { blocked[i] = 1; continue; }
    // Mostly skip a cell that would cut a neighbour off as a one-cell island.
    if (rand() < 0.9 && nb[i].some((j) => !black[j] && nb[j].every((x) => x === i || black[x]))) continue;
    black[i] = 1; count++;
  }
  if (islands().some((is) => is.length > maxIsland)) return null;
  return Array.from(black);
}

/** The islands of a planted answer (white components). */
function islandsOf(n: number, black: ArrayLike<number>): number[][] {
  const N = n * n, nb = neighbours(n), seen = new Uint8Array(N), out: number[][] = [];
  for (let i = 0; i < N; i++) {
    if (black[i] || seen[i]) continue;
    const cells = [i]; seen[i] = 1;
    for (let k = 0; k < cells.length; k++) for (const j of nb[cells[k]]) if (!black[j] && !seen[j]) { seen[j] = 1; cells.push(j); }
    out.push(cells);
  }
  return out;
}

/** One number per island: kept where the island already has one (the first, if it has several), else at a random cell. */
function placeClues(n: number, black: ArrayLike<number>, rand: () => number, keep?: ArrayLike<number>): number[] {
  const clues = new Array<number>(n * n).fill(0);
  for (const cells of islandsOf(n, black)) {
    const at = keep ? cells.filter((c) => keep[c]) : [];
    clues[at.length ? at[0] : cells[Math.floor(rand() * cells.length)]] = cells.length;
  }
  return clues;
}

/** Whether the stones of `black` are one piece with no 2×2 square. */
function seaOk(n: number, black: ArrayLike<number>): boolean {
  const N = n * n, nb = neighbours(n);
  for (const sq of squares(n)) if (sq.every((i) => black[i])) return false;
  let first = -1, total = 0;
  for (let i = 0; i < N; i++) if (black[i]) { total++; if (first < 0) first = i; }
  if (first < 0) return false;
  const seen = new Uint8Array(N), stack = [first]; seen[first] = 1; let got = 0;
  while (stack.length) { const i = stack.pop()!; got++; for (const j of nb[i]) if (black[j] && !seen[j]) { seen[j] = 1; stack.push(j); } }
  return got === total;
}

/** Cells the plain rules leave open (0 = the board is solved without guessing). */
function openAfterRules(n: number, clues: ArrayLike<number>): { open: number[]; ok: boolean } {
  const st = startState(n, clues);
  const ok = settle(n, clues, st, sumOf(clues));
  const open: number[] = [];
  for (let i = 0; i < n * n; i++) if (st[i] === U) open.push(i);
  return { open, ok };
}

/**
 * Board for (size, seed): the numbers and the answer (1 = stone). Deterministic. Every board is finished by the step
 * solver within the size's "what if" budget, so its answer is the only one.
 * A random sea rarely makes a board with one answer, so it is repaired step by step: where the rules get stuck, a number
 * moves to another cell of its island or a cell changes between sea and land (islands get new numbers to match), and a
 * change is kept when the rules leave no more cells open than before.
 */
export function generate(n: number, seed: number): { clues: number[]; answer: number[] } {
  const { probes, minProbes, maxIsland, ones } = ladder(n);
  const fits = (b: ArrayLike<number>) => { let k = 0; for (const is of islandsOf(n, b)) { if (is.length > maxIsland) return false; if (is.length === 1) k++; } return k <= ones; };
  const nb = neighbours(n);
  for (let attempt = 0; ; attempt++) {
    const rand = rng(seed * 31 + attempt * 7919 + n);
    const grown = growSea(n, rand);
    if (!grown || !fits(grown)) continue;
    let black: number[] = grown;
    let clues = placeClues(n, black, rand);
    let best = openAfterRules(n, clues).open;
    for (let step = 0; step < n * n * 3 && best.length; step++) {
      const cell = best[Math.floor(rand() * best.length)];
      let nextBlack: number[] = black, nextClues: number[];
      if (rand() < 0.5) {
        // Move the number of a nearby island to another of its cells.
        const isl = islandsOf(n, black).filter((cells) => cells.some((c) => c === cell || nb[c].includes(cell)));
        if (!isl.length) continue;
        const cells = isl[Math.floor(rand() * isl.length)];
        nextClues = clues.slice();
        for (const c of cells) nextClues[c] = 0;
        nextClues[cells[Math.floor(rand() * cells.length)]] = cells.length;
      } else {
        nextBlack = black.slice();
        nextBlack[cell] = black[cell] ? 0 : 1;
        if (!seaOk(n, nextBlack) || !fits(nextBlack)) continue;
        nextClues = placeClues(n, nextBlack, rand, clues);
      }
      const next = openAfterRules(n, nextClues);
      if (!next.ok || next.open.length > best.length) continue;
      black = nextBlack; clues = nextClues; best = next.open;
      // A board that needs "what if" moves: done as soon as they finish it.
      if (minProbes && best.length && best.length <= n * 3) {
        const s = solveSteps(n, clues, true, probes);
        if (s.solved && s.probes >= minProbes) return { clues, answer: Array.from(s.state, (v) => (v === B ? 1 : 0)) };
      }
    }
    if (minProbes) continue;
    const s = solveSteps(n, clues, probes > 0, probes);
    if (!s.solved) continue;
    // The solver's answer is the only one; it is the planted sea, possibly repaired.
    return { clues, answer: Array.from(s.state, (v) => (v === B ? 1 : 0)) };
  }
}

/** The answer as a "0/1" string (one per cell, 1 = stone), the form the server stores. */
export const encodeCells = (cells: ArrayLike<number>) => Array.from(cells, (v) => (v === 1 ? '1' : '0')).join('');
