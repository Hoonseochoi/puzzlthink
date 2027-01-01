// Paint it: makes candidate boards and keeps the good ones. Used off-line for the challenge pool (scripts/paint-it/pool.ts;
// the pool stays out of the repository) and in the browser for endless practice.
//
// A board starts as solid wall and is carved by a wandering painter: each push opens the cells it crosses and pins the
// wall that stopped it. So every board can be finished, and its shape is the path somebody once took. judge() then asks
// the solver for the fewest pushes and throws out what is too short, too easy to finish by wandering, or untidy.
import { DX, DY, orient, prepare, type Board, type Dir } from './engine';
import { Finisher, fastOf, graphOf, solve, type Fast, type Solution } from './solve';

export type Level = 'easy' | 'normal' | 'hard' | 'galaxy';
export type Spec = {
  w: number; h: number; carve: [number, number]; floor: [number, number]; target: [number, number];
  /** colour stars besides the start (은하 only) */
  stars?: [number, number];
  /** most of the wandering players who may finish (see wander) */
  luck: number;
  /** least places on the answer where another push would lose the board for good */
  traps: number;
};

export const SPECS: Record<Level, Spec[]> = {
  easy: [{ w: 6, h: 7, carve: [7, 11], floor: [18, 28], target: [6, 9], luck: 1, traps: 0 }],
  normal: [{ w: 7, h: 8, carve: [11, 16], floor: [26, 38], target: [10, 14], luck: 0.75, traps: 0 }],
  hard: [
    { w: 8, h: 9, carve: [16, 24], floor: [34, 50], target: [12, 20], luck: 0.08, traps: 2 },
    { w: 8, h: 8, carve: [16, 22], floor: [30, 46], target: [12, 20], luck: 0.08, traps: 2 },
  ],
  galaxy: [
    { w: 7, h: 8, carve: [14, 22], floor: [26, 38], target: [15, 26], stars: [1, 3], luck: 0.02, traps: 0 },
    { w: 8, h: 8, carve: [14, 22], floor: [28, 42], target: [15, 26], stars: [1, 3], luck: 0.02, traps: 0 },
  ],
};

export function rng(a: number) {
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/** A carved board, or null when the wander got stuck early. */
export function carve(r: () => number, s: Spec): Board | null {
  const { w, h } = s, n = w * h;
  const between = ([a, b]: [number, number]) => a + Math.floor(r() * (b - a + 1));
  const g = new Int8Array(n);   // 0 untouched, 1 floor, 2 pinned wall
  const start = Math.floor(r() * n);
  g[start] = 1;
  let p = start, last = -1, floor = 1;
  const steps = between(s.carve), way: number[][] = [];
  for (let k = 0; k < steps; k++) {
    // every stop each direction could have here
    const opts: { d: Dir; cells: number[]; pin: number; fresh: number }[] = [];
    for (let d = 0 as number; d < 4; d++) {
      if (last >= 0 && (d + 2) % 4 === last && r() < 0.8) continue;
      let x = p % w, y = (p / w) | 0, fresh = 0;
      const cells: number[] = [];
      for (;;) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || g[ny * w + nx] === 2) { if (cells.length) opts.push({ d: d as Dir, cells: [...cells], pin: -1, fresh }); break; }
        const q = ny * w + nx;
        if (cells.length && g[q] === 0) opts.push({ d: d as Dir, cells: [...cells], pin: q, fresh });
        if (g[q] === 0) fresh++;
        cells.push(q); x = nx; y = ny;
      }
    }
    if (!opts.length) return null;
    const weigh = opts.map((o) => 0.15 + o.fresh * (o.cells.length >= 2 ? 1.2 : 0.35) + (o.fresh === 0 ? 0.25 : 0));
    let u = r() * weigh.reduce((a, b) => a + b, 0), i = 0;
    while (i < opts.length - 1 && (u -= weigh[i]) > 0) i++;
    const o = opts[i];
    for (const c of o.cells) if (g[c] === 0) { g[c] = 1; floor++; }
    if (o.pin >= 0) g[o.pin] = 2;
    way.push(o.cells);
    p = o.cells[o.cells.length - 1]; last = o.d;
  }
  if (floor < s.floor[0] || floor > s.floor[1]) return null;
  const cells: string[] = Array.from(g, (v) => (v === 1 ? '.' : '#'));
  if (s.stars) {
    // colour stars on the way, then paint the picture the same wander leaves behind: that is what the cells want
    const pool = [...new Set(way.flat())].filter((c) => c !== start);
    const k = between(s.stars), at = new Map<number, number>([[start, 0]]);
    for (let j = 0; j < k && pool.length; j++) { const c = pool.splice(Math.floor(r() * pool.length), 1)[0]; at.set(c, j === 0 ? 1 : Math.floor(r() * 2)); }
    let brush = 0;
    const paint = new Map<number, number>([[start, 0]]);
    for (const seg of way) for (const c of seg) { if (at.has(c)) brush = at.get(c)!; paint.set(c, brush); }
    for (const [c, v] of paint) cells[c] = 'ab'[v];
    for (const [c, v] of at) cells[c] = 'AB'[v];
  }
  return { w, h, cells: cells.join(''), start };
}

const bits = (n: number) => { n -= (n >> 1) & 0x55555555; n = (n & 0x33333333) + ((n >> 2) & 0x33333333); return (((n + (n >> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };

/**
 * How many of `n` wandering players finish. They are not silly: they take a push that paints something new (or puts a
 * wrong colour right) when there is one, else any push, and give up after four times the target.
 */
export function wander(f: Fast, target: number, n: number, r: () => number): number {
  let won = 0;
  for (let k = 0; k < n; k++) {
    let at = f.gr.start, lo = f.sl, hi = f.sh;
    for (let i = 0; i < target * 4; i++) {
      const all = f.out[at];
      if (!all.length) break;
      const now = bits(lo) + bits(hi);
      const good = all.filter((e) => bits((lo & ~e.al) | e.gl) + bits((hi & ~e.ah) | e.gh) > now);
      const from = good.length && r() < 0.85 ? good : all, e = from[Math.floor(r() * from.length)];
      lo = (lo & ~e.al) | e.gl; hi = (hi & ~e.ah) | e.gh; at = e.to;
      if (lo === f.fl && hi === f.fh) { won++; break; }
    }
  }
  return won / n;
}

/** Steps of the answer where some other push would make the board impossible. */
export function trapsOf(b: Board, sol: Solution): number {
  const t = new Finisher(b), f = t.f;
  let at = f.gr.start, lo = f.sl, hi = f.sh, n = 0;
  for (const d of sol.moves) {
    let next = f.out[at][0];
    let lost = false;
    for (const e of f.out[at]) {
      if (e.d === d) { next = e; continue; }
      if (!lost && t.can(e.to, (lo & ~e.al) | e.gl, (hi & ~e.ah) | e.gh) === false) lost = true;
    }
    if (lost) n++;
    lo = (lo & ~next.al) | next.gl; hi = (hi & ~next.ah) | next.gh; at = next.to;
  }
  return n;
}

export type Verdict = { ok: true; sol: Solution; luck: number; traps: number } | { ok: false; why: string };

/** A board must use its whole frame, and have no wide empty rooms (a 3×3 of bare floor reads as nothing). */
function untidy(b: Board): string | null {
  const row = (y: number) => b.cells.slice(y * b.w, (y + 1) * b.w);
  const bare = (x: number) => { for (let y = 0; y < b.h; y++) if (b.cells[y * b.w + x] !== '#') return false; return true; };
  if (!/[^#]/.test(row(0)) || !/[^#]/.test(row(b.h - 1)) || bare(0) || bare(b.w - 1)) return 'frame';
  for (let y = 0; y + 2 < b.h; y++) for (let x = 0; x + 2 < b.w; x++) {
    let full = true;
    for (let j = 0; j < 9 && full; j++) if (b.cells[(y + ((j / 3) | 0)) * b.w + x + j % 3] === '#') full = false;
    if (full) return 'room';
  }
  return null;
}

/** Everything a kept board must pass. */
export function judge(b: Board, s: Spec, r: () => number, cap = 300_000): Verdict {
  const m = prepare(b);
  const bad = untidy(b);
  if (bad) return { ok: false, why: bad };
  if (s.stars) {
    const a = [...m.want].filter((c) => c === 'a').length, z = [...m.want].filter((c) => c === 'b').length;
    if (Math.min(a, z) < (a + z) * 0.28) return { ok: false, why: 'colours' };
  }
  const sol = solve(b, cap);
  if (!sol) return { ok: false, why: 'unsolved' };
  if (sol.min < s.target[0] || sol.min > s.target[1]) return { ok: false, why: 'target' };
  if (s.stars) {
    // the colours must matter: painting the same shape in one colour is at least 4 pushes shorter
    const plain = solve({ ...b, cells: b.cells.replace(/[a-cA-C]/g, '.') }, cap);
    if (!plain || plain.min > sol.min - 4) return { ok: false, why: 'order' };
  }
  const luck = s.luck >= 1 ? 1 : wander(fastOf(graphOf(b)), sol.min, s.luck < 0.2 ? 200 : 60, r);
  if (luck > s.luck) return { ok: false, why: 'luck' };
  const traps = s.traps ? trapsOf(b, sol) : 0;
  if (traps < s.traps) return { ok: false, why: 'traps' };
  return { ok: true, sol, luck, traps };
}
/**
 * Makes a one-colour board harder a cell at a time: opens or closes one or two cells and keeps the change when the board
 * is at least as good (more places where a wrong push loses it, fewer wandering players who finish).
 */
export function climb(from: Board, s: Spec, r: () => number, rounds: number, cap = 120_000): Board | null {
  const inside = (t: number) => Math.max(0, s.target[0] - t, t - s.target[1]);
  const rate = (b: Board): number => {
    const m = prepare(b);
    if (m.floor.length < s.floor[0] - 4 || m.floor.length > s.floor[1]) return -1e9;
    const sol = solve(b, cap);
    if (!sol) return -1e9;
    return Math.min(trapsOf(b, sol), s.traps + 2) * 3 - wander(fastOf(graphOf(b)), sol.min, 40, r) * 12 - inside(sol.min) * 4 - (untidy(b) ? 6 : 0);
  };
  let best = from, score = rate(from);
  if (score < -1e8) return null;
  for (let k = 0; k < rounds; k++) {
    const g = best.cells.split('');
    for (let j = r() < 0.5 ? 1 : 2; j > 0; j--) {
      const i = Math.floor(r() * g.length);
      if (i !== best.start) g[i] = g[i] === '#' ? '.' : '#';
    }
    const b = { ...best, cells: g.join('') };
    const v = rate(b);
    if (v >= score) { best = b; score = v; }
  }
  return best;
}

/** One try at a board of a spec: null when it did not work out. */
export function attempt(r: () => number, s: Spec, cap = 300_000): { board: Board; sol: Solution; luck: number; traps: number } | null {
  let b = carve(r, s);
  if (b && s.traps) b = climb(b, s, r, 40);
  if (!b) return null;
  const v = judge(b, s, r, cap);
  return v.ok ? { board: b, sol: v.sol, luck: v.luck, traps: v.traps } : null;
}

/** The same board up to the 8 symmetries (and the two colours swapped): for duplicates. */
export function canonical(b: Board): string {
  let best = '';
  for (let sym = 0; sym < 8; sym++) {
    const o = orient(b, sym);
    const k = `${o.w}x${o.h}:${o.cells}:${o.start}`;
    if (!best || k < best) best = k;
  }
  return best;
}
