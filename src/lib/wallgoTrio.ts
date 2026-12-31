// 벽바둑 / 벽바둑 II three-player "어려움" engine.
//
// Every seat is read as playing for its own win: at each turn of the look-ahead the mover picks what raises its own
// chance the most, whoever loses by it. Nobody is singled out — the engine is not told which seat is a person, and it
// never counts two rivals as one side.
//
// The budget is a number of positions, not a time, so it plays the same on every device.
// This file has no runtime imports, so a Node script can load it directly.
import type { Direction, MoveOption, Piece, PlayerId, Position, Variant } from './wallgo';

const N = 7, CELLS = 49;
const STEP = [-N, 1, N, -1]; // up, right, down, left
const NAMES: Direction[] = ['up', 'right', 'down', 'left'];
// A set of squares is two words: rows 0–3 (28 bits) and rows 4–6 (21 bits).
const LOW = 28, ALL_A = (1 << 28) - 1, ALL_B = (1 << 21) - 1;

export const TRIO_TUNING = { widths: [18, 9, 7, 5, 4, 3, 3, 3], budget: 5_000, noise: 0.3 };
const SURE = 0.9;
/** What a seat's chance is read from: value = base + slope × (share of the board still open). */
export const TRIO_WEIGHTS: Record<Variant, { base: number[]; slope: number[] }> = {
  1: { base: [0.871, 0.765, 0.404, 0.093, -0.703, 2.916, -0.122], slope: [-0.91, -0.716, -0.364, -0.064, 0.423, -2.262, 0.194] },
  2: { base: [1.059, 0.817, 0.567, 0.207, -0.059, 2.459, -0.358], slope: [-1.178, -0.766, -0.546, -0.211, -0.306, -1.556, 0.422] },
};
const FEATURES = 7; // closed land, squares reached first, shared squares, ways out, stuck pieces, wall break in hand, to move

export type TrioRequest = { variant: Variant; pieces: Piece[]; walls: Iterable<string>; toMove: PlayerId; breaks: readonly boolean[] };
export type TrioResult = { move: MoveOption; wall: string; direction: Direction; share: number; depth: number; looked: number } | null;

// ---------- Position ----------
let rightA = 0, rightB = 0, downA = 0, downB = 0; // squares with a free way to the right / down
const manA = new Int32Array(3), manB = new Int32Array(3); // where each seat's pieces stand
const at = new Int8Array(6), who = new Int8Array(6), round = new Int8Array(6), held = new Int8Array(3);
const taken = new Int8Array(CELLS);
let men = 0, variant: Variant = 1, looked = 0;

const pop = (x: number) => {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};
const bit = (a: number, b: number, c: number) => (c < LOW ? a >>> c : b >>> (c - LOW)) & 1;
/** Is there no wall (or board edge) on side `d` of `c`? */
function open(c: number, d: number): boolean {
  if (d === 1) return bit(rightA, rightB, c) === 1;
  if (d === 2) return bit(downA, downB, c) === 1;
  if (d === 3) return c % N > 0 && bit(rightA, rightB, c - 1) === 1;
  return c >= N && bit(downA, downB, c - N) === 1;
}
const onBoard = (c: number, d: number) => (d === 0 ? c >= N : d === 2 ? c < CELLS - N : d === 1 ? c % N < N - 1 : c % N > 0);
function flipWall(cell: number, d: number) {
  const c = d === 3 ? cell - 1 : d === 0 ? cell - N : cell;
  if (d === 0 || d === 2) { if (c < LOW) downA ^= 1 << c; else downB ^= 1 << (c - LOW); } else if (c < LOW) rightA ^= 1 << c; else rightB ^= 1 << (c - LOW);
}
function shift(i: number, to: number) {
  const p = who[i], from = at[i];
  if (from < LOW) manA[p] ^= 1 << from; else manB[p] ^= 1 << (from - LOW);
  if (to < LOW) manA[p] ^= 1 << to; else manB[p] ^= 1 << (to - LOW);
  taken[from] = 0; taken[to] = 1; at[i] = to;
}

let ga = 0, gb = 0;
/** The squares of a set and everything one step away from it. */
function grow(a: number, b: number) {
  const da = a & downA, db = b & downB;
  ga = a | ((a & rightA) << 1) | ((a >>> 1) & rightA) | ((da << 7) & ALL_A) | (((a >>> 7) | ((b & 0x7f) << 21)) & downA);
  gb = b | ((b & rightB) << 1) | ((b >>> 1) & rightB) | (da >>> 21) | ((db << 7) & ALL_B) | ((b >>> 7) & downB);
}
/** Everything connected to a set (walls stop it, pieces do not). */
function flood(a: number, b: number) {
  for (;;) { grow(a, b); if (ga === a && gb === b) return; a = ga; b = gb; }
}
function largest(p: number, ownA: number, ownB: number) {
  let best = 0;
  for (let i = 0; i < men; i += 1) {
    const c = at[i];
    if (who[i] !== p || !bit(ownA, ownB, c)) continue;
    flood(c < LOW ? 1 << c : 0, c < LOW ? 0 : 1 << (c - LOW));
    best = Math.max(best, pop(ga) + pop(gb));
  }
  return best;
}

// ---------- Judging ----------
export const trioFeatures = new Float64Array(3 * FEATURES);
const landA = new Int32Array(3), landB = new Int32Array(3), edgeA = new Int32Array(3), edgeB = new Int32Array(3);
const share = new Float64Array(3), force = new Float64Array(3), closed = new Float64Array(3);
let openShare = 0;

/** Fills trioFeatures; true (and `share`) when the game is over. */
function read(toMove: number): boolean {
  for (let p = 0; p < 3; p += 1) { flood(manA[p], manB[p]); edgeA[p] = ga; edgeB[p] = gb; }
  let openA = (edgeA[0] & edgeA[1]) | (edgeA[0] & edgeA[2]) | (edgeA[1] & edgeA[2]), openB = (edgeB[0] & edgeB[1]) | (edgeB[0] & edgeB[2]) | (edgeB[1] & edgeB[2]);
  closed.fill(0);
  const allA = manA[0] | manA[1] | manA[2], allB = manB[0] | manB[1] | manB[2];
  if (openA | openB) {
    // Shared areas where nobody can take a step are settled: each piece there keeps its own square.
    grow(openA & ~allA, openB & ~allB);
    const ma = ga & allA & openA, mb = gb & allB & openB;
    if (ma !== (allA & openA) || mb !== (allB & openB)) {
      flood(ma, mb);
      const fa = openA & ~ga, fb = openB & ~gb;
      if (fa | fb) { for (let p = 0; p < 3; p += 1) closed[p] += pop(fa & manA[p]) + pop(fb & manB[p]); openA &= ~fa; openB &= ~fb; }
    }
  }
  const openCount = pop(openA) + pop(openB);
  openShare = openCount / CELLS;
  for (let p = 0; p < 3; p += 1) {
    const q = (p + 1) % 3, r = (p + 2) % 3;
    landA[p] = edgeA[p] & ~(edgeA[q] | edgeA[r]); landB[p] = edgeB[p] & ~(edgeB[q] | edgeB[r]);
    closed[p] += pop(landA[p]) + pop(landB[p]);
  }
  if (!openCount) {
    const best = Math.max(closed[0], closed[1], closed[2]);
    let top = 0, wide = 0;
    for (let p = 0; p < 3; p += 1) { force[p] = closed[p] < best ? 0 : variant === 2 ? Math.max(1, largest(p, landA[p], landB[p])) : 1; wide = Math.max(wide, force[p]); }
    for (let p = 0; p < 3; p += 1) if (force[p] === wide) top += 1;
    // A shared win is worth less than a win; more land than needed is a hair better.
    for (let p = 0; p < 3; p += 1) share[p] = (force[p] === wide ? 1 / top : 0) + (closed[p] - (closed[0] + closed[1] + closed[2]) / 3) * 0.002;
    return true;
  }
  // Who gets to the open squares first (pieces are in the way).
  const freeA = openA & ~allA, freeB = openB & ~allB;
  let restA = freeA, restB = freeB;
  for (let p = 0; p < 3; p += 1) {
    edgeA[p] = manA[p] & openA; edgeB[p] = manB[p] & openB;
    trioFeatures.fill(0, p * FEATURES, (p + 1) * FEATURES);
    trioFeatures[p * FEATURES] = closed[p]; trioFeatures[p * FEATURES + 1] = pop(edgeA[p]) + pop(edgeB[p]);
    trioFeatures[p * FEATURES + 5] = held[p]; trioFeatures[p * FEATURES + 6] = p === toMove ? 1 : 0;
  }
  while (restA | restB) {
    let doneA = 0, doneB = 0;
    for (let p = 0; p < 3; p += 1) { grow(edgeA[p], edgeB[p]); edgeA[p] = ga & restA; edgeB[p] = gb & restB; doneA |= edgeA[p]; doneB |= edgeB[p]; }
    if (!(doneA | doneB)) break;
    for (let p = 0; p < 3; p += 1) {
      const q = (p + 1) % 3, r = (p + 2) % 3;
      const n = pop(edgeA[p] & ~(edgeA[q] | edgeA[r])) + pop(edgeB[p] & ~(edgeB[q] | edgeB[r]));
      trioFeatures[p * FEATURES + 1] += n; trioFeatures[p * FEATURES + 2] += pop(edgeA[p]) + pop(edgeB[p]) - n;
    }
    restA &= ~doneA; restB &= ~doneB;
  }
  for (let i = 0; i < men; i += 1) {
    const c = at[i];
    if (!bit(openA, openB, c)) continue;
    let ways = 0;
    for (let d = 0; d < 4; d += 1) if (open(c, d) && !taken[c + STEP[d]]) ways += 1;
    trioFeatures[who[i] * FEATURES + 3] += ways;
    if (ways === 0) trioFeatures[who[i] * FEATURES + 4] += 1;
  }
  return false;
}
let base = TRIO_WEIGHTS[1].base, slope = TRIO_WEIGHTS[1].slope;
/** Each seat's chance to win here, in `share`. */
function judge(toMove: number) {
  looked += 1;
  if (read(toMove)) return;
  let sum = 0;
  for (let p = 0; p < 3; p += 1) {
    let v = 0;
    for (let k = 0; k < FEATURES; k += 1) v += trioFeatures[p * FEATURES + k] * (base[k] + slope[k] * openShare);
    force[p] = Math.exp(v); sum += force[p];
  }
  for (let p = 0; p < 3; p += 1) share[p] = force[p] / sum;
}

// ---------- Turns ----------
// piece, square, wall side, and the side of a square whose wall is broken (0 = none): piece | to << 3 | wall << 9 | broken << 11 (1 + square × 4 + side)
const MAX = 1200, DEEP = 10;
const lists = Array.from({ length: DEEP }, () => new Int32Array(MAX)), ranks = Array.from({ length: DEEP }, () => new Float64Array(MAX));
const seen = new Int32Array(CELLS);
let stamp = 0;

function addWalls(out: Int32Array, n: number, i: number, to: number, broken: number) {
  if (seen[to] === stamp) return n;
  seen[to] = stamp;
  for (let d = 0; d < 4; d += 1) if (open(to, d)) out[n++] = i | (to << 3) | (d << 9) | (broken << 11);
  return n;
}
/** Every turn of seat `p`, as in getMoveOptions + getWallOptions (wallgo.ts). */
function generate(out: Int32Array, p: number): number {
  let n = 0;
  for (let i = 0; i < men; i += 1) {
    if (who[i] !== p) continue;
    const from = at[i];
    if (variant === 1) {
      for (let k = -1; k < 4; k += 1) {
        if (k >= 0 && (!held[p] || !onBoard(from, k) || open(from, k))) continue;
        if (k >= 0) flipWall(from, k);
        const broken = k < 0 ? 0 : 1 + from * 4 + k;
        stamp += 1;
        let any = false;
        for (let d = 0; d < 4; d += 1) {
          const one = from + STEP[d];
          if (!open(from, d) || taken[one]) continue;
          any = true;
          n = addWalls(out, n, i, one, broken);
          for (let e = 0; e < 4; e += 1) { const two = one + STEP[e]; if (open(one, e) && two !== from && !taken[two]) n = addWalls(out, n, i, two, broken); }
        }
        if (any) n = addWalls(out, n, i, from, broken);
        if (k >= 0) flipWall(from, k);
      }
    } else {
      stamp += 1;
      const start = n;
      for (let d = 0; d < 4; d += 1) {
        if (!onBoard(from, d)) continue;
        const one = from + STEP[d], first = !open(from, d);
        if (taken[one] || (first && !held[p])) continue;
        const b1 = first ? 1 + from * 4 + d : 0;
        n = walk2(out, n, start, i, one, b1);
        for (let e = 0; e < 4; e += 1) {
          if (round[i] ? (e & 1) === (d & 1) : e !== d) continue;
          if (!onBoard(one, e)) continue;
          const two = one + STEP[e], second = !open(one, e);
          if (taken[two] || (second && (first || !held[p]))) continue;
          n = walk2(out, n, start, i, two, second ? 1 + one * 4 + e : b1);
        }
      }
    }
  }
  return n;
}
/** 벽바둑 II: the same square by the same broken wall counts once. */
function walk2(out: Int32Array, n: number, start: number, i: number, to: number, broken: number) {
  const same = i | (to << 3) | (broken << 11), mask = ~(3 << 9);
  for (let k = start; k < n; k += 1) if ((out[k] & mask) === same) return n;
  if (broken) flipWall((broken - 1) >> 2, (broken - 1) & 3);
  for (let d = 0; d < 4; d += 1) if (open(to, d)) out[n++] = same | (d << 9);
  if (broken) flipWall((broken - 1) >> 2, (broken - 1) & 3);
  return n;
}
/** Plays a turn; returns the square the piece came from. */
function make(m: number) {
  const i = m & 7, to = (m >> 3) & 63, broken = m >> 11, from = at[i];
  if (broken) { flipWall((broken - 1) >> 2, (broken - 1) & 3); held[who[i]] = 0; }
  if (to !== from) shift(i, to);
  flipWall(to, (m >> 9) & 3);
  return from;
}
function unmake(m: number, from: number) {
  const i = m & 7, to = (m >> 3) & 63, broken = m >> 11;
  flipWall(to, (m >> 9) & 3);
  if (to !== from) shift(i, from);
  if (broken) { flipWall((broken - 1) >> 2, (broken - 1) & 3); held[who[i]] = 1; }
}

/** Orders the turns of `p` by its chance right after them, the best `keep` first. */
function rankMoves(moves: Int32Array, rank: Float64Array, n: number, p: number, keep: number) {
  for (let k = 0; k < n; k += 1) {
    const from = make(moves[k]);
    judge((p + 1) % 3);
    rank[k] = share[p];
    unmake(moves[k], from);
  }
  const top = Math.min(keep, n);
  for (let i = 0; i < top; i += 1) {
    let b = i;
    for (let j = i + 1; j < n; j += 1) if (rank[j] > rank[b]) b = j;
    if (b !== i) { const m = moves[i], r = rank[i]; moves[i] = moves[b]; rank[i] = rank[b]; moves[b] = m; rank[b] = r; }
  }
  return top;
}
/** Each seat's chance with `p` to move and `depth` turns read ahead, every seat playing for itself; left in `share`. */
function look(p: number, depth: number, ply: number, skipped: number, limit: number) {
  if (depth <= 0 || ply >= DEEP - 1 || looked > limit) { judge(p); return; }
  if (read(p)) return;
  const moves = lists[ply], rank = ranks[ply], n = generate(moves, p);
  if (!n) { if (skipped >= 2) judge(p); else look((p + 1) % 3, depth, ply + 1, skipped + 1, limit); return; }
  const top = rankMoves(moves, rank, n, p, depth === 1 ? 1 : TRIO_TUNING.widths[Math.min(ply + 1, TRIO_TUNING.widths.length - 1)]);
  let best = -Infinity, a = 0, b = 0, c = 0;
  for (let k = 0; k < top; k += 1) {
    const from = make(moves[k]);
    look((p + 1) % 3, depth - 1, ply + 1, 0, limit);
    unmake(moves[k], from);
    if (share[p] > best) { best = share[p]; a = share[0]; b = share[1]; c = share[2]; }
  }
  share[0] = a; share[1] = b; share[2] = c;
}

// ---------- Public entry ----------
const cellOf = (p: Position) => p.row * N + p.col;
const posOf = (c: number): Position => ({ row: Math.floor(c / N), col: c % N });
const wallKey = (c: number, d: number) => { const a = posOf(c), b = posOf(c + STEP[d]), x = `${a.row},${a.col}`, y = `${b.row},${b.col}`; return x < y ? `${x}|${y}` : `${y}|${x}`; };

function load(req: TrioRequest) {
  variant = req.variant; base = TRIO_WEIGHTS[variant].base; slope = TRIO_WEIGHTS[variant].slope;
  rightA = 0; rightB = 0; downA = 0; downB = 0; manA.fill(0); manB.fill(0); taken.fill(0);
  for (let c = 0; c < CELLS; c += 1) { if (onBoard(c, 1)) flipWall(c, 1); if (onBoard(c, 2)) flipWall(c, 2); }
  for (const key of req.walls) {
    const [a, b] = key.split('|').map((s) => { const [r, c] = s.split(',').map(Number); return r * N + c; });
    flipWall(Math.min(a, b), Math.abs(a - b) === 1 ? 1 : 2);
  }
  men = req.pieces.length;
  req.pieces.forEach((piece, i) => {
    const c = cellOf(piece);
    at[i] = c; who[i] = piece.player; round[i] = piece.kind === 'circle' ? 1 : 0; taken[c] = 1;
    if (c < LOW) manA[piece.player] |= 1 << c; else manB[piece.player] |= 1 << (c - LOW);
  });
  for (let p = 0; p < 3; p += 1) held[p] = req.breaks[p] ? 1 : 0;
}

/** The turn `toMove` plays; null when it has none. */
export function trioSearch(req: TrioRequest, random: () => number = Math.random, budget = TRIO_TUNING.budget, noise = TRIO_TUNING.noise): TrioResult {
  load(req);
  looked = 0;
  const p = req.toMove, moves = new Int32Array(MAX), rank = new Float64Array(MAX), n = generate(moves, p);
  if (!n) return null;
  const top = rankMoves(moves, rank, n, p, TRIO_TUNING.widths[0]);
  // Between plans that look about as good it picks by luck, so no game can be replayed; a win in sight is simply taken.
  const plans = Array.from({ length: top }, (_, k) => ({ m: moves[k], v: rank[k], luck: random() * noise }));
  const choose = () => {
    const sure = plans.reduce((a, b) => (b.v > a.v ? b : a));
    return sure.v > SURE ? sure : plans.reduce((a, b) => (b.v + b.luck > a.v + a.luck ? b : a));
  };
  let best = choose(), reached = 1;
  for (let depth = 2; depth <= 9; depth += 1) {
    const values: number[] = [];
    for (const plan of plans) {
      if (looked > budget) break;
      const from = make(plan.m);
      look((p + 1) % 3, depth - 1, 0, 0, budget * 1.2);
      unmake(plan.m, from);
      values.push(share[p]);
    }
    if (values.length < plans.length) break; // an unfinished round compares unequal readings
    plans.forEach((plan, k) => { plan.v = values[k]; });
    best = choose(); reached = depth;
    if (looked > budget * 0.4) break; // the next round would not finish
  }
  const i = best.m & 7, to = (best.m >> 3) & 63, d = (best.m >> 9) & 3, broken = best.m >> 11, from = posOf(at[i]), goal = posOf(to);
  const steps = Math.min(2, Math.abs(from.row - goal.row) + Math.abs(from.col - goal.col)) as 0 | 1 | 2;
  return {
    move: { pieceId: req.pieces[i].id, from, to: goal, distance: steps, ...(broken ? { brokenWall: wallKey((broken - 1) >> 2, (broken - 1) & 3) } : {}) },
    wall: wallKey(to, d), direction: NAMES[d], share: best.v, depth: reached, looked,
  };
}
/** Every turn of `toMove` as text, for checking the generator against the rules (tests). */
export function trioTurns(req: TrioRequest): string[] {
  load(req);
  const out = new Int32Array(MAX), n = generate(out, req.toMove);
  return Array.from(out.subarray(0, n), (m) => { const to = (m >> 3) & 63, b = m >> 11; return `${req.pieces[m & 7].id} ${to} ${wallKey(to, (m >> 9) & 3)} ${b ? wallKey((b - 1) >> 2, (b - 1) & 3) : ''}`; });
}
/** Features of a position and each seat's chance after `depth` turns of reading, for fitting and tests. */
export function trioRead(req: TrioRequest, depth = 0): { features: number[]; open: number; over: boolean; share: number[] } {
  load(req);
  const over = read(req.toMove), seen = Array.from(trioFeatures), left = openShare;
  looked = 0;
  look(req.toMove, depth, 0, 0, Infinity);
  return { features: seen, open: left, over, share: Array.from(share) };
}
