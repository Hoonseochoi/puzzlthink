// Blind Gomoku engine: principal-variation search on incrementally updated line patterns, with a search for wins by
// continuous fours at every node. Run inside a Web Worker by the game, and directly by scripts/blind-gomoku-arena.ts.
//
// What the AI knows: exactly what a player who watched the whole game knows — where each stone went and in
// which order. Owners are never read from the hidden face: black moves first, so the n-th stone played is
// black when n is odd. The hidden face hides nothing from someone who remembers the order; 매우 어려움 is the
// player who remembers all of it (the lower levels remember only the last few moves, see LEVELS).
// Pure TypeScript, so Node can run it straight from the source.

const N = 15;
const CELLS = N * N;
const DR = [0, 1, 1, 1];
const DC = [1, 0, 1, -1];

export interface HellPoint { row: number; col: number }
export interface HellResult extends HellPoint { kind: 'opening' | 'five' | 'block' | 'vcf' | 'vct' | 'search'; depth: number; nodes: number; ms: number; value: number }

// ---- Lines -----------------------------------------------------------------------------------------------
// The eight cells around a point on one of its four lines are a 16-bit key: 2 bits each, 0 empty, 1 black, 2 white, 3 off the board.
// LINKS[c * 32 + i]: point * 4 + line of every place that sees c; SHIFTS: where c sits in that key.
const LINKS = new Uint16Array(CELLS * 32);
const SHIFTS = new Uint8Array(CELLS * 32);
const LINK_COUNT = new Uint8Array(CELLS);
const EMPTY_KEY = new Uint16Array(CELLS * 4);
/** Points close enough to matter as a candidate: two steps in any direction, three along a line. */
const NEAR: Uint8Array[] = [];
for (let c = 0; c < CELLS; c += 1) {
  const r = Math.floor(c / N), col = c % N;
  let n = 0;
  for (let d = 0; d < 4; d += 1) {
    for (let k = 0; k < 8; k += 1) {
      const off = k < 4 ? k - 4 : k - 3;
      const rr = r + DR[d] * off, cc = col + DC[d] * off;
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) { EMPTY_KEY[c * 4 + d] |= 3 << (2 * k); continue; }
      LINKS[c * 32 + n] = (rr * N + cc) * 4 + d;
      SHIFTS[c * 32 + n] = 2 * (7 - k);
      n += 1;
    }
  }
  LINK_COUNT[c] = n;
  const near: number[] = [];
  for (let dr = -3; dr <= 3; dr += 1) for (let dc = -3; dc <= 3; dc += 1) {
    const rr = r + dr, cc = col + dc;
    if ((!dr && !dc) || rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
    if (Math.max(Math.abs(dr), Math.abs(dc)) <= 2 || !dr || !dc || Math.abs(dr) === Math.abs(dc)) near.push(rr * N + cc);
  }
  NEAR.push(Uint8Array.from(near));
}

// Line shapes, from the point of view of a stone placed in the middle of the key.
const FIVE = 7; // five or more in a row
const OPEN4 = 6; // two different points complete five
const FOUR = 5; // one point completes five
const OPEN3 = 4; // one more stone makes an open four
const THREE = 3; // one more stone makes a four
const OPEN2 = 2;
const TWO = 1;

/** SHAPE[side][key]. */
const SHAPE = [new Uint8Array(65536), new Uint8Array(65536)];
{
  const memo = new Int8Array(6561).fill(-1);
  const w = new Int8Array(9);
  w[4] = 1;
  const index = () => { let k = 0; for (let j = 0; j < 9; j += 1) if (j !== 4) k = k * 3 + w[j]; return k; };
  const isFive = () => {
    let run = 0;
    for (let j = 0; j < 9; j += 1) { run = w[j] === 1 ? run + 1 : 0; if (run >= 5) return true; }
    return false;
  };
  const classify = (): number => {
    const k = index();
    if (memo[k] >= 0) return memo[k];
    let result = 0;
    if (isFive()) result = FIVE;
    else {
      let ways = 0;
      for (let e = 0; e < 9; e += 1) if (w[e] === 0) { w[e] = 1; if (isFive()) ways += 1; w[e] = 0; }
      if (ways >= 2) result = OPEN4;
      else if (ways === 1) result = FOUR;
      else for (let e = 0; e < 9; e += 1) {
        if (w[e] !== 0) continue;
        w[e] = 1;
        const next = classify();
        w[e] = 0;
        result = Math.max(result, next === OPEN4 ? OPEN3 : next === FOUR ? THREE : next === OPEN3 ? OPEN2 : next === THREE ? TWO : 0);
      }
    }
    memo[k] = result;
    return result;
  };
  for (let key = 0; key < 65536; key += 1) for (let side = 0; side < 2; side += 1) {
    for (let k = 0; k < 8; k += 1) { const v = (key >> (2 * k)) & 3; w[k < 4 ? k : k + 1] = v === 0 ? 0 : v === side + 1 ? 1 : 2; }
    SHAPE[side][key] = classify();
  }
}

// What the four lines of a point add up to. Shapes are packed 3 bits a line (12 bits a point).
const P_FIVE = 9; // five
const P_WIN = 8; // open four or double four
const P_FOUR3 = 7; // four and open three
const P_FOUR2 = 6; // four with something else growing
const P_FOUR = 5;
const P_THREE33 = 4; // two open threes
const P_THREE2 = 3; // open three with something else growing
const P_THREE = 2;
const P_GROW = 1;
const KINDS = 10;
const POINT = new Uint8Array(4096);
const ORDER = new Int32Array(4096); // how good a point looks before searching
{
  const VAL = [0, 2, 9, 10, 60, 62, 900, 4000];
  const BONUS = [0, 4, 0, 30, 220, 0, 60, 500, 1500, 0];
  for (let i = 0; i < 4096; i += 1) {
    const n = [0, 0, 0, 0, 0, 0, 0, 0];
    let s = 0;
    for (let d = 0; d < 4; d += 1) { const k = (i >> (3 * d)) & 7; n[k] += 1; s += VAL[k]; }
    const small = n[OPEN2] + n[THREE];
    const p = n[FIVE] ? P_FIVE : n[OPEN4] || n[FOUR] >= 2 ? P_WIN : n[FOUR] && n[OPEN3] ? P_FOUR3 : n[FOUR] ? (small ? P_FOUR2 : P_FOUR)
      : n[OPEN3] >= 2 ? P_THREE33 : n[OPEN3] ? (small ? P_THREE2 : P_THREE) : small >= 2 ? P_GROW : 0;
    POINT[i] = p;
    ORDER[i] = s + BONUS[p];
  }
}

// ---- Evaluation ------------------------------------------------------------------------------------------
// The sum over the empty points of what each of their lines, and each point as a whole, is worth to the side to move.
const LINE_VALUE = [new Int16Array(65536), new Int16Array(65536)]; // [side to move][key]
const POINT_VALUE = [new Int16Array(KINDS * KINDS), new Int16Array(KINDS * KINDS)]; // [side to move][black's kind * KINDS + white's]
const swapKey = (key: number) => { const a = key & 0x5555, b = (key >> 1) & 0x5555; const wall = a & b; return ((b & ~wall) | ((a & ~wall) << 1) | wall | (wall << 1)) & 0xffff; };
{
  // Rows: the shape for the side to move; columns: for the other side. Fitted to the results of the engine's own games,
  // half and half with the values it began with.
  const LINE = [
    0, -2, -4, -7, -17, -25, -71, 0,
    3, 1, -3, -4, -18, -40, -51, 2,
    7, 4, 4, -4, 4, -13, -26, 4,
    10, 7, 11, 2, -3, -49, -32, 6,
    29, 21, 7, 14, 16, 25, -13, 17,
    32, 33, 31, 33, -11, 41, -12, 18,
    60, 59, 57, 56, 50, 49, 30, 60,
    0, -1, -3, -4, -10, -11, -30, 0,
  ];
  const PAIR = [
    0, -10, -7, -24, -46, -1, -25, -77, -70, 0,
    7, -1, 8, -11, -20, 2, -30, -50, -51, 2,
    6, -4, 0, -19, -12, -9, -28, -48, -38, 0,
    23, 15, 28, 11, 16, 2, -15, -46, -3, 5,
    75, 66, 49, 6, 35, 46, 72, 22, 65, 80,
    6, -5, 13, 6, -4, 13, 1, -44, -25, 2,
    25, 25, 36, 30, -12, 17, 10, -15, -7, 12,
    154, 113, 164, 137, 120, 122, 130, 110, 113, 150,
    0, -1, 0, -2, -30, -1, -5, -40, -30, 0,
    0, -1, 0, -2, -30, -1, -5, -40, -30, 0,
  ];
  for (let key = 0; key < 65536; key += 1) LINE_VALUE[0][key] = LINE[SHAPE[0][key] * 8 + SHAPE[1][key]];
  for (let k = 0; k < KINDS * KINDS; k += 1) POINT_VALUE[0][k] = PAIR[k];
  for (let key = 0; key < 65536; key += 1) LINE_VALUE[1][key] = LINE_VALUE[0][swapKey(key)];
  for (let a = 0; a < KINDS; a += 1) for (let b = 0; b < KINDS; b += 1) POINT_VALUE[1][a * KINDS + b] = POINT_VALUE[0][b * KINDS + a];
}

export const WIN = 30_000;
const MOST = 20_000; // the evaluation stays well below a forced win
const TEMPO = 26; // having the move
const SURE = WIN - 500; // a score beyond this is a forced win
const INF = 32_000;
const MAX_PLY = 64;

const Z1 = new Int32Array(CELLS * 2 + 1);
const Z2 = new Int32Array(CELLS * 2 + 1);
{
  let s = 0x2545f491;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; };
  for (let i = 0; i < Z1.length; i += 1) { Z1[i] = rnd(); Z2[i] = rnd(); }
}
const SIDE = CELLS * 2;

const TT_BITS = 20;
const TT_MASK = (1 << TT_BITS) - 1;
const EXACT = 1;
const LOWER = 2;
const UPPER = 3;
const VCF_BITS = 17;
const VCF_MASK = (1 << VCF_BITS) - 1;

const LMR = new Uint8Array(64 * 64);
for (let d = 1; d < 64; d += 1) for (let m = 1; m < 64; m += 1) LMR[d * 64 + m] = Math.max(0, Math.round(0.35 + Math.log(d) * Math.log(m) / 1.9));

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export class HellEngine {
  board = new Uint8Array(CELLS); // 0 empty, 1 black, 2 white, 3 a stone whose side has been forgotten
  private key = new Uint16Array(CELLS * 4);
  shape = [new Uint16Array(CELLS), new Uint16Array(CELLS)]; // the four lines of each empty point, per side
  count = [new Int32Array(KINDS), new Int32Array(KINDS)]; // empty points of each kind, per side
  private near = new Uint8Array(CELLS);
  private value = [0, 0]; // evaluation for black / white to move
  private h1 = 0;
  private h2 = 0;
  stones = 0;
  nodes = 0;
  private deadline = Infinity;
  private stop = false;
  private ttKey = new Int32Array(1 << TT_BITS);
  private ttVal = new Int16Array(1 << TT_BITS);
  private ttInfo = new Uint8Array(1 << TT_BITS); // depth * 4 + flag
  private ttMove = new Uint8Array(1 << TT_BITS);
  private vcfKey = new Int32Array(1 << VCF_BITS);
  private vcfInfo = new Int16Array(1 << VCF_BITS); // plies to win, or -(depth searched) - 1
  private vcfFirst = new Uint8Array(1 << VCF_BITS);
  private vcfNodes = 0;
  private killers = new Int16Array((MAX_PLY + 8) * 2);
  private history = [new Int32Array(CELLS), new Int32Array(CELLS)];
  private list = new Int16Array((MAX_PLY + 80) * CELLS);
  private rank = new Int32Array((MAX_PLY + 80) * CELLS);
  random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.board.fill(0);
    this.key.set(EMPTY_KEY);
    this.near.fill(0);
    this.value[0] = this.value[1] = 0;
    this.h1 = this.h2 = 0;
    this.stones = 0;
    this.count[0].fill(0);
    this.count[1].fill(0);
    for (let c = 0; c < CELLS; c += 1) this.enter(c);
  }

  /** Works out an empty point from its keys and adds it to the sums. */
  private enter(c: number) {
    const key = this.key, i = c * 4;
    const k0 = key[i], k1 = key[i + 1], k2 = key[i + 2], k3 = key[i + 3];
    const S0 = SHAPE[0], S1 = SHAPE[1], V0 = LINE_VALUE[0], V1 = LINE_VALUE[1];
    const a = S0[k0] | (S0[k1] << 3) | (S0[k2] << 6) | (S0[k3] << 9);
    const b = S1[k0] | (S1[k1] << 3) | (S1[k2] << 6) | (S1[k3] << 9);
    this.shape[0][c] = a;
    this.shape[1][c] = b;
    this.count[0][POINT[a]] += 1;
    this.count[1][POINT[b]] += 1;
    const pair = POINT[a] * KINDS + POINT[b];
    this.value[0] += V0[k0] + V0[k1] + V0[k2] + V0[k3] + POINT_VALUE[0][pair];
    this.value[1] += V1[k0] + V1[k1] + V1[k2] + V1[k3] + POINT_VALUE[1][pair];
  }

  private leave(c: number) {
    const key = this.key, i = c * 4;
    const k0 = key[i], k1 = key[i + 1], k2 = key[i + 2], k3 = key[i + 3];
    const V0 = LINE_VALUE[0], V1 = LINE_VALUE[1];
    const a = POINT[this.shape[0][c]], b = POINT[this.shape[1][c]];
    this.count[0][a] -= 1;
    this.count[1][b] -= 1;
    this.value[0] -= V0[k0] + V0[k1] + V0[k2] + V0[k3] + POINT_VALUE[0][a * KINDS + b];
    this.value[1] -= V1[k0] + V1[k1] + V1[k2] + V1[k3] + POINT_VALUE[1][a * KINDS + b];
  }

  /** Adds `by` << shift to every key that sees c, and updates the points whose shapes change. */
  private touch(c: number, by: number) {
    const { key, board } = this;
    const S0 = SHAPE[0], S1 = SHAPE[1], V0 = LINE_VALUE[0], V1 = LINE_VALUE[1], P0 = POINT_VALUE[0], P1 = POINT_VALUE[1];
    const sh0 = this.shape[0], sh1 = this.shape[1], n0 = this.count[0], n1 = this.count[1];
    let v0 = this.value[0], v1 = this.value[1];
    const base = c * 32, end = base + LINK_COUNT[c];
    for (let i = base; i < end; i += 1) {
      const at = LINKS[i], old = key[at], next = old + (by << SHIFTS[i]);
      key[at] = next;
      const p = at >> 2;
      if (board[p] !== 0) continue;
      v0 += V0[next] - V0[old];
      v1 += V1[next] - V1[old];
      const a = S0[next], b = S1[next];
      if (a === S0[old] && b === S1[old]) continue;
      const bit = (at & 3) * 3, clear = ~(7 << bit);
      const a0 = POINT[sh0[p]], b0 = POINT[sh1[p]];
      const a1 = POINT[(sh0[p] = (sh0[p] & clear) | (a << bit))], b1 = POINT[(sh1[p] = (sh1[p] & clear) | (b << bit))];
      if (a0 !== a1) { n0[a0] -= 1; n0[a1] += 1; } else if (b0 === b1) continue;
      if (b0 !== b1) { n1[b0] -= 1; n1[b1] += 1; }
      v0 += P0[a1 * KINDS + b1] - P0[a0 * KINDS + b0];
      v1 += P1[a1 * KINDS + b1] - P1[a0 * KINDS + b0];
    }
    this.value[0] = v0;
    this.value[1] = v1;
  }

  place(c: number, p: number) {
    this.leave(c);
    this.board[c] = p;
    this.h1 ^= Z1[c * 2 + p - 1] ^ Z1[SIDE];
    this.h2 ^= Z2[c * 2 + p - 1] ^ Z2[SIDE];
    this.stones += 1;
    this.touch(c, p);
    const near = NEAR[c];
    for (let i = 0; i < near.length; i += 1) this.near[near[i]] += 1;
  }

  unplace(c: number) {
    const p = this.board[c];
    this.h1 ^= Z1[c * 2 + p - 1] ^ Z1[SIDE];
    this.h2 ^= Z2[c * 2 + p - 1] ^ Z2[SIDE];
    this.stones -= 1;
    this.touch(c, -p);
    this.board[c] = 0;
    this.enter(c);
    const near = NEAR[c];
    for (let i = 0; i < near.length; i += 1) this.near[near[i]] -= 1;
  }

  /** Sets up the position. A player with a short `memory` still sees the older stones, but no longer knows whose they are. */
  load(moves: HellPoint[], memory = Infinity) {
    this.reset();
    const known = Math.max(0, moves.length - memory);
    // The search table holds positions with every side known; a position with forgotten stones must not mix with them.
    if (known || this.forgot) this.ttInfo.fill(0);
    if (known || this.forgot) this.vcfInfo.fill(0);
    this.forgot = known > 0;
    moves.forEach((m, i) => {
      const c = m.row * N + m.col;
      if (i >= known) { this.place(c, i % 2 === 0 ? 1 : 2); return; } // owners from the order of play: black first
      // A forgotten stone: nothing can go there, but the lines through it are read as if it were still open, the way someone
      // who no longer knows whose it is keeps both possibilities in mind.
      this.leave(c);
      this.board[c] = 3;
      this.stones += 1;
      for (const n of NEAR[c]) this.near[n] += 1;
    });
  }
  private forgot = false;

  private pass() { this.h1 ^= Z1[SIDE]; this.h2 ^= Z2[SIDE]; }

  evaluate(s: number) { return Math.max(-MOST, Math.min(MOST, this.value[s - 1] + TEMPO)); }

  /** The first point where side `si` has the given kind. */
  private find(si: number, kind: number) {
    const sh = this.shape[si], board = this.board;
    for (let c = 0; c < CELLS; c += 1) if (board[c] === 0 && POINT[sh[c]] === kind) return c;
    return -1;
  }

  private tick() {
    if ((++this.nodes & 1023) === 0 && now() > this.deadline) this.stop = true;
    return this.stop;
  }

  // ---- Wins by continuous fours ----------------------------------------------------------------------------

  vcfMove = -1;
  /** Plies until `s`, to move, makes five by playing fours only; 0 when there is no such win within `depth` fours. */
  vcf(s: number, depth: number): number {
    const own = this.count[s - 1], opp = this.count[2 - s];
    if (own[P_FIVE]) { this.vcfMove = this.find(s - 1, P_FIVE); return 1; }
    const oppFives = opp[P_FIVE];
    if (oppFives > 1) return 0;
    if (!oppFives && own[P_WIN]) { this.vcfMove = this.find(s - 1, P_WIN); return 3; }
    if (depth <= 0 || own[P_FOUR] + own[P_FOUR2] + own[P_FOUR3] + own[P_WIN] === 0) return 0;
    if (this.tick() || ++this.vcfNodes > this.vcfLimit) return 0;
    const slot = this.h1 & VCF_MASK;
    if (this.vcfKey[slot] === this.h2) {
      const v = this.vcfInfo[slot];
      if (v > 0) { this.vcfMove = this.vcfFirst[slot]; return v; }
      if (v < 0 && -v - 1 >= depth) return 0;
    }
    const sh = this.shape[s - 1], board = this.board;
    let found = 0, first = -1;
    if (oppFives) {
      // The block has to be a four itself to keep the initiative.
      const c = this.find(2 - s, P_FIVE);
      if (POINT[sh[c]] >= P_FOUR) { found = this.fourThen(s, c, depth); first = c; }
    } else {
      for (let pass = 0; pass < 2 && !found; pass += 1) {
        for (let c = 0; c < CELLS && !found; c += 1) {
          if (board[c] !== 0) continue;
          const k = POINT[sh[c]];
          if (pass ? k === P_FOUR || k === P_FOUR2 : k === P_FOUR3) { found = this.fourThen(s, c, depth); first = c; }
        }
      }
    }
    if (this.stop || (!found && this.vcfNodes > this.vcfLimit)) return 0;
    this.vcfKey[slot] = this.h2;
    this.vcfInfo[slot] = found || -depth - 1;
    this.vcfFirst[slot] = first < 0 ? 0 : first;
    this.vcfMove = first;
    return found;
  }
  private vcfLimit = 0;
  private reads = true; // looks for wins by fours inside the search too

  private fourThen(s: number, c: number, depth: number): number {
    this.place(c, s);
    let found = 0;
    const fives = this.count[s - 1][P_FIVE];
    if (fives > 1 && !this.count[2 - s][P_FIVE]) found = 3;
    else if (fives && !this.count[2 - s][P_FIVE]) {
      const block = this.fiveNear(s - 1, c);
      this.place(block, 3 - s);
      const v = this.vcf(s, depth - 1);
      if (v) found = v + 2;
      this.unplace(block);
    }
    this.unplace(c);
    return found;
  }

  /** The point that completes the four just made at c. */
  private fiveNear(si: number, c: number) {
    const sh = this.shape[si], board = this.board;
    for (let i = c * 32, end = i + LINK_COUNT[c]; i < end; i += 1) { const p = LINKS[i] >> 2; if (board[p] === 0 && POINT[sh[p]] === P_FIVE) return p; }
    return this.find(si, P_FIVE);
  }

  private findVcf(s: number, depth: number, limit: number) {
    this.vcfNodes = 0;
    this.vcfLimit = limit;
    return this.vcf(s, depth);
  }

  // ---- Search ----------------------------------------------------------------------------------------------

  /** Fills the moves of this ply, best-looking first is left to `next`. When the other side threatens, only answers. */
  private generate(s: number, ply: number, ttMove: number): number {
    const base = ply * CELLS, { list, rank, board, near } = this;
    const own = this.shape[s - 1], opp = this.shape[2 - s], hist = this.history[s - 1];
    const threatened = this.count[2 - s][P_WIN] > 0;
    const k0 = this.killers[ply * 2], k1 = this.killers[ply * 2 + 1];
    let n = 0;
    for (let c = 0; c < CELLS; c += 1) {
      if (board[c] !== 0 || near[c] === 0) continue;
      const a = own[c], b = opp[c];
      if (threatened && POINT[a] < P_FOUR && POINT[b] < P_FOUR) continue;
      let r = ORDER[a] * 2 + ORDER[b];
      if (c === ttMove) r += 1 << 24;
      else if (c === k0) r += 160;
      else if (c === k1) r += 110;
      r = r * 64 + hist[c];
      list[base + n] = c;
      rank[base + n] = r;
      n += 1;
    }
    return n;
  }

  /** Moves the best remaining move of the ply to place i. */
  private next(base: number, i: number, n: number) {
    const { list, rank } = this;
    let b = base + i;
    for (let j = b + 1; j < base + n; j += 1) if (rank[j] > rank[b]) b = j;
    const m = list[b], r = rank[b];
    list[b] = list[base + i]; rank[b] = rank[base + i];
    list[base + i] = m; rank[base + i] = r;
    return m;
  }

  private search(s: number, depth: number, alpha: number, beta: number, ply: number, canPass: boolean): number {
    const si = s - 1, oi = 2 - s, o = 3 - s;
    const own = this.count[si], opp = this.count[oi];
    if (own[P_FIVE]) return WIN - ply - 1;
    if (this.stones >= CELLS) return 0;
    if (opp[P_FIVE]) {
      if (opp[P_FIVE] > 1) return -(WIN - ply - 2);
      if (this.tick()) return 0;
      if (ply >= MAX_PLY - 2) return this.evaluate(s);
      // The only move; it costs no depth.
      const c = this.find(oi, P_FIVE);
      this.place(c, s);
      const v = -this.search(o, depth, -beta, -alpha, ply + 1, true);
      this.unplace(c);
      return v;
    }
    if (own[P_WIN]) return WIN - ply - 3;
    if (this.tick()) return 0;
    const pv = beta - alpha > 1;
    // No win can be quicker than one found already.
    if (alpha < -(WIN - ply - 4)) alpha = -(WIN - ply - 4);
    if (beta > WIN - ply - 5) beta = WIN - ply - 5;
    if (alpha >= beta) return alpha;

    const slot = this.h1 & TT_MASK;
    let ttMove = -1;
    if (this.ttKey[slot] === this.h2 && this.ttInfo[slot]) {
      const info = this.ttInfo[slot], flag = info & 3;
      ttMove = this.ttMove[slot];
      if (this.board[ttMove] !== 0) ttMove = -1;
      else if (info >> 2 >= Math.max(0, depth) && !pv) {
        let v = this.ttVal[slot];
        if (v > SURE) v -= ply; else if (v < -SURE) v += ply;
        if (flag === EXACT || (flag === LOWER && v >= beta) || (flag === UPPER && v <= alpha)) return v;
      }
    }

    const f = this.reads ? this.findVcf(s, depth > 0 ? 12 : 8, depth > 0 ? 200 : 60) : 0;
    if (this.stop) return 0;
    if (f) return WIN - ply - f;

    const threatened = opp[P_WIN] > 0;
    const eval0 = this.evaluate(s);
    if (ply >= MAX_PLY - 2) return eval0;
    if (depth <= 0 && (!threatened || depth <= -4)) return eval0;

    if (!pv && !threatened && beta < SURE && beta > -SURE) {
      if (depth <= 3 && eval0 - 140 * depth >= beta) return eval0;
      if (canPass && depth >= 3 && eval0 >= beta) {
        this.pass();
        const v = -this.search(o, depth - 3 - (depth >> 2), -beta, -beta + 1, ply + 1, false);
        this.pass();
        if (this.stop) return 0;
        if (v >= beta) return v > SURE ? beta : v;
      }
    }

    const base = ply * CELLS;
    const n = this.generate(s, ply, ttMove);
    if (!n) return eval0;
    const alpha0 = alpha;
    const most = threatened ? n : Math.min(n, pv ? 14 + depth * 3 : 6 + depth * 3);
    let best = -INF, bestMove = -1;
    for (let i = 0; i < most; i += 1) {
      const c = this.next(base, i, n);
      const a = POINT[this.shape[si][c]], b = POINT[this.shape[oi][c]];
      const quiet = a < P_THREE && b < P_THREE;
      if (!pv && quiet && i > 3 && depth <= 2 && eval0 + 160 * depth + 80 <= alpha && best > -SURE) continue;
      this.place(c, s);
      let v: number;
      const d = depth - 1;
      if (i === 0) v = -this.search(o, d, -beta, -alpha, ply + 1, true);
      else {
        let r = 0;
        if (depth >= 2 && !threatened && a < P_FOUR) {
          r = LMR[Math.min(63, depth) * 64 + Math.min(63, i)];
          if (!quiet) r -= 1;
          if (pv) r -= 1;
          if (r < 0) r = 0;
          if (r > d) r = d;
        }
        v = -this.search(o, d - r, -alpha - 1, -alpha, ply + 1, true);
        if (r && v > alpha) v = -this.search(o, d, -alpha - 1, -alpha, ply + 1, true);
        if (v > alpha && v < beta) v = -this.search(o, d, -beta, -alpha, ply + 1, true);
      }
      this.unplace(c);
      if (this.stop) return 0;
      if (v > best) { best = v; bestMove = c; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (this.killers[ply * 2] !== c) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = c; }
        const h = this.history[si];
        h[c] += depth * depth;
        if (h[c] > 4000) for (let j = 0; j < CELLS; j += 1) h[j] >>= 1;
        break;
      }
    }
    this.store(slot, best, Math.max(0, depth), best <= alpha0 ? UPPER : best >= beta ? LOWER : EXACT, bestMove, ply);
    return best;
  }

  private store(slot: number, v: number, depth: number, flag: number, move: number, ply: number) {
    this.ttKey[slot] = this.h2;
    this.ttVal[slot] = v > SURE ? v + ply : v < -SURE ? v - ply : v;
    this.ttInfo[slot] = Math.min(63, depth) * 4 + flag;
    this.ttMove[slot] = move < 0 ? 0 : move;
  }

  // ---- Root ------------------------------------------------------------------------------------------------

  /** Best move for the side to move, within `timeMs`. */
  think(moves: HellPoint[], timeMs: number, how: { memory?: number; depth?: number; fours?: number; noise?: number; avoid?: ReadonlySet<number> } = {}): HellResult {
    const { memory = Infinity, depth: maxDepth = 40, fours = 40, avoid } = how;
    const start = now();
    this.nodes = 0;
    this.stop = false;
    this.deadline = start + timeMs;
    let value = 0;
    const done = (c: number, kind: HellResult['kind'], depth = 0): HellResult => ({ row: Math.floor(c / N), col: c % N, kind, depth, nodes: this.nodes, ms: Math.round(now() - start), value });

    if (moves.length === 0) return done(7 * N + 7, 'opening');
    this.load(moves, memory);
    const s = moves.length % 2 === 0 ? 1 : 2, o = 3 - s;
    if (moves.length === 1 && !avoid?.size) {
      const around: number[] = [];
      for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) {
        const r = moves[0].row + dr, c = moves[0].col + dc;
        if ((dr || dc) && r >= 1 && r < N - 1 && c >= 1 && c < N - 1) around.push(r * N + c);
      }
      if (around.length) return done(around[Math.floor(this.random() * around.length)], 'opening');
    }
    if (this.count[s - 1][P_FIVE]) { value = WIN - 1; return done(this.find(s - 1, P_FIVE), 'five'); }
    if (this.count[o - 1][P_FIVE]) return done(this.find(o - 1, P_FIVE), 'block');
    const f = fours ? this.findVcf(s, fours, 60_000) : 0;
    if (f) { value = WIN - f; return done(this.vcfMove, 'vcf'); }

    this.reads = fours >= 4;
    this.killers.fill(-1);
    this.history[0].fill(0);
    this.history[1].fill(0);
    const n = this.generate(s, 0, -1);
    if (!n) { const c = this.board.indexOf(0); return done(c < 0 ? 0 : c, 'search'); }
    let order: number[] = [];
    for (let i = 0; i < n; i += 1) order.push(this.next(0, i, n));
    order = order.slice(0, 40);
    if (order.length === 1) return done(order[0], 'search');
    // Two moves of nearly the same worth are not always played in the same order, and a line this device has already beaten
    // it with is worth a little less than it looks.
    const noise = how.noise ?? (moves.length < 12 ? 60 : 12);
    const taste = new Int32Array(CELLS);
    for (const c of order) taste[c] = Math.floor(this.random() * noise) - (avoid?.size && avoid.has(keyAfter(moves, c)) ? 260 : 0);

    let best = order[0], reached = 0;
    for (let depth = Math.min(2, maxDepth); depth <= maxDepth; depth += 1) {
      let alpha = -INF, top = -1;
      for (let i = 0; i < order.length; i += 1) {
        const c = order[i], extra = taste[c];
        const a = Math.max(-INF, alpha - extra);
        this.place(c, s);
        let v: number;
        if (i === 0) v = -this.search(o, depth - 1, -INF, INF, 1, true);
        else {
          const r = i > 4 && depth > 3 ? Math.min(depth - 2, LMR[Math.min(63, depth) * 64 + Math.min(63, i)] - 1) : 0;
          v = -this.search(o, depth - 1 - Math.max(0, r), -a - 1, -a, 1, true);
          if (r > 0 && v > a) v = -this.search(o, depth - 1, -a - 1, -a, 1, true);
          if (v > a) v = -this.search(o, depth - 1, -INF, -a, 1, true);
        }
        this.unplace(c);
        if (this.stop) break;
        if (Math.abs(v) < SURE) v += extra;
        if (v > alpha) { alpha = v; top = c; if (i) { best = c; value = v; } }
      }
      if (top >= 0 && (!this.stop || top !== order[0])) { best = top; value = alpha; }
      if (this.stop) break;
      reached = depth;
      order = [best, ...order.filter((c) => c !== best)];
      if (Math.abs(alpha) > SURE) break;
      if (now() - start > timeMs * 0.6) break; // the next depth would hardly finish
    }
    return done(best, 'search', reached);
  }
}

// ---- Lines that lost -------------------------------------------------------------------------------------
/** A number for a position, the same for its eight turned and mirrored copies. `moves` in order of play. */
function positionKey(moves: HellPoint[]) {
  let best = 0x7fffffff;
  for (let k = 0; k < 8; k += 1) {
    let h = 0;
    moves.forEach((m, i) => {
      let r = m.row, c = m.col;
      if (k & 1) { const x = r; r = c; c = x; }
      if (k & 2) r = N - 1 - r;
      if (k & 4) c = N - 1 - c;
      h ^= Z2[(r * N + c) * 2 + (i % 2)];
    });
    if (h < best) best = h;
  }
  return best;
}
const keyAfter = (moves: HellPoint[], c: number) => positionKey([...moves, { row: Math.floor(c / N), col: c % N }]);
/** The positions white left behind in the opening of a game, to be kept when it lost. */
export function positionKeys(moves: HellPoint[]) {
  const out: number[] = [];
  for (let n = 2; n <= Math.min(24, moves.length); n += 2) out.push(positionKey(moves.slice(0, n)));
  return out;
}

// ---- Levels ----------------------------------------------------------------------------------------------
export type Level = 'easy' | 'normal' | 'hard' | 'hell';
/** What sets the levels apart: how many of the latest stones they still know the side of, and how far they read. */
const LEVELS: Record<Exclude<Level, 'hell'>, { memory: number; depth: number; fours: number; noise: number; ms: number }> = {
  easy: { memory: 8, depth: 1, fours: 0, noise: 60, ms: 60 },
  normal: { memory: 12, depth: 2, fours: 1, noise: 60, ms: 120 },
  hard: { memory: 28, depth: 4, fours: 4, noise: 40, ms: 300 },
};

let shared: HellEngine | null = null;

/** One 매우 어려움 move for the side to move (owners follow the order of `moves`). */
export function chooseHellMove(moves: HellPoint[], timeMs = 1500, random: () => number = Math.random, avoid?: readonly number[]): HellResult {
  shared ??= new HellEngine(random);
  shared.random = random;
  return shared.think(moves, timeMs, avoid?.length ? { avoid: new Set(avoid) } : undefined);
}

export function chooseMove(moves: HellPoint[], level: Level, timeMs: number, avoid?: readonly number[]): HellResult {
  if (level === 'hell') return chooseHellMove(moves, timeMs, Math.random, avoid);
  shared ??= new HellEngine();
  const { ms, ...how } = LEVELS[level];
  return shared.think(moves, ms, how);
}
