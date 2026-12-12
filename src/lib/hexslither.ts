// 육각 슬리더링크 (hexslither): slitherlink on a hexagon of hexagons. Draw one closed loop along the cell sides; a number
// says how many of that cell's six sides the loop uses.
//
// The engine works on cell colours: every cell is inside or outside the loop, the loop is exactly the sides between
// an inside cell and an outside cell (the board's rim counts as outside). On a hex board three cells meet at every
// inner corner, so any colouring gives corners of degree 0 or 2; the line is one loop exactly when the inside cells
// are connected and the outside cells (with the rim) are connected. So a puzzle is: colour the cells so each clue
// counts its differently-coloured neighbours, both colours connected.
//
// Board size s = cells along one side of the hexagon (s = 4 → 37 cells, 5 → 61, 6 → 91).
// Marks (the player's): one per side, 0 empty, 1 line, 2 ✕; the answer is '1' per loop side ('0' otherwise).

export const HEX_SIZES = [4, 5, 6];
export const HEX_CHALLENGE_SIZE = 6;

/** Deterministic PRNG (mulberry32). */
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

export type Point = { x: number; y: number };
/** The board's shape: cells (axial q, r and centre), corners, sides. Sides know their two cells (-1 = the rim). */
export type HexGeometry = {
  size: number;
  cells: { q: number; r: number; x: number; y: number }[];
  /** Corner points (pointy-top hexes, circumradius 1). */
  verts: Point[];
  /** Each side: its two corners and its two cells (b = -1 on the rim). */
  edges: { u: number; v: number; a: number; b: number }[];
  /** Per cell: its six sides (clockwise from the top-right side) and the cell across each (-1 = rim). */
  cellEdges: number[][];
  cellNbrs: number[][];
  /** Per corner: its sides (2 or 3). */
  vertEdges: number[][];
  /** Bounding box of the corners. */
  box: { x0: number; y0: number; x1: number; y1: number };
};

const SQ3 = Math.sqrt(3);
const geoCache = new Map<number, HexGeometry>();

export function geometry(size: number): HexGeometry {
  const hit = geoCache.get(size);
  if (hit) return hit;
  const R = size - 1;
  const cells: HexGeometry['cells'] = [];
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) {
    if (Math.abs(q + r) > R) continue;
    cells.push({ q, r, x: SQ3 * (q + r / 2), y: 1.5 * r });
  }
  const verts: Point[] = [], vkey = new Map<string, number>();
  const vertexAt = (x: number, y: number) => {
    const k = `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
    let i = vkey.get(k);
    if (i === undefined) { i = verts.length; verts.push({ x, y }); vkey.set(k, i); }
    return i;
  };
  const edges: HexGeometry['edges'] = [], ekey = new Map<string, number>();
  const cellEdges: number[][] = [];
  cells.forEach((c, ci) => {
    // corners clockwise from the top (pointy-top hex): corner k at angle 60°·k from straight up; side k joins corners k, k+1.
    const pts = Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return vertexAt(c.x + Math.sin(a), c.y - Math.cos(a)); });
    const mine: number[] = [];
    for (let k = 0; k < 6; k++) {
      const u = pts[k], v = pts[(k + 1) % 6];
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      let e = ekey.get(key);
      if (e === undefined) { e = edges.length; edges.push({ u, v, a: ci, b: -1 }); ekey.set(key, e); }
      else edges[e].b = ci;
      mine.push(e);
    }
    cellEdges.push(mine);
  });
  const cellNbrs = cellEdges.map((es, ci) => es.map((e) => (edges[e].a === ci ? edges[e].b : edges[e].a)));
  const vertEdges: number[][] = verts.map(() => []);
  edges.forEach((e, i) => { vertEdges[e.u].push(i); vertEdges[e.v].push(i); });
  const xs = verts.map((p) => p.x), ys = verts.map((p) => p.y);
  const g: HexGeometry = { size, cells, verts, edges, cellEdges, cellNbrs, vertEdges, box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } };
  geoCache.set(size, g);
  return g;
}

/** A puzzle: clue per cell, -1 = no number. */
export type HexPuzzle = { size: number; clues: number[] };

const IN = 1, OUT = 2;

/** The loop sides of a colouring (1 in, 2 out; the rim is out). */
export function edgesOf(size: number, colors: ArrayLike<number>): number[] {
  const g = geometry(size);
  return g.edges.map((e) => ((e.b < 0 ? OUT : colors[e.b]) !== colors[e.a] ? 1 : 0));
}

/** Whether the player's lines (marks, 1 = line) are one closed loop that meets every clue. */
export function isSolved(p: HexPuzzle, marks: ArrayLike<number>): boolean {
  const g = geometry(p.size);
  const on = (e: number) => marks[e] === 1;
  let any = -1, count = 0;
  for (let v = 0; v < g.verts.length; v++) {
    const d = g.vertEdges[v].filter(on).length;
    if (d !== 0 && d !== 2) return false;
  }
  for (let e = 0; e < g.edges.length; e++) if (on(e)) { count++; if (any < 0) any = e; }
  if (any < 0) return false;
  for (let c = 0; c < g.cells.length; c++) if (p.clues[c] >= 0 && g.cellEdges[c].filter(on).length !== p.clues[c]) return false;
  // one loop: walk from `any` and count the sides visited
  const seen = new Set<number>([any]);
  const stack = [any];
  while (stack.length) {
    const e = stack.pop()!;
    for (const v of [g.edges[e].u, g.edges[e].v]) for (const f of g.vertEdges[v]) if (on(f) && !seen.has(f)) { seen.add(f); stack.push(f); }
  }
  return seen.size === count;
}

/** Live hints for the board: corners with 3 lines, clues with more lines than their number (these are always wrong), met clues. */
export function feedback(p: HexPuzzle, marks: ArrayLike<number>) {
  const g = geometry(p.size);
  const badVerts = new Set<number>(), overClues = new Set<number>(), doneClues = new Set<number>();
  for (let v = 0; v < g.verts.length; v++) if (g.vertEdges[v].filter((e) => marks[e] === 1).length > 2) badVerts.add(v);
  for (let c = 0; c < g.cells.length; c++) {
    if (p.clues[c] < 0) continue;
    const n = g.cellEdges[c].filter((e) => marks[e] === 1).length;
    // met = the count is reached (a 0 only once its six sides are all ✕, so 0s do not look done before any move)
    if (n > p.clues[c]) overClues.add(c); else if (n === p.clues[c] && (n > 0 || g.cellEdges[c].every((e) => marks[e] === 2))) doneClues.add(c);
  }
  return { badVerts, overClues, doneClues };
}

/** The loop's sides in walking order (for the garland lights coming on one after another). */
export function loopOrder(size: number, marks: ArrayLike<number>): number[] {
  const g = geometry(size);
  const start = Array.from({ length: g.edges.length }, (_, i) => i).filter((e) => marks[e] === 1).sort((a, b) => {
    const pa = g.verts[g.edges[a].u], pb = g.verts[g.edges[b].u];
    return pa.y - pb.y || pa.x - pb.x;
  })[0];
  if (start === undefined) return [];
  const order = [start];
  let prev = start, at = g.edges[start].v;
  for (let guard = 0; guard < g.edges.length; guard++) {
    const next = g.vertEdges[at].find((f) => f !== prev && marks[f] === 1);
    if (next === undefined || next === start) break;
    order.push(next);
    at = g.edges[next].u === at ? g.edges[next].v : g.edges[next].u;
    prev = next;
  }
  return order;
}

// ─── solver (cell colours) ──────────────────────────────────────────────────────────────────────────────────────

/** How a colour was found: a 0 or 6, a clue's count, the rim, keeping a colour connected, or a "what if" that broke. */
export type HexRule = 'zero' | 'six' | 'count' | 'rim' | 'reach' | 'probe';
export type HexStep = { cell: number; color: 1 | 2; rule: HexRule; at: number };

type State = { col: Int8Array; steps: HexStep[] | null };

/** Whether each colour can still be connected: inside cells through not-outside cells, outside cells (with the rim) through not-inside cells. */
function connOK(g: HexGeometry, col: Int8Array): boolean {
  const n = g.cells.length;
  let first = -1, ins = 0;
  for (let i = 0; i < n; i++) if (col[i] === IN) { ins++; if (first < 0) first = i; }
  const seen = new Uint8Array(n);
  if (first >= 0) {
    const st = [first]; seen[first] = 1; let got = 1;
    while (st.length) {
      const c = st.pop()!;
      for (const d of g.cellNbrs[c]) if (d >= 0 && !seen[d] && col[d] !== OUT) { seen[d] = 1; if (col[d] === IN) got++; st.push(d); }
    }
    if (got < ins) return false;
  }
  seen.fill(0);
  const st: number[] = [];
  let outs = 0, got = 0;
  for (let i = 0; i < n; i++) {
    if (col[i] === OUT) outs++;
    if (col[i] !== IN && g.cellNbrs[i].includes(-1)) { seen[i] = 1; st.push(i); if (col[i] === OUT) got++; }
  }
  while (st.length) {
    const c = st.pop()!;
    for (const d of g.cellNbrs[c]) if (d >= 0 && !seen[d] && col[d] !== IN) { seen[d] = 1; if (col[d] === OUT) got++; st.push(d); }
  }
  return got === outs;
}

const colorOf = (col: Int8Array, d: number) => (d < 0 ? OUT : col[d]);

/**
 * Connectivity in one pass (Tarjan articulation points), for both colours. Inside: on the graph of not-outside cells,
 * rooted at an inside cell, an unknown cell whose removal cuts off inside cells must be inside, and an unknown cell
 * the inside cannot reach must be outside. Outside: the same on not-inside cells plus the rim (the root). Returns the
 * forced colours, or null if a colour is already cut in two.
 */
function reachForced(g: HexGeometry, col: Int8Array): [number, 1 | 2][] | null {
  const n = g.cells.length;
  const out: [number, 1 | 2][] = [];
  const forcedAt = new Int8Array(n);
  for (const side of [IN, OUT] as const) {
    const other = side === IN ? OUT : IN;
    // node n = the rim (outside side only)
    const disc = new Int32Array(n + 1).fill(-1), low = new Int32Array(n + 1), has = new Int32Array(n + 1);
    let time = 0, total = 0;
    for (let i = 0; i < n; i++) if (col[i] === side) total++;
    let root = -1;
    if (side === OUT) root = n;
    else { root = col.indexOf(IN); if (root < 0) continue; }
    const nbrs = (v: number): number[] => (v === n ? g.cells.map((_, i) => i).filter((i) => g.cellNbrs[i].includes(-1)) : g.cellNbrs[v].map((d) => (d < 0 ? n : d)));
    const open = (v: number) => v === n || col[v] !== other;
    const dfs = (v: number, parent: number) => {
      disc[v] = low[v] = time++;
      has[v] = v < n && col[v] === side ? 1 : 0;
      for (const w of nbrs(v)) {
        if (w === n && side === IN) continue;
        if (!open(w)) continue;
        if (disc[w] < 0) {
          dfs(w, v);
          low[v] = Math.min(low[v], low[w]);
          has[v] += has[w];
          // w's subtree hangs on v alone and holds cells of this colour: v must be this colour
          if (v !== root && v < n && col[v] === 0 && low[w] >= disc[v] && has[w] > 0 && !forcedAt[v]) { forcedAt[v] = side; out.push([v, side]); }
        } else if (w !== parent) low[v] = Math.min(low[v], disc[w]);
      }
    };
    dfs(root, -1);
    let reached = 0;
    for (let i = 0; i < n; i++) {
      if (disc[i] < 0) { if (col[i] === side) return null; if (col[i] === 0) { if (forcedAt[i] && forcedAt[i] !== other) return null; if (!forcedAt[i]) { forcedAt[i] = other; out.push([i, other]); } } }
      else if (col[i] === side) reached++;
    }
    if (reached < total) return null;
  }
  // a cell forced both ways is a contradiction
  for (const [c, v] of out) if (forcedAt[c] !== v) return null;
  return out;
}

/** Propagate the clue counts (and, with `reach`, connectivity) until nothing changes. False on a contradiction. */
function settle(g: HexGeometry, p: HexPuzzle, s: State, reach: boolean): boolean {
  const n = g.cells.length;
  const set = (c: number, v: 1 | 2, rule: HexRule) => {
    if (s.col[c] === v) return true;
    if (s.col[c] !== 0) return false;
    s.col[c] = v;
    s.steps?.push({ cell: c, color: v, rule, at: c });
    return true;
  };
  for (let changed = true; changed;) {
    changed = false;
    for (let c = 0; c < n; c++) {
      const k = p.clues[c];
      if (k < 0) continue;
      const nb = g.cellNbrs[c];
      let ins = 0, outs = 0, unk = 0;
      for (const d of nb) { const v = colorOf(s.col, d); if (v === IN) ins++; else if (v === OUT) outs++; else unk++; }
      const me = s.col[c];
      if (me === 0) {
        // which colour can this cell be? (inside: the outside neighbours differ; outside: the inside ones)
        const canIn = outs <= k && k <= outs + unk, canOut = ins <= k && k <= ins + unk;
        if (!canIn && !canOut) return false;
        if (canIn !== canOut) { if (!set(c, canIn ? IN : OUT, nb.includes(-1) && unk < 6 ? 'rim' : 'count')) return false; changed = true; }
        continue;
      }
      const diff = me === IN ? outs : ins;
      if (diff > k || diff + unk < k) return false;
      if (!unk) continue;
      if (diff === k || diff + unk === k) {
        const to = (diff === k ? me : (me === IN ? OUT : IN)) as 1 | 2;
        const rule: HexRule = k === 0 ? 'zero' : k === 6 ? 'six' : nb.includes(-1) ? 'rim' : 'count';
        for (const d of nb) if (d >= 0 && s.col[d] === 0) { if (!set(d, to, rule)) return false; }
        changed = true;
      }
    }
    if (!changed && reach) {
      const forced = reachForced(g, s.col);
      if (!forced) return false;
      for (const [c, v] of forced) { if (!set(c, v, 'reach')) return false; changed = true; }
    }
  }
  return true;
}

const done = (s: State) => s.col.every((v) => v !== 0);

/** Fully coloured and valid (both colours connected, at least one inside cell, every clue met). */
function valid(g: HexGeometry, p: HexPuzzle, col: Int8Array) {
  if (!col.includes(IN) || !connOK(g, col)) return false;
  for (let c = 0; c < g.cells.length; c++) {
    if (p.clues[c] < 0) continue;
    let diff = 0;
    for (const d of g.cellNbrs[c]) if (colorOf(col, d) !== col[c]) diff++;
    if (diff !== p.clues[c]) return false;
  }
  return true;
}

/**
 * The step solver: the clue counts, then connectivity, then (with `probe`) one-colour "what if" tries that end in a
 * contradiction (each try uses counts and connectivity only). Returns the colouring and the steps in order.
 */
export function solveSteps(p: HexPuzzle, probe = true, maxProbes = 1e9) {
  const g = geometry(p.size);
  const s: State = { col: new Int8Array(g.cells.length), steps: [] };
  let probes = 0, ok = true;
  const order = Array.from({ length: g.cells.length }, (_, i) => i);
  for (;;) {
    if (!settle(g, p, s, false)) { ok = false; break; }
    if (!settle(g, p, s, true)) { ok = false; break; }
    if (done(s) || !probe || probes >= maxProbes) break;
    let moved = false;
    for (const c of order) {
      if (s.col[c] !== 0) continue;
      for (const v of [IN, OUT] as const) {
        const t: State = { col: s.col.slice(), steps: null };
        t.col[c] = v;
        if (!settle(g, p, t, false) || !settle(g, p, t, true)) {
          const other = (v === IN ? OUT : IN) as 1 | 2;
          s.col[c] = other; s.steps!.push({ cell: c, color: other, rule: 'probe', at: c });
          probes++; moved = true; break;
        }
      }
      if (moved) break;
    }
    if (!moved) break;
  }
  const solved = ok && done(s) && valid(g, p, s.col);
  return { colors: Array.from(s.col), steps: s.steps!, solved, probes };
}

/** Number of colourings (= loops) that fit the clues, up to `limit`. */
export function countSolutions(p: HexPuzzle, limit = 2, cap = 200000) {
  const g = geometry(p.size);
  let count = 0, nodes = 0;
  let first: number[] | null = null;
  const go = (col: Int8Array): void => {
    if (count >= limit || ++nodes > cap) return;
    const s: State = { col, steps: null };
    if (!settle(g, p, s, false) || !settle(g, p, s, true)) return;
    const c = s.col.indexOf(0);
    if (c < 0) { if (valid(g, p, s.col)) { count++; if (!first) first = Array.from(s.col); } return; }
    for (const v of [IN, OUT]) { const t = s.col.slice(); t[c] = v; go(t); if (count >= limit) return; }
  };
  go(new Int8Array(g.cells.length));
  return { count, nodes, capped: nodes > cap, first };
}

// ─── generator ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Difficulty per size: `probes` = how many "what if" tries the step solver may use; `minProbes` / `minReach` = what a
 * board must need at least (so bigger boards are not just bigger); `keep` = share of clues kept at most.
 */
const LADDER: Record<number, { probes: number; minProbes: number; minReach: number }> = {
  4: { probes: 0, minProbes: 0, minReach: 0 },
  5: { probes: 0, minProbes: 0, minReach: 1 },
  6: { probes: 2, minProbes: 1, minReach: 2 },
};

/** A random inside region: connected, no holes (the outside stays connected), about `share` of the cells. */
function region(g: HexGeometry, rand: () => number, share: number): Int8Array {
  const n = g.cells.length;
  const col = new Int8Array(n).fill(OUT);
  const seed = Math.floor(rand() * n);
  col[seed] = IN;
  const target = Math.max(3, Math.round(n * share));
  let size = 1;
  for (let guard = 0; guard < n * 8 && size < target; guard++) {
    const front: { c: number; w: number }[] = [];
    for (let c = 0; c < n; c++) {
      if (col[c] !== OUT) continue;
      const k = g.cellNbrs[c].filter((d) => d >= 0 && col[d] === IN).length;
      if (k) front.push({ c, w: k === 1 ? 4 : k === 2 ? 2 : 0.35 });
    }
    if (!front.length) break;
    let t = rand() * front.reduce((a, f) => a + f.w, 0), pick = front[0].c;
    for (const f of front) { t -= f.w; if (t <= 0) { pick = f.c; break; } }
    col[pick] = IN;
    if (!connOK(g, col)) { col[pick] = OUT; continue; }
    size++;
  }
  return col;
}

/** Clues of a colouring: differently coloured neighbours per cell. */
function cluesOf(g: HexGeometry, col: Int8Array) {
  return g.cells.map((_, c) => g.cellNbrs[c].filter((d) => colorOf(col, d) !== col[c]).length);
}

/**
 * Board for (size, seed): a random loop, every clue, then clues taken away in random order while the step solver (with
 * the size's "what if" budget) still finishes it. Every step is a sound deduction, so a finished solve proves the
 * loop is the only one. Bigger boards must need the size's minimum of hard steps; otherwise the next try.
 */
export function generate(size: number, seed: number): { clues: number[]; colors: number[]; answer: number[] } {
  const g = geometry(size);
  const lad = LADDER[size] ?? LADDER[6];
  const rand = rng(seed * 2654435761 + size);
  let best: { clues: number[]; colors: number[]; answer: number[] } | null = null;
  for (let tries = 0; tries < 40; tries++) {
    const col = region(g, rand, 0.4 + rand() * 0.2);
    const full = cluesOf(g, col);
    const clues = full.slice();
    const order = Array.from({ length: g.cells.length }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    // fast pass without "what if", then a pass that may use the size's budget
    for (const budget of lad.probes ? [0, lad.probes] : [0]) {
      for (const c of order) {
        if (clues[c] < 0) continue;
        const keep = clues[c];
        clues[c] = -1;
        const run = solveSteps({ size, clues }, budget > 0, budget);
        if (!run.solved) clues[c] = keep;
      }
    }
    const run = solveSteps({ size, clues }, lad.probes > 0, lad.probes);
    if (!run.solved) continue;
    const reach = run.steps.filter((s) => s.rule === 'reach').length;
    const out = { clues, colors: Array.from(col), answer: edgesOf(size, col) };
    best ??= out;
    if (run.probes >= lad.minProbes && reach >= lad.minReach) return out;
  }
  return best!;
}

/** The pool's answer string: one '0'/'1' per side. */
export const encodeEdges = (answer: ArrayLike<number>) => Array.from(answer, (v) => (v === 1 ? '1' : '0')).join('');
