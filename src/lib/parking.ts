// 오늘의 주차장 (Today’s Parking Lot): the engine shared by the page, the board generator (scripts/parking) and the tests.
// The server replays a run the same way in parking_replay (supabase/migrations/20271228100000_parking.sql).
//
// A board is 36 characters, the 6×6 lot row by row:
//   '.'      an empty bay
//   '#'      a concrete pillar (never moves)
//   'a'–'z'  a vehicle that drives left and right (one letter per vehicle, its cells side by side)
//   'A'–'Z'  a vehicle that drives up and down
// 'a' is always the target car: it sits in row 2 (the third row) and leaves through the exit on the right of that row.
// Vehicles are 1 (scooter), 2 (car) or 3 (truck or bus) cells long. One drag of one vehicle, however far, is one move.

export const N = 6;
export const CELLS = N * N;
export const EXIT_ROW = 2;
export const TARGET = 'a';

export type Vehicle = { id: string; horiz: boolean; len: number; lane: number; pos: number };
/** One move: the vehicle (its letter) and how far it went (+ right/down, − left/up). */
export type Move = { id: string; d: number };

export const isVehicle = (ch: string) => /^[a-zA-Z]$/.test(ch);
export const isHoriz = (ch: string) => ch >= 'a' && ch <= 'z';

/** The vehicles of a board, in reading order of their first cell; null when the board is not valid. */
export function parse(board: string): Vehicle[] | null {
  if (board.length !== CELLS || !/^[.#a-zA-Z]+$/.test(board)) return null;
  const seen = new Map<string, number[]>();
  for (let i = 0; i < CELLS; i++) {
    const ch = board[i];
    if (!isVehicle(ch)) continue;
    const list = seen.get(ch);
    if (list) list.push(i); else seen.set(ch, [i]);
  }
  const out: Vehicle[] = [];
  for (const [id, cells] of seen) {
    const horiz = isHoriz(id);
    const len = cells.length;
    if (len > 3) return null;
    const r = Math.floor(cells[0] / N), c = cells[0] % N;
    for (let k = 0; k < len; k++) {
      const want = horiz ? r * N + c + k : (r + k) * N + c;
      if (cells[k] !== want || (horiz && Math.floor(want / N) !== r) || want >= CELLS) return null;
    }
    out.push({ id, horiz, len, lane: horiz ? r : c, pos: horiz ? c : r });
  }
  const t = out.find((v) => v.id === TARGET);
  if (!t || t.lane !== EXIT_ROW || t.len !== 2) return null;
  return out;
}

/** Draws vehicles (and the pillars of `base`) back into a board string. */
export function render(vs: readonly Vehicle[], base: string): string {
  const cells: string[] = Array.from(base, (ch) => (ch === '#' ? '#' : '.'));
  for (const v of vs) for (let k = 0; k < v.len; k++) cells[cellOf(v, k)] = v.id;
  return cells.join('');
}

export const cellOf = (v: Vehicle, k: number) => (v.horiz ? v.lane * N + v.pos + k : (v.pos + k) * N + v.lane);
export const solved = (vs: readonly Vehicle[]) => vs.some((v) => v.id === TARGET && v.pos + v.len === N);

/** How far a vehicle can go each way on a board: [most cells back (≤ 0), most cells forward (≥ 0)]. */
export function reach(board: string, v: Vehicle): [number, number] {
  let lo = 0, hi = 0;
  for (let p = v.pos - 1; p >= 0; p--) {
    const i = v.horiz ? v.lane * N + p : p * N + v.lane;
    if (board[i] !== '.') break;
    lo--;
  }
  for (let p = v.pos + v.len; p < N; p++) {
    const i = v.horiz ? v.lane * N + p : p * N + v.lane;
    if (board[i] !== '.') break;
    hi++;
  }
  return [lo, hi];
}

/** Applies a move; null if it is not allowed (no such vehicle, zero, or blocked on the way). */
export function apply(board: string, m: Move): string | null {
  const vs = parse(board);
  const v = vs?.find((x) => x.id === m.id);
  if (!v || !m.d) return null;
  const [lo, hi] = reach(board, v);
  if (m.d < lo || m.d > hi) return null;
  return render(vs!.map((x) => (x === v ? { ...v, pos: v.pos + m.d } : x)), board);
}

export const isSolved = (board: string) => {
  const vs = parse(board);
  return !!vs && solved(vs);
};

// ─── fast search (positions packed in a number) ─────────────────────────────────────────────────────────────────

type Packed = { vs: Vehicle[]; walls: Uint8Array; target: number };

function pack(board: string): Packed | null {
  const vs = parse(board);
  if (!vs) return null;
  const walls = new Uint8Array(CELLS);
  for (let i = 0; i < CELLS; i++) if (board[i] === '#') walls[i] = 1;
  return { vs, walls, target: vs.findIndex((v) => v.id === TARGET) };
}

const POW6 = Array.from({ length: 27 }, (_, i) => 6 ** i);
const encode = (pos: ArrayLike<number>) => { let k = 0; for (let i = 0; i < pos.length; i++) k += pos[i] * POW6[i]; return k; };
const decode = (key: number, n: number, out: Uint8Array) => { for (let i = 0; i < n; i++) { out[i] = key % 6; key = Math.floor(key / 6); } return out; };

/** Every state one move away: [key, vehicle index, delta]. */
function neighbours(p: Packed, pos: Uint8Array, grid: Uint8Array, out: [number, number, number][]) {
  out.length = 0;
  grid.set(p.walls);
  for (let i = 0; i < p.vs.length; i++) { const v = p.vs[i]; for (let k = 0; k < v.len; k++) grid[v.horiz ? v.lane * N + pos[i] + k : (pos[i] + k) * N + v.lane] = 1; }
  const base = encode(pos);
  for (let i = 0; i < p.vs.length; i++) {
    const v = p.vs[i];
    for (let q = pos[i] - 1; q >= 0; q--) {
      if (grid[v.horiz ? v.lane * N + q : q * N + v.lane]) break;
      out.push([base + (q - pos[i]) * POW6[i], i, q - pos[i]]);
    }
    for (let q = pos[i] + v.len; q < N; q++) {
      if (grid[v.horiz ? v.lane * N + q : q * N + v.lane]) break;
      const d = q - v.len + 1 - pos[i];
      out.push([base + d * POW6[i], i, d]);
    }
  }
}

export type Solution = { moves: Move[]; explored: number };

/** The fewest moves from `board` to the exit (breadth-first). null if it cannot get out (or the search passes `limit` states). */
export function solve(board: string, limit = 400_000): Solution | null {
  const p = pack(board);
  if (!p) return null;
  const n = p.vs.length;
  const start = new Uint8Array(p.vs.map((v) => v.pos));
  const goalPos = N - p.vs[p.target].len;
  if (start[p.target] === goalPos) return { moves: [], explored: 1 };
  const prev = new Map<number, number>();
  const how = new Map<number, number>(); // vehicle * 16 + (d + 8)
  const s0 = encode(start);
  prev.set(s0, -1);
  let frontier = [s0];
  const pos = new Uint8Array(n), grid = new Uint8Array(CELLS);
  const nb: [number, number, number][] = [];
  while (frontier.length) {
    const next: number[] = [];
    for (const key of frontier) {
      decode(key, n, pos);
      neighbours(p, pos, grid, nb);
      for (const [k, i, d] of nb) {
        if (prev.has(k)) continue;
        prev.set(k, key); how.set(k, i * 16 + d + 8);
        if (i === p.target && pos[i] + d === goalPos) {
          const moves: Move[] = [];
          for (let c = k; prev.get(c)! !== -1; c = prev.get(c)!) { const h = how.get(c)!; moves.push({ id: p.vs[h >> 4].id, d: (h & 15) - 8 }); }
          return { moves: moves.reverse(), explored: prev.size };
        }
        next.push(k);
      }
      if (prev.size > limit) return null;
    }
    frontier = next;
  }
  return null;
}

/** The best next move from here (for a hint), or null when solved or stuck. */
export function hint(board: string): Move | null {
  return solve(board)?.moves[0] ?? null;
}

// ─── generator ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Solo mode's levels (쉬움 · 중간 · 어려움: practice boards, never in the pool). */
export type Level = 'easy' | 'normal' | 'hard';
export const LEVELS: readonly Level[] = ['easy', 'normal', 'hard'];
/** A lot's level in the challenge: 어려움, or 「히든 스테이지 : 헬모드」 (3 of each day's 30 lots, from the hell pool). */
export type LotLevel = 'hard' | 'hell';
/** Every level by fewest moves (the pool holds hard and hell; easy and normal are solo-mode practice only). */
export type PoolLevel = Level | 'hell';
export const POOL_LEVELS: readonly PoolLevel[] = ['easy', 'normal', 'hard', 'hell'];
/** Fewest moves per level (inclusive). */
export const LEVEL_MOVES: Record<PoolLevel, [number, number]> = { easy: [5, 9], normal: [10, 16], hard: [17, 25], hell: [26, 60] };
/** Points a lot is worth while you hold it. */
export const POINTS: Record<LotLevel, number> = { hard: 1, hell: 3 };
export const levelOf = (min: number): PoolLevel => (POOL_LEVELS.find((l) => min <= LEVEL_MOVES[l][1]) ?? 'hell');

/** A seeded random source (mulberry32), so a seed builds the same board everywhere. */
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

/** A random lot: the target car, then other vehicles dropped where they fit. May be unsolvable (the caller searches). */
function scatter(rand: () => number): string {
  const cells = Array(CELLS).fill('.');
  const tc = Math.floor(rand() * 3); // the target starts in the left half
  cells[EXIT_ROW * N + tc] = cells[EXIT_ROW * N + tc + 1] = TARGET;
  if (rand() < 0.3) {
    // a pillar now and then, never in the exit row
    let r = Math.floor(rand() * N); if (r === EXIT_ROW) r = (r + 3) % N;
    const c = Math.floor(rand() * N);
    if (cells[r * N + c] === '.') cells[r * N + c] = '#';
  }
  const want = 11 + Math.floor(rand() * 4);
  let h = 1, v = 0; // next letters: b… and A…
  for (let tries = 0, placed = 0; placed < want && tries < 400; tries++) {
    const x = rand();
    const len = x < 0.08 ? 1 : x < 0.74 ? 2 : 3;
    const horiz = rand() < 0.5;
    const r = Math.floor(rand() * N), c = Math.floor(rand() * N);
    if (horiz && r === EXIT_ROW) continue; // a car across the exit row could never let the target out
    const idx: number[] = [];
    for (let k = 0; k < len; k++) {
      const rr = horiz ? r : r + k, cc = horiz ? c + k : c;
      if (rr >= N || cc >= N || cells[rr * N + cc] !== '.') { idx.length = 0; break; }
      idx.push(rr * N + cc);
    }
    if (!idx.length) continue;
    if (horiz && h >= 26) continue;
    if (!horiz && v >= 26) continue;
    const id = horiz ? String.fromCharCode(97 + h++) : String.fromCharCode(65 + v++);
    for (const i of idx) cells[i] = id;
    placed++;
  }
  return cells.join('');
}

/** Renames vehicles in reading order (b, c, … across; A, B, … up and down) so equal lots read the same. */
export function normalize(board: string): string {
  const map = new Map<string, string>([[TARGET, TARGET]]);
  let h = 1, v = 0;
  let out = '';
  for (const ch of board) {
    if (!isVehicle(ch)) { out += ch; continue; }
    if (!map.has(ch)) map.set(ch, isHoriz(ch) ? String.fromCharCode(97 + h++) : String.fromCharCode(65 + v++));
    out += map.get(ch);
  }
  return out;
}

export type Built = { board: string; min: number; states: number };

/** Every state one random lot can reach, in layers by fewest moves to get out (layers[0] = the solved states). */
export type Explored = { lot: string; p: Packed; layers: number[][]; states: number };

/** Explores one random lot. null when it has too many states or never gets the target out. */
export function explore(rand: () => number, maxStates = 120_000): Explored | null {
  const lot = scatter(rand);
  const p = pack(lot);
  if (!p) return null;
  const n = p.vs.length;
  const goalPos = N - p.vs[p.target].len;
  // 1. every state of this lot
  const pos = new Uint8Array(n), grid = new Uint8Array(CELLS);
  const nb: [number, number, number][] = [];
  const s0 = encode(p.vs.map((v) => v.pos));
  const all = new Set<number>([s0]);
  const goals: number[] = [];
  let queue = [s0];
  while (queue.length) {
    const next: number[] = [];
    for (const key of queue) {
      decode(key, n, pos);
      if (pos[p.target] === goalPos) goals.push(key);
      neighbours(p, pos, grid, nb);
      for (const [k] of nb) if (!all.has(k)) { all.add(k); next.push(k); }
    }
    if (all.size > maxStates) return null;
    queue = next;
  }
  if (!goals.length) return null;
  // 2. distance from the exit (a solved state = 0; the target's last drive out counts, so its neighbours with the
  //    target short of the exit are 1)
  const seen = new Set<number>(goals);
  const layers: number[][] = [goals];
  for (let layer = goals; ;) {
    const next: number[] = [];
    for (const key of layer) {
      decode(key, n, pos);
      neighbours(p, pos, grid, nb);
      for (const [k] of nb) if (!seen.has(k)) { seen.add(k); next.push(k); }
    }
    if (!next.length) break;
    layers.push(next);
    layer = next;
  }
  return { lot, p, layers, states: all.size };
}

/** A board of an explored lot with fewest moves in [lo, hi] (a random depth there, or the deepest), or null. */
export function pickFrom(e: Explored, rand: () => number, lo: number, hi: number, deepest = false): Built | null {
  const top = Math.min(hi, e.layers.length - 1);
  if (top < lo) return null;
  const depth = deepest ? top : lo + Math.floor(rand() * (top - lo + 1));
  const layer = e.layers[depth];
  const pos = decode(layer[Math.floor(rand() * layer.length)], e.p.vs.length, new Uint8Array(e.p.vs.length));
  const board = render(e.p.vs.map((v, i) => ({ ...v, pos: pos[i] })), e.lot);
  return { board: normalize(board), min: depth, states: e.states };
}

/** One board from one random lot with fewest moves in [lo, hi], or null. */
export function buildFrom(rand: () => number, lo: number, hi: number, maxStates = 120_000, deepest = false): Built | null {
  const e = explore(rand, maxStates);
  return e && pickFrom(e, rand, Math.max(lo, 1), hi, deepest);
}

/** A board of a level (tries lots until one fits). */
export function generate(level: PoolLevel, seed: number, maxTries = 4000): Built | null {
  const rand = rng(seed);
  const [lo, hi] = LEVEL_MOVES[level];
  for (let t = 0; t < maxTries; t++) {
    const b = buildFrom(rand, lo, hi);
    if (b) return b;
  }
  return null;
}

/** Stars for a practice clear: ★3 at the fewest moves, ★2 within a quarter more (at least +2), else ★1. */
export function stars(moves: number, min: number): 1 | 2 | 3 {
  if (moves <= min) return 3;
  if (moves <= min + Math.max(2, Math.ceil(min / 4))) return 2;
  return 1;
}

// ─── run log (what the server replays) ──────────────────────────────────────────────────────────────────────────

/** One step of a run as the server takes it: [cell, delta, ms] for a move (cell = the vehicle's first cell before it),
 *  [-1, 0, ms] for an undo, [-2, 0, ms] for a restart. */
export type Step = [number, number, number];

/** Replays a step log like the server; the board after it and the moves that stand (after undos), or null if a step is bad. */
export function replay(start: string, steps: readonly Step[]): { board: string; moves: number; path: Move[] } | null {
  let board = start;
  const stack: string[] = [];
  const path: Move[] = [];
  for (const [cell, d, ] of steps) {
    if (cell === -1) { if (!stack.length) return null; board = stack.pop()!; path.pop(); continue; }
    if (cell === -2) { board = start; stack.length = 0; path.length = 0; continue; }
    if (cell < 0 || cell >= CELLS || !isVehicle(board[cell])) return null;
    const id = board[cell];
    const next = apply(board, { id, d });
    if (!next) return null;
    stack.push(board); path.push({ id, d });
    board = next;
  }
  return { board, moves: path.length, path };
}

/** The first cell of a vehicle on a board. */
export const firstCell = (board: string, id: string) => board.indexOf(id);
