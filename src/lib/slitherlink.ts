// 슬리더링크: draw one closed loop along the dotted grid so every number counts the loop's sides around it.
// Puzzles come from a seed (same seed → same board), so a board can be shared, raced on or replayed.
import { rng } from './nemoCount';

export { rng };
/** Practice sizes, counted in dots per side (11 = the show's board). */
export const SLITHER_SIZES = [9, 10, 11] as const;
export type SlitherSize = (typeof SLITHER_SIZES)[number];

/** Edge state while playing: 0 empty, 1 line, 2 marked ✕. */
export type Mark = 0 | 1 | 2;
export type Puzzle = {
  seed: number; dots: number; rows: number; cols: number;
  /** Per cell, row by row: the number shown, or -1 for none. */
  clues: number[];
  /** Per edge: 1 when the loop runs along it. */
  solution: number[];
};

/**
 * Edges are numbered horizontals first ((rows+1) × cols, row by row), then verticals (rows × (cols+1)).
 * `cellEdges[c]` = top, bottom, left, right; `dotEdges[d]` = the 2–4 edges at a dot; `ends[e]` = its two dots.
 */
export type Geometry = { rows: number; cols: number; edgeCount: number; cellEdges: number[][]; dotEdges: number[][]; ends: [number, number][] };
const geometryCache = new Map<string, Geometry>();
export function geometry(rows: number, cols: number): Geometry {
  const key = `${rows}x${cols}`;
  const hit = geometryCache.get(key);
  if (hit) return hit;
  const H = (rows + 1) * cols;
  const h = (r: number, c: number) => r * cols + c;
  const v = (r: number, c: number) => H + r * (cols + 1) + c;
  const dot = (r: number, c: number) => r * (cols + 1) + c;
  const edgeCount = H + rows * (cols + 1);
  const ends: [number, number][] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) ends.push([dot(r, c), dot(r, c + 1)]);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) ends.push([dot(r, c), dot(r + 1, c)]);
  const cellEdges: number[][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cellEdges.push([h(r, c), h(r + 1, c), v(r, c), v(r, c + 1)]);
  const dotEdges: number[][] = Array.from({ length: (rows + 1) * (cols + 1) }, () => []);
  ends.forEach(([a, b], e) => { dotEdges[a].push(e); dotEdges[b].push(e); });
  const g = { rows, cols, edgeCount, cellEdges, dotEdges, ends };
  geometryCache.set(key, g);
  return g;
}

/** Whether edge `e` is horizontal, and its row/column (for drawing). */
export function edgeAt(g: Geometry, e: number): { horizontal: boolean; r: number; c: number } {
  const H = (g.rows + 1) * g.cols;
  if (e < H) return { horizontal: true, r: Math.floor(e / g.cols), c: e % g.cols };
  const i = e - H;
  return { horizontal: false, r: Math.floor(i / (g.cols + 1)), c: i % (g.cols + 1) };
}
export const hEdge = (g: Geometry, r: number, c: number) => r * g.cols + c;
export const vEdge = (g: Geometry, r: number, c: number) => (g.rows + 1) * g.cols + r * (g.cols + 1) + c;

// ── Loop generation: grow a blob of cells with no holes; its outline is a single loop. ──

function growRegion(rows: number, cols: number, rand: () => number): Uint8Array {
  const inside = new Uint8Array(rows * cols);
  const at = (r: number, c: number) => (r >= 0 && r < rows && c >= 0 && c < cols ? inside[r * cols + c] : 0);
  // 8 neighbours in ring order: N, NE, E, SE, S, SW, W, NW.
  const RING: [number, number][] = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
  const canAdd = (r: number, c: number) => {
    const ring = RING.map(([dr, dc]) => at(r + dr, c + dc));
    // Inside cells around it must form one run, so adding it neither splits the outside nor makes a hole.
    let runs = 0;
    for (let i = 0; i < 8; i++) if (ring[i] && !ring[(i + 7) % 8]) runs++;
    if (runs !== 1) return false;
    // No two cells may touch only at a corner (the loop would cross itself there).
    for (let k = 1; k < 8; k += 2) {
      const diag = ring[k], a = ring[k - 1], b = ring[(k + 1) % 8];
      if (diag && !a && !b) return false;
      if (!diag && a && b) return false;
    }
    return true;
  };
  const start = Math.floor(rand() * rows * cols);
  inside[start] = 1;
  let size = 1;
  const target = Math.round(rows * cols * (0.5 + rand() * 0.12));
  let stalls = 0;
  while (size < target && stalls < 40) {
    const options: { i: number; w: number }[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (inside[r * cols + c]) continue;
      const n = at(r - 1, c) + at(r + 1, c) + at(r, c - 1) + at(r, c + 1);
      if (!n || !canAdd(r, c)) continue;
      // Favour cells that touch the blob on one side only: long, winding arms.
      options.push({ i: r * cols + c, w: n === 1 ? 6 : n === 2 ? 1.2 : 0.3 });
    }
    if (!options.length) { stalls++; break; }
    let pick = rand() * options.reduce((s, o) => s + o.w, 0);
    const chosen = options.find((o) => (pick -= o.w) <= 0) ?? options[options.length - 1];
    inside[chosen.i] = 1;
    size++;
  }
  return inside;
}

function loopFromRegion(g: Geometry, inside: Uint8Array) {
  const { rows, cols } = g;
  const at = (r: number, c: number) => (r >= 0 && r < rows && c >= 0 && c < cols ? inside[r * cols + c] : 0);
  const solution = new Array<number>(g.edgeCount).fill(0);
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) if (at(r - 1, c) !== at(r, c)) solution[hEdge(g, r, c)] = 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) if (at(r, c - 1) !== at(r, c)) solution[vEdge(g, r, c)] = 1;
  return solution;
}

export const cellCount = (g: Geometry, edges: ArrayLike<number>, cell: number) => g.cellEdges[cell].reduce((s, e) => s + (edges[e] === 1 ? 1 : 0), 0);

// ── Solver: counts solutions (up to `limit`) by propagation and backtracking. ──

type State = { e: Int8Array; parent: Int32Array; edgesIn: Int32Array; on: number; closed: boolean };

function find(p: Int32Array, x: number): number {
  while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; }
  return x;
}

function solveCount(g: Geometry, clues: number[], limit: number, budget: { nodes: number }): number {
  const dots = g.dotEdges.length;
  const init: State = { e: new Int8Array(g.edgeCount).fill(-1), parent: Int32Array.from({ length: dots }, (_, i) => i), edgesIn: new Int32Array(dots), on: 0, closed: false };
  const cellsOfEdge: number[][] = Array.from({ length: g.edgeCount }, () => []);
  g.cellEdges.forEach((list, c) => list.forEach((e) => cellsOfEdge[e].push(c)));

  const set = (s: State, edge: number, val: 0 | 1, queue: number[]): boolean => {
    if (s.e[edge] !== -1) return s.e[edge] === val;
    s.e[edge] = val;
    queue.push(edge);
    if (val === 1) {
      if (s.closed) return false;
      s.on++;
      const [a, b] = g.ends[edge];
      const ra = find(s.parent, a), rb = find(s.parent, b);
      if (ra === rb) {
        // This closes a loop: it must be the whole answer.
        s.edgesIn[ra]++;
        if (s.edgesIn[ra] !== s.on) return false;
        s.closed = true;
        for (let i = 0; i < g.edgeCount; i++) if (s.e[i] === -1) { s.e[i] = 0; queue.push(i); }
      } else { s.parent[ra] = rb; s.edgesIn[rb] += s.edgesIn[ra] + 1; }
    }
    return true;
  };

  const propagate = (s: State, queue: number[]): boolean => {
    while (queue.length) {
      const edge = queue.pop()!;
      for (const d of g.ends[edge]) {
        let on = 0, unk = 0, u1 = -1;
        for (const x of g.dotEdges[d]) { if (s.e[x] === 1) on++; else if (s.e[x] === -1) { unk++; if (u1 < 0) u1 = x; } }
        if (on > 2 || (on === 1 && unk === 0)) return false;
        if (on === 2) { for (const x of g.dotEdges[d]) if (s.e[x] === -1 && !set(s, x, 0, queue)) return false; }
        else if (on === 1 && unk === 1) { if (!set(s, u1, 1, queue)) return false; }
        else if (on === 0 && unk === 1) { if (!set(s, u1, 0, queue)) return false; }
        if (on === 1 && unk >= 2) {
          // An edge that would close a loop while other lines lie outside it is ruled out.
          const root = find(s.parent, d);
          if (s.edgesIn[root] !== s.on) {
            for (const x of g.dotEdges[d]) {
              if (s.e[x] !== -1) continue;
              const [p, q] = g.ends[x];
              if (find(s.parent, p === d ? q : p) === root && !set(s, x, 0, queue)) return false;
            }
          }
        }
      }
      for (const c of cellsOfEdge[edge]) {
        const want = clues[c];
        if (want < 0) continue;
        let on = 0, unk = 0;
        for (const x of g.cellEdges[c]) { if (s.e[x] === 1) on++; else if (s.e[x] === -1) unk++; }
        if (on > want || on + unk < want) return false;
        if (unk && on === want) { for (const x of g.cellEdges[c]) if (s.e[x] === -1 && !set(s, x, 0, queue)) return false; }
        else if (unk && on + unk === want) { for (const x of g.cellEdges[c]) if (s.e[x] === -1 && !set(s, x, 1, queue)) return false; }
      }
    }
    return true;
  };

  const clone = (s: State): State => ({ e: s.e.slice(), parent: s.parent.slice(), edgesIn: s.edgesIn.slice(), on: s.on, closed: s.closed });

  let found = 0;
  const search = (s: State) => {
    if (found >= limit || budget.nodes <= 0) return;
    budget.nodes--;
    if (s.closed) { found++; return; }
    // Branch at a loose line end if there is one (follows the path), else at the first open edge.
    let pick = -1;
    for (let d = 0; d < g.dotEdges.length && pick < 0; d++) {
      let on = 0, cand = -1;
      for (const x of g.dotEdges[d]) { if (s.e[x] === 1) on++; else if (s.e[x] === -1 && cand < 0) cand = x; }
      if (on === 1 && cand >= 0) pick = cand;
    }
    if (pick < 0) for (let i = 0; i < g.edgeCount; i++) if (s.e[i] === -1) { pick = i; break; }
    if (pick < 0) return; // nothing left and no loop: not a solution
    for (const val of [1, 0] as const) {
      const next = clone(s);
      const q: number[] = [];
      if (set(next, pick, val, q) && propagate(next, q)) search(next);
      if (found >= limit) return;
    }
  };

  // Start from every edge so the clues act right away.
  const q: number[] = Array.from({ length: g.edgeCount }, (_, i) => i);
  if (!propagateAll(init)) return 0;
  search(init);
  return budget.nodes <= 0 ? limit : found; // out of time: treat as "not unique"

  function propagateAll(s: State) {
    for (let c = 0; c < clues.length; c++) {
      if (clues[c] === 0) for (const x of g.cellEdges[c]) if (!set(s, x, 0, q)) return false;
    }
    return propagate(s, q);
  }
}

/** Solutions for these clues: 0, 1, or 2 (meaning "more than one" or "too hard to tell"). */
export function countSolutions(rows: number, cols: number, clues: number[], nodes = 20000) {
  return solveCount(geometry(rows, cols), clues, 2, { nodes });
}

/**
 * How many numbers stay on the board (share of cells), by size. The show's 10×10 board had about half.
 * 13–16 dots (12×12 to 15×15 cells) are 퍼즐의 탑 sizes only: a few more numbers, so the browser builds them fast.
 */
const KEEP: Record<number, number> = { 9: 0.56, 10: 0.53, 11: 0.5, 13: 0.56, 14: 0.58, 15: 0.58, 16: 0.6 };
/**
 * Solver budget per number taken away on the big tower boards (13+ dots): a number whose removal needs a deeper search
 * to prove the answer still unique stays on the board. Smaller boards keep countSolutions' default (same boards as before).
 */
const thinBudget = (dots: number) => (dots >= 13 ? 2500 : undefined);

/** A board with exactly one answer, built from `seed`. */
export function generatePuzzle(dots: number, seed: number): Puzzle {
  const rows = dots - 1, cols = dots - 1;
  const g = geometry(rows, cols);
  const rand = rng(seed);
  for (let attempt = 0; attempt < 30; attempt++) {
    const solution = loopFromRegion(g, growRegion(rows, cols, rand));
    const clues = Array.from({ length: rows * cols }, (_, c) => cellCount(g, solution, c));
    if (countSolutions(rows, cols, clues) !== 1) continue;
    const order = clues.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const keep = Math.round(rows * cols * (KEEP[dots] ?? 0.5));
    let shown = clues.length;
    for (const c of order) {
      if (shown <= keep) break;
      const was = clues[c];
      clues[c] = -1;
      if (countSolutions(rows, cols, clues, thinBudget(dots)) === 1) shown--; else clues[c] = was;
    }
    return { seed, dots, rows, cols, clues, solution };
  }
  throw new Error('no puzzle');
}

export const newSeed = () => Math.floor(Math.random() * 2_000_000_000);

/** Solved when the drawn lines are exactly the answer (✕ marks don't matter). */
export function isSolved(p: Puzzle, marks: ArrayLike<number>) {
  for (let i = 0; i < p.solution.length; i++) if ((marks[i] === 1) !== (p.solution[i] === 1)) return false;
  return true;
}

/**
 * Solved without knowing the answer: every number is met and the lines make one closed loop. A generated board has
 * exactly one answer (generatePuzzle), so this is the same as isSolved; 대항전 boards reach the browser as numbers only.
 */
export function meetsClues(p: Pick<Puzzle, 'rows' | 'cols' | 'clues'>, marks: ArrayLike<number>) {
  const g = geometry(p.rows, p.cols);
  for (let c = 0; c < p.clues.length; c++) if (p.clues[c] >= 0 && cellCount(g, marks, c) !== p.clues[c]) return false;
  let lines = 0, start = -1;
  for (let e = 0; e < g.edgeCount; e++) if (marks[e] === 1) { lines++; if (start < 0) start = e; }
  if (!lines) return false;
  for (const at of g.dotEdges) {
    let n = 0;
    for (const e of at) if (marks[e] === 1) n++;
    if (n !== 0 && n !== 2) return false;
  }
  // Every dot on a line has two: walk the loop from one line and count it.
  const home = g.ends[start][0];
  let prev = start, at = g.ends[start][1], walked = 1;
  while (at !== home) {
    const next = g.dotEdges[at].find((e) => e !== prev && marks[e] === 1)!;
    const [a, b] = g.ends[next];
    prev = next; at = a === at ? b : a; walked++;
  }
  return walked === lines;
}

/** The answer's edges in drawing order around the loop (for the give-up animation). */
export function loopOrder(p: Puzzle): number[] {
  const g = geometry(p.rows, p.cols);
  const first = p.solution.indexOf(1);
  if (first < 0) return [];
  const order = [first];
  const used = new Set([first]);
  let at = g.ends[first][1];
  for (;;) {
    const next = g.dotEdges[at].find((x) => p.solution[x] === 1 && !used.has(x));
    if (next === undefined) break;
    order.push(next); used.add(next);
    const [a, b] = g.ends[next];
    at = a === at ? b : a;
  }
  return order;
}

/** Edges inside a 3×3-dot window whose top-left dot is (r, c): the hint area. */
export function hintEdges(p: Puzzle, r: number, c: number): number[] {
  const g = geometry(p.rows, p.cols);
  const r0 = Math.max(0, Math.min(p.rows - 2, r)), c0 = Math.max(0, Math.min(p.cols - 2, c));
  const list: number[] = [];
  for (let dr = 0; dr <= 2; dr++) for (let dc = 0; dc < 2; dc++) list.push(hEdge(g, r0 + dr, c0 + dc));
  for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc <= 2; dc++) list.push(vEdge(g, r0 + dr, c0 + dc));
  return list;
}

export const formatClock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};
