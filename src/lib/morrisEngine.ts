// 나인 멘스 모리스 "어려움" engine: iterative-deepening search on bitboards with a table of positions already read.
// It reads only what is on the table (the board, the pieces in hand and the quiet-turn count), which both players see.
//
// The budget is a number of positions, not a time, so it plays the same on every device.
// This file has no runtime imports, so a Node script can load it directly.
import type { Move, MorrisState } from './morris';

const POINTS = 24, FULL = (1 << POINTS) - 1;
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23],
];
const LINE_MASK = LINES.map((line) => line.reduce((mask, i) => mask | (1 << i), 0));
/** The two lines through every point, without the point itself. */
const PARTNERS = Array.from({ length: POINTS }, (_, i) => LINE_MASK.filter((mask) => mask & (1 << i)).map((mask) => mask & ~(1 << i)));
const NEXT = (() => {
  const next = new Int32Array(POINTS);
  for (const [a, b, c] of LINES) { next[a] |= 1 << b; next[b] |= (1 << a) | (1 << c); next[c] |= 1 << b; }
  return next;
})();
const CROSSINGS = NEXT.reduce((mask, near, i) => (count(near) === 4 ? mask | (1 << i) : mask), 0);
const CORNERS = NEXT.reduce((mask, near, i) => (count(near) === 2 ? mask | (1 << i) : mask), 0);

function count(x: number) {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}
const lowest = (x: number) => 31 - Math.clz32(x & -x);

const STALL_END = 20; // STALL_TURNS each
const WIN = 100_000, MAX_PLY = 40, MAX_MOVES = 640;

// ---------- Position ----------
const men = new Int32Array(2), hand = new Int32Array(2);
let side = 0, stall = 0;
let nodes = 0, budget = 0, stopped = false, salt = 0;

let seed = 0x2545f491;
const draw = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const zobrist = () => Int32Array.from({ length: 2 * POINTS + 20 + 32 + 1 }, draw); // men, hands, quiet turns, side
const Z1 = zobrist(), Z2 = zobrist();
const keyOf = (z: Int32Array) => {
  let h = z[2 * POINTS + hand[0]] ^ z[2 * POINTS + 10 + hand[1]] ^ z[2 * POINTS + 20 + stall];
  if (side) h ^= z[2 * POINTS + 52];
  for (let p = 0; p < 2; p += 1) for (let m = men[p]; m; m &= m - 1) h ^= z[p * POINTS + lowest(m)];
  return h;
};
const TABLE = 1 << 17;
let tableA = new Int32Array(0), tableB = new Int32Array(0), tableMove = new Int32Array(0), tableValue = new Float64Array(0), tableInfo = new Int16Array(0); // depth × 4 + kind

const inLine = (own: number, at: number) => PARTNERS[at].some((pair) => (own & pair) === pair);
function milled(own: number) { let out = 0; for (const line of LINE_MASK) if ((own & line) === line) out |= line; return out; }

// A move: from (31 = from the hand), to, removed (31 = none).
const NONE = 31;
const pack = (from: number, to: number, gone: number) => from | (to << 5) | (gone << 10);
const lists = Array.from({ length: MAX_PLY + 1 }, () => new Int32Array(MAX_MOVES));
const ranks = Array.from({ length: MAX_PLY + 1 }, () => new Int32Array(MAX_MOVES));

function generate(out: Int32Array): number {
  const own = men[side], foe = men[side ^ 1], free = FULL & ~(own | foe);
  let n = 0, prey = -1;
  const add = (from: number, to: number) => {
    if (!inLine(from === NONE ? own : own & ~(1 << from), to)) { out[n++] = pack(from, to, NONE); return; }
    if (prey < 0) prey = foe & ~milled(foe);
    if (!prey) { out[n++] = pack(from, to, NONE); return; }
    for (let m = prey; m; m &= m - 1) out[n++] = pack(from, to, lowest(m));
  };
  if (hand[side] > 0) for (let m = free; m; m &= m - 1) add(NONE, lowest(m));
  else {
    const flies = count(own) === 3;
    for (let m = own; m; m &= m - 1) { const from = lowest(m); for (let t = flies ? free : free & NEXT[from]; t; t &= t - 1) add(from, lowest(t)); }
  }
  return n;
}
const isLow = () => (hand[0] === 0 && count(men[0]) === 3) || (hand[1] === 0 && count(men[1]) === 3);
function make(move: number) {
  const from = move & 31, to = (move >> 5) & 31, gone = move >> 10;
  if (from === NONE) hand[side] -= 1; else men[side] &= ~(1 << from);
  men[side] |= 1 << to;
  if (gone !== NONE) men[side ^ 1] &= ~(1 << gone);
  stall = gone === NONE && isLow() ? stall + 1 : 0;
  side ^= 1;
}
function unmake(move: number, before: number) {
  const from = move & 31, to = (move >> 5) & 31, gone = move >> 10;
  side ^= 1;
  if (gone !== NONE) men[side ^ 1] |= 1 << gone;
  men[side] &= ~(1 << to);
  if (from === NONE) hand[side] += 1; else men[side] |= 1 << from;
  stall = before;
}

// ---------- Judging ----------
export const MORRIS_WEIGHTS = { piece: 100, line: 7, ready: 16, mill: 9, swing: 26, room: 2.4, stuck: 7, crossing: 5, corner: -2, turn: 4 };
/** What `p` has on the board, apart from the number of pieces. */
function shape(p: number): number {
  const W = MORRIS_WEIGHTS, own = men[p], foe = men[p ^ 1], free = FULL & ~(own | foe), placing = hand[p] > 0;
  const flies = !placing && count(own) === 3;
  let score = 0;
  for (let m = own; m; m &= m - 1) { const near = NEXT[lowest(m)] & free; score += count(near) * W.room; if (!near && !flies) score -= W.stuck; }
  for (const line of LINE_MASK) {
    const mine = own & line;
    if (mine === line) {
      score += W.mill;
      if (placing || flies) continue;
      // A mill that can step out of the line and back in takes a piece every other turn, unless the gap can be filled.
      for (let m = line; m; m &= m - 1) {
        const at = lowest(m);
        if ((NEXT[at] & free & ~line) && !(NEXT[at] & foe)) { score += W.swing; break; }
      }
    } else if (count(mine) === 2 && !(foe & line)) {
      const gap = line & ~mine;
      score += W.line;
      if (placing || flies || (NEXT[lowest(gap)] & own & ~line)) score += W.ready;
    }
  }
  score += count(own & CROSSINGS) * W.crossing + count(own & CORNERS) * W.corner;
  return flies ? score * 0.6 : score;
}
function judge(): number {
  const W = MORRIS_WEIGHTS, me = side, you = side ^ 1;
  const lead = count(men[me]) + hand[me] - count(men[you]) - hand[you];
  let score = lead * W.piece + shape(me) - shape(you) + W.turn;
  // Once somebody is down to three, the quiet turns run out for the side with fewer pieces.
  if (lead && isLow()) score += lead * stall * 6;
  // A small fixed difference per position, so equal plans vary from game to game.
  score += ((Math.imul(keyOf(Z1) ^ salt, 0x2c1b3c6d) >>> 16) / 65536 - 0.5) * 6;
  return score;
}

/** The result if the round is over for the side to move, else null. */
function settled(ply: number): number | null {
  if (count(men[side]) + hand[side] < 3) return -WIN + ply;
  if (count(men[side ^ 1]) + hand[side ^ 1] < 3) return WIN - ply;
  if (stall >= STALL_END) { const lead = count(men[side]) + hand[side] - count(men[side ^ 1]) - hand[side ^ 1]; return lead > 0 ? WIN - ply : lead < 0 ? -WIN + ply : 0; }
  return null;
}

const history = new Int32Array(2 * 32 * 32);
function search(depth: number, floor: number, ceiling: number, ply: number): number {
  nodes += 1;
  if (nodes > budget) { stopped = true; return 0; }
  const over = settled(ply);
  if (over !== null) return over;
  const a = keyOf(Z1), b = keyOf(Z2), slot = a & (TABLE - 1);
  let hint = -1;
  if (tableA[slot] === a && tableB[slot] === b && tableInfo[slot]) {
    hint = tableMove[slot];
    const v = tableValue[slot], kind = tableInfo[slot] & 3;
    if (tableInfo[slot] >> 2 >= depth && (kind === 1 || (kind === 2 && v >= ceiling) || (kind === 3 && v <= floor))) return v;
  }
  const moves = lists[ply], rank = ranks[ply], n = generate(moves);
  if (!n) return -WIN + ply; // no way to move
  let quiet = false;
  if (depth <= 0) {
    // Finish the captures on the board before judging it.
    const still = judge();
    if (still >= ceiling || ply >= MAX_PLY || depth <= -4) return still;
    quiet = true;
  }
  for (let i = 0; i < n; i += 1) {
    const m = moves[i], gone = m >> 10;
    rank[i] = m === hint ? 1 << 30 : (gone !== NONE ? 1 << 28 : 0) + history[(side << 10) | (m & 1023)];
  }
  let best = quiet ? judge() : -Infinity, bestMove = -1, low = Math.max(floor, best);
  const before = stall;
  for (let i = 0; i < n; i += 1) {
    let top = i;
    for (let j = i + 1; j < n; j += 1) if (rank[j] > rank[top]) top = j;
    const m = moves[top];
    if (top !== i) { moves[top] = moves[i]; rank[top] = rank[i]; moves[i] = m; }
    if (quiet && m >> 10 === NONE) { if (m === hint) continue; break; }
    make(m);
    let v: number;
    if (i === 0 || quiet) v = -search(depth - 1, -ceiling, -low, ply + 1);
    else {
      const less = depth >= 3 && i >= 6 && m >> 10 === NONE ? 1 : 0;
      v = -search(depth - 1 - less, -low - 1e-3, -low, ply + 1);
      if (v > low && !stopped && (less || v < ceiling)) v = -search(depth - 1, -ceiling, -low, ply + 1);
    }
    unmake(m, before);
    if (stopped) return 0;
    if (v > best) { best = v; bestMove = m; }
    if (v > low) low = v;
    if (low >= ceiling) { if (m >> 10 === NONE) history[(side << 10) | (m & 1023)] += depth * depth; break; }
  }
  if (!quiet) {
    tableA[slot] = a; tableB[slot] = b; tableMove[slot] = bestMove; tableValue[slot] = best;
    tableInfo[slot] = depth * 4 + (best <= floor ? 3 : best >= ceiling ? 2 : 1);
  }
  return best;
}

export type MorrisRead = { move: Move; score: number; depth: number; nodes: number };

/** The best move it finds within `limit` positions; null when the side to move has none. */
export function readMorris(s: MorrisState, limit: number, random: () => number = Math.random): MorrisRead | null {
  men[0] = 0; men[1] = 0;
  s.board.forEach((c, i) => { if (c !== null) men[c] |= 1 << i; });
  hand[0] = s.hand[0]; hand[1] = s.hand[1]; side = s.turn; stall = s.stall;
  nodes = 0; budget = Infinity; stopped = false; salt = Math.floor(random() * 0x7fffffff);
  if (!tableA.length) { tableA = new Int32Array(TABLE); tableB = new Int32Array(TABLE); tableMove = new Int32Array(TABLE); tableValue = new Float64Array(TABLE); tableInfo = new Int16Array(TABLE); }
  tableInfo.fill(0); history.fill(0);
  const buffer = new Int32Array(MAX_MOVES), n = generate(buffer);
  if (!n) return null;
  let order = Array.from(buffer.subarray(0, n)), best = order[0], score = 0, reached = 0;
  budget = limit;
  for (let depth = 1; depth <= 30 && order.length > 1; depth += 1) {
    let low = -Infinity, top = -1;
    const values = new Map<number, number>();
    for (const m of order) {
      const before = stall;
      make(m);
      let v = top < 0 ? -search(depth - 1, -Infinity, Infinity, 1) : -search(depth - 1, -low - 1e-3, -low, 1);
      if (top >= 0 && v > low && !stopped) v = -search(depth - 1, -Infinity, -low, 1);
      unmake(m, before);
      if (stopped) break;
      values.set(m, v);
      if (v > low) { low = v; top = m; }
    }
    // A cut-short round still counts: it starts with the last round's best move, so whatever beat that is better.
    if (top >= 0) { best = top; score = low; }
    if (stopped) break;
    reached = depth;
    order = order.slice().sort((x, y) => (x === top ? -1 : y === top ? 1 : values.get(y)! - values.get(x)!));
    if (Math.abs(score) > WIN - 100) break; // read to the end
  }
  const from = best & 31, gone = best >> 10;
  return { move: { from: from === NONE ? null : from, to: (best >> 5) & 31, remove: gone === NONE ? null : gone }, score, depth: reached, nodes };
}
