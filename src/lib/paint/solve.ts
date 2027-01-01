// Paint it: proves a board. solve() finds the fewest pushes by searching every position in order of depth, so the number
// it gives is the smallest there is, never an estimate; when the search would grow past its cap it gives null and the
// board is thrown away. canFinish() tells whether a position can still be finished (the page's "stuck" notice).
//
// Stop graph: a node is (cell, brush) where the painter can rest, an edge is a push. What matters to the search is only
// which cells have been settled, so a position packs into the node and a bit set.
//   One colour: forward from the start, with only the cells that no other cell implies (if every push that paints y also
//   paints x, then x needs no bit).
//   은하: backwards from the finished picture. Going back in time, the first pass met over a cell is its last one, so it must
//   have the colour the cell wants; later (earlier in time) passes do not matter. That throws out most of the tree.
import { DIRS, DX, DY, isMulti, prepare, startState, type Board, type Dir, type Prepared, type State } from './engine';

type Edge = { from: number; to: number; d: Dir; cells: number[]; cols: number[] };
export type Graph = { m: Prepared; nodes: { p: number; brush: number }[]; out: Edge[][]; into: Edge[][]; start: number; multi: boolean };
export type Solution = { min: number; moves: Dir[]; states: number };

export function graphOf(b: Board): Graph {
  const m = prepare(b), s0 = startState(b);
  const ix = new Map<number, number>(), nodes: { p: number; brush: number }[] = [], out: Edge[][] = [];
  const id = (p: number, brush: number) => {
    const k = p * 4 + brush;
    let n = ix.get(k);
    if (n === undefined) { n = nodes.length; ix.set(k, n); nodes.push({ p, brush }); out.push([]); }
    return n;
  };
  id(s0.p, s0.brush);
  for (let n = 0; n < nodes.length; n++) {
    for (const d of DIRS) {
      let { p, brush } = nodes[n];
      const cells: number[] = [], cols: number[] = [];
      for (;;) {
        const x = p % m.w + DX[d], y = ((p / m.w) | 0) + DY[d];
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) break;
        const q = y * m.w + x, c = m.cells[q];
        if (c === '#') break;
        const star = 'ABC'.indexOf(c);
        if (star >= 0) brush = star;
        cells.push(q); cols.push(brush); p = q;
      }
      if (cells.length) out[n].push({ from: n, to: id(p, brush), d, cells, cols });
    }
  }
  const into: Edge[][] = nodes.map(() => []);
  for (const es of out) for (const e of es) into[e.to].push(e);
  return { m, nodes, out, into, start: 0, multi: isMulti(b) };
}

/** Every cell can be reached by some push. */
export function coversAll(gr: Graph) {
  const seen = new Set([gr.nodes[gr.start].p]);
  for (const es of gr.out) for (const e of es) for (const c of e.cells) seen.add(c);
  return seen.size === gr.m.floor.length;
}

/** The cells worth a bit (one colour): drop a cell when painting another one always paints it too. */
function keyCells(gr: Graph): number[] {
  const by = new Map<number, Set<number>>();
  let k = 0;
  for (const es of gr.out) for (const e of es) { for (const c of e.cells) { if (!by.has(c)) by.set(c, new Set()); by.get(c)!.add(k); } k++; }
  const cells = gr.m.floor.filter((c) => c !== gr.nodes[gr.start].p);
  const sub = (a: Set<number>, b: Set<number>) => { if (a.size > b.size) return false; for (const v of a) if (!b.has(v)) return false; return true; };
  return cells.filter((x) => {
    const X = by.get(x);
    if (!X) return true;
    return !cells.some((y) => { if (y === x) return false; const Y = by.get(y); return !!Y && sub(Y, X) && (Y.size < X.size || y < x); });
  });
}

/** Breadth-first store: nodes and two 30-bit words per position, looked up through an open hash table. */
class Store {
  lo: Int32Array; hi: Int32Array; at: Int32Array; par: Int32Array; dir: Uint8Array; n = 0; tab: Int32Array; mask: number; max: number;
  constructor(cap: number) {
    this.max = cap;
    const size = Math.min(1 << 12, cap);
    this.lo = new Int32Array(size); this.hi = new Int32Array(size); this.at = new Int32Array(size); this.par = new Int32Array(size); this.dir = new Uint8Array(size);
    this.tab = new Int32Array(1 << 13).fill(-1); this.mask = this.tab.length - 1;
  }
  hash(at: number, lo: number, hi: number) { let h = Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b) ^ Math.imul(at + 1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 13) & this.mask; }
  grow() {
    const size = this.lo.length * 2;
    const g = (a: Int32Array) => { const b = new Int32Array(size); b.set(a); return b; };
    this.lo = g(this.lo); this.hi = g(this.hi); this.at = g(this.at); this.par = g(this.par);
    const d = new Uint8Array(size); d.set(this.dir); this.dir = d;
    this.tab = new Int32Array(size * 2).fill(-1); this.mask = this.tab.length - 1;
    for (let i = 0; i < this.n; i++) { let h = this.hash(this.at[i], this.lo[i], this.hi[i]); while (this.tab[h] >= 0) h = (h + 1) & this.mask; this.tab[h] = i; }
  }
  /** The new position's index, or -1 when it was there already. */
  add(at: number, lo: number, hi: number, par: number, d: number): number {
    let h = this.hash(at, lo, hi);
    for (let i = this.tab[h]; i >= 0; i = this.tab[h = (h + 1) & this.mask]) if (this.at[i] === at && this.lo[i] === lo && this.hi[i] === hi) return -1;
    if (this.n === this.lo.length) { this.grow(); h = this.hash(at, lo, hi); while (this.tab[h] >= 0) h = (h + 1) & this.mask; }
    const i = this.n++;
    this.tab[h] = i; this.lo[i] = lo; this.hi[i] = hi; this.at[i] = at; this.par[i] = par; this.dir[i] = d;
    return i;
  }
}

export function solve(b: Board, cap = 400_000): Solution | null {
  const gr = graphOf(b);
  if (!coversAll(gr)) return null;
  return gr.multi ? solveBack(gr, cap) : solveFront(gr, cap);
}

function solveFront(gr: Graph, cap: number): Solution | null {
  const keys = keyCells(gr);
  if (keys.length > 60) return null;
  const bit = new Map(keys.map((c, i) => [c, i]));
  const words = (cs: number[]) => { let lo = 0, hi = 0; for (const c of cs) { const i = bit.get(c); if (i === undefined) continue; if (i < 30) lo |= 1 << i; else hi |= 1 << (i - 30); } return [lo, hi]; };
  const [FL, FH] = words(keys);
  if (!keys.length) return { min: 0, moves: [], states: 1 };
  const out = gr.out.map((es) => es.map((e) => { const [lo, hi] = words(e.cells); return { to: e.to, d: e.d, lo, hi }; }));
  const S = new Store(cap);
  S.add(gr.start, 0, 0, -1, 0);
  for (let i = 0; i < S.n; i++) {
    for (const e of out[S.at[i]]) {
      const j = S.add(e.to, S.lo[i] | e.lo, S.hi[i] | e.hi, i, e.d);
      if (j < 0) continue;
      if (S.lo[j] === FL && S.hi[j] === FH) {
        const moves: Dir[] = [];
        for (let k = j; S.par[k] >= 0; k = S.par[k]) moves.push(S.dir[k] as Dir);
        return { min: moves.length, moves: moves.reverse(), states: S.n };
      }
    }
    if (S.n > cap) return null;
  }
  return null;
}

/** For each push: the cells it settles going back in time, and the cells it would spoil. */
function backEdges(gr: Graph) {
  const start = gr.nodes[gr.start].p, cells = gr.m.floor.filter((c) => c !== start);
  const bit = new Map(cells.map((c, i) => [c, i]));
  const words = (cs: number[]) => { let lo = 0, hi = 0; for (const c of cs) { const i = bit.get(c); if (i === undefined) continue; if (i < 30) lo |= 1 << i; else hi |= 1 << (i - 30); } return [lo, hi] as const; };
  const full = words(cells);
  const into = gr.into.map((es) => es.map((e) => {
    const good = words(e.cells), bad = words(e.cells.filter((c, k) => 'abc'[e.cols[k]] !== gr.m.want[c]));
    return { from: e.from, d: e.d, lo: good[0], hi: good[1], bl: bad[0], bh: bad[1] };
  }));
  return { into, full, words, n: cells.length };
}

function solveBack(gr: Graph, cap: number): Solution | null {
  const { into, full: [FL, FH], n } = backEdges(gr);
  if (n > 60) return null;
  const S = new Store(cap);
  for (let k = 0; k < gr.nodes.length; k++) S.add(k, 0, 0, -1, 0);
  for (let i = 0; i < S.n; i++) {
    for (const e of into[S.at[i]]) {
      const lo = S.lo[i], hi = S.hi[i];
      if ((e.bl & ~lo) || (e.bh & ~hi)) continue;   // would leave a cell in the wrong colour
      const j = S.add(e.from, lo | e.lo, hi | e.hi, i, e.d);
      if (j < 0) continue;
      if (S.at[j] === gr.start && S.lo[j] === FL && S.hi[j] === FH) {
        const moves: Dir[] = [];
        for (let k = j; S.par[k] >= 0; k = S.par[k]) moves.push(S.dir[k] as Dir);
        return { min: moves.length, moves, states: S.n };
      }
    }
    if (S.n > cap) return null;
  }
  return null;
}

/** The pushes of a board as bit sets over its floor cells (up to 60): `all` crossed, `good` of them left in the right colour. */
export type Fast = { gr: Graph; bit: Map<number, number>; fl: number; fh: number; sl: number; sh: number; out: { to: number; d: Dir; al: number; ah: number; gl: number; gh: number }[][] };
export function fastOf(gr: Graph): Fast {
  const bit = new Map(gr.m.floor.map((c, i) => [c, i]));
  const words = (cs: number[]) => { let lo = 0, hi = 0; for (const c of cs) { const i = bit.get(c)!; if (i < 30) lo |= 1 << i; else hi |= 1 << (i - 30); } return [lo, hi] as const; };
  const [fl, fh] = words(gr.m.floor), [sl, sh] = words([gr.nodes[gr.start].p]);
  const out = gr.out.map((es) => es.map((e) => {
    const [al, ah] = words(e.cells), [gl, gh] = words(e.cells.filter((c, k) => 'abc'[e.cols[k]] === gr.m.want[c]));
    return { to: e.to, d: e.d, al, ah, gl, gh };
  }));
  return { gr, bit, fl, fh, sl, sh, out };
}

/**
 * Can this position still be finished? Exact for the boards we make (null = too big to tell, treat as yes).
 * From a place that can get back to the start the whole answer can simply be played again, so the answer is yes; only
 * past a one-way slide is a search needed.
 */
export class Finisher {
  gr: Graph; f: Fast; m: Prepared;
  private home: Uint8Array; private memo = new Map<string, boolean>(); private node = new Map<number, number>(); private reach: ([number, number] | undefined)[] = [];
  constructor(b: Board) {
    this.gr = graphOf(b); this.m = this.gr.m; this.f = fastOf(this.gr);
    const g = this.gr, n = g.nodes.length;
    g.nodes.forEach((x, i) => this.node.set(x.p * 4 + x.brush, i));
    this.home = new Uint8Array(n);
    const st = [g.start]; this.home[g.start] = 1;
    while (st.length) { const v = st.pop()!; for (const e of g.into[v]) if (!this.home[e.from]) { this.home[e.from] = 1; st.push(e.from); } }
  }
  /** Cells some push from here can still cross. */
  canReach(at: number): [number, number] {
    const k = this.reach[at];
    if (k) return k;
    const seen = new Set([at]), st = [at];
    let lo = 0, hi = 0;
    while (st.length) { const v = st.pop()!; for (const e of this.f.out[v]) { lo |= e.al; hi |= e.ah; if (!seen.has(e.to)) { seen.add(e.to); st.push(e.to); } } }
    return (this.reach[at] = [lo, hi]);
  }
  pack(s: State): [number, number, number] {
    let lo = 0, hi = 0;
    this.m.floor.forEach((c, i) => { if (s.paint[c] === this.m.want[c]) { if (i < 30) lo |= 1 << i; else hi |= 1 << (i - 30); } });
    return [this.node.get(s.p * 4 + s.brush) ?? -1, lo, hi];
  }
  /** Nothing left to do here: no cell that still needs paint can be reached any more. */
  walledOff(s: State) {
    const [at, lo, hi] = this.pack(s);
    if (at < 0) return false;
    const [rl, rh] = this.canReach(at);
    return (this.f.fl & ~lo & rl) === 0 && (this.f.fh & ~hi & rh) === 0;
  }
  canFinish(s: State, cap = 60_000) { const [at, lo, hi] = this.pack(s); return at < 0 ? null : this.can(at, lo, hi, cap); }
  can(at: number, lo: number, hi: number, cap = 60_000): boolean | null {
    const { fl, fh, out } = this.f;
    if ((lo === fl && hi === fh) || this.home[at]) return true;
    const [rl, rh] = this.canReach(at);
    if ((fl & ~lo & ~rl) || (fh & ~hi & ~rh)) return false;
    const key = `${at},${lo},${hi}`, known = this.memo.get(key);
    if (known !== undefined) return known;
    const S = new Store(cap);
    S.add(at, lo, hi, -1, 0);
    let ok: boolean | null = false;
    search: for (let i = 0; i < S.n; i++) {
      for (const e of out[S.at[i]]) {
        const l = (S.lo[i] & ~e.al) | e.gl, h = (S.hi[i] & ~e.ah) | e.gh;
        if (l === fl && h === fh) { ok = true; break search; }
        const [a, b] = this.canReach(e.to);
        if ((fl & ~l & ~a) || (fh & ~h & ~b)) continue;
        S.add(e.to, l, h, i, e.d);
      }
      if (S.n > cap) { ok = null; break; }
    }
    if (ok !== null) this.memo.set(key, ok);
    return ok;
  }
}
