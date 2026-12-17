// 카쿠로 (Kakuro): a crossword of sums. Fill every white cell with 1…9 so that each run of white cells (across or down)
// adds up to the clue in the black cell before it, with no digit twice in one run.
//
// Boards come from a planted answer: a random 180°-symmetric pattern of black cells (every run at least two cells long,
// the white cells all connected), a random fill with no digit repeated in a run, and the clues those digits make. A board
// is kept only when the run solver below finishes it with no guessing: for every run it keeps exactly the digits that
// still fit some way of making the sum, cell by cell, until every cell has one digit left. A board finished that way
// has exactly one answer. When the solver gets stuck, a few digits around a cell it could not settle are drawn again
// and the clues recomputed, until it no longer gets stuck.
//
// Self-contained (no imports), so scripts/kakuro/check.ts can run it in Node.

/** Levels: cells per side, the top row and left column included (they hold the first clues). */
export const KAKURO_LEVELS = [
  { id: 'easy', size: 6 },
  { id: 'normal', size: 8 },
  { id: 'hard', size: 10 },
] as const;
export type KakuroLevel = (typeof KAKURO_LEVELS)[number]['id'];
export const KAKURO_SIZES = KAKURO_LEVELS.map((l) => l.size);
export const levelOf = (size: number): KakuroLevel => KAKURO_LEVELS.find((l) => l.size === size)?.id ?? 'normal';
/** 맵 뺏기 (새로운 맵 · 맵 뺏기) boards: 보통, 8×8 (the server's pool, scripts/logic-pool.ts kakuro=N). */
export const KAKURO_CHALLENGE_SIZE = 8;

export type KakuroPuzzle = {
  size: number;
  /** true = a black cell (a clue or a wall). Row 0 and column 0 are always black. */
  black: boolean[];
  /** The sum of the run to the right of this black cell (0 = no run). */
  across: number[];
  /** The sum of the run below this black cell (0 = no run). */
  down: number[];
};
export type KakuroRun = { clue: number; dir: 'across' | 'down'; sum: number; cells: number[] };
/** Marks while playing: 0 empty, 1…9 the digit in a white cell (always 0 in a black one). */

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

// ── runs ──

const runCache = new WeakMap<KakuroPuzzle, KakuroRun[]>();
/** Every run, across ones first, in reading order of their clue cells. */
export function runs(p: KakuroPuzzle): KakuroRun[] {
  const hit = runCache.get(p);
  if (hit) return hit;
  const out = runsOf(p.size, p.black, p.across, p.down);
  runCache.set(p, out);
  return out;
}

function runsOf(n: number, black: boolean[], across?: number[], down?: number[]): KakuroRun[] {
  const out: KakuroRun[] = [];
  for (const dir of ['across', 'down'] as const) {
    for (let i = 0; i < n * n; i++) {
      if (!black[i]) continue;
      const r = Math.floor(i / n), c = i % n, cells: number[] = [];
      if (dir === 'across') for (let cc = c + 1; cc < n && !black[r * n + cc]; cc++) cells.push(r * n + cc);
      else for (let rr = r + 1; rr < n && !black[rr * n + c]; rr++) cells.push(rr * n + c);
      if (cells.length) out.push({ clue: i, dir, sum: (dir === 'across' ? across?.[i] : down?.[i]) ?? 0, cells });
    }
  }
  return out;
}

/** For every white cell, the index (in `runs`) of its across run and its down run. */
export function runIndex(p: KakuroPuzzle): [number, number][] {
  const out: [number, number][] = Array.from({ length: p.size * p.size }, () => [-1, -1]);
  runs(p).forEach((run, k) => { for (const cell of run.cells) out[cell][run.dir === 'across' ? 0 : 1] = k; });
  return out;
}

// ── digit sets as 9-bit masks (bit d-1 = digit d) ──

const ALL = 511;
const POP = new Uint8Array(512);
const SUMS = new Uint8Array(512);
for (let m = 1; m < 512; m++) { POP[m] = POP[m & (m - 1)] + 1; SUMS[m] = SUMS[m & (m - 1)] + (31 - Math.clz32(m & -m)) + 1; }
const digitsOf = (m: number) => { const out: number[] = []; for (let d = 1; d <= 9; d++) if (m & (1 << (d - 1))) out.push(d); return out; };

/** Every set of `len` different digits that adds up to `sum`, smallest digits first (e.g. 3 in 2 → [[1, 2]]). */
export function combos(len: number, sum: number): number[][] {
  const out: number[][] = [];
  for (let m = 1; m < 512; m++) if (POP[m] === len && SUMS[m] === sum) out.push(digitsOf(m));
  return out.sort((a, b) => a.join('').localeCompare(b.join('')));
}

/** The sets that still fit a run with some digits already in it (no repeats, none missing from the set). */
export function combosFor(len: number, sum: number, placed: number[]): number[][] {
  const have = placed.filter((v) => v > 0);
  if (new Set(have).size !== have.length) return [];
  return combos(len, sum).filter((set) => have.every((v) => set.includes(v)));
}

// ── the run solver ──

const fwd = new Uint8Array(10 * 512);
const back = new Uint8Array(10 * 512);

/**
 * Keeps in each cell of one run only the digits that some way of making the sum still uses for that cell
 * (all different, every cell from its own candidates). Returns false when nothing fits.
 */
function reviseRun(cells: number[], sum: number, dom: Uint16Array, changed: number[]): boolean {
  const k = cells.length;
  fwd.fill(0, 0, (k + 1) * 512);
  fwd[0] = 1;
  for (let i = 0; i < k; i++) {
    const d = dom[cells[i]], at = i * 512, next = (i + 1) * 512;
    for (let u = 0; u < 512; u++) {
      if (!fwd[at + u]) continue;
      let free = d & ~u;
      while (free) { const bit = free & -free; free ^= bit; if (SUMS[u | bit] <= sum) fwd[next + (u | bit)] = 1; }
    }
  }
  back.fill(0, 0, (k + 1) * 512);
  let any = false;
  for (let u = 0; u < 512; u++) if (fwd[k * 512 + u] && SUMS[u] === sum) { back[k * 512 + u] = 1; any = true; }
  if (!any) return false;
  for (let i = k - 1; i >= 0; i--) {
    const d = dom[cells[i]], at = i * 512, next = (i + 1) * 512;
    let support = 0;
    for (let u = 0; u < 512; u++) {
      if (!fwd[at + u]) continue;
      let free = d & ~u, ok = false;
      while (free) { const bit = free & -free; free ^= bit; if (back[next + (u | bit)]) { support |= bit; ok = true; } }
      if (ok) back[at + u] = 1;
    }
    if (!support) return false;
    if (support !== d) { dom[cells[i]] = support; changed.push(cells[i]); }
  }
  return true;
}

type Net = { runs: KakuroRun[]; of: [number, number][]; white: number[] };
function net(p: KakuroPuzzle): Net {
  const rs = runs(p), of = runIndex(p), white: number[] = [];
  for (let i = 0; i < p.size * p.size; i++) if (!p.black[i]) white.push(i);
  return { runs: rs, of, white };
}

/** Narrows the candidates until nothing changes. `queue`: the runs to look at first (all of them when left out). */
function propagate(g: Net, dom: Uint16Array, queue?: number[]): boolean {
  const q = queue ?? g.runs.map((_, k) => k);
  const queued = new Uint8Array(g.runs.length);
  for (const k of q) queued[k] = 1;
  const changed: number[] = [];
  while (q.length) {
    const k = q.pop()!;
    queued[k] = 0;
    changed.length = 0;
    if (!reviseRun(g.runs[k].cells, g.runs[k].sum, dom, changed)) return false;
    for (const cell of changed) for (const j of g.of[cell]) if (j >= 0 && j !== k && !queued[j]) { queued[j] = 1; q.push(j); }
  }
  return true;
}

const freshDomains = (p: KakuroPuzzle) => { const dom = new Uint16Array(p.size * p.size); for (let i = 0; i < dom.length; i++) if (!p.black[i]) dom[i] = ALL; return dom; };
const toValues = (dom: Uint16Array, black: boolean[]) => Array.from(dom, (m, i) => (black[i] || POP[m] !== 1 ? 0 : 31 - Math.clz32(m) + 1));

/**
 * The run solver with no guessing. `values` holds every digit it could settle (0 where it could not);
 * `solved` = every white cell settled (then that is the only answer).
 */
export function solveLogic(p: KakuroPuzzle): { solved: boolean; values: number[]; open: number[] } {
  const g = net(p), dom = freshDomains(p);
  if (!propagate(g, dom)) return { solved: false, values: toValues(dom, p.black), open: [] };
  const open = g.white.filter((i) => POP[dom[i]] !== 1);
  return { solved: open.length === 0, values: toValues(dom, p.black), open };
}

/**
 * Answers by search (the run solver plus guesses), up to `limit`. `count` is -1 when the search went past `cap` nodes.
 */
export function countSolutions(p: KakuroPuzzle, limit = 2, cap = 200_000): { count: number; sol: number[] | null; nodes: number } {
  const g = net(p);
  let count = 0, nodes = 0, sol: number[] | null = null, over = false;
  const go = (dom: Uint16Array, queue?: number[]) => {
    if (count >= limit || over) return;
    if (++nodes > cap) { over = true; return; }
    if (!propagate(g, dom, queue)) return;
    let pick = -1, best = 10;
    for (const i of g.white) { const c = POP[dom[i]]; if (c > 1 && c < best) { best = c; pick = i; } }
    if (pick < 0) { count++; if (!sol) sol = toValues(dom, p.black); return; }
    let m = dom[pick];
    while (m && count < limit && !over) {
      const bit = m & -m; m ^= bit;
      const next = dom.slice(); next[pick] = bit;
      go(next, g.of[pick].filter((j) => j >= 0));
    }
  };
  go(freshDomains(p));
  return { count: over ? -1 : count, sol, nodes };
}

/** One settled digit of the step solver (for the 풀이 복기): the cell, its digit, and the run whose revision settled it. */
export type KakuroStep = { cell: number; value: number; run: number };

/**
 * The run solver one run at a time, in the order a person might go (the runs with the fewest ways to make their sum
 * first), logging every cell the moment it is down to one digit. `solved` = every white cell settled.
 */
export function solveSteps(p: KakuroPuzzle): { steps: KakuroStep[]; solved: boolean } {
  const g = net(p), dom = freshDomains(p), steps: KakuroStep[] = [], done = new Uint8Array(p.size * p.size);
  const ways = g.runs.map((run) => combos(run.cells.length, run.sum).length);
  const changed: number[] = [];
  for (let round = 0; round < 200; round++) {
    let moved = false;
    const order = g.runs.map((_, k) => k).sort((a, b) => ways[a] - ways[b] || a - b);
    for (const k of order) {
      changed.length = 0;
      if (!reviseRun(g.runs[k].cells, g.runs[k].sum, dom, changed)) return { steps, solved: false };
      if (changed.length) moved = true;
      for (const cell of g.runs[k].cells) {
        if (done[cell] || POP[dom[cell]] !== 1) continue;
        done[cell] = 1;
        steps.push({ cell, value: 31 - Math.clz32(dom[cell]) + 1, run: k });
      }
    }
    if (!moved) break;
  }
  return { steps, solved: g.white.every((i) => done[i]) };
}

// ── checks while playing ──

export function isSolved(p: KakuroPuzzle, marks: ArrayLike<number>): boolean {
  for (let i = 0; i < p.size * p.size; i++) if (!p.black[i] && !(marks[i] >= 1 && marks[i] <= 9)) return false;
  return runs(p).every((run) => {
    const vals = run.cells.map((c) => marks[c]);
    return new Set(vals).size === vals.length && vals.reduce((a, b) => a + b, 0) === run.sum;
  });
}

/**
 * What the board shows red or done: `dup` = cells whose digit repeats in one of its runs; `badRun` = runs that can no
 * longer make their sum (full and wrong, or already too big / too small for the empty cells left); `doneRun` = full and right.
 */
export function feedback(p: KakuroPuzzle, marks: ArrayLike<number>): { dup: Set<number>; badRun: Set<number>; doneRun: Set<number> } {
  const dup = new Set<number>(), badRun = new Set<number>(), doneRun = new Set<number>();
  runs(p).forEach((run, k) => {
    const seen = new Map<number, number>();
    let total = 0, empty = 0, used = 0, repeat = false;
    for (const c of run.cells) {
      const v = marks[c];
      if (!v) { empty++; continue; }
      total += v; used |= 1 << (v - 1);
      if (seen.has(v)) { dup.add(c); dup.add(seen.get(v)!); repeat = true; } else seen.set(v, c);
    }
    if (repeat) { badRun.add(k); return; }
    if (!empty) { if (total === run.sum) doneRun.add(k); else badRun.add(k); return; }
    // The smallest and largest the empty cells could still add, with digits not used yet.
    const free = digitsOf(ALL & ~used);
    const lo = free.slice(0, empty).reduce((a, b) => a + b, 0), hi = free.slice(-empty).reduce((a, b) => a + b, 0);
    if (total + lo > run.sum || total + hi < run.sum) badRun.add(k);
  });
  return { dup, badRun, doneRun };
}

// ── the generator ──

/** A pattern of black cells, or null when this try is not good enough. */
function pattern(n: number, rand: () => number): boolean[] | null {
  const black = new Array<boolean>(n * n).fill(false);
  for (let i = 0; i < n; i++) { black[i] = true; black[i * n] = true; }
  const density = n <= 6 ? 0.1 : n <= 8 ? 0.14 : 0.16;
  // 180° turn of the white area (rows and columns 1…n-1).
  const twin = (i: number) => { const r = Math.floor(i / n), c = i % n; return (n - r) * n + (n - c); };
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) {
    const i = r * n + c;
    if (twin(i) < i) continue;
    if (rand() < density) { black[i] = true; black[twin(i)] = true; }
  }
  // Runs no longer than the level allows (long open runs leave too many ways to make the sums), and no white cell
  // alone in its row or column (a run of one): fixed by turning cells black, until nothing changes.
  const longest = n <= 6 ? 4 : n <= 8 ? 5 : 6;
  for (let pass = 0; pass < 30; pass++) {
    let fixed = false;
    for (const run of runsOf(n, black)) {
      if (run.cells.length <= longest) continue;
      const cell = run.cells[1 + Math.floor(rand() * (run.cells.length - 2))];
      black[cell] = true; black[twin(cell)] = true; fixed = true;
    }
    for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) {
      const i = r * n + c;
      if (black[i]) continue;
      const left = black[i - 1], right = c === n - 1 || black[i + 1], up = black[i - n], downB = r === n - 1 || black[i + n];
      if ((left && right) || (up && downB)) { black[i] = true; black[twin(i)] = true; fixed = true; }
    }
    if (!fixed) break;
  }
  const white: number[] = [];
  for (let i = 0; i < n * n; i++) if (!black[i]) white.push(i);
  if (white.length < (n - 1) * (n - 1) * (n <= 6 ? 0.6 : 0.56)) return null;
  // One connected white area.
  const seen = new Set<number>([white[0]]), stack = [white[0]];
  while (stack.length) {
    const i = stack.pop()!, r = Math.floor(i / n), c = i % n;
    for (const j of [c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1, r > 0 ? i - n : -1, r < n - 1 ? i + n : -1]) {
      if (j >= 0 && !black[j] && !seen.has(j)) { seen.add(j); stack.push(j); }
    }
  }
  if (seen.size !== white.length) return null;
  return black;
}

/** Digits for the cells in `todo` (others kept), none repeated in a run; null when there is no way. */
/**
 * `lean`: per run, -1 for small digits, 1 for big ones, 0 either: runs made of the smallest or biggest digits have few
 * ways to make their sum, which gives the solver its first footholds (as hand-made boards do).
 */
function fill(n: number, black: boolean[], values: number[], todo: number[], rand: () => number, lean: number[], avoid?: Map<number, number>): number[] | null {
  const rs = runsOf(n, black), of: [number, number][] = Array.from({ length: n * n }, () => [-1, -1]);
  rs.forEach((run, k) => { for (const c of run.cells) of[c][run.dir === 'across' ? 0 : 1] = k; });
  const out = values.slice();
  for (const c of todo) out[c] = 0;
  const usedIn = (k: number) => { let m = 0; for (const c of rs[k].cells) if (out[c]) m |= 1 << (out[c] - 1); return m; };
  let nodes = 0;
  const go = (t: number): boolean => {
    if (t === todo.length) return true;
    if (++nodes > 20000) return false;
    const cell = todo[t];
    const free = ALL & ~usedIn(of[cell][0]) & ~usedIn(of[cell][1]);
    const tilt = (of[cell][0] >= 0 ? lean[of[cell][0]] : 0) + (of[cell][1] >= 0 ? lean[of[cell][1]] : 0);
    const options = digitsOf(free).map((v) => [v, rand() * 3 - tilt * (v - 5) * 0.35] as const).sort((a, b) => a[1] - b[1]).map(([v]) => v);
    // A redraw tries a different digit first.
    const old = avoid?.get(cell);
    if (old) options.sort((a, b) => Number(a === old) - Number(b === old));
    for (const v of options) { out[cell] = v; if (go(t + 1)) return true; }
    out[cell] = 0;
    return false;
  };
  return go(0) ? out : null;
}

/** The clues an answer makes. */
export function cluesOf(n: number, black: boolean[], answer: number[]): KakuroPuzzle {
  const across = new Array<number>(n * n).fill(0), down = new Array<number>(n * n).fill(0);
  for (const run of runsOf(n, black)) {
    const s = run.cells.reduce((a, c) => a + answer[c], 0);
    (run.dir === 'across' ? across : down)[run.clue] = s;
  }
  return { size: n, black, across, down };
}

/**
 * The board for (size, seed): the same everywhere. Every board has exactly one answer, which the run solver reaches
 * with no guessing (scripts/kakuro/check.ts checks this against a plain search on 50+ seeds per level).
 */
export function generate(n: number, seed: number): { puzzle: KakuroPuzzle; answer: number[] } {
  const rand = rng((seed ^ Math.imul(n, 0x9e3779b1)) >>> 0);
  for (;;) {
    const black = pattern(n, rand);
    if (!black) continue;
    const white: number[] = [];
    for (let i = 0; i < n * n; i++) if (!black[i]) white.push(i);
    const rs = runsOf(n, black);
    const lean = rs.map(() => { const x = rand(); return x < 0.4 ? -1 : x < 0.8 ? 1 : 0; });
    let answer = fill(n, black, new Array<number>(n * n).fill(0), white, rand, lean);
    if (!answer) continue;
    const runOf: number[][] = Array.from({ length: n * n }, () => []);
    rs.forEach((run, k) => { for (const c of run.cells) runOf[c].push(k); });
    // Hill climbing on the cells the run solver cannot settle: redraw a stuck cell and a couple of its run-mates, and
    // keep the new digits when no more cells are left open than before.
    let puzzle = cluesOf(n, black, answer), logic = solveLogic(puzzle);
    for (let step = 0; step < 25 * n && !logic.solved; step++) {
      const cell = logic.open[Math.floor(rand() * logic.open.length)];
      const mates = runOf[cell].flatMap((k) => rs[k].cells).filter((c) => c !== cell);
      const todo = [cell];
      for (let j = 0; j < 2 && mates.length; j++) todo.push(mates.splice(Math.floor(rand() * mates.length), 1)[0]);
      const next = fill(n, black, answer, todo, rand, lean, new Map(todo.map((c) => [c, answer![c]])));
      if (!next) continue;
      const nextPuzzle = cluesOf(n, black, next), nextLogic = solveLogic(nextPuzzle);
      if (nextLogic.open.length <= logic.open.length) { answer = next; puzzle = nextPuzzle; logic = nextLogic; }
    }
    if (logic.solved) return { puzzle, answer };
  }
}

/** The work as one digit per cell, row by row (black cells 0). */
export const encodeCells = (cells: ArrayLike<number>) => Array.from(cells, (v) => String(v)).join('');
