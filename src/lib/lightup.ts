// 라이트업 (Light Up, also known as Akari): a grid of white and black cells. Put bulbs in white cells so that
// - every white cell is lit (a bulb lights its own cell and its row and column until a black cell or the edge),
// - no bulb lights another bulb, and
// - a numbered black cell has exactly that many bulbs next to it (up, down, left, right).
// Boards are built from a planted answer: black cells at random (point-symmetric), bulbs placed until everything is
// lit, then every black cell numbered. Numbers are taken away one by one while the step solver below still finishes
// the board with human rules within the level's "what if" budget. Every rule it uses is forced, so a board it
// completes has exactly one answer (scripts/lightup/check.ts confirms it with a separate brute-force count).
//
// Self-contained (no imports) so scripts can run it in Node.

/** Board sizes, in cells per side: 쉬움 7×7, 보통 10×10, 어려움 14×14. */
export const LIGHTUP_SIZES = [7, 10, 14] as const;
/** 라이트업 has no challenge pool yet (practice only); the shared spec still names a size. */
export const LIGHTUP_CHALLENGE_SIZE = 10;

/** A cell of the board: WHITE, a black cell with no number (WALL), or a black cell with its number (0…4). */
export const WHITE = -1;
export const WALL = -2;
/** `cells[i]`: WHITE, WALL or 0…4. Marks while playing: 0 empty, 1 bulb, 2 dot (no bulb here). */
export type LightUpPuzzle = { size: number; cells: ArrayLike<number> };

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

export const isBlack = (v: number) => v !== WHITE;

/** For each white cell: the white cells it sees along its row and column (a black cell stops the view). */
type Geo = { n: number; N: number; white: Uint8Array; vis: number[][]; adj: number[][] };

function geometry(n: number, cells: ArrayLike<number>): Geo {
  const N = n * n, white = new Uint8Array(N), vis: number[][] = [], adj: number[][] = [];
  for (let i = 0; i < N; i++) white[i] = cells[i] === WHITE ? 1 : 0;
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n, a: number[] = [];
    if (r > 0) a.push(i - n);
    if (r < n - 1) a.push(i + n);
    if (c > 0) a.push(i - 1);
    if (c < n - 1) a.push(i + 1);
    adj.push(a);
    const v: number[] = [];
    if (white[i]) {
      for (let cc = c - 1; cc >= 0 && white[r * n + cc]; cc--) v.push(r * n + cc);
      for (let cc = c + 1; cc < n && white[r * n + cc]; cc++) v.push(r * n + cc);
      for (let rr = r - 1; rr >= 0 && white[rr * n + c]; rr--) v.push(rr * n + c);
      for (let rr = r + 1; rr < n && white[rr * n + c]; rr++) v.push(rr * n + c);
    }
    vis.push(v);
  }
  return { n, N, white, vis, adj };
}

const geoCache = new Map<string, Geo>();
function geoOf(n: number, cells: ArrayLike<number>): Geo {
  let key = `${n}:`;
  for (let i = 0; i < n * n; i++) key += cells[i] === WHITE ? '.' : '#';
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = geometry(n, cells);
  if (geoCache.size > 16) geoCache.clear();
  geoCache.set(key, g);
  return g;
}

// ─── checking a player's board ────────────────────────────────────────────────────────────────────────────────

/** Which white cells are lit by the bulbs in `marks` (1 = bulb). */
export function litCells(p: LightUpPuzzle, marks: ArrayLike<number>): Uint8Array {
  const g = geoOf(p.size, p.cells), lit = new Uint8Array(g.N);
  for (let i = 0; i < g.N; i++) {
    if (!g.white[i] || marks[i] !== 1) continue;
    lit[i] = 1;
    for (const v of g.vis[i]) lit[v] = 1;
  }
  return lit;
}

/** Whether `marks` (1 = bulb) is a full answer: the rules, not a comparison with the stored answer. */
export function isSolved(p: LightUpPuzzle, marks: ArrayLike<number>): boolean {
  const g = geoOf(p.size, p.cells);
  for (let i = 0; i < g.N; i++) {
    if (!g.white[i]) {
      if (marks[i] === 1) return false;
      const k = p.cells[i];
      if (k >= 0) { let b = 0; for (const j of g.adj[i]) if (g.white[j] && marks[j] === 1) b++; if (b !== k) return false; }
      continue;
    }
    if (marks[i] === 1) { for (const v of g.vis[i]) if (marks[v] === 1) return false; continue; }
    let seen = false;
    for (const v of g.vis[i]) if (marks[v] === 1) { seen = true; break; }
    if (!seen) return false;
  }
  return true;
}

/**
 * What the board shows while playing: the lit cells, bulbs that light another bulb (`clash`), numbers that can no
 * longer be kept (`bad`: too many bulbs, or too few free cells left once dots are counted) and numbers with exactly
 * their bulbs (`done`; a 0 only once each white neighbour is a dot or lit, so it does not glow on a fresh board).
 */
export function feedback(p: LightUpPuzzle, marks: ArrayLike<number>): { lit: Uint8Array; clash: Set<number>; bad: Set<number>; done: Set<number> } {
  const g = geoOf(p.size, p.cells);
  const lit = litCells(p, marks);
  const clash = new Set<number>(), bad = new Set<number>(), done = new Set<number>();
  for (let i = 0; i < g.N; i++) {
    if (g.white[i]) {
      if (marks[i] === 1) for (const v of g.vis[i]) if (marks[v] === 1) { clash.add(i); clash.add(v); }
      continue;
    }
    const k = p.cells[i];
    if (k < 0) continue;
    let b = 0, free = 0, open = 0;
    for (const j of g.adj[i]) { if (!g.white[j]) continue; if (marks[j] === 1) b++; else if (marks[j] !== 2) { free++; if (!lit[j]) open++; } }
    if (b > k || b + free < k) bad.add(i);
    else if (b === k && (k > 0 || !open)) done.add(i);
  }
  return { lit, clash, bad, done };
}

// ─── the solver ───────────────────────────────────────────────────────────────────────────────────────────────

const U = 0, B = 1, E = 2;
/** Solver state: per cell U / B / E (black cells stay U and are never looked at), and how many bulbs light it. */
type S = { st: Int8Array; lit: Int16Array };
/** Why a cell was decided (the replay's notes): lit by a bulb, a number already full, a number that needs every free
 * neighbour, the only cell that can still light a dark cell, or a "what if" that ran into a contradiction. */
export type LightRule = 'lit' | 'full' | 'need' | 'only' | 'probe';
/** One decision: cells set to 1 (bulb) or 2 (empty), the rule, and the cell the rule is about. */
export type LightStep = { cells: number[]; value: 1 | 2; rule: LightRule; at: number };

/**
 * The plain rules, driven by a queue of cells to look at again:
 * - a bulb lights its row and column, so no other bulb can go there;
 * - a number with all its bulbs: its other neighbours are empty; a number with just enough free neighbours: all bulbs;
 * - a dark cell that only one free cell can still light: a bulb there.
 * Returns false on a contradiction.
 */
class Rules {
  q: number[] = [];
  g: Geo;
  cells: ArrayLike<number>;
  /** The replay's log (only while the real state is being solved) and the reason for the next decision. */
  log: LightStep[] | null = null;
  why: LightRule = 'only';
  at = 0;
  constructor(g: Geo, cells: ArrayLike<number>) { this.g = g; this.cells = cells; }

  bulb(s: S, c: number): boolean {
    if (s.st[c] === B) return true;
    if (s.st[c] === E) return false;
    const g = this.g;
    s.st[c] = B;
    s.lit[c]++;
    this.log?.push({ cells: [c], value: 1, rule: this.why, at: this.at });
    const dark: number[] = [];
    for (const j of g.adj[c]) if (!g.white[j]) this.q.push(j);
    for (const v of g.vis[c]) {
      s.lit[v]++;
      if (s.st[v] === B) return false;
      if (s.st[v] === U) { s.st[v] = E; dark.push(v); for (const j of g.adj[v]) if (!g.white[j]) this.q.push(j); }
    }
    if (dark.length) this.log?.push({ cells: dark, value: 2, rule: 'lit', at: c });
    return true;
  }

  empty(s: S, c: number): boolean {
    if (s.st[c] === E) return true;
    if (s.st[c] === B) return false;
    const g = this.g;
    s.st[c] = E;
    this.log?.push({ cells: [c], value: 2, rule: this.why, at: this.at });
    for (const j of g.adj[c]) if (!g.white[j]) this.q.push(j);
    if (!s.lit[c]) this.q.push(c);
    for (const v of g.vis[c]) if (!s.lit[v]) this.q.push(v);
    return true;
  }

  /** Runs the queue dry. `all`: look at every cell first (a fresh board or state). */
  settle(s: S, all = false): boolean {
    const g = this.g, q = this.q;
    if (all) for (let i = 0; i < g.N; i++) if (g.white[i] || this.cells[i] >= 0) q.push(i);
    while (q.length) {
      const i = q.pop()!;
      if (!g.white[i]) {
        const k = this.cells[i];
        if (k < 0) continue;
        let b = 0, u = 0;
        for (const j of g.adj[i]) if (g.white[j]) { if (s.st[j] === B) b++; else if (s.st[j] === U) u++; }
        if (b > k || b + u < k) { q.length = 0; return false; }
        if (!u) continue;
        this.at = i; this.why = b === k ? 'full' : 'need';
        if (b === k) { for (const j of g.adj[i]) if (g.white[j] && s.st[j] === U && !this.empty(s, j)) { q.length = 0; return false; } }
        else if (b + u === k) { for (const j of g.adj[i]) if (g.white[j] && s.st[j] === U && !this.bulb(s, j)) { q.length = 0; return false; } }
        continue;
      }
      if (s.lit[i]) continue;
      // A dark cell: who can still light it? (A free cell is never lit, so every free cell in view counts.)
      let only = -1, count = 0;
      if (s.st[i] === U) { only = i; count++; }
      for (const v of g.vis[i]) if (s.st[v] === U) { only = v; if (++count > 1) break; }
      if (!count) { q.length = 0; return false; }
      this.at = i; this.why = 'only';
      if (count === 1 && !this.bulb(s, only)) { q.length = 0; return false; }
    }
    return true;
  }
}

const fresh = (N: number): S => ({ st: new Int8Array(N), lit: new Int16Array(N) });
const copy = (s: S): S => ({ st: s.st.slice(), lit: s.lit.slice() });
const unknownLeft = (g: Geo, s: S) => { for (let i = 0; i < g.N; i++) if (g.white[i] && s.st[i] === U) return true; return false; };

/**
 * Solves like a person: the plain rules, and when they stall, one "what if" at a time (a bulb or an empty cell that
 * leads straight to a contradiction under the plain rules is the other way round). `probes` counts the what-ifs used.
 * `answer`: 1 = bulb. A board it finishes (`solved`) has exactly that answer.
 */
export function solve(n: number, cells: ArrayLike<number>, maxProbes = 200, log?: LightStep[]): { solved: boolean; probes: number; answer: number[] } {
  const g = geoOf(n, cells), rules = new Rules(g, cells);
  const s = fresh(g.N);
  let probes = 0;
  const done = (solved: boolean) => ({ solved, probes, answer: Array.from(s.st, (v, i) => (g.white[i] && v === B ? 1 : 0)) });
  rules.log = log ?? null;
  if (!rules.settle(s, true)) return done(false);
  outer: while (unknownLeft(g, s)) {
    if (probes >= maxProbes) return done(false);
    for (let c = 0; c < g.N; c++) {
      if (!g.white[c] || s.st[c] !== U) continue;
      rules.log = null; // what-ifs on copies are not part of the solution
      const tryBulb = copy(s);
      const bulbFails = !rules.bulb(tryBulb, c) || !rules.settle(tryBulb);
      const emptyFails = !bulbFails && (() => { const t = copy(s); return !rules.empty(t, c) || !rules.settle(t); })();
      rules.log = log ?? null;
      if (!bulbFails && !emptyFails) continue;
      probes++;
      rules.why = 'probe'; rules.at = c;
      if (!(bulbFails ? rules.empty(s, c) : rules.bulb(s, c)) || !rules.settle(s)) return done(false);
      continue outer;
    }
    return done(false); // stuck: this board needs deeper guessing (or has more than one answer)
  }
  for (let i = 0; i < g.N; i++) if (g.white[i] && !s.lit[i]) return done(false);
  return done(true);
}

/**
 * Counts answers by search (up to `limit`), independent of the human rules' completeness: branch on a free cell
 * (bulb / no bulb), the plain rules prune. Used by scripts/lightup/check.ts to confirm every board has one answer.
 */
export function countSolutions(n: number, cells: ArrayLike<number>, limit = 2, cap = 200_000): { count: number; sol: number[] | null } {
  const g = geoOf(n, cells), rules = new Rules(g, cells);
  let count = 0, nodes = 0, sol: number[] | null = null;
  const rec = (s: S) => {
    if (count >= limit || ++nodes > cap) return;
    // Branch on a free cell that lights the darkest-constrained cell: the dark cell with the fewest candidates.
    let pick = -1, best = 1e9;
    for (let i = 0; i < g.N; i++) {
      if (!g.white[i] || s.lit[i]) continue;
      let k = 0, first = -1;
      if (s.st[i] === U) { k++; first = i; }
      for (const v of g.vis[i]) if (s.st[v] === U) { k++; if (first < 0) first = v; }
      if (k < best) { best = k; pick = first; }
    }
    if (pick < 0) {
      // Everything lit: free cells left over stay empty; the numbers must still hold.
      const t = copy(s);
      for (let i = 0; i < g.N; i++) if (g.white[i] && t.st[i] === U && !rules.empty(t, i)) return;
      if (!rules.settle(t, true)) return;
      for (let i = 0; i < g.N; i++) {
        const k = cells[i];
        if (g.white[i] || k < 0) continue;
        let b = 0; for (const j of g.adj[i]) if (g.white[j] && t.st[j] === B) b++;
        if (b !== k) return;
      }
      count++;
      if (!sol) sol = Array.from(t.st, (v, i) => (g.white[i] && v === B ? 1 : 0));
      return;
    }
    const a = copy(s);
    if (rules.bulb(a, pick) && rules.settle(a)) rec(a);
    const b = copy(s);
    if (rules.empty(b, pick) && rules.settle(b)) rec(b);
  };
  const s0 = fresh(g.N);
  if (rules.settle(s0, true)) rec(s0);
  return { count: nodes > cap ? -1 : count, sol };
}

/** The step solver's decisions in order (the replay), with what `solve` returns. */
export function solveSteps(n: number, cells: ArrayLike<number>, maxProbes = 200): { steps: LightStep[]; solved: boolean; probes: number; answer: number[] } {
  const steps: LightStep[] = [];
  return { steps, ...solve(n, cells, maxProbes, steps) };
}

// ─── the generator ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Per size: black-cell share, the what-if budget (at most) and floor (at least), and how often a number is offered
 * for removal (fewer numbers = harder).
 * 7×7 is plain rules only; 10×10 allows a couple of what-ifs; 14×14 needs at least two (up to ten).
 */
function ladder(n: number) {
  if (n <= 7) return { density: 0.22, maxProbes: 0, minProbes: 0, drop: 0.55 };
  if (n <= 10) return { density: 0.2, maxProbes: 2, minProbes: 0, drop: 0.85 };
  return { density: 0.19, maxProbes: 10, minProbes: 2, drop: 1 };
}

const shuffle = <T>(a: T[], rand: () => number) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * Board for (size, seed): the cells (WHITE / WALL / 0…4) and the answer (1 = bulb). Deterministic. Every board is
 * finished by the step solver within the size's what-if budget, so its answer is the only one.
 */
export function generate(n: number, seed: number): { cells: number[]; answer: number[] } {
  const { density, maxProbes, minProbes, drop } = ladder(n);
  const N = n * n;
  for (let attempt = 0; ; attempt++) {
    const rand = rng(seed * 31 + attempt * 7919 + n);
    // Black cells in point-symmetric pairs.
    const cells = new Array<number>(N).fill(WHITE);
    const want = Math.round(N * (density - 0.02 + rand() * 0.04));
    let blacks = 0;
    for (let guard = 0; blacks < want && guard < N * 4; guard++) {
      const i = Math.floor(rand() * N), j = N - 1 - i;
      if (cells[i] !== WHITE) continue;
      cells[i] = WALL; cells[j] = WALL; blacks += i === j ? 1 : 2;
    }
    // Plant bulbs: dark cells in random order get a bulb until everything is lit.
    const g = geometry(n, cells);
    const bulbs = new Uint8Array(N), lit = new Uint8Array(N);
    for (const i of shuffle(Array.from({ length: N }, (_, k) => k), rand)) {
      if (!g.white[i] || lit[i]) continue;
      bulbs[i] = 1; lit[i] = 1;
      for (const v of g.vis[i]) lit[v] = 1;
    }
    // Number every black cell, then take numbers away while the board stays solvable within the budget.
    for (let i = 0; i < N; i++) if (cells[i] !== WHITE) { let k = 0; for (const j of g.adj[i]) if (bulbs[j]) k++; cells[i] = k; }
    let s = solve(n, cells, maxProbes);
    if (!s.solved) continue;
    const order = shuffle(Array.from({ length: N }, (_, k) => k).filter((i) => cells[i] !== WHITE), rand);
    for (const i of order) {
      if (rand() >= drop) continue;
      const keep = cells[i];
      cells[i] = WALL;
      const t = solve(n, cells, maxProbes);
      if (t.solved) s = t; else cells[i] = keep;
    }
    if (s.probes < minProbes) continue;
    return { cells, answer: s.answer };
  }
}

/** The answer as a "0/1" string (one per cell, 1 = bulb). */
export const encodeCells = (cells: ArrayLike<number>) => Array.from(cells, (v) => (v === 1 ? '1' : '0')).join('');
