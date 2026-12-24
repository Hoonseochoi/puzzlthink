// 산타의 빙판 배달 (ice_delivery): the rules, shared by the page, the map tools and the tests. The server has the same
// rules in SQL (ice_slide / ice_replay in supabase/migrations/…_ice_delivery.sql) and the tests check that both agree.
//
// A board is w×h cells, row by row:
//   '.' ice        Santa slides over it.
//   'T' tree       stops him (he stays on the cell before it).
//   'H' house      stops him; bumping into one that still waits delivers its present.
//   'X' thin ice   he can slide over it once: the moment he leaves it, it breaks into water, which stops him like a tree.
// The edge of the board stops him too. One push = one direction; he slides until something stops him. A push that
// neither moves him nor delivers anything is not a push (nothing happens, nothing is counted).
// All houses delivered = done. Fewer pushes are better; the fewest possible is the map's target.

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export const DIR_CHARS = 'URDL';

export type Board = { w: number; h: number; cells: string; start: number };
/** Where Santa is, which houses got their present (bit k = houses[k]) and which thin ice broke (bit k = thins[k]). */
export type State = { p: number; done: number; broken: number };
export type Stop = 'edge' | 'tree' | 'house' | 'water';
export type Slide = {
  state: State;
  /** The cells he passed, the start first and the stop last (only the start when he did not move). */
  path: number[];
  moved: boolean;
  /** Why he stopped, and the cell that stopped him (-1 for the edge). */
  stop: Stop;
  at: number;
  /** The house that got its present on this push, or -1. */
  delivered: number;
  /** Thin ice that broke on this push (in the order he left it). */
  broke: number[];
  /** A real push: he moved, or he delivered. */
  ok: boolean;
};

export type Prepared = Board & { houses: number[]; thins: number[]; houseIx: Int8Array; thinIx: Int8Array };

export function prepare(b: Board): Prepared {
  const houses: number[] = [], thins: number[] = [];
  const houseIx = new Int8Array(b.cells.length).fill(-1), thinIx = new Int8Array(b.cells.length).fill(-1);
  for (let i = 0; i < b.cells.length; i++) {
    const c = b.cells[i];
    if (c === 'H') { houseIx[i] = houses.length; houses.push(i); }
    else if (c === 'X') { thinIx[i] = thins.length; thins.push(i); }
  }
  return { ...b, houses, thins, houseIx, thinIx };
}

export const startState = (b: Board): State => ({ p: b.start, done: 0, broken: 0 });
export const allDone = (m: Prepared, s: State) => s.done === (1 << m.houses.length) - 1;

export function slide(m: Prepared, s: State, d: Dir): Slide {
  let x = s.p % m.w, y = (s.p / m.w) | 0, done = s.done, broken = s.broken, delivered = -1, stop: Stop = 'edge', at = -1;
  const path = [s.p], broke: number[] = [];
  for (;;) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) { stop = 'edge'; at = -1; break; }
    const n = ny * m.w + nx, c = m.cells[n];
    if (c === 'T') { stop = 'tree'; at = n; break; }
    if (c === 'H') {
      stop = 'house'; at = n;
      const k = m.houseIx[n];
      if (!(done >> k & 1)) { done |= 1 << k; delivered = n; }
      break;
    }
    if (c === 'X' && (broken >> m.thinIx[n] & 1)) { stop = 'water'; at = n; break; }
    const cur = y * m.w + x;
    if (m.cells[cur] === 'X') { broken |= 1 << m.thinIx[cur]; broke.push(cur); }
    x = nx; y = ny;
    path.push(n);
  }
  const moved = path.length > 1;
  return { state: { p: y * m.w + x, done, broken }, path, moved, stop, at, delivered, broke, ok: moved || delivered >= 0 };
}

/** Plays pushes from the start. Stops at the first push that is not a real one, or when the last house is delivered. */
export function replay(b: Board, dirs: readonly Dir[]): { state: State; pushes: number; solved: boolean; bad: number } {
  const m = prepare(b);
  let s = startState(b);
  for (let i = 0; i < dirs.length; i++) {
    if (allDone(m, s)) return { state: s, pushes: i, solved: true, bad: i };   // pushes after the end
    const r = slide(m, s, dirs[i]);
    if (!r.ok) return { state: s, pushes: i, solved: false, bad: i };
    s = r.state;
  }
  return { state: s, pushes: dirs.length, solved: allDone(m, s), bad: -1 };
}

export type Solution = { min: number; ways: number; moves: Dir[]; states: number };

/**
 * Breadth-first search over (where, delivered, broken). min = fewest pushes, ways = how many different shortest push
 * lists there are (capped), moves = one of them. null = no answer within the state cap.
 */
export function solve(b: Board, cap = 400_000): Solution | null {
  const m = prepare(b);
  const full = (1 << m.houses.length) - 1, H = m.houses.length, T = m.thins.length, N = m.cells.length;
  if (H === 0) return { min: 0, ways: 1, moves: [], states: 1 };
  // key = ((broken << H) | done) * N + p
  const key = (s: State) => ((s.broken * (1 << H) + s.done) * N + s.p);
  const seen = new Map<number, number>(); // key -> depth
  type Node = { s: State; ways: number; parent: Node | null; d: Dir | -1 };
  let frontier: Node[] = [{ s: startState(b), ways: 1, parent: null, d: -1 }];
  seen.set(key(frontier[0].s), 0);
  let depth = 0, states = 1;
  void T;
  while (frontier.length) {
    depth++;
    const next = new Map<number, Node>();
    for (const node of frontier) {
      for (const d of DIRS) {
        const r = slide(m, node.s, d);
        if (!r.ok) continue;
        const k = key(r.state);
        const at = seen.get(k);
        if (at !== undefined && at < depth) continue;
        const e = next.get(k);
        if (e) e.ways = Math.min(1e9, e.ways + node.ways);
        else next.set(k, { s: r.state, ways: node.ways, parent: node, d });
      }
    }
    let ways = 0, win: Node | null = null;
    for (const [k, n] of next) {
      seen.set(k, depth);
      if (n.s.done === full) { ways += n.ways; win ??= n; }
    }
    states += next.size;
    if (win) {
      const moves: Dir[] = [];
      for (let n: Node | null = win; n && n.d !== -1; n = n.parent) moves.push(n.d as Dir);
      return { min: depth, ways, moves: moves.reverse(), states };
    }
    if (states > cap) return null;
    frontier = [...next.values()];
  }
  return null;
}

/** Fewest pushes only (same search, less bookkeeping): for the map tools' many checks. */
export function minPushes(b: Board, cap = 400_000): number {
  const r = solve(b, cap);
  return r ? r.min : -1;
}

// ── text forms ──
export const dirsToText = (ds: readonly Dir[]) => ds.map((d) => DIR_CHARS[d]).join('');
export const textToDirs = (s: string): Dir[] | null => {
  const out: Dir[] = [];
  for (const ch of s) { const d = DIR_CHARS.indexOf(ch); if (d < 0) return null; out.push(d as Dir); }
  return out;
};
export const cellXY = (b: { w: number }, i: number) => [i % b.w, (i / b.w) | 0] as const;

/** Turns a board by one of the 8 symmetries of the rectangle (bit 4 swaps axes, bit 1 flips rows, bit 2 columns). */
export function orient(b: Board, sym: number): Board {
  const swap = (sym & 4) !== 0;
  const W = swap ? b.h : b.w, Hh = swap ? b.w : b.h;
  const out = new Array<string>(b.cells.length);
  const map = (i: number) => {
    let x = i % b.w, y = (i / b.w) | 0;
    if (swap) { const t = x; x = y; y = t; }
    if (sym & 1) y = Hh - 1 - y;
    if (sym & 2) x = W - 1 - x;
    return y * W + x;
  };
  for (let i = 0; i < b.cells.length; i++) out[map(i)] = b.cells[i];
  return { w: W, h: Hh, cells: out.join(''), start: map(b.start) };
}

/** The score: time plus 5 seconds for every push over the target. Lower is better. */
export const PENALTY_MS = 5000;
export const scoreOf = (ms: number, pushes: number, target: number) => ms + PENALTY_MS * Math.max(0, pushes - target);
