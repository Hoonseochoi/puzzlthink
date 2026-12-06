// 스도쿠 연구소 (Sudoku Lab) engine: one constraint solver for every variant on /lab/sudoku.
//
// A puzzle is a `Spec`: a rectangle of cells (some may be void, for samurai), all-different groups (rows, columns,
// boxes, diagonals, windows, jigsaw regions, cages) and extra constraints (cage sums, thermometers, arrows, dot/bar
// relations between two cells, sandwich sums). Domains are bitmasks (bit d = digit d may go here).
//
// The solver propagates (naked singles, hidden singles in full groups, and each extra constraint's own pruning) and
// then branches on the cell with the fewest candidates. `countSolutions(spec, 2)` is the uniqueness test used by the
// generator: a puzzle is published only when it returns exactly 1.
//
// Pure TypeScript, no dependencies; run with Node 24 (type stripping). Seeded RNG so every number is reproducible.

export type Rel = 'diff1' | 'ratio2' | 'none' | 'lt' | 'notdiff1';

export type Cage = { cells: number[]; sum: number };
export type Arrow = { circle: number; path: number[] };
export type Pair = { a: number; b: number; rel: Rel };
export type Sandwich = { line: number[]; sum: number };

export type Spec = {
  rows: number;
  cols: number;
  /** Digits are 1..n. */
  n: number;
  /** false = void cell (outside every grid, samurai). */
  active: boolean[];
  /** All-different groups. A group of exactly n cells also gets hidden singles. */
  groups: number[][];
  cages?: Cage[];
  thermos?: number[][];
  arrows?: Arrow[];
  pairs?: Pair[];
  sandwiches?: Sandwich[];
  /** Per cell: allowed-digit mask before givens (odd/even shading). 0 = no restriction. */
  allow?: number[];
  /** Per cell: 0 = empty, else the given digit. */
  givens: number[];
};

// ───────────────────────────── RNG ─────────────────────────────
export function rng(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (k: number) => Math.floor(next() * k),
    shuffle<T>(a: T[]): T[] {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
}
export type Rng = ReturnType<typeof rng>;

// ───────────────────────────── bits ─────────────────────────────
const POP: number[] = Array.from({ length: 1 << 10 }, (_, m) => { let c = 0; for (let x = m; x; x &= x - 1) c++; return c; });
export const pop = (m: number) => POP[m & 1023] + (m >> 10 ? POP[m >> 10] : 0);
export const lowDigit = (m: number) => 31 - Math.clz32(m & -m);
export const highDigit = (m: number) => 31 - Math.clz32(m);
export const digitsOf = (m: number) => { const out: number[] = []; for (let d = 1; m >> d; d++) if (m & (1 << d)) out.push(d); return out; };
const full = (n: number) => ((1 << (n + 1)) - 2);

// ───────────────────────────── geometry helpers ─────────────────────────────
export function classicGroups(size: number, boxR: number, boxC: number, offR = 0, offC = 0, cols = size): number[][] {
  const at = (r: number, c: number) => (r + offR) * cols + (c + offC);
  const g: number[][] = [];
  for (let r = 0; r < size; r++) g.push(Array.from({ length: size }, (_, c) => at(r, c)));
  for (let c = 0; c < size; c++) g.push(Array.from({ length: size }, (_, r) => at(r, c)));
  for (let br = 0; br < size; br += boxR) for (let bc = 0; bc < size; bc += boxC) {
    const box: number[] = [];
    for (let r = 0; r < boxR; r++) for (let c = 0; c < boxC; c++) box.push(at(br + r, bc + c));
    g.push(box);
  }
  return g;
}
export const rowsCols = (size: number) => classicGroups(size, 1, size).slice(0, 2 * size);
export const regionGroups = (region: number[]) => {
  const m = new Map<number, number[]>();
  region.forEach((id, i) => { if (id >= 0) { if (!m.has(id)) m.set(id, []); m.get(id)!.push(i); } });
  return [...m.values()];
};
export const boxRegion = (size: number, boxR: number, boxC: number) =>
  Array.from({ length: size * size }, (_, i) => Math.floor(Math.floor(i / size) / boxR) * (size / boxC) + Math.floor((i % size) / boxC));
export const diagonals = (size: number) => [Array.from({ length: size }, (_, i) => i * size + i), Array.from({ length: size }, (_, i) => i * size + (size - 1 - i))];
/** Windoku's four extra windows (rows/cols 2–4 and 6–8, 1-based). */
export const windows = () => [[1, 1], [1, 5], [5, 1], [5, 5]].map(([r0, c0]) => { const w: number[] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) w.push((r0 + r) * 9 + c0 + c); return w; });

export function neighbours4(rows: number, cols: number, i: number) {
  const r = Math.floor(i / cols), c = i % cols, out: number[] = [];
  if (r > 0) out.push(i - cols); if (r < rows - 1) out.push(i + cols); if (c > 0) out.push(i - 1); if (c < cols - 1) out.push(i + 1);
  return out;
}
export function neighbours8(rows: number, cols: number, i: number) {
  const r = Math.floor(i / cols), c = i % cols, out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
  }
  return out;
}
/** Every orthogonally adjacent pair [a, b] with a < b. */
export function adjacentPairs(rows: number, cols: number) {
  const out: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (c < cols - 1) out.push([i, i + 1]);
    if (r < rows - 1) out.push([i, i + cols]);
  }
  return out;
}

// ───────────────────────────── relations ─────────────────────────────
export function relHolds(rel: Rel, x: number, y: number) {
  switch (rel) {
    case 'diff1': return Math.abs(x - y) === 1;
    case 'notdiff1': return Math.abs(x - y) !== 1;
    case 'ratio2': return x === 2 * y || y === 2 * x;
    case 'none': return Math.abs(x - y) !== 1 && x !== 2 * y && y !== 2 * x;
    case 'lt': return x < y;
  }
}

// ───────────────────────────── compiled solver ─────────────────────────────
type CageC = { cells: number[]; combos: number[] };
type Compiled = {
  spec: Spec;
  N: number;
  groups: Int32Array[];
  fullGroups: Int32Array[];
  peers: Int32Array[];
  cages: CageC[];
  /** Constraints that mention a cell (for the leaf check). */
};

function combosFor(k: number, sum: number, n: number): number[] {
  const out: number[] = [];
  const rec = (start: number, left: number, s: number, mask: number) => {
    if (left === 0) { if (s === sum) out.push(mask); return; }
    for (let d = start; d <= n; d++) { if (s + d > sum) break; rec(d + 1, left - 1, s + d, mask | (1 << d)); }
  };
  rec(1, k, 0, 0);
  return out;
}
export const cageCombos = combosFor;

export function compile(spec: Spec): Compiled {
  const N = spec.rows * spec.cols;
  const groups = spec.groups.map((g) => Int32Array.from(g));
  const fullGroups = groups.filter((g) => g.length === spec.n);
  const peerSets: Set<number>[] = Array.from({ length: N }, () => new Set());
  for (const g of groups) for (const a of g) for (const b of g) if (a !== b) peerSets[a].add(b);
  const peers = peerSets.map((s) => Int32Array.from(s));
  const cages = (spec.cages ?? []).map((c) => ({ cells: c.cells, combos: combosFor(c.cells.length, c.sum, spec.n) }));
  return { spec, N, groups, fullGroups, peers, cages };
}

function initDomains(cs: Compiled): Uint16Array | null {
  const { spec, N } = cs;
  const dom = new Uint16Array(N);
  const all = full(spec.n);
  for (let i = 0; i < N; i++) {
    if (!spec.active[i]) { dom[i] = 0; continue; }
    let m = all;
    if (spec.allow && spec.allow[i]) m &= spec.allow[i];
    if (spec.givens[i]) m &= 1 << spec.givens[i];
    if (!m) return null;
    dom[i] = m;
  }
  return dom;
}

const MIN_DISTINCT = [0, 2, 5, 9, 14, 20, 27, 35]; // k digits from 2..8: 2+3+…
const MAX_DISTINCT = [0, 8, 15, 21, 26, 30, 33, 35];

/** Narrow `dom` in place. false = contradiction. */
function propagate(cs: Compiled, dom: Uint16Array, stats?: { props: number }): boolean {
  const { spec, N, peers, fullGroups } = cs;
  let changed = true;
  const done = new Uint8Array(N);
  while (changed) {
    changed = false;
    if (stats) stats.props++;
    // naked singles → eliminate from peers
    for (let i = 0; i < N; i++) {
      const m = dom[i];
      if (!spec.active[i] || done[i] || pop(m) !== 1) continue;
      done[i] = 1;
      const p = peers[i];
      for (let k = 0; k < p.length; k++) {
        const j = p[k];
        if (dom[j] & m) {
          dom[j] &= ~m;
          if (!dom[j]) return false;
          changed = true;
        }
      }
    }
    // hidden singles in full groups
    for (const g of fullGroups) {
      let once = 0, twice = 0;
      for (let k = 0; k < g.length; k++) { const m = dom[g[k]]; twice |= once & m; once |= m; }
      if (once !== full(spec.n)) return false;
      const single = once & ~twice;
      if (!single) continue;
      for (let k = 0; k < g.length; k++) {
        const i = g[k], hit = dom[i] & single;
        if (hit && dom[i] !== hit) {
          if (pop(hit) > 1) return false;
          dom[i] = hit; changed = true;
        }
      }
    }
    // cages: keep digits that appear in some valid assignment
    for (const cage of cs.cages) {
      const cells = cage.cells, k = cells.length;
      const support = new Array<number>(k).fill(0);
      let any = false;
      for (const combo of cage.combos) {
        // quick reject
        let union = 0;
        for (const c of cells) union |= dom[c] & combo;
        if (union !== combo) continue;
        // enumerate assignments of combo digits to cells
        const assign = new Array<number>(k).fill(0);
        const rec = (idx: number, used: number) => {
          if (idx === k) { any = true; for (let t = 0; t < k; t++) support[t] |= 1 << assign[t]; return; }
          let m = dom[cells[idx]] & combo & ~used;
          while (m) { const b = m & -m; m ^= b; assign[idx] = 31 - Math.clz32(b); rec(idx + 1, used | b); }
        };
        rec(0, 0);
      }
      if (!any) return false;
      for (let t = 0; t < k; t++) {
        const nm = dom[cells[t]] & support[t];
        if (nm !== dom[cells[t]]) { dom[cells[t]] = nm; if (!nm) return false; changed = true; }
      }
    }
    // thermometers: strictly increasing from the bulb
    for (const th of spec.thermos ?? []) {
      let lo = 0;
      for (let t = 0; t < th.length; t++) {
        const c = th[t];
        const keep = dom[c] & ~((1 << (lo + 1)) - 1);
        if (keep !== dom[c]) { dom[c] = keep; if (!keep) return false; changed = true; }
        lo = lowDigit(dom[c]);
      }
      let hi = spec.n + 1;
      for (let t = th.length - 1; t >= 0; t--) {
        const c = th[t];
        const keep = dom[c] & ((1 << hi) - 1);
        if (keep !== dom[c]) { dom[c] = keep; if (!keep) return false; changed = true; }
        hi = highDigit(dom[c]);
      }
    }
    // arrows: circle = sum of path
    for (const ar of spec.arrows ?? []) {
      const path = ar.path, k = path.length;
      const support = new Array<number>(k).fill(0);
      let circSupport = 0;
      const vals = new Array<number>(k).fill(0);
      const cmax = highDigit(dom[ar.circle]);
      const rec = (idx: number, s: number) => {
        if (s + (k - idx) > cmax) return; // every remaining cell adds at least 1
        if (idx === k) {
          if (dom[ar.circle] & (1 << s)) { circSupport |= 1 << s; for (let t = 0; t < k; t++) support[t] |= 1 << vals[t]; }
          return;
        }
        let m = dom[path[idx]];
        while (m) { const b = m & -m; m ^= b; const d = 31 - Math.clz32(b); if (s + d > cmax) break; vals[idx] = d; rec(idx + 1, s + d); }
      };
      rec(0, 0);
      if (!circSupport) return false;
      if (circSupport !== dom[ar.circle]) { dom[ar.circle] = circSupport; changed = true; }
      for (let t = 0; t < k; t++) {
        const nm = dom[path[t]] & support[t];
        if (nm !== dom[path[t]]) { dom[path[t]] = nm; if (!nm) return false; changed = true; }
      }
    }
    // two-cell relations (dots, bars, inequality signs and their absence)
    for (const p of spec.pairs ?? []) {
      let sa = 0, sb = 0;
      const ma = dom[p.a], mb = dom[p.b];
      for (let x = 1; x <= spec.n; x++) {
        if (!(ma & (1 << x))) continue;
        for (let y = 1; y <= spec.n; y++) if (mb & (1 << y) && relHolds(p.rel, x, y)) { sa |= 1 << x; sb |= 1 << y; }
      }
      if (!sa) return false;
      if (sa !== ma) { dom[p.a] = sa; changed = true; }
      if (sb !== mb) { dom[p.b] = sb; changed = true; }
    }
    // sandwich sums (digits strictly between the 1 and the 9 of a line of 9)
    for (const sw of spec.sandwiches ?? []) {
      const L = sw.line;
      let f1 = 0, f9 = 0; // bitsets over positions
      for (let i = 0; i < 9; i++) {
        if (!(dom[L[i]] & 2)) continue;
        for (let j = 0; j < 9; j++) {
          if (i === j || !(dom[L[j]] & 512)) continue;
          const a = Math.min(i, j), b = Math.max(i, j), k = b - a - 1;
          let lo = 0, hi = 0, ok = true;
          for (let t = a + 1; t < b; t++) {
            const m = dom[L[t]] & 0b0111111100; // digits 2..8
            if (!m) { ok = false; break; }
            lo += lowDigit(m); hi += highDigit(m);
          }
          if (!ok) continue;
          lo = Math.max(lo, MIN_DISTINCT[k]); hi = Math.min(hi, MAX_DISTINCT[k]);
          if (sw.sum >= lo && sw.sum <= hi) { f1 |= 1 << i; f9 |= 1 << j; }
        }
      }
      if (!f1) return false;
      for (let i = 0; i < 9; i++) {
        const c = L[i];
        let m = dom[c];
        if (m & 2 && !(f1 & (1 << i))) m &= ~2;
        if (m & 512 && !(f9 & (1 << i))) m &= ~512;
        if (m !== dom[c]) { dom[c] = m; if (!m) return false; changed = true; }
      }
    }
  }
  return true;
}

/** Exact check of a complete assignment. */
export function verify(spec: Spec, v: number[]): boolean {
  for (const g of spec.groups) { let seen = 0; for (const c of g) { const b = 1 << v[c]; if (seen & b) return false; seen |= b; } }
  for (const cg of spec.cages ?? []) if (cg.cells.reduce((s, c) => s + v[c], 0) !== cg.sum) return false;
  for (const th of spec.thermos ?? []) for (let t = 1; t < th.length; t++) if (v[th[t]] <= v[th[t - 1]]) return false;
  for (const ar of spec.arrows ?? []) if (ar.path.reduce((s, c) => s + v[c], 0) !== v[ar.circle]) return false;
  for (const p of spec.pairs ?? []) if (!relHolds(p.rel, v[p.a], v[p.b])) return false;
  for (const sw of spec.sandwiches ?? []) if (sandwichSum(sw.line.map((c) => v[c])) !== sw.sum) return false;
  for (let i = 0; i < v.length; i++) {
    if (!spec.active[i]) continue;
    if (spec.givens[i] && v[i] !== spec.givens[i]) return false;
    if (spec.allow?.[i] && !(spec.allow[i] & (1 << v[i]))) return false;
  }
  return true;
}

export function sandwichSum(line: number[]) {
  const a = line.indexOf(1), b = line.indexOf(9);
  let s = 0;
  for (let t = Math.min(a, b) + 1; t < Math.max(a, b); t++) s += line[t];
  return s;
}

export type SolveResult = { count: number; solution: number[] | null; nodes: number; aborted: boolean; guessed: boolean };

/**
 * Count solutions up to `limit`. `order` randomises digit order (to draw random grids). `maxNodes` aborts long searches
 * (result.aborted). `guessed` says whether any branching was needed at all (false = propagation alone solved it).
 */
export function solve(spec: Spec, opts: { limit?: number; r?: Rng; maxNodes?: number } = {}): SolveResult {
  const limit = opts.limit ?? 2;
  const cs = compile(spec);
  const res: SolveResult = { count: 0, solution: null, nodes: 0, aborted: false, guessed: false };
  const start = initDomains(cs);
  if (!start) return res;
  const rec = (dom: Uint16Array) => {
    if (res.count >= limit || res.aborted) return;
    res.nodes++;
    if (opts.maxNodes && res.nodes > opts.maxNodes) { res.aborted = true; return; }
    if (!propagate(cs, dom)) return;
    let best = -1, bestPop = 99;
    for (let i = 0; i < cs.N; i++) {
      if (!spec.active[i]) continue;
      const p = pop(dom[i]);
      if (p > 1 && p < bestPop) { best = i; bestPop = p; if (p === 2) break; }
    }
    if (best < 0) {
      const v = Array.from(dom, (m, i) => (spec.active[i] ? lowDigit(m) : 0));
      if (verify(spec, v)) { res.count++; if (!res.solution) res.solution = v; }
      return;
    }
    res.guessed = true;
    let ds = digitsOf(dom[best]);
    if (opts.r) ds = opts.r.shuffle(ds);
    for (const d of ds) {
      const next = dom.slice();
      next[best] = 1 << d;
      rec(next);
      if (res.count >= limit || res.aborted) return;
    }
  };
  rec(start);
  return res;
}

/** Can propagation alone (no guessing) finish the puzzle? */
export function solvesWithoutGuessing(spec: Spec): boolean {
  const cs = compile(spec);
  const dom = initDomains(cs);
  if (!dom || !propagate(cs, dom)) return false;
  for (let i = 0; i < cs.N; i++) if (spec.active[i] && pop(dom[i]) !== 1) return false;
  return true;
}

/** A random complete grid for the spec's geometry (givens ignored). */
export function randomGrid(spec: Spec, r: Rng, maxNodes = 200000): number[] | null {
  const empty = { ...spec, givens: spec.givens.map(() => 0) };
  const res = solve(empty, { limit: 1, r, maxNodes });
  return res.solution;
}

/**
 * Remove givens one at a time in random order, keeping each removal only if the puzzle stays unique.
 * Returns the reduced givens (a *minimal* puzzle for this order: no single given can go).
 * `keep` (optional) must stay true for the reduced puzzle, e.g. "solvable without guessing".
 */
export function minimiseGivens(spec: Spec, solution: number[], r: Rng, keep?: (s: Spec) => boolean): number[] {
  const givens = solution.map((d, i) => (spec.active[i] ? d : 0));
  const order = r.shuffle(givens.map((_, i) => i).filter((i) => spec.active[i]));
  for (const i of order) {
    const saved = givens[i];
    givens[i] = 0;
    const s = { ...spec, givens };
    const res = solve(s, { limit: 2, maxNodes: 50000 });
    if (res.aborted || res.count !== 1 || (keep && !keep(s))) givens[i] = saved;
  }
  return givens;
}
