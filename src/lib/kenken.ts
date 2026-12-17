// 켄켄 (KenKen): an N×N grid split into cages. Fill every cell with 1…N so that
// - each row and each column holds every number once, and
// - each cage's numbers make its target with its operation: + (sum), × (product), − (difference of two cells),
//   ÷ (quotient of two cells), or a lone cell that is its target.
// Boards come from a planted answer: a random Latin square, a random split into cages of 1–4 cells, and an operation
// per cage. A board is kept only when the step solver below finishes it within its size's budget of "what if" steps;
// every step is forced, so a finished board has exactly that answer.
//
// Self-contained (no imports) so `scripts/logic-pool.ts` can run it in Node to build the puzzle pool.

/** Board sizes, in cells per side. Challenge boards are KENKEN_CHALLENGE_SIZE. */
export const KENKEN_SIZES = [4, 5, 6] as const;
export const KENKEN_CHALLENGE_SIZE = 6;

export type KenOp = '+' | '-' | '×' | '÷' | '=';
export type Cage = { cells: number[]; op: KenOp; target: number };
/** Marks while playing: 0 empty, 1…N the number in the cell. */
export type KenPuzzle = { size: number; cages: Cage[] };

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

/** Whether `values` (one per cage cell) make the cage's target. */
export function cageHolds(cage: Cage, values: number[]): boolean {
  switch (cage.op) {
    case '=': return values[0] === cage.target;
    case '+': return values.reduce((a, b) => a + b, 0) === cage.target;
    case '×': return values.reduce((a, b) => a * b, 1) === cage.target;
    case '-': return Math.abs(values[0] - values[1]) === cage.target;
    case '÷': return Math.max(values[0], values[1]) === cage.target * Math.min(values[0], values[1]);
  }
}

/** The cage's label, e.g. "12+", "2÷", "3". */
export const cageLabel = (cage: Cage) => (cage.op === '=' ? String(cage.target) : `${cage.target}${cage.op === '-' ? '−' : cage.op}`);

/** Which cage each cell belongs to. */
export function cageIndex(p: KenPuzzle): number[] {
  const out = new Array<number>(p.size * p.size).fill(-1);
  p.cages.forEach((cage, k) => cage.cells.forEach((c) => { out[c] = k; }));
  return out;
}

// ─── checking a player's board ────────────────────────────────────────────────────────────────────────────────

/** Whether `marks` is a full answer: the rules, not a comparison with the stored answer. */
export function isSolved(p: KenPuzzle, marks: ArrayLike<number>): boolean {
  const n = p.size;
  for (let i = 0; i < n * n; i++) if (!(marks[i] >= 1 && marks[i] <= n)) return false;
  for (const line of lines(n)) if (new Set(line.map((i) => marks[i])).size !== n) return false;
  return p.cages.every((cage) => cageHolds(cage, cage.cells.map((c) => marks[c])));
}

/**
 * What the board shows while playing. `dup`: numbers repeated in their row or column. `badCage` / `doneCage`: cages
 * filled in that miss / make their target (cage indices).
 */
export function feedback(p: KenPuzzle, marks: ArrayLike<number>): { dup: Set<number>; badCage: Set<number>; doneCage: Set<number> } {
  const n = p.size, dup = new Set<number>(), badCage = new Set<number>(), doneCage = new Set<number>();
  for (const line of lines(n)) {
    const by = new Map<number, number[]>();
    for (const i of line) if (marks[i]) by.set(marks[i], [...(by.get(marks[i]) ?? []), i]);
    for (const cells of by.values()) if (cells.length > 1) cells.forEach((i) => dup.add(i));
  }
  p.cages.forEach((cage, k) => {
    const values = cage.cells.map((c) => marks[c]);
    if (values.some((v) => !v)) return;
    (cageHolds(cage, values) ? doneCage : badCage).add(k);
  });
  return { dup, badCage, doneCage };
}

// ─── the solver ───────────────────────────────────────────────────────────────────────────────────────────────

const bit = (v: number) => 1 << v;
const count = (m: number) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
const only = (m: number) => 31 - Math.clz32(m);
const valuesOf = (m: number) => { const out: number[] = []; for (let v = 1; v < 16; v++) if (m & bit(v)) out.push(v); return out; };

/** Why a number was placed (the replay's notes). */
export type KenRule = 'given' | 'cage' | 'single' | 'hidden' | 'probe';
export type KenStep = { cell: number; value: number; rule: KenRule; at: number };

type Ctx = { n: number; cages: Cage[]; of: number[]; full: number };
const ctxOf = (p: KenPuzzle): Ctx => ({ n: p.size, cages: p.cages, of: cageIndex(p), full: ((1 << (p.size + 1)) - 1) & ~1 });

/** Cuts every cell of `cage` to the values that appear in some filling of the cage that fits the domains. */
function pruneCage(ctx: Ctx, cage: Cage, dom: Uint16Array): boolean {
  const { n } = ctx, cells = cage.cells, k = cells.length;
  const allowed = new Array<number>(k).fill(0), vals = new Array<number>(k).fill(0);
  const rows = cells.map((c) => Math.floor(c / n)), cols = cells.map((c) => c % n);
  const go = (j: number) => {
    if (j === k) { if (cageHolds(cage, vals)) for (let q = 0; q < k; q++) allowed[q] |= bit(vals[q]); return; }
    for (const v of valuesOf(dom[cells[j]])) {
      let clash = false;
      for (let q = 0; q < j; q++) if (vals[q] === v && (rows[q] === rows[j] || cols[q] === cols[j])) { clash = true; break; }
      if (clash) continue;
      vals[j] = v; go(j + 1);
    }
  };
  go(0);
  let changed = false;
  for (let q = 0; q < k; q++) {
    const next = dom[cells[q]] & allowed[q];
    if (next !== dom[cells[q]]) { dom[cells[q]] = next; changed = true; }
  }
  return changed;
}

/** Plain propagation: cage fillings, numbers placed elsewhere in a line, and a number with one place left in a line. */
function settle(ctx: Ctx, dom: Uint16Array): boolean {
  const { n } = ctx, L = lines(n);
  for (let changed = true; changed;) {
    changed = false;
    for (const cage of ctx.cages) if (pruneCage(ctx, cage, dom)) changed = true;
    for (const line of L) {
      for (const i of line) {
        if (dom[i] === 0) return false;
        if (count(dom[i]) !== 1) continue;
        for (const j of line) if (j !== i && dom[j] & dom[i]) { dom[j] &= ~dom[i]; changed = true; if (!dom[j]) return false; }
      }
      for (let v = 1; v <= n; v++) {
        const at = line.filter((i) => dom[i] & bit(v));
        if (!at.length) return false;
        if (at.length === 1 && dom[at[0]] !== bit(v)) { dom[at[0]] = bit(v); changed = true; }
      }
    }
  }
  return true;
}

/**
 * Solves with human rules, one number at a time. Candidates are kept the way a person keeps notes (cage fillings and the
 * numbers already in each line); a number is placed when its cell has one candidate left (a lone cell is a 'given'; a
 * cell its cage alone decides is 'cage'; otherwise 'single') or when it has one place left in a row or column
 * ('hidden'). `probe`: when that stops, try each candidate of a two-candidate cell and keep the other when one runs into
 * a contradiction (the "what if" move). Returns the steps, the final numbers, whether every cell was placed, and how many
 * probes were needed (the board's difficulty).
 */
export function solveSteps(p: KenPuzzle, probe = true, maxProbes = 200): { steps: KenStep[]; values: number[]; solved: boolean; probes: number } {
  const ctx = ctxOf(p), { n } = ctx, N = n * n, L = lines(n);
  const dom = new Uint16Array(N).fill(ctx.full);
  const placed = new Array<number>(N).fill(0);
  const steps: KenStep[] = [];
  let probes = 0;
  // Notes: cage fillings and placed numbers only (no hidden-single propagation), so a placement is one visible reason.
  const notes = (d: Uint16Array): boolean => {
    for (let changed = true; changed;) {
      changed = false;
      for (const cage of ctx.cages) if (pruneCage(ctx, cage, d)) changed = true;
      for (let i = 0; i < N; i++) {
        if (!d[i]) return false;
        if (!placed[i]) continue;
        for (const line of L) if (line.includes(i)) for (const j of line) if (j !== i && d[j] & d[i]) { d[j] &= ~d[i]; changed = true; if (!d[j]) return false; }
      }
    }
    return true;
  };
  const place = (cell: number, value: number, rule: KenRule, at: number) => {
    placed[cell] = value; dom[cell] = bit(value); steps.push({ cell, value, rule, at });
  };
  for (;;) {
    if (!notes(dom)) return { steps, values: placed, solved: false, probes };
    if (placed.every(Boolean)) return { steps, values: placed, solved: true, probes };
    let moved = false;
    // A lone cell is its target.
    for (const cage of ctx.cages) if (cage.op === '=' && !placed[cage.cells[0]]) { place(cage.cells[0], cage.target, 'given', cage.cells[0]); moved = true; break; }
    if (moved) continue;
    // A cell with one candidate left.
    for (let i = 0; i < N && !moved; i++) {
      if (placed[i] || count(dom[i]) !== 1) continue;
      // Did its cage alone decide it (with the numbers already placed in its lines)?
      const solo = new Uint16Array(N).fill(ctx.full);
      for (let j = 0; j < N; j++) if (placed[j]) solo[j] = bit(placed[j]);
      for (const line of L) for (const j of line) if (placed[j]) for (const q of line) if (q !== j && !placed[q]) solo[q] &= ~bit(placed[j]);
      pruneCage(ctx, ctx.cages[ctx.of[i]], solo);
      place(i, only(dom[i]), count(solo[i]) === 1 ? 'cage' : 'single', i);
      moved = true;
    }
    if (moved) continue;
    // A number with one place left in a line.
    for (const line of L) {
      for (let v = 1; v <= n && !moved; v++) {
        if (line.some((i) => placed[i] === v)) continue;
        const at = line.filter((i) => !placed[i] && dom[i] & bit(v));
        if (at.length === 1) { place(at[0], v, 'hidden', at[0]); moved = true; }
      }
      if (moved) break;
    }
    if (moved) continue;
    if (!probe || probes >= maxProbes) return { steps, values: placed, solved: false, probes };
    // What if: a two-candidate cell where one choice breaks under the plain rules.
    let found = false;
    for (let i = 0; i < N && !found; i++) {
      if (placed[i] || count(dom[i]) !== 2) continue;
      for (const v of valuesOf(dom[i])) {
        const copy = dom.slice();
        copy[i] = bit(v);
        if (!settle(ctx, copy)) {
          const other = only(dom[i] & ~bit(v));
          probes++; place(i, other, 'probe', i); found = true; break;
        }
      }
    }
    if (!found) return { steps, values: placed, solved: false, probes };
  }
}

/** Counts answers up to `limit` by search (propagation, then a guess on the cell with fewest candidates). */
export function countSolutions(p: KenPuzzle, limit = 2, cap = 200_000): { count: number; sol: number[] | null } {
  const ctx = ctxOf(p), N = p.size * p.size;
  let found = 0, nodes = 0, sol: number[] | null = null;
  const go = (dom: Uint16Array) => {
    if (found >= limit) return;
    if (++nodes > cap) { found = limit; return; }
    if (!settle(ctx, dom)) return;
    let best = -1, bestCount = 99;
    for (let i = 0; i < N; i++) { const k = count(dom[i]); if (k > 1 && k < bestCount) { best = i; bestCount = k; } }
    if (best < 0) {
      const values = Array.from(dom, only);
      if (isSolved(p, values)) { found++; sol ??= values; }
      return;
    }
    for (const v of valuesOf(dom[best])) { const copy = dom.slice(); copy[best] = bit(v); go(copy); if (found >= limit) return; }
  };
  go(new Uint16Array(N).fill(ctx.full));
  return { count: found, sol };
}

// ─── the generator ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Per size: the cage-size odds (1, 2, 3, 4 cells), the "what if" budget, and the fewest "what if" steps a board must
 * need. 4×4 and 5×5 are plain rules; 6×6 (the challenge) needs at least one "what if".
 */
const LADDER: Record<number, { sizes: [number, number, number, number]; probes: number; minProbes: number }> = {
  3: { sizes: [0.15, 0.6, 0.25, 0], probes: 0, minProbes: 0 },
  4: { sizes: [0.1, 0.55, 0.3, 0.05], probes: 0, minProbes: 0 },
  5: { sizes: [0.06, 0.48, 0.34, 0.12], probes: 0, minProbes: 0 },
  6: { sizes: [0.04, 0.44, 0.36, 0.16], probes: 6, minProbes: 1 },
  7: { sizes: [0.03, 0.42, 0.37, 0.18], probes: 8, minProbes: 1 },
  // 퍼즐의 탑 only (the pages play 4–6): more two-cell cages and a few lone cells, so the browser finds a board fast.
  9: { sizes: [0.1, 0.6, 0.25, 0.05], probes: 12, minProbes: 1 },
};
const ladderOf = (n: number) => LADDER[n] ?? LADDER[Math.max(...Object.keys(LADDER).map(Number).filter((k) => k <= n), 3)];

/** A random Latin square: a shuffled cyclic square (rows, columns and symbols permuted), then random intercalate flips. */
function latin(n: number, r: () => number): number[] {
  const shuffle = (a: number[]) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const rows = shuffle(Array.from({ length: n }, (_, k) => k)), cols = shuffle(Array.from({ length: n }, (_, k) => k)), sym = shuffle(Array.from({ length: n }, (_, k) => k + 1));
  const g = Array.from({ length: n * n }, (_, i) => sym[(rows[Math.floor(i / n)] + cols[i % n]) % n]);
  // Swap 2×2 intercalates (a b / b a) to leave the cyclic family.
  for (let k = 0; k < n * n * 4; k++) {
    const r1 = Math.floor(r() * n), r2 = Math.floor(r() * n), c1 = Math.floor(r() * n), c2 = Math.floor(r() * n);
    if (r1 === r2 || c1 === c2) continue;
    const a = g[r1 * n + c1], b = g[r1 * n + c2];
    if (a !== b && g[r2 * n + c1] === b && g[r2 * n + c2] === a) { g[r1 * n + c1] = b; g[r1 * n + c2] = a; g[r2 * n + c1] = a; g[r2 * n + c2] = b; }
  }
  return g;
}

/** Splits the board into cages of 1–4 cells (sizes drawn from the ladder's odds). */
function split(n: number, r: () => number, odds: [number, number, number, number]): number[][] {
  const N = n * n, nb = neighbours(n), owner = new Array<number>(N).fill(-1), cages: number[][] = [];
  const order = Array.from({ length: N }, (_, i) => i);
  for (let k = N - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  for (const start of order) {
    if (owner[start] >= 0) continue;
    let want = 1, x = r();
    for (let s = 0; s < 4; s++) { if (x < odds[s]) { want = s + 1; break; } x -= odds[s]; want = s + 2; }
    want = Math.min(4, want);
    const cage = [start]; owner[start] = cages.length;
    while (cage.length < want) {
      const free = [...new Set(cage.flatMap((c) => nb[c]))].filter((j) => owner[j] < 0);
      if (!free.length) break;
      const j = free[Math.floor(r() * free.length)];
      owner[j] = cages.length; cage.push(j);
    }
    // A lone cell that wanted company joins a neighbouring small cage when it can.
    if (cage.length === 1 && want > 1) {
      const host = nb[start].map((j) => owner[j]).filter((k) => k >= 0 && k < cages.length && cages[k].length < 4);
      if (host.length) { const k = host[Math.floor(r() * host.length)]; cages[k].push(start); owner[start] = k; continue; }
    }
    cages.push(cage);
  }
  return cages;
}

/** An operation and target for a cage over the planted numbers. */
function operate(cells: number[], g: number[], r: () => number): Cage {
  const vals = cells.map((c) => g[c]);
  if (cells.length === 1) return { cells, op: '=', target: vals[0] };
  if (cells.length === 2) {
    const [hi, lo] = [Math.max(...vals), Math.min(...vals)];
    const x = r();
    if (hi % lo === 0 && x < 0.4) return { cells, op: '÷', target: hi / lo };
    if (x < 0.7) return { cells, op: '-', target: hi - lo };
    return x < 0.85 ? { cells, op: '+', target: hi + lo } : { cells, op: '×', target: hi * lo };
  }
  const prod = vals.reduce((a, b) => a * b, 1);
  return r() < 0.5 && prod <= 720 ? { cells, op: '×', target: prod } : { cells, op: '+', target: vals.reduce((a, b) => a + b, 0) };
}

/**
 * The board for a seed (deterministic). Plants a Latin square, splits it into cages and gives each an operation; a try
 * is kept when the step solver finishes it within the size's ladder. `answer` holds the numbers.
 */
export function generate(n: number, seed: number): { cages: Cage[]; answer: number[] } {
  const r = rng(seed ^ 0x6b3e7);
  const L = ladderOf(n);
  for (;;) {
    const g = latin(n, r);
    for (let tries = 0; tries < 12; tries++) {
      const cages = split(n, r, L.sizes).map((cells) => operate(cells.sort((a, b) => a - b), g, r));
      cages.sort((a, b) => a.cells[0] - b.cells[0]);
      const run = solveSteps({ size: n, cages }, L.probes > 0, L.probes);
      if (run.solved && run.probes >= L.minProbes && run.values.every((v, i) => v === g[i])) return { cages, answer: g };
    }
  }
}

/** The pool string of a board's answer: one digit per cell. */
export const encodeCells = (cells: ArrayLike<number>) => Array.from(cells, (v) => String(v)).join('');
