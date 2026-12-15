// 안개 슬리더 board engine (generator side only; nothing here runs in the browser or the Worker).
// A board is a square of n×n cells. Every cell holds a number 0–3 or is blank; at the start only some numbers can be
// seen. Settling an edge (line or ✕) lifts the fog off the one or two cells that touch it.
// The generator keeps a board only if a fog run can be finished by sound deduction alone: from the numbers in sight,
// settle every edge the rules force, lift the fog those edges touch, and repeat until the whole loop is drawn.
// Edge numbering matches src/lib/slitherlink.ts geometry(): horizontals row by row, then verticals.

export type Geo = {
  n: number; edgeCount: number;
  cellEdges: number[][]; // top, bottom, left, right
  dotEdges: number[][];
  ends: [number, number][];
  edgeCells: number[][]; // the 1–2 cells an edge touches
};

const geoCache = new Map<number, Geo>();
export function geo(n: number): Geo {
  const hit = geoCache.get(n);
  if (hit) return hit;
  const H = (n + 1) * n;
  const h = (r: number, c: number) => r * n + c;
  const v = (r: number, c: number) => H + r * (n + 1) + c;
  const dot = (r: number, c: number) => r * (n + 1) + c;
  const edgeCount = H + n * (n + 1);
  const ends: [number, number][] = [];
  const edgeCells: number[][] = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) {
    ends.push([dot(r, c), dot(r, c + 1)]);
    edgeCells.push([r - 1 >= 0 ? (r - 1) * n + c : -1, r < n ? r * n + c : -1].filter((x) => x >= 0));
  }
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) {
    ends.push([dot(r, c), dot(r + 1, c)]);
    edgeCells.push([c - 1 >= 0 ? r * n + c - 1 : -1, c < n ? r * n + c : -1].filter((x) => x >= 0));
  }
  const cellEdges: number[][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cellEdges.push([h(r, c), h(r + 1, c), v(r, c), v(r, c + 1)]);
  const dotEdges: number[][] = Array.from({ length: (n + 1) * (n + 1) }, () => []);
  ends.forEach(([a, b], e) => { dotEdges[a].push(e); dotEdges[b].push(e); });
  const g = { n, edgeCount, cellEdges, dotEdges, ends, edgeCells };
  geoCache.set(n, g);
  return g;
}

/** Seeded PRNG (mulberry32). */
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

// ── Loop: the outline of a hole-free blob of cells. ──
function growRegion(n: number, rand: () => number, fill: number): Uint8Array {
  const inside = new Uint8Array(n * n);
  const at = (r: number, c: number) => (r >= 0 && r < n && c >= 0 && c < n ? inside[r * n + c] : 0);
  const RING: [number, number][] = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
  const canAdd = (r: number, c: number) => {
    const ring = RING.map(([dr, dc]) => at(r + dr, c + dc));
    let runs = 0;
    for (let i = 0; i < 8; i++) if (ring[i] && !ring[(i + 7) % 8]) runs++;
    if (runs !== 1) return false;
    for (let k = 1; k < 8; k += 2) {
      const diag = ring[k], a = ring[k - 1], b = ring[(k + 1) % 8];
      if (diag && !a && !b) return false;
      if (!diag && a && b) return false;
    }
    return true;
  };
  inside[Math.floor(rand() * n * n)] = 1;
  let size = 1;
  const target = Math.round(n * n * fill);
  while (size < target) {
    const options: { i: number; w: number }[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (inside[r * n + c]) continue;
      const k = at(r - 1, c) + at(r + 1, c) + at(r, c - 1) + at(r, c + 1);
      if (!k || !canAdd(r, c)) continue;
      options.push({ i: r * n + c, w: k === 1 ? 6 : k === 2 ? 1.2 : 0.3 });
    }
    if (!options.length) break;
    let pick = rand() * options.reduce((s, o) => s + o.w, 0);
    const chosen = options.find((o) => (pick -= o.w) <= 0) ?? options[options.length - 1];
    inside[chosen.i] = 1;
    size++;
  }
  return inside;
}

export function makeLoop(n: number, rand: () => number): number[] {
  const g = geo(n);
  const inside = growRegion(n, rand, 0.5 + rand() * 0.12);
  const at = (r: number, c: number) => (r >= 0 && r < n && c >= 0 && c < n ? inside[r * n + c] : 0);
  const ans = new Array<number>(g.edgeCount).fill(0);
  let e = 0;
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) ans[e++] = at(r - 1, c) !== at(r, c) ? 1 : 0;
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) ans[e++] = at(r, c - 1) !== at(r, c) ? 1 : 0;
  return ans;
}

export const countAround = (g: Geo, edges: ArrayLike<number>, cell: number) => g.cellEdges[cell].reduce((s, e) => s + (edges[e] === 1 ? 1 : 0), 0);

// ── Deduction: sound rules only (dot degree, number counts, no early loop), plus optional one-step what-if. ──
type S = { e: Int8Array; parent: Int32Array; edgesIn: Int32Array; on: number; closed: boolean };
const find = (p: Int32Array, x: number) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
const clone = (s: S): S => ({ e: s.e.slice(), parent: s.parent.slice(), edgesIn: s.edgesIn.slice(), on: s.on, closed: s.closed });

function setEdge(g: Geo, s: S, edge: number, val: 0 | 1, q: number[]): boolean {
  if (s.e[edge] !== -1) return s.e[edge] === val;
  s.e[edge] = val;
  q.push(edge);
  if (val === 1) {
    if (s.closed) return false;
    s.on++;
    const [a, b] = g.ends[edge];
    const ra = find(s.parent, a), rb = find(s.parent, b);
    if (ra === rb) {
      s.edgesIn[ra]++;
      if (s.edgesIn[ra] !== s.on) return false;
      s.closed = true;
      for (let i = 0; i < g.edgeCount; i++) if (s.e[i] === -1) { s.e[i] = 0; q.push(i); }
    } else { s.parent[ra] = rb; s.edgesIn[rb] += s.edgesIn[ra] + 1; }
  }
  return true;
}

function propagate(g: Geo, s: S, clues: ArrayLike<number>, q: number[]): boolean {
  while (q.length) {
    const edge = q.pop()!;
    for (const d of g.ends[edge]) {
      let on = 0, unk = 0, u1 = -1;
      for (const x of g.dotEdges[d]) { if (s.e[x] === 1) on++; else if (s.e[x] === -1) { unk++; if (u1 < 0) u1 = x; } }
      if (on > 2 || (on === 1 && unk === 0)) return false;
      if (on === 2) { for (const x of g.dotEdges[d]) if (s.e[x] === -1 && !setEdge(g, s, x, 0, q)) return false; }
      else if (on === 1 && unk === 1) { if (!setEdge(g, s, u1, 1, q)) return false; }
      else if (on === 0 && unk === 1) { if (!setEdge(g, s, u1, 0, q)) return false; }
      if (on === 1 && unk >= 2) {
        const root = find(s.parent, d);
        if (s.edgesIn[root] !== s.on) {
          for (const x of g.dotEdges[d]) {
            if (s.e[x] !== -1) continue;
            const [p, o] = g.ends[x];
            if (find(s.parent, p === d ? o : p) === root && !setEdge(g, s, x, 0, q)) return false;
          }
        }
      }
    }
    for (const c of g.edgeCells[edge]) {
      const want = clues[c];
      if (want < 0) continue;
      let on = 0, unk = 0;
      for (const x of g.cellEdges[c]) { if (s.e[x] === 1) on++; else if (s.e[x] === -1) unk++; }
      if (on > want || on + unk < want) return false;
      if (unk && on === want) { for (const x of g.cellEdges[c]) if (s.e[x] === -1 && !setEdge(g, s, x, 0, q)) return false; }
      else if (unk && on + unk === want) { for (const x of g.cellEdges[c]) if (s.e[x] === -1 && !setEdge(g, s, x, 1, q)) return false; }
    }
  }
  return true;
}

/** Re-checks every edge and every visible number (call after numbers come into view). */
function propagateAll(g: Geo, s: S, clues: ArrayLike<number>): boolean {
  const q: number[] = [];
  for (let c = 0; c < clues.length; c++) {
    if (clues[c] < 0) continue;
    // queue one edge of each numbered cell so its count is looked at
    q.push(g.cellEdges[c][0]);
  }
  for (let i = 0; i < g.edgeCount; i++) q.push(i);
  return propagate(g, s, clues, q);
}

export type SimResult = { ok: boolean; rounds: number; trials: number; firstForced: number; settled: number; blind?: number };

/**
 * Plays a fog run by deduction alone. `full` = every cell's number (-1 blank), `start` = cells in sight at the start.
 * depth 0: plain rules only; depth 1: plain rules, then a one-step what-if when stuck.
 * The answer is used only to double-check soundness (a deduction against it throws).
 */
export function simulate(n: number, full: number[], start: boolean[], answer: number[], depth: 0 | 1): SimResult {
  const g = geo(n);
  const dots = g.dotEdges.length;
  const s: S = { e: new Int8Array(g.edgeCount).fill(-1), parent: Int32Array.from({ length: dots }, (_, i) => i), edgesIn: new Int32Array(dots), on: 0, closed: false };
  const seen = start.slice();
  const vis = full.map((k, i) => (seen[i] ? k : -1));
  let rounds = 0, trials = 0, firstForced = -1;
  const revealFrom = () => {
    let grew = false;
    for (let e = 0; e < g.edgeCount; e++) {
      if (s.e[e] === -1) continue;
      for (const c of g.edgeCells[e]) if (!seen[c]) { seen[c] = true; vis[c] = full[c]; grew = true; }
    }
    return grew;
  };
  const known = () => { let k = 0; for (let i = 0; i < g.edgeCount; i++) if (s.e[i] !== -1) k++; return k; };
  // edges settled while every cell they touch was still under fog (review statistic)
  let blind = 0;
  const countBlind = (prev: Int8Array) => {
    for (let i = 0; i < g.edgeCount; i++) if (prev[i] === -1 && s.e[i] !== -1 && g.edgeCells[i].every((c) => !seen[c])) blind++;
  };
  for (let guard = 0; guard < 2000; guard++) {
    const before = known();
    const prev = s.e.slice();
    if (!propagateAll(g, s, vis)) throw new Error('contradiction on the true board');
    for (let i = 0; i < g.edgeCount; i++) if (s.e[i] !== -1 && s.e[i] !== answer[i]) throw new Error('unsound deduction');
    if (firstForced < 0) firstForced = known();
    countBlind(prev);
    const grew = revealFrom();
    if (s.closed || known() === g.edgeCount) return { ok: true, rounds, trials, firstForced, settled: known(), blind };
    if (known() > before || grew) { rounds++; continue; }
    if (depth === 0) return { ok: false, rounds, trials, firstForced, settled: known() };
    // what-if: an edge whose one value breaks the rules takes the other
    let progressed = false;
    for (let i = 0; i < g.edgeCount && !progressed; i++) {
      if (s.e[i] !== -1) continue;
      for (const val of [1, 0] as const) {
        const t = clone(s);
        const q: number[] = [];
        if (!(setEdge(g, t, i, val, q) && propagate(g, t, vis, q))) {
          const q2: number[] = [];
          if (!setEdge(g, s, i, val === 1 ? 0 : 1, q2)) throw new Error('what-if both ways');
          propagate(g, s, vis, q2);
          progressed = true;
          trials++;
          break;
        }
      }
    }
    if (!progressed) return { ok: false, rounds, trials, firstForced, settled: known() };
    rounds++;
  }
  return { ok: false, rounds, trials, firstForced, settled: known() };
}

export type Level = 'easy' | 'normal' | 'hard';
export type Board = { n: number; level: Level; full: number[]; start: boolean[]; answer: number[]; rounds: number; trials: number; shown: number };

/** Numbered share of cells (the rest stay blank under the fog), by level. */
const NUMBERED: Record<Level, number> = { easy: 0.78, normal: 0.66, hard: 0.58 };
/** Fewest numbers in sight at the start, by size. */
export const MIN_START: Record<number, number> = { 5: 2, 6: 3, 7: 3, 8: 4, 10: 6, 12: 8 };

/** Opening cells a person can start from: a 0, a 3 in a corner, a 1 in a corner, or two 3s side by side. */
function hasOpening(n: number, full: number[], start: boolean[]) {
  const corner = (i: number) => { const r = Math.floor(i / n), c = i % n; return (r === 0 || r === n - 1) && (c === 0 || c === n - 1); };
  for (let i = 0; i < n * n; i++) {
    if (!start[i]) continue;
    const k = full[i];
    if (k === 0) return true;
    if ((k === 3 || k === 1) && corner(i)) return true;
    if (k === 3) {
      const r = Math.floor(i / n), c = i % n;
      if (c + 1 < n && start[i + 1] && full[i + 1] === 3) return true;
      if (r + 1 < n && start[i + n] && full[i + n] === 3) return true;
    }
  }
  return false;
}

function quadrantSpread(n: number, start: boolean[]) {
  const q = [0, 0, 0, 0];
  let total = 0;
  for (let i = 0; i < n * n; i++) if (start[i]) {
    const r = Math.floor(i / n), c = i % n;
    q[(r < n / 2 ? 0 : 2) + (c < n / 2 ? 0 : 1)]++;
    total++;
  }
  return total ? Math.max(...q) / total : 1;
}

/** One board for size n and level, or null when this seed did not give one. */
export function makeBoard(n: number, level: Level, seed: number): Board | null {
  const g = geo(n);
  const rand = rng(seed);
  const answer = makeLoop(n, rand);
  // every cell's number, then blanks at random
  const full = Array.from({ length: n * n }, (_, c) => countAround(g, answer, c));
  for (let c = 0; c < n * n; c++) if (rand() > NUMBERED[level]) full[c] = -1;
  const depth: 0 | 1 = level === 'easy' ? 0 : 1;
  const start = full.map((k) => k >= 0);
  if (!simulate(n, full, start, answer, depth).ok) return null;
  // thin the numbers in sight while a fog run still finishes and an opening stays in view
  const order = Array.from({ length: n * n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const minStart = MIN_START[n] ?? Math.ceil(n * n * 0.08);
  let count = start.filter(Boolean).length;
  for (const c of order) {
    if (count <= minStart) break;
    if (!start[c]) continue;
    start[c] = false;
    if (hasOpening(n, full, start) && quadrantSpread(n, start) <= 0.6 && simulate(n, full, start, answer, depth).ok) count--;
    else start[c] = true;
  }
  if (!hasOpening(n, full, start)) return null;
  const sim = simulate(n, full, start, answer, depth);
  if (!sim.ok || sim.firstForced < 2) return null;
  // what-if steps a person needs (rough difficulty): normal a few, hard many
  if (level === 'normal' && (sim.trials < 1 || sim.trials > 6)) return null;
  if (level === 'hard' && sim.trials < 6) return null;
  if (level === 'easy' && sim.rounds > 40) return null;
  return { n, level, full, start, answer, rounds: sim.rounds, trials: sim.trials, shown: count };
}

/** Pool strings: numbers '0'–'3' or '.', start '1'/'0' per cell, answer '1'/'0' per edge. */
export const boardStrings = (b: Board) => ({
  clues: b.full.map((k) => (k < 0 ? '.' : String(k))).join(''),
  start: b.start.map((x) => (x ? '1' : '0')).join(''),
  answer: b.answer.join(''),
});
