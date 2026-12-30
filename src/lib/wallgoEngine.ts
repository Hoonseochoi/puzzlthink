// 벽바둑 / 벽바둑 II "매우 어려움" (hell) engine for the 1:1 mode.
//
// Iterative-deepening principal-variation search on bitboards: a transposition table that remembers which values are
// proven, late-move reductions, and an evaluation fitted to self-play. One ply is a whole turn: a placement, or a
// move plus the wall that follows it.
//
// Turns inside land that is already closed are not played out wall by wall. They only pass the time until somebody has
// to act where the land is still open, so the tree keeps a count of them for each side: how many are free, and what
// each further one costs. The real wall for such a turn is picked at the end (`waitingMove`).
//
// This file has no runtime imports, so the Web Worker and the Node self-play script can load it directly.
import type { Direction, MoveOption, PieceKind, Position, Variant } from './wallgo';
import type { HellRequest, HellResult } from './wallgoHell';

const N = 7;
const CELLS = 49;
const DR = [-N, 1, N, -1];
const DIR_NAMES: Direction[] = ['up', 'right', 'down', 'left'];
const PERP = [[3, 1], [0, 2], [3, 1], [0, 2]];
const WIN = 100_000;

// A set of squares is two words: rows 0–3 (28 bits) and rows 4–6 (21 bits).
const LOW = 28;
const MASK_A = (1 << 28) - 1;
const MASK_B = (1 << 21) - 1;

// ---------- Tunables ----------
/** Evaluation weights: value of a feature = base + slope × (open squares / 49). Fitted on self-play. */
export type EngineWeights = { base: number[]; slope: number[] };
export const FEATURES = ['closed', 'first', 'ties', 'tempo', 'reach2', 'reach6', 'sole', 'stuck', 'nearlyStuck', 'waits', 'active', 'edge', 'room', 'cramped', 'turnFirst', 'shut', 'liberty', 'reach1', 'reach3', 'reach4'] as const;
const F = FEATURES.length;
export const ENGINE_TUNING = {
  rootWidth: 40,
  widths: [0, 999, 20, 14, 11, 9, 8, 7, 7, 6],
  full: 12, // every move is searched at or below this many open squares
  reduceFrom: 4,
  noise: 0.3,
  tableBits: 19,
};
export const ENGINE_WEIGHTS: Record<Variant, EngineWeights> = {
  1: {
    base: [1.554, 0.807, 0.149, -0.262, -0.084, -0.135, -0.008, 1.891, 1.207, 0.651, 1.769, 0, 0.592, 0.009, 0.685, 0.045, 0.199, -0.167, 0.203, -0.104],
    slope: [-1.108, -0.73, -0.156, 0.567, -0.169, 0.247, -0.037, -1.549, -1.091, -0.694, 0.052, 0.6, -0.206, -0.629, -0.455, -0.419, -0.07, 0.178, -0.156, 0.021],
  },
  2: {
    base: [1.54, 0.761, 0.186, -0.553, -0.116, -0.118, -0.057, 3.569, 1.409, 1.07, 2.013, 0, 1.068, 0.038, 0.675, -0.156, 0.127, -0.136, 0.093, -0.168],
    slope: [-1.081, -0.664, -0.184, 0.723, -0.062, 0.256, -0.046, -2.315, -0.892, -1.111, -0.16, 0.6, -0.753, -0.509, -0.433, -0.589, 0.12, 0.055, -0.073, 0.091],
  },
};

// ---------- Zobrist ----------
let rngState = 0x9e3779b9;
const rnd32 = () => { rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5; return rngState >>> 0; };
const table = (n: number) => { const t = new Int32Array(n); for (let i = 0; i < n; i += 1) t[i] = rnd32() | 0; return t; };
const ZP1 = table(4 * CELLS), ZP2 = table(4 * CELLS); // [player * 2 + kind][cell]
const ZW1 = table(CELLS * 2), ZW2 = table(CELLS * 2); // [cell][open to the right, down]
const ZT1 = table(2 * 128), ZT2 = table(2 * 128); // waiting turns spent by each side
const ZSIDE = rnd32() | 0, ZPASS = rnd32() | 0;

// ---------- Transposition table ----------
let ttBits = 0, ttMask = 0;
let ttKey = new Int32Array(0), ttLock = new Int32Array(0), ttMove = new Int32Array(0), ttValue = new Float32Array(0);
let ttDepth = new Int8Array(0), ttFlag = new Uint8Array(0), ttGen = new Uint8Array(0); // flag: 1 exact, 2 lower, 3 upper, +4 proven
let generation = 0;
export function resetTable() {
  ttBits = ENGINE_TUNING.tableBits; ttMask = (1 << ttBits) - 1;
  const n = 1 << ttBits;
  ttKey = new Int32Array(n); ttLock = new Int32Array(n); ttMove = new Int32Array(n); ttValue = new Float32Array(n);
  ttDepth = new Int8Array(n); ttFlag = new Uint8Array(n); ttGen = new Uint8Array(n);
}

// ---------- Position ----------
let openRa = 0, openRb = 0, openDa = 0, openDb = 0; // squares with a free way to the right / down
let p0a = 0, p0b = 0, p1a = 0, p1b = 0; // where each side's pieces stand
const occ = new Int8Array(CELLS);
const pCell = new Int8Array(16), pPlayer = new Int8Array(16), pKind = new Int8Array(16); // kind: 0 square or 벽바둑 piece, 1 round
const pId: string[] = [];
let pieceCount = 0;
let variant: Variant = 1;
let placeQueue: number[] = [];
let placeIdx = 0;
let firstMover = 0;
let side = 0;
let spent0 = 0, spent1 = 0; // waiting turns each side has used up
let passed = 0; // the last turn was a waiting one
let h1 = 0, h2 = 0;
let salt = 0;

let nodes = 0, deadline = 0, nodeBudget = Infinity;
let stopped = false;
let guessed = false; // an estimate, or a move left out, had a part in the value just returned
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

const pop = (x: number) => {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};
const lowest = (a: number, b: number) => (a ? 31 - Math.clz32(a & -a) : LOW + 31 - Math.clz32(b & -b));

/** Is there a free way out of `c` in direction `d` (0 up, 1 right, 2 down, 3 left)? */
function open(c: number, d: number): boolean {
  if (d === 1) return ((c < LOW ? openRa >>> c : openRb >>> (c - LOW)) & 1) === 1;
  if (d === 2) return ((c < LOW ? openDa >>> c : openDb >>> (c - LOW)) & 1) === 1;
  if (d === 3) return c % N > 0 && (((c - 1 < LOW ? openRa >>> (c - 1) : openRb >>> (c - 1 - LOW)) & 1) === 1);
  return c >= N && (((c - N < LOW ? openDa >>> (c - N) : openDb >>> (c - N - LOW)) & 1) === 1);
}
function toggleWall(cell: number, dir: number) {
  const c = dir === 3 ? cell - 1 : dir === 0 ? cell - N : cell, down = dir === 0 || dir === 2;
  if (down) { if (c < LOW) openDa ^= 1 << c; else openDb ^= 1 << (c - LOW); } else if (c < LOW) openRa ^= 1 << c; else openRb ^= 1 << (c - LOW);
  const z = c * 2 + (down ? 1 : 0);
  h1 ^= ZW1[z]; h2 ^= ZW2[z];
}
function togglePiece(i: number, c: number) {
  if (pPlayer[i] === 0) { if (c < LOW) p0a ^= 1 << c; else p0b ^= 1 << (c - LOW); } else if (c < LOW) p1a ^= 1 << c; else p1b ^= 1 << (c - LOW);
  const z = (pPlayer[i] * 2 + pKind[i]) * CELLS + c;
  h1 ^= ZP1[z]; h2 ^= ZP2[z];
}
const allPlaced = () => placeIdx >= placeQueue.length;

// ---------- Reading the board ----------
let ga = 0, gb = 0; // result of grow() and flood()
/** The squares of a set and everything one step away from it. */
function grow(a: number, b: number) {
  const da = a & openDa, db = b & openDb;
  ga = a | ((a & openRa) << 1) | ((a >>> 1) & openRa) | ((da << 7) & MASK_A) | (((a >>> 7) | ((b & 0x7f) << 21)) & openDa);
  gb = b | ((b & openRb) << 1) | ((b >>> 1) & openRb) | (da >>> 21) | ((db << 7) & MASK_B) | ((b >>> 7) & openDb);
}
/** Everything connected to a set (walls stop it, pieces do not). */
function flood(a: number, b: number) {
  let x = a, y = b;
  for (;;) {
    x |= ((x & openRa) << 1) | ((x >>> 1) & openRa); y |= ((y & openRb) << 1) | ((y >>> 1) & openRb);
    grow(x, y);
    if (ga === x && gb === y) { if (x === a && y === b) return; a = x; b = y; grow(x, y); if (ga === x && gb === y) return; }
    x = ga; y = gb;
  }
}

// What read() finds. land: closed squares; frozen pieces count one each.
let land0 = 0, land1 = 0; // squares each side has closed off, before paying for waiting turns
let ownA0 = 0, ownB0 = 0, ownA1 = 0, ownB1 = 0; // … as sets
let openA = 0, openB = 0, openCount = 0; // squares still open to both sides
let free0 = 0, free1 = 0; // waiting turns that cost nothing (all of them, spent or not)
let cap0 = 0, cap1 = 0; // … and how many more there are at a square each
const correction = [0, 0]; // what the closed areas of the real board offer less than counted

function ownLand(p: number) {
  const a = p === 0 ? ownA0 : ownA1, b = p === 0 ? ownB0 : ownB1;
  let free = 0, cap = 0;
  if (a | b) {
    const pa = a & (p === 0 ? p0a : p1a), pb = b & (p === 0 ? p0b : p1b);
    const cells = pop(a) + pop(b);
    let ra = pa, rb = pb, areas = 0;
    if (pop(pa) + pop(pb) === 1) areas = 1;
    else while (ra | rb) { const c = lowest(ra, rb); flood(c < LOW ? 1 << c : 0, c < LOW ? 0 : 1 << (c - LOW)); ra &= ~ga; rb &= ~gb; areas += 1; }
    free = pop(a & openRa) + pop(b & openRb) + pop(a & openDa) + pop(b & openDb) - cells + areas - correction[p];
    cap = cells - pop(pa) - pop(pb);
  }
  if (p === 0) { free0 = free; cap0 = cap; } else { free1 = free; cap1 = cap; }
}

/** Fills the numbers above; true when nothing is open any more. */
function read(): boolean {
  flood(p0a, p0b); const a0 = ga, b0 = gb;
  flood(p1a, p1b); const a1 = ga, b1 = gb;
  openA = a0 & a1; openB = b0 & b1;
  land0 = 0; land1 = 0; ownA0 = 0; ownB0 = 0; ownA1 = 0; ownB1 = 0; free0 = 0; free1 = 0; cap0 = 0; cap1 = 0;
  if (!allPlaced()) { openA = MASK_A; openB = MASK_B; openCount = CELLS; return false; }
  if (openA | openB) {
    // Areas where nobody can take a step are settled: each piece there keeps its own square.
    const pa = (p0a | p1a) & openA, pb = (p0b | p1b) & openB;
    const ea = openA & ~pa, eb = openB & ~pb;
    grow(ea, eb); const ma = ga & pa, mb = gb & pb; // pieces with a free square beside them
    if (ma !== pa || mb !== pb) {
      flood(ma, mb);
      const fa = openA & ~ga, fb = openB & ~gb;
      if (fa | fb) { land0 += pop(fa & p0a) + pop(fb & p0b); land1 += pop(fa & p1a) + pop(fb & p1b); openA &= ~fa; openB &= ~fb; }
    }
  }
  openCount = pop(openA) + pop(openB);
  ownA0 = a0 & ~a1; ownB0 = b0 & ~b1; ownA1 = a1 & ~a0; ownB1 = b1 & ~b0;
  land0 += pop(ownA0) + pop(ownB0); land1 += pop(ownA1) + pop(ownB1);
  ownLand(0); ownLand(1);
  return openCount === 0;
}
const paid = (p: number) => (p === 0 ? Math.min(cap0, Math.max(0, spent0 - free0)) : Math.min(cap1, Math.max(0, spent1 - free1)));
/** Waiting turns `p` still has, at any price. */
const waitsLeft = (p: number) => (p === 0 ? free0 + cap0 - spent0 : free1 + cap1 - spent1);

function largest(p: number) {
  let ra = p === 0 ? ownA0 & p0a : ownA1 & p1a, rb = p === 0 ? ownB0 & p0b : ownB1 & p1b, best = 0;
  while (ra | rb) { const c = lowest(ra, rb); flood(c < LOW ? 1 << c : 0, c < LOW ? 0 : 1 << (c - LOW)); best = Math.max(best, pop(ga) + pop(gb)); ra &= ~ga; rb &= ~gb; }
  return Math.max(best, (p === 0 ? land0 : land1) > 0 ? 1 : 0);
}

/** Value of a finished game for the side to move. Needs a fresh read(). */
function finalValue(ply: number) {
  const m = land0 - paid(0) - land1 + paid(1);
  const margin = side === 0 ? m : -m;
  let result = Math.sign(margin);
  if (result === 0 && variant === 2) result = Math.sign(largest(side) - largest(side ^ 1));
  if (result > 0) return WIN + margin * 16 - ply;
  if (result < 0) return -WIN + margin * 16 + ply;
  return 0;
}

// ---------- Evaluation ----------
/** The last evaluated position's features, seat 0 minus seat 1 (`ties` and `tempo` lean to the side to move). */
export const features = new Float64Array(F);
const EDGE_A = 0x7f | (0x41 << 7) | (0x41 << 14) | (0x41 << 21), EDGE_B = 0x41 | (0x41 << 7) | (0x7f << 14);

const rxa = new Int32Array(4), rxb = new Int32Array(4), rya = new Int32Array(4), ryb = new Int32Array(4);
const ROOT = Float64Array.from({ length: CELLS + 1 }, (_, n) => Math.sqrt(n));

function readFeatures() {
  const f = features, me = side === 0 ? 1 : -1;
  const a0 = p0a & openA, b0 = p0b & openB, a1 = p1a & openA, b1 = p1b & openB;
  const freeA = openA & ~(p0a | p1a), freeB = openB & ~(p0b | p1b);
  f[0] = land0 - paid(0) - land1 + paid(1);
  // What each piece on its own reaches in up to 4 steps (pieces are in the way) …
  let room = 0, cramped = 0;
  for (let d = 0; d < 4; d += 1) { rxa[d] = a0; rxb[d] = b0; rya[d] = a1; ryb[d] = b1; }
  for (let i = 0; i < pieceCount; i += 1) {
    const c = pCell[i];
    let a = c < LOW ? 1 << c : 0, b = c < LOW ? 0 : 1 << (c - LOW);
    if (!((a & openA) | (b & openB))) continue;
    const mine = pPlayer[i] === 0, ra = mine ? rxa : rya, rb = mine ? rxb : ryb;
    for (let d = 0; d < 4; d += 1) {
      grow(a, b);
      a |= ga & freeA; b |= gb & freeB;
      ra[d] |= a; rb[d] |= b;
    }
    const n = pop(a) + pop(b) - 1;
    room += mine ? ROOT[n] : -ROOT[n];
    if (n <= 5) cramped += mine ? 1 : -1;
  }
  f[12] = room; f[13] = cramped;
  // … and who gets to the open squares first, in steps and in turns (two steps), with how many each side reaches in 1 to 4 and 6 steps.
  let xa = a0, xb = b0, ya = a1, yb = b1, nx = 0, ny = 0, first = 0, ties = 0, turnFirst = 0, d = 1;
  let la = xa, lb = xb, ma = ya, mb = yb; // what each side reached by the end of the last full turn
  for (; ; d += 1) {
    let nxa: number, nxb: number, nya: number, nyb: number;
    if (d <= 4) { nxa = rxa[d - 1] & ~xa; nxb = rxb[d - 1] & ~xb; nya = rya[d - 1] & ~ya; nyb = ryb[d - 1] & ~yb; } else {
      grow(xa, xb); nxa = (ga & freeA) & ~xa; nxb = (gb & freeB) & ~xb;
      grow(ya, yb); nya = (ga & freeA) & ~ya; nyb = (gb & freeB) & ~yb;
    }
    if (!(nxa | nxb | nya | nyb)) break;
    first += pop(nxa & ~nya & ~ya) + pop(nxb & ~nyb & ~yb) - pop(nya & ~nxa & ~xa) - pop(nyb & ~nxb & ~xb);
    ties += pop(nxa & nya) + pop(nxb & nyb);
    xa |= nxa; xb |= nxb; ya |= nya; yb |= nyb;
    nx += pop(nxa) + pop(nxb); ny += pop(nya) + pop(nyb);
    if (d === 1) f[17] = nx - ny; else if (d === 3) f[18] = nx - ny; else if (d === 4) f[19] = nx - ny;
    if (d & 1) continue;
    turnFirst += pop(xa & ~ya & ~la) + pop(xb & ~yb & ~lb) - pop(ya & ~xa & ~ma) - pop(yb & ~xb & ~mb);
    la = xa; lb = xb; ma = ya; mb = yb;
    if (d === 2) f[4] = nx - ny; else if (d === 6) f[5] = nx - ny;
  }
  if (!(d & 1)) turnFirst += pop(xa & ~ya & ~la) + pop(xb & ~yb & ~lb) - pop(ya & ~xa & ~ma) - pop(yb & ~xb & ~mb); // it ended half way through a turn
  if (d <= 1) f[17] = nx - ny;
  if (d <= 2) f[4] = nx - ny;
  if (d <= 3) f[18] = nx - ny;
  if (d <= 4) f[19] = nx - ny;
  if (d <= 6) f[5] = nx - ny;
  f[1] = first; f[2] = me * ties; f[3] = me; f[6] = nx - ny; f[14] = turnFirst;
  let stuck = 0, nearly = 0, active = 0, shut = 0, liberty = 0;
  for (let i = 0; i < pieceCount; i += 1) {
    const c = pCell[i];
    if (((c < LOW ? openA >>> c : openB >>> (c - LOW)) & 1) === 0) continue;
    let n = 0, ways = 0;
    for (let k = 0; k < 4; k += 1) if (open(c, k)) { ways += 1; if (occ[c + DR[k]] < 0) n += 1; }
    const s = pPlayer[i] === 0 ? 1 : -1;
    active += s;
    if (n === 0) stuck += s; else if (n === 1) nearly += s;
    if (ways <= 1) shut += s;
    liberty += s * (n > 3 ? 3 : n);
  }
  f[7] = stuck; f[8] = nearly; f[10] = active; f[15] = shut; f[16] = liberty;
  const w = Math.max(0, free0 - spent0) - Math.max(0, free1 - spent1);
  f[9] = w > 6 ? 6 : w < -6 ? -6 : w;
  f[11] = allPlaced() ? 0 : pop(p1a & EDGE_A) + pop(p1b & EDGE_B) - pop(p0a & EDGE_A) - pop(p0b & EDGE_B);
}

let wBase = ENGINE_WEIGHTS[1].base, wSlope = ENGINE_WEIGHTS[1].slope;
/** Estimate for the side to move. Needs a fresh read(). */
function evaluate(): number {
  guessed = true;
  readFeatures();
  const x = openCount / CELLS;
  let v = 0;
  for (let k = 0; k < F; k += 1) v += features[k] * (wBase[k] + wSlope[k] * x);
  if (side === 1) v = -v;
  // A small fixed noise per position, so equal moves vary from game to game.
  const n = Math.imul((h1 ^ salt) | 0, 0x2c1b3c6d) >>> 0;
  return v + ((n >>> 8) / 16_777_216 - 0.5) * ENGINE_TUNING.noise;
}

// ---------- Moves ----------
const PLACE = 1 << 14, WAIT = 1 << 15, SKIP = 1 << 16;
const encode = (piece: number, dest: number, dir: number) => (piece << 8) | (dest << 2) | dir;
const MAX_PLY = 128, MAX_MOVES = 640;
const moveBuf: Int32Array[] = [], scoreBuf: Float64Array[] = [];
for (let i = 0; i < MAX_PLY; i += 1) { moveBuf.push(new Int32Array(MAX_MOVES)); scoreBuf.push(new Float64Array(MAX_MOVES)); }
const undoFrom = new Int8Array(MAX_PLY), undoSide = new Int8Array(MAX_PLY), undoPassed = new Int8Array(MAX_PLY);
const undoSpent0 = new Int16Array(MAX_PLY), undoSpent1 = new Int16Array(MAX_PLY);
const destSeen = new Int32Array(CELLS);
let destStamp = 1;

function addWalls(out: Int32Array, count: number, piece: number, dest: number) {
  if (destSeen[dest] === destStamp) return count;
  destSeen[dest] = destStamp;
  for (let d = 0; d < 4; d += 1) if (open(dest, d)) out[count++] = encode(piece, dest, d);
  return count;
}
/** Every turn of piece `i`. */
function pieceMoves(out: Int32Array, count: number, i: number) {
  const from = pCell[i];
  destStamp += 1;
  let any = false;
  for (let d = 0; d < 4; d += 1) {
    if (!open(from, d)) continue;
    const one = from + DR[d];
    if (occ[one] >= 0) continue;
    any = true;
    count = addWalls(out, count, i, one);
    if (variant === 1) {
      for (let e = 0; e < 4; e += 1) {
        if (!open(one, e)) continue;
        const two = one + DR[e];
        if (two !== from && occ[two] < 0) count = addWalls(out, count, i, two);
      }
    } else if (pKind[i] === 1) {
      for (const e of PERP[d]) if (open(one, e) && occ[one + DR[e]] < 0) count = addWalls(out, count, i, one + DR[e]);
    } else if (open(one, d) && occ[one + DR[d]] < 0) count = addWalls(out, count, i, one + DR[d]);
  }
  if (any && variant === 1) count = addWalls(out, count, i, from);
  return count;
}
/** Turns for the side to move: placements, moves in the open area, and one entry for waiting. Needs a fresh read(). */
function generate(out: Int32Array): number {
  let count = 0;
  if (!allPlaced()) { for (let c = 0; c < CELLS; c += 1) if (occ[c] < 0) out[count++] = PLACE | c; return count; }
  for (let i = 0; i < pieceCount; i += 1) {
    const c = pCell[i];
    if (pPlayer[i] === side && ((c < LOW ? openA >>> c : openB >>> (c - LOW)) & 1)) count = pieceMoves(out, count, i);
  }
  if (waitsLeft(side) > 0) out[count++] = WAIT;
  else if (count === 0) out[count++] = SKIP;
  return count;
}

function setSpent(p: number, value: number) {
  const v = value > 127 ? 127 : value;
  if (p === 0) { h1 ^= ZT1[spent0] ^ ZT1[v]; h2 ^= ZT2[spent0] ^ ZT2[v]; spent0 = v; } else { h1 ^= ZT1[128 + spent1] ^ ZT1[128 + v]; h2 ^= ZT2[128 + spent1] ^ ZT2[128 + v]; spent1 = v; }
}
/** WAIT needs the numbers of a read() of this very position. */
function make(move: number, ply: number) {
  undoSide[ply] = side; undoPassed[ply] = passed; undoSpent0[ply] = spent0; undoSpent1[ply] = spent1;
  const before = side;
  if (move === WAIT) {
    setSpent(side, (side === 0 ? spent0 : spent1) + 1);
    if (passed) {
      // Both sides wait: go straight to where one of them has no free turn left.
      const m = Math.min(free0 - spent0, free1 - spent1);
      if (m > 0) { setSpent(0, spent0 + m); setSpent(1, spent1 + m); }
    }
    side ^= 1;
  } else if (move === SKIP) side ^= 1;
  else if (move & PLACE) {
    const c = move & 63, i = pieceCount++;
    pCell[i] = c; pPlayer[i] = side; pKind[i] = 0; occ[c] = i; togglePiece(i, c);
    placeIdx += 1;
    side = placeIdx < placeQueue.length ? placeQueue[placeIdx] : firstMover;
  } else {
    const i = move >> 8, dest = (move >> 2) & 63, from = pCell[i];
    undoFrom[ply] = from;
    togglePiece(i, from); occ[from] = -1; pCell[i] = dest; occ[dest] = i; togglePiece(i, dest);
    toggleWall(dest, move & 3);
    side ^= 1;
  }
  const p = move === WAIT || move === SKIP ? 1 : 0;
  if (p !== passed) { h1 ^= ZPASS; passed = p; }
  if (side !== before) h1 ^= ZSIDE;
}
function unmake(move: number, ply: number) {
  if (undoSide[ply] !== side) h1 ^= ZSIDE;
  side = undoSide[ply];
  if (passed !== undoPassed[ply]) { h1 ^= ZPASS; passed = undoPassed[ply]; }
  if (move === WAIT) { setSpent(0, undoSpent0[ply]); setSpent(1, undoSpent1[ply]); } else if (move === SKIP) return;
  else if (move & PLACE) {
    const i = --pieceCount, c = pCell[i];
    togglePiece(i, c); occ[c] = -1; placeIdx -= 1;
  } else {
    const i = move >> 8, dest = (move >> 2) & 63, from = undoFrom[ply];
    toggleWall(dest, move & 3);
    togglePiece(i, dest); occ[dest] = -1; pCell[i] = from; occ[from] = i; togglePiece(i, from);
  }
}

// ---------- Search ----------
function sortMoves(moves: Int32Array, scores: Float64Array, count: number) {
  for (let i = 1; i < count; i += 1) {
    const m = moves[i], s = scores[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < s) { moves[j + 1] = moves[j]; scores[j + 1] = scores[j]; j -= 1; }
    moves[j + 1] = m; scores[j + 1] = s;
  }
}
/** From `from` on, moves the best ones to the front in order, up to place `keep` (the rest stays unsorted). */
function pickBest(moves: Int32Array, scores: Float64Array, from: number, count: number, keep: number) {
  for (let i = from; i < keep; i += 1) {
    let b = i;
    for (let j = i + 1; j < count; j += 1) if (scores[j] > scores[b]) b = j;
    if (b !== i) { const m = moves[i], s = scores[i]; moves[i] = moves[b]; scores[i] = scores[b]; moves[b] = m; scores[b] = s; }
  }
}

const killers = new Int32Array(MAX_PLY * 2);
function remember(ply: number, move: number) { if (killers[ply * 2] !== move) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = move; } }
/** Puts `move`, if it is in the list, at place `at`; returns the next free place. */
function bringForward(moves: Int32Array, count: number, move: number, at: number) {
  for (let k = at; k < count; k += 1) if (moves[k] === move) { moves[k] = moves[at]; moves[at] = move; return at + 1; }
  return at;
}

/** The value of the position after `move` at a glance, for the side that made it. WAIT needs a fresh read() before the call. */
function glance(move: number, ply: number, me: number): number {
  make(move, ply);
  const v = read() ? finalValue(ply + 1) : evaluate();
  const s = side === me ? v : -v;
  unmake(move, ply);
  return s;
}

function store(slot: number, depth: number, value: number, alpha: number, beta: number, move: number, proven: boolean) {
  if (ttFlag[slot] && ttGen[slot] === generation && ttDepth[slot] > depth && (ttKey[slot] !== h1 || ttLock[slot] !== h2)) return;
  ttKey[slot] = h1; ttLock[slot] = h2; ttDepth[slot] = depth; ttValue[slot] = value; ttMove[slot] = move; ttGen[slot] = generation;
  ttFlag[slot] = (value <= alpha ? 3 : value >= beta ? 2 : 1) | (proven ? 4 : 0);
}

/** Sets `guessed` when its value rests on an estimate. */
function search(depth: number, alpha: number, beta: number, ply: number): number {
  nodes += 1;
  if (((nodes & 255) === 0 && now() > deadline) || nodes > nodeBudget) stopped = true;
  if (stopped) return 0;
  const slot = h1 & ttMask;
  let hint = -1;
  if (ttFlag[slot] && ttKey[slot] === h1 && ttLock[slot] === h2) {
    hint = ttMove[slot];
    const flag = ttFlag[slot], proven = (flag & 4) !== 0;
    if (ttDepth[slot] >= depth || proven) {
      const v = ttValue[slot], f = flag & 3;
      if (f === 1 || (f === 2 && v >= beta) || (f === 3 && v <= alpha)) { if (!proven) guessed = true; return v; }
    }
  }
  if (read()) return finalValue(ply);
  if (depth <= 0 || ply >= MAX_PLY - 2) return evaluate();

  const moves = moveBuf[ply], scores = scoreBuf[ply], me = side, T = ENGINE_TUNING;
  let count = generate(moves);
  if (count === 1) {
    // Nothing to choose: look past it at full depth.
    const m = moves[0];
    if (m === SKIP && passed) return finalValue(ply); // nobody can move: what is open counts for nobody
    make(m, ply);
    const v = side === me ? search(depth - (m === SKIP ? 0 : 1), alpha, beta, ply + 1) : -search(depth - (m === SKIP ? 0 : 1), -beta, -alpha, ply + 1);
    unmake(m, ply);
    return v;
  }
  const before = guessed;
  guessed = false;
  const full = openCount <= T.full && allPlaced();
  const alpha0 = alpha;
  let best = -Infinity, bestMove = moves[0], done = 0;
  // Moves that were good here or in a sister position go first: often one of them settles it.
  const canWait = moves[count - 1] === WAIT;
  if (hint >= 0) done = bringForward(moves, count, hint, done);
  if (depth === 1) {
    if (canWait) { best = glance(WAIT, ply, me); bestMove = WAIT; } // while the numbers of read() are fresh
    done = bringForward(moves, count, killers[ply * 2], done); bringForward(moves, count, killers[ply * 2 + 1], done);
    for (let k = 0; k < count && best < beta; k += 1) {
      if (moves[k] === WAIT) continue;
      const s = glance(moves[k], ply, me);
      if (s > best) { best = s; bestMove = moves[k]; }
    }
    if (best >= beta) remember(ply, bestMove);
    store(slot, 1, best, -Infinity, beta, bestMove, !guessed);
    guessed = guessed || before;
    return best;
  }
  for (let k = 0; k < count; k += 1) {
    if (k === done) {
      // A look at every other move orders them.
      const kept: boolean = guessed;
      read();
      for (let j = k; j < count; j += 1) if (moves[j] === WAIT) scores[j] = glance(WAIT, ply, me);
      for (let j = k; j < count; j += 1) if (moves[j] !== WAIT) scores[j] = glance(moves[j], ply, me);
      guessed = kept;
      const width = full ? count : T.widths[Math.min(depth, T.widths.length - 1)];
      pickBest(moves, scores, k, count, Math.min(width, count));
      if (count > width) { count = width; guessed = true; }
    }
    const m = moves[k];
    if (m === WAIT) read(); // make() needs this position's numbers
    make(m, ply);
    const same = side === me;
    let v: number;
    if (k === 0) v = same ? search(depth - 1, alpha, beta, ply + 1) : -search(depth - 1, -beta, -alpha, ply + 1);
    else {
      const less = depth >= 3 && k >= T.reduceFrom && m !== WAIT ? (k >= T.reduceFrom * 3 && depth >= 5 ? 2 : 1) : 0;
      const top = alpha + 1e-3;
      v = same ? search(depth - 1 - less, alpha, top, ply + 1) : -search(depth - 1 - less, -top, -alpha, ply + 1);
      if (less && v > alpha && !stopped) v = same ? search(depth - 1, alpha, top, ply + 1) : -search(depth - 1, -top, -alpha, ply + 1);
      if (v > alpha && v < beta && !stopped) v = same ? search(depth - 1, alpha, beta, ply + 1) : -search(depth - 1, -beta, -alpha, ply + 1);
    }
    unmake(m, ply);
    if (stopped) return 0;
    if (v > best) { best = v; bestMove = m; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) { remember(ply, m); break; }
  }
  store(slot, depth, best, alpha0, beta, bestMove, !guessed);
  guessed = guessed || before;
  return best;
}

// ---------- Waiting turns on the real board ----------
let waitNodes = 0;
/** Would a wall on side `dir` of `dest` cut its area in two? */
function cuts(dest: number, dir: number) {
  const other = dest + DR[dir];
  toggleWall(dest, dir);
  flood(dest < LOW ? 1 << dest : 0, dest < LOW ? 0 : 1 << (dest - LOW));
  const joined = ((other < LOW ? ga >>> other : gb >>> (other - LOW)) & 1) === 1;
  toggleWall(dest, dir);
  return !joined;
}
/** How many turns `p` can pass in its closed land without losing a square, up to `goal` (a search with a budget). */
function countWaits(p: number, goal: number, ply: number, inside: (c: number) => boolean): number {
  if (goal <= 0 || ply >= MAX_PLY - 2 || waitNodes <= 0) return 0;
  const moves = moveBuf[ply];
  let count = 0, best = 0;
  for (let i = 0; i < pieceCount; i += 1) if (pPlayer[i] === p && inside(pCell[i])) count = pieceMoves(moves, count, i);
  for (let k = 0; k < count && waitNodes > 0; k += 1) {
    const m = moves[k];
    waitNodes -= 1;
    if (cuts((m >> 2) & 63, m & 3)) continue;
    side = p; make(m, ply);
    const n = 1 + countWaits(p, goal - 1, ply + 1, inside);
    unmake(m, ply);
    if (n > best) best = n;
    if (best >= goal) break;
  }
  return best;
}

/** Picks the real wall for a waiting turn: lose no square if possible, and keep the most waiting turns for later. */
function waitingMove(): number {
  const p = side;
  read();
  const own = p === 0 ? [ownA0, ownB0] : [ownA1, ownB1];
  const inside = (c: number) => ((c < LOW ? own[0] >>> c : own[1] >>> (c - LOW)) & 1) === 1;
  const moves = new Int32Array(MAX_MOVES);
  let count = 0;
  for (let i = 0; i < pieceCount; i += 1) if (pPlayer[i] === p && inside(pCell[i])) count = pieceMoves(moves, count, i);
  let best = -1, bestValue = -Infinity;
  const keep = correction[p];
  correction[p] = 0;
  for (let k = 0; k < count; k += 1) {
    make(moves[k], 0);
    side = p;
    read();
    const land = p === 0 ? land0 : land1, bound = p === 0 ? free0 : free1;
    waitNodes = Math.floor(60_000 / count);
    const left = countWaits(p, bound, 1, inside);
    side = p ^ 1;
    unmake(moves[k], 0);
    const value = land * 100 + left;
    if (value > bestValue) { bestValue = value; best = moves[k]; }
  }
  correction[p] = keep;
  return best;
}

// ---------- Public entry ----------
const cellOf = (p: Position) => p.row * N + p.col;
const posOf = (c: number): Position => ({ row: (c / N) | 0, col: c % N });
const keyOf = (p: Position) => `${p.row},${p.col}`;
const edgeKeyOf = (a: Position, b: Position) => { const x = keyOf(a), y = keyOf(b); return x < y ? `${x}|${y}` : `${y}|${x}`; };

function load(req: HellRequest) {
  variant = req.variant;
  wBase = ENGINE_WEIGHTS[variant].base; wSlope = ENGINE_WEIGHTS[variant].slope;
  occ.fill(-1); pCell.fill(-1);
  h1 = 0; h2 = variant; p0a = 0; p0b = 0; p1a = 0; p1b = 0;
  openRa = 0; openRb = 0; openDa = 0; openDb = 0;
  for (let c = 0; c < CELLS; c += 1) {
    if (c % N < N - 1) { if (c < LOW) openRa |= 1 << c; else openRb |= 1 << (c - LOW); }
    if (c < CELLS - N) { if (c < LOW) openDa |= 1 << c; else openDb |= 1 << (c - LOW); }
  }
  for (const key of req.walls) {
    const [a, b] = key.split('|').map((s) => { const [r, c] = s.split(',').map(Number); return r * N + c; });
    const lo = Math.min(a, b);
    toggleWall(lo, Math.abs(a - b) === 1 ? 1 : 2);
  }
  pieceCount = 0; pId.length = 0;
  for (const piece of req.pieces) {
    const i = pieceCount++;
    pCell[i] = cellOf(piece); pPlayer[i] = piece.player; pKind[i] = piece.kind === 'circle' ? 1 : 0; pId[i] = piece.id;
    occ[pCell[i]] = i; togglePiece(i, pCell[i]);
  }
  placeQueue = req.placeQueue.slice(); placeIdx = 0;
  firstMover = req.firstMover;
  side = req.toMove; spent0 = 0; spent1 = 0; passed = 0;
  if (side === 1) h1 ^= ZSIDE;
  correction[0] = 0; correction[1] = 0;
}

/** Compares the free waiting turns counted for the closed areas with what can really be played there. */
function correctWaits() {
  if (!allPlaced()) return;
  read();
  const bounds = [free0, free1], own = [[ownA0, ownB0], [ownA1, ownB1]], me = side;
  for (let p = 0; p < 2; p += 1) {
    if (bounds[p] <= 0) continue;
    waitNodes = 30_000;
    const [a, b] = own[p];
    correction[p] = bounds[p] - countWaits(p, bounds[p], 1, (c) => ((c < LOW ? a >>> c : b >>> (c - LOW)) & 1) === 1);
    side = me;
  }
}

/** Best action for the side to move, within `timeMs`. */
export function engineSearch(req: HellRequest): HellResult {
  if (!ttBits) resetTable();
  load(req);
  // A new game gets a new salt; within a game the table is worth keeping.
  if (req.seed !== undefined) salt = req.seed | 0;
  else if (req.placeQueue.length || req.walls.length < 2) salt = Math.floor(Math.random() * 0x7fffffff);
  generation = (generation + 1) & 255;
  nodes = 0; stopped = false;
  killers.fill(-1);
  const start = now();
  deadline = start + req.timeMs;
  nodeBudget = req.maxNodes ?? Infinity;
  correctWaits();
  if (read()) return null;

  const buf = moveBuf[0], scores = scoreBuf[0], me = side;
  let count = generate(buf);
  if (count === 1 && buf[0] === SKIP) return null;
  if (count > 1) {
    if (buf[count - 1] === WAIT) scores[count - 1] = glance(WAIT, 0, me);
    for (let k = buf[count - 1] === WAIT ? count - 2 : count - 1; k >= 0; k -= 1) scores[k] = glance(buf[k], 0, me);
    sortMoves(buf, scores, count);
  }
  read();
  const all = openCount <= ENGINE_TUNING.full && allPlaced();
  const cut = !all && count > ENGINE_TUNING.rootWidth;
  if (cut) count = ENGINE_TUNING.rootWidth;
  const list = Array.from(buf.subarray(0, count));
  let bestMove = list[0], bestScore = count > 1 ? scores[0] : 0, depthDone = 1;
  for (let depth = 2; depth <= 60 && count > 1; depth += 1) {
    guessed = false;
    let alpha = -Infinity, iterBest = -1, iterScore = -Infinity;
    const values: number[] = [];
    for (let k = 0; k < list.length; k += 1) {
      const m = list[k];
      if (m === WAIT) read();
      make(m, 0);
      const same = side === me;
      let v: number;
      if (k === 0) v = same ? search(depth - 1, -Infinity, Infinity, 1) : -search(depth - 1, -Infinity, Infinity, 1);
      else {
        const less = depth >= 4 && k >= 6 ? 1 : 0, top = alpha + 1e-3;
        v = same ? search(depth - 1 - less, alpha, top, 1) : -search(depth - 1 - less, -top, -alpha, 1);
        if (less && v > alpha && !stopped) v = same ? search(depth - 1, alpha, top, 1) : -search(depth - 1, -top, -alpha, 1);
        if (v > alpha && !stopped) v = same ? search(depth - 1, alpha, Infinity, 1) : -search(depth - 1, -Infinity, -alpha, 1);
      }
      unmake(m, 0);
      if (stopped) break;
      values.push(v);
      if (v > iterScore) { iterScore = v; iterBest = m; }
      if (v > alpha) alpha = v;
    }
    // A cut-short round still counts: its first move is the last round's best, so anything that beat it is better.
    if (iterBest >= 0) { bestMove = iterBest; bestScore = iterScore; }
    if (stopped) break;
    depthDone = depth;
    const order = list.map((m, i) => ({ m, s: m === iterBest ? Infinity : values[i] })).sort((x, y) => y.s - x.s);
    for (let i = 0; i < order.length; i += 1) list[i] = order[i].m;
    if (!guessed && !cut) break; // read to the end of the game
    if (now() - start > req.timeMs * 0.7) break; // the next round would barely start
  }
  if (bestMove === WAIT) bestMove = waitingMove();
  return resultOf(bestMove, { depth: depthDone, score: bestScore, nodes });
}

function resultOf(bestMove: number, result: { depth: number; score: number; nodes: number }): HellResult {
  if (bestMove < 0) return null;
  if (bestMove & PLACE) {
    const kind: PieceKind | undefined = variant === 2 ? 'square' : undefined;
    return { type: 'place', position: posOf(bestMove & 63), ...(kind ? { kind } : {}), ...result };
  }
  const i = bestMove >> 8, dest = (bestMove >> 2) & 63, dir = bestMove & 3;
  const from = posOf(pCell[i]), to = posOf(dest);
  const steps = Math.abs(from.row - to.row) + Math.abs(from.col - to.col);
  const move: MoveOption = { pieceId: pId[i], from, to, distance: Math.min(steps, 2) as 0 | 1 | 2 };
  return { type: 'move', move, wall: edgeKeyOf(to, posOf(dest + DR[dir])), direction: DIR_NAMES[dir], ...result };
}

/** Features of a position for fitting the evaluation (scripts/wallgo-engine/fit.ts); null when it is finished. */
export function positionFeatures(req: HellRequest): { features: number[]; open: number } | null {
  load(req);
  if (read()) return null;
  readFeatures();
  return { features: Array.from(features), open: openCount };
}

/** Every turn in the open area as [from, to, wall side], for checking the generator against the rules (tests). */
export function openTurns(req: HellRequest): [number, number, number][] {
  load(req);
  read();
  const out = new Int32Array(MAX_MOVES), count = generate(out);
  return Array.from(out.subarray(0, count)).filter((m) => m < PLACE).map((m) => [pCell[m >> 8], (m >> 2) & 63, m & 3]);
}
