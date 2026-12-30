/*
 * 뒤집기 오목 '어려움': a deep search, run in a Web Worker (flipOmokHard.worker.ts).
 *
 *  - Iterative-deepening alpha-beta on an incremental board (stones in each five-cell window, hash, undo) with a transposition
 *    table, killer and history moves, late-move reductions and a passing test.
 *  - A player who can make five does. A player facing a five only tries what really stops it: the block, or a 뒤집기 that breaks
 *    the four. Those replies cost no depth, so chains of fours are read to the end, and leaves keep following fours.
 *  - Every 뒤집기 on offer is a move like any other, and keeping one has a value, so it is spent when the search says it pays.
 *  - A small noise per game in the leaf value: the same moves against it do not always get the same answers.
 * The rules (exact five, 쌍삼, locked stones, a five by this move's own flips is void) are those of flipOmok.ts;
 * scripts/flip-omok/hard.ts checks the two against each other.
 */
import { SIZE, type Board, type Charges, type FlipMove, type Player } from './flipOmok';

const N = SIZE * SIZE;
// ── Geometry ──
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const at = (r: number, c: number) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? r * SIZE + c : -1);
/** STEP[cell * 8 + d]: the next cell in direction d (d + 4 is the opposite way), -1 off the board. */
const STEP = new Int16Array(N * 8);
for (let i = 0; i < N; i++) DIRS.forEach(([dr, dc], d) => { const r = (i / SIZE) | 0, c = i % SIZE; STEP[i * 8 + d] = at(r + dr, c + dc); STEP[i * 8 + d + 4] = at(r - dr, c - dc); });
const wins: number[] = [], ends: number[] = [], through: number[][] = Array.from({ length: N }, () => []);
for (let i = 0; i < N; i++) DIRS.forEach((_, d) => {
  const cells = [i];
  while (cells.length < 5) { const n = STEP[cells[cells.length - 1] * 8 + d]; if (n < 0) return; cells.push(n); }
  cells.forEach((c) => through[c].push(wins.length / 5));
  wins.push(...cells); ends.push(STEP[i * 8 + d + 4], STEP[cells[4] * 8 + d]);
});
const WIN = Int16Array.from(wins), END = Int16Array.from(ends), NW = WIN.length / 5;
const AT = new Int32Array(N + 1);
through.forEach((l, i) => { AT[i + 1] = AT[i] + l.length; });
const OF = Int16Array.from(through.flat());
/** The direction (0–3) of each window. */
const WDIR = Int8Array.from({ length: NW }, (_, w) => [0, 1, 2, 3].find((d) => STEP[WIN[w * 5] * 8 + d] === WIN[w * 5 + 1])!);
const NEAR: number[][] = Array.from({ length: N }, (_, i) => {
  const r = (i / SIZE) | 0, c = i % SIZE, out: number[] = [];
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const x = at(r + dr, c + dc); if (x >= 0 && x !== i) out.push(x); }
  return out;
});
const MIDDLE = Int32Array.from({ length: N }, (_, i) => 7 - Math.max(Math.abs(((i / SIZE) | 0) - 7), Math.abs((i % SIZE) - 7)));

/** Worth of a window holding n stones of one colour and none of the other. */
const PURE = [0, 2, 11, 60, 210, 0];
/** A window's state is mine-of-1 * 6 + mine-of-2. */
const FOR1 = Int32Array.from({ length: 36 }, (_, s) => (s % 6 === 0 ? PURE[(s / 6) | 0] : 0)), FOR2 = Int32Array.from({ length: 36 }, (_, s) => (s < 6 ? PURE[s] : 0));
/** What placing gains there: my own lines, and theirs that it closes. */
const GAIN = [FOR1, FOR2].map((mine, p) => { const theirs = p ? FOR1 : FOR2, step = p ? 1 : 6; return Int32Array.from({ length: 36 }, (_, s) => (((s / 6) | 0) + (s % 6) >= 5 ? 0 : 4 * (mine[s + step] - mine[s]) + 3 * theirs[s])); });
const CHARGE = 90;

let zs = 0x2545f491;
const z32 = () => { zs ^= zs << 13; zs ^= zs >>> 17; zs ^= zs << 5; return zs | 0; };
const ZA = Int32Array.from({ length: N * 5 }, z32), ZB = Int32Array.from({ length: N * 5 }, z32), ZX = Int32Array.from({ length: 64 }, z32);

const MATE = 1_000_000, FLIP = 256, MAX_PLY = 80;
const TT_BITS = 17, TT_SIZE = 1 << TT_BITS;
/** How many fours each step past the horizon tries. */
const WIDTH = [6, 4, 3, 2, 2, 1, 1];
class Stop extends Error {}
type MoveList = { m: Int32Array; s: Int32Array; n: number };

export class FlipEngine {
  b = new Uint8Array(N); // the Cell values
  state = new Uint8Array(NW); four = [0, 0, 0]; s1 = 0; s2 = 0; ha = 0; hb = 0;
  near = new Uint8Array(N); stones = 0;
  charges = [0, 0, 0];
  nodes = 0; depthReached = 0;
  private deadline = Infinity; private last = 0; private mayStop = false;
  private flipped = new Int16Array(4096); private fp = 0;
  private tt = new Int32Array(TT_SIZE * 4);
  private killers = new Int32Array(MAX_PLY * 2); private history = new Int32Array(3 * 512);
  private lists: MoveList[] = Array.from({ length: MAX_PLY }, () => ({ m: new Int32Array(512), s: new Int32Array(512), n: 0 }));
  private fives: number[][] = Array.from({ length: MAX_PLY + 1 }, () => []);
  private buf = new Int16Array(64);
  private passed = false; private noise = 0; private seed = 0;

  load(board: Board, charges: Charges) {
    this.b.fill(0); this.state.fill(0); this.near.fill(0); this.four = [0, 0, 0]; this.s1 = this.s2 = this.ha = this.hb = this.stones = this.fp = 0;
    this.charges = [0, charges[1], charges[2]]; this.passed = false;
    board.forEach((v, i) => { if (v) { this.set(i, v); this.around(i, 1); this.stones++; } });
  }
  private around(i: number, d: number) { const l = NEAR[i]; for (let k = 0; k < l.length; k++) this.near[l[k]] += d; }
  private set(i: number, v: number) {
    const old = this.b[i];
    this.b[i] = v;
    if (old) { this.ha ^= ZA[i * 5 + old]; this.hb ^= ZB[i * 5 + old]; }
    if (v) { this.ha ^= ZA[i * 5 + v]; this.hb ^= ZB[i * 5 + v]; }
    const step = (v === 0 ? 0 : v & 1 ? 6 : 1) - (old === 0 ? 0 : old & 1 ? 6 : 1);
    if (!step) return;
    const { state, four } = this; let { s1, s2 } = this;
    for (let k = AT[i], end = AT[i + 1]; k < end; k++) {
      const w = OF[k], a = state[w], z = a + step;
      state[w] = z;
      s1 += FOR1[z] - FOR1[a]; s2 += FOR2[z] - FOR2[a];
      if (a === 24) four[1]--; else if (a === 4) four[2]--;
      if (z === 24) four[1]++; else if (z === 4) four[2]++;
    }
    this.s1 = s1; this.s2 = s2;
  }
  /** Stones a 뒤집기 of `p` at `i` would turn, put in `out` from `from` on; how many. */
  flips(i: number, p: number, out: Int16Array, from: number): number {
    const { b } = this, foe = 3 - p; // foe's own colour; foe + 2 is locked
    let n = from;
    for (let d = 0; d < 8; d++) {
      let x = STEP[i * 8 + d];
      if (x < 0 || b[x] !== foe) continue;
      const keep = n;
      while (x >= 0 && b[x] === foe) { out[n++] = x; x = STEP[x * 8 + d]; }
      if (x < 0 || (b[x] !== p && b[x] !== p + 2)) n = keep;
    }
    return n - from;
  }
  make(m: number, p: number) {
    const i = m & 255;
    if (m >= FLIP) {
      const n = this.flips(i, p, this.flipped, this.fp);
      for (let k = this.fp, end = this.fp + n; k < end; k++) this.set(this.flipped[k], p + 2);
      this.fp += n; this.flipped[this.fp++] = n; this.charges[p]--;
    }
    this.set(i, p); this.around(i, 1); this.stones++;
  }
  unmake(m: number, p: number) {
    const i = m & 255;
    this.set(i, 0); this.around(i, -1); this.stones--;
    if (m >= FLIP) {
      const n = this.flipped[--this.fp]; this.fp -= n; this.charges[p]++;
      for (let k = this.fp, end = this.fp + n; k < end; k++) this.set(this.flipped[k], 3 - p);
    }
  }
  /** The empty points where `p` makes exactly five, put in `out`. */
  fivePoints(p: number, out: number[], max = 9): number {
    out.length = 0;
    if (!this.four[p]) return 0;
    const { state, b } = this, want = p === 1 ? 24 : 4;
    for (let w = 0; w < NW; w++) {
      if (state[w] !== want) continue;
      const x = END[w * 2], y = END[w * 2 + 1];
      if ((x >= 0 && b[x] && (b[x] & 1) === (p & 1)) || (y >= 0 && b[y] && (b[y] & 1) === (p & 1))) continue;
      let e = -1;
      for (let k = w * 5; k < w * 5 + 5; k++) if (!b[WIN[k]]) { e = WIN[k]; break; }
      if (!out.includes(e)) { out.push(e); if (out.length >= max) break; }
    }
    return out.length;
  }
  private run(i: number, p: number, d: number) { let n = 0, x = STEP[i * 8 + d]; while (x >= 0 && this.b[x] && (this.b[x] & 1) === (p & 1)) { n++; x = STEP[x * 8 + d]; } return n; }
  /** Is the stone of `p` at `i` in an open three along `d` (one more stone makes a four with both ends open)? */
  private openThree(i: number, p: number, d: number) {
    const { b } = this, inFour = this.run(i, p, d) + this.run(i, p, d + 4) === 3; // the rules also count a second line of it then
    for (const s of [d, d + 4]) {
      let e = STEP[i * 8 + s];
      for (let k = 1; k <= 4 && e >= 0; k++, e = STEP[e * 8 + s]) {
        if (b[e]) continue;
        // A stone at the first empty point this way, or beyond it: only the four it makes counts, and it must hold `i`.
        const f = this.run(e, p, d), g = this.run(e, p, d + 4);
        if (f + g !== 3 || (!inFour && (s === d ? g : f) < k)) continue;
        let hi = e, lo = e;
        for (let q = 0; q <= f; q++) hi = STEP[hi * 8 + d] ?? -1;
        for (let q = 0; q <= g; q++) lo = STEP[lo * 8 + d + 4] ?? -1;
        if (hi < 0 || lo < 0 || b[hi] || b[lo]) continue;
        if (this.run(hi, p, d) > 0 && this.run(lo, p, d + 4) > 0) continue; // both ends would make six
        return true;
      }
    }
    return false;
  }
  /** 쌍삼 through the stone just placed at `i` (a five is allowed; the caller has looked). */
  doubleThree(i: number, p: number) {
    const want = p === 1 ? 18 : 3;
    let dirs = 0;
    for (let k = AT[i], end = AT[i + 1]; k < end; k++) { const s = this.state[OF[k]]; if (s === want || (p === 1 ? (s / 6) | 0 : s % 6) === 4) dirs |= 1 << WDIR[OF[k]]; }
    if (!(dirs & (dirs - 1))) return false;
    let n = 0;
    for (let d = 0; d < 4; d++) if (dirs & (1 << d) && this.openThree(i, p, d) && ++n >= 2) return true;
    return false;
  }

  private evaluate(me: number) {
    const a = me === 1 ? this.s1 : this.s2, b = me === 1 ? this.s2 : this.s1;
    let v = a + (a >> 2) - b + CHARGE * (this.charges[me] - this.charges[3 - me]) + 20;
    if (this.noise) v += ((Math.imul(this.ha ^ this.seed, 0x45d9f3b) >>> 16) % (2 * this.noise + 1)) - this.noise;
    return v;
  }
  private gen(me: number, ply: number, hash: number, fours: boolean) {
    const L = this.lists[ply], { b, near, state, history } = this, gain = GAIN[me - 1], three = me === 1 ? 18 : 3, h0 = me * 512;
    const k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (b[i] || !near[i]) continue;
      let g = MIDDLE[i], makes = false;
      for (let k = AT[i], end = AT[i + 1]; k < end; k++) { const s = state[OF[k]]; g += gain[s]; if (s === three) makes = true; }
      if (!fours || makes) { L.m[n] = i; L.s[n++] = g + (history[h0 + i] >> 3); }
      if (this.charges[me] > 0) {
        const c = this.flips(i, me, this.buf, 0);
        if (!c) continue;
        // A turned stone counts for both sides: what it stops, and what it adds.
        for (let j = 0; j < c; j++) { const x = this.buf[j]; for (let k = AT[x], end = AT[x + 1]; k < end; k++) { const s = state[OF[k]], z = me === 1 ? s + 5 : s - 5; g += 3 * (me === 1 ? FOR2[s] : FOR1[s]) + (z >= 0 && z < 36 ? 4 * (me === 1 ? FOR1[z] : FOR2[z]) : 0); } }
        L.m[n] = i + FLIP; L.s[n++] = g - 4 * CHARGE + (history[h0 + i + FLIP] >> 3);
      }
    }
    for (let i = 0; i < n; i++) { const m = L.m[i]; if (m === hash) L.s[i] += 1e8; else if (m === k1) L.s[i] += 500; else if (m === k2) L.s[i] += 300; }
    L.n = n;
    return L;
  }
  private pick(L: MoveList, i: number) {
    let b = i, top = L.s[i];
    for (let j = i + 1; j < L.n; j++) if (L.s[j] > top) { b = j; top = L.s[j]; }
    if (b !== i) { const m = L.m[i]; L.m[i] = L.m[b]; L.s[b] = L.s[i]; L.s[i] = top; L.m[b] = m; }
    return L.m[i];
  }
  /** Answers to the fives `F`: the block (with or without a flip), and every 뒤집기; the caller keeps those that stop them all. */
  private answers(me: number, ply: number, hash: number, F: number[]) {
    const L = this.gen(me, ply, hash, false);
    let k = 0;
    for (let i = 0; i < L.n; i++) { const m = L.m[i]; if (m >= FLIP || (F.length === 1 && m === F[0])) { L.m[k] = m; L.s[k++] = L.s[i] + (m === F[0] ? 5000 : 0); } }
    L.n = k;
    return L;
  }

  /** The clock. The first depths are always finished, however slow the device. */
  private tick() {
    const now = performance.now();
    if (now - this.last > 400) this.deadline += now - this.last; // the page was asleep: that time was not spent thinking
    this.last = now;
    if (this.mayStop && now > this.deadline) throw new Stop();
  }
  private search(me: number, depth: number, alpha: number, beta: number, ply: number, q: number): number {
    if ((++this.nodes & 255) === 0) this.tick();
    const op = 3 - me, F = this.fives[ply];
    if (this.fivePoints(me, F, 1)) return MATE - ply - 1;
    if (this.stones >= N) return 0;
    const threats = this.fivePoints(op, F);
    if (ply >= MAX_PLY - 2) return this.evaluate(me);

    const ha = this.ha ^ ZX[me] ^ ZX[8 + this.charges[1]] ^ ZX[16 + this.charges[2]], hb = this.hb ^ ZX[24 + me] ^ ZX[32 + this.charges[1]] ^ ZX[40 + this.charges[2]];
    const slot = (ha & (TT_SIZE - 1)) * 4, tt = this.tt;
    let hash = -1;
    if (tt[slot] === ha && tt[slot + 1] === hb && tt[slot + 2]) {
      hash = (tt[slot + 2] & 0xffff) - 1;
      const d = (tt[slot + 2] >> 18) - 32, bound = (tt[slot + 2] >> 16) & 3;
      let v = tt[slot + 3];
      if (v > MATE - 500) v -= ply; else if (v < -MATE + 500) v += ply;
      if (d >= depth - q && (bound === 1 || (bound === 2 && v >= beta) || (bound === 3 && v <= alpha))) return v;
    }
    const quiet = !threats && depth <= 0, a0 = alpha;
    let best = -Infinity, bestM = -1, L: MoveList, limit: number;
    if (!threats && depth >= 3 && beta - alpha === 1 && !this.passed && Math.abs(beta) < MATE - 500 && this.evaluate(me) >= beta) {
      this.passed = true;
      const v = -this.search(op, depth - 3, -beta, -beta + 1, ply + 1, 0);
      this.passed = false;
      if (v >= beta && v < MATE - 500) return v;
    }
    this.passed = false;
    if (threats) { L = this.answers(me, ply, hash, F); limit = L.n; } else if (quiet) {
      best = this.evaluate(me);
      if (best >= beta || q >= WIDTH.length) return best;
      if (best > alpha) alpha = best;
      L = this.gen(me, ply, hash, true); limit = WIDTH[q];
    } else { L = this.gen(me, ply, hash, false); limit = depth >= 4 ? 26 : depth >= 2 ? 18 : 12; }

    let tried = 0;
    for (let i = 0; i < L.n && tried < limit; i++) {
      const m = this.pick(L, i);
      this.make(m, me);
      if ((threats && this.fivePoints(op, F, 1)) || (quiet && !this.fivePoints(me, F, 1)) || this.doubleThree(m & 255, me)) { this.unmake(m, me); if (quiet) tried++; continue; }
      tried++;
      const nd = threats ? Math.max(0, depth - (ply > 30 ? 1 : 0)) : quiet ? 0 : depth - 1, nq = quiet ? q + 1 : q;
      let v: number;
      if (tried === 1) v = -this.search(op, nd, -beta, -alpha, ply + 1, nq);
      else {
        const red = threats || quiet || depth < 3 || tried <= 4 ? 0 : tried > 12 ? 2 : 1;
        v = -this.search(op, nd - red, -alpha - 1, -alpha, ply + 1, nq);
        if (v > alpha && (red || v < beta)) v = -this.search(op, nd, -beta, -alpha, ply + 1, nq);
      }
      this.unmake(m, me);
      if (v > best) { best = v; bestM = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!quiet) {
          if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
          const k = me * 512 + m; this.history[k] = Math.min(this.history[k] + depth * depth, 8000);
        }
        break;
      }
    }
    if (best === -Infinity) return threats ? -(MATE - ply - 2) : this.evaluate(me);
    let v = best;
    if (v > MATE - 500) v += ply; else if (v < -MATE + 500) v -= ply;
    tt[slot] = ha; tt[slot + 1] = hb; tt[slot + 3] = v;
    tt[slot + 2] = ((Math.max(Math.min(depth, 31), 0) - q + 32) << 18) | ((best >= beta ? 2 : best > a0 ? 1 : 3) << 16) | (bestM + 1);
    return best;
  }

  /** The move for `me`, thinking for about `ms`; null when there is no legal move near the stones. */
  choose(board: Board, me: Player, charges: Charges, ms: number, rng: () => number = Math.random): { move: FlipMove | null; score: number; depth: number } {
    this.load(board, charges);
    const out = (m: number, score: number, depth: number) => ({ move: { at: m & 255, flip: m >= FLIP }, score, depth });
    if (!this.stones) return out(7 * SIZE + 7, 0, 0);
    const op = 3 - me, F: number[] = [];
    this.nodes = 0; this.killers.fill(0); this.history.fill(0); this.tt.fill(0);
    this.seed = Math.floor(rng() * 0x7fffffff); this.noise = this.stones < 8 ? 14 : 5;
    if (this.fivePoints(me, F, 1)) return out(F[0], MATE, 1);
    const L = this.gen(me, 0, -1, false);
    let root = Array.from(L.m.subarray(0, L.n), (m, i) => ({ m, s: L.s[i] })).sort((x, y) => y.s - x.s)
      .filter(({ m }) => { this.make(m, me); const bad = this.doubleThree(m & 255, me); this.unmake(m, me); return !bad; });
    if (!root.length) return { move: null, score: 0, depth: 0 };
    const safe = root.filter(({ m }) => { this.make(m, me); const bad = this.fivePoints(op, F, 1) > 0; this.unmake(m, me); return !bad; });
    if (safe.length) root = safe;
    if (root.length === 1) return out(root[0].m, 0, 1);
    let best = root[0].m, score = 0, reached = 0;
    const start = performance.now();
    this.deadline = start + ms; this.last = start;
    try {
      for (let depth = 2; depth <= 24; depth++) {
        this.mayStop = depth > 3;
        let alpha = -Infinity, top = -1;
        for (let i = 0; i < Math.min(root.length, 50); i++) {
          const m = root[i].m;
          this.make(m, me);
          let v: number;
          if (i === 0) v = -this.search(op, depth - 1, -Infinity, Infinity, 1, 0);
          else {
            v = -this.search(op, depth - 1 - (depth >= 4 && i > 8 ? 1 : 0), -alpha - 1, -alpha, 1, 0);
            if (v > alpha) v = -this.search(op, depth - 1, -Infinity, -alpha, 1, 0);
          }
          this.unmake(m, me);
          if (v > alpha) { alpha = v; top = m; best = m; score = v; }
        }
        reached = depth;
        const k = root.findIndex((x) => x.m === top);
        if (k > 0) root.unshift(...root.splice(k, 1));
        if (Math.abs(alpha) > MATE - 500 || performance.now() - start > ms * 0.55) break;
      }
    } catch (e) { if (!(e instanceof Stop)) throw e; }
    this.depthReached = reached;
    return out(best, score, reached);
  }
}

/** Thinking time a move. */
export const FLIP_HARD_MS = 1500;
let engine: FlipEngine | null = null;
export function chooseFlipHard(board: Board, me: Player, charges: Charges, ms = FLIP_HARD_MS): FlipMove | null {
  engine ??= new FlipEngine();
  return engine.choose(board, me, charges, ms).move;
}
