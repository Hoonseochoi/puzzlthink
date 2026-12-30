/*
 * 3층 오목 '매우 어려움' (level id 'hell'): a deep search, run in a Web Worker (threeStoryOmokHell.worker.ts).
 *
 *  - Iterative-deepening alpha-beta on a small incremental board (window counts, hash, undo stack) with a
 *    transposition table, killer and history moves, and late-move reductions.
 *  - A player who can win in one does; a player facing a win in one only tries the moves that stop every such win.
 *    Those forced replies cost no depth, so chains of threats are read to the end.
 *  - Before each search, a short look for a forced win: threat after threat, every answer tried.
 *  - Leaves keep following moves that threaten to win at once (quiescence), so it does not stop in mid-attack.
 *  - A small per-decision noise in the leaf value: the same moves against it do not always get the same answers.
 * It sees only the public board, like every level.
 * Checks and self-play: scripts/three-story-omok/hell.ts.
 */
import {
  type TsoAction, type TsoRound, CENTER, LINES, N_CELLS, NEIGHBOURS, OPENING, TSO_PLY_LIMIT, TSO_STONES,
} from './threeStoryOmok';

// ── Geometry tables ──
const WIN5: number[][] = [];
for (const line of LINES) for (let i = 0; i + 5 <= line.length; i++) WIN5.push(line.slice(i, i + 5));
const NW = WIN5.length;
const CELL_WIN: number[][] = Array.from({ length: N_CELLS }, () => []);
WIN5.forEach((w, i) => w.forEach((c) => CELL_WIN[c].push(i)));
/** CELL_WIN laid flat: cell c's windows are CW[CW_AT[c]] … CW[CW_AT[c + 1] - 1]. */
const CW = Int16Array.from(CELL_WIN.flat()), CW_AT = new Int16Array(N_CELLS + 1);
CELL_WIN.forEach((l, c) => { CW_AT[c + 1] = CW_AT[c] + l.length; });
/** Neighbours laid flat, six to a cell, -1 for none. */
const NB = new Int8Array(N_CELLS * 6).fill(-1);
NEIGHBOURS.forEach((l, c) => l.forEach((x, i) => { NB[c * 6 + i] = x; }));
/** The lines through each cell, with its place in them. */
const CELL_LINES: { line: number[]; at: number }[][] = Array.from({ length: N_CELLS }, () => []);
for (const line of LINES) line.forEach((c, at) => CELL_LINES[c].push({ line, at }));

// Window value from seat 0's side by [its stones][the other's stones]. A window holding both colours is weak, not dead: a stone can be covered.
// Fitted to the results of 4,000 self-play rounds, like the heights below.
const PURE = [0, 17, 62, 145, 405, 0], MIXED: Record<number, number> = { 21: 42, 31: 134, 41: 200, 32: 95 };
const VALUE = new Int32Array(36);
for (let m = 0; m <= 5; m++) for (let o = 0; o <= 5 - m; o++) VALUE[m * 6 + o] = o === 0 ? PURE[m] : m === 0 ? -PURE[o] : (MIXED[m * 10 + o] ?? 0) - (MIXED[o * 10 + m] ?? 0);

/** Change in a window's value when the top it shows at one cell turns from `old` into `now` (-1 none, 0, 1), by [old + 1][now + 1][window state]. */
const SHIFT: Int32Array[][] = [-1, 0, 1].map((old) => [-1, 0, 1].map((now) => Int32Array.from({ length: 36 }, (_, i) => {
  const a = Math.floor(i / 6), b = i % 6;
  const x = a - (old === 0 ? 1 : 0) + (now === 0 ? 1 : 0), y = b - (old === 1 ? 1 : 0) + (now === 1 ? 1 : 0);
  return a + b > 5 || x < 0 || y < 0 || x + y > 5 ? 0 : VALUE[x * 6 + y] - VALUE[i];
})));

// Hash keys (fixed, from a small generator).
let zs = 0x9e3779b9;
const z32 = () => { zs ^= zs << 13; zs ^= zs >>> 17; zs ^= zs << 5; return zs | 0; };
const ZA = Int32Array.from({ length: N_CELLS * 6 }, z32), ZB = Int32Array.from({ length: N_CELLS * 6 }, z32);
const ZPLY = Int32Array.from({ length: 16 }, z32);

const MATE = 1_000_000;
const TT_BITS = 18, TT_SIZE = 1 << TT_BITS;
const MAX_PLY = 96;

/** A move: `to` for a placement, (from + 1) * 128 + to for a move. */
const enc = (a: TsoAction) => (a.k === 'place' ? a.to : (a.from + 1) * 128 + a.to);
const dec = (m: number): TsoAction => (m < 128 ? { k: 'place', to: m } : { k: 'move', from: (m >> 7) - 1, to: m & 127 });

/** Moves and their ordering scores; only the first `n` count. */
type MoveList = { m: Int32Array; s: Int32Array; n: number };

class Stop extends Error {}

export class TsoEngine {
  h = new Int8Array(N_CELLS); st = new Int8Array(N_CELLS * 3); top = new Int8Array(N_CELLS).fill(-1);
  supply = [TSO_STONES, TSO_STONES]; ply = 0; first: number = 0;
  c0 = new Int8Array(NW); c1 = new Int8Array(NW);
  /** Each window's state: seat 0's stones * 6 + seat 1's. */
  state = new Uint8Array(NW);
  /** Windows holding four or more stones of each seat: with none (and no third-level pair) there is no win in one to look for. */
  four = [0, 0];
  score = 0; ha = 0; hb = 0; third = [0, 0];
  nodes = 0; deadline = 0; depthReached = 0;
  /** How many threatening moves each quiescence step tries. */
  width = [5, 3, 2, 1];
  private tt = new Int32Array(TT_SIZE * 4);
  private killers = new Int32Array(MAX_PLY * 2);
  private history = new Int32Array(2 * 92 * 128);
  private noise = 0; private seed = 0;
  private age = 0; private passed = false;

  load(g: TsoRound) {
    this.h.fill(0); this.st.fill(-1); this.top.fill(-1); this.c0.fill(0); this.c1.fill(0); this.state.fill(0);
    this.score = 0; this.ha = 0; this.hb = 0; this.third = [0, 0]; this.four = [0, 0]; this.ply = g.ply; this.first = g.first;
    this.supply = [g.supply[0], g.supply[1]];
    g.stacks.forEach((s, c) => s.forEach((v) => this.push(c, v)));
  }
  turn() { const p = this.ply; return p < 6 ? (OPENING[p] === 'first' ? this.first : 1 - this.first) : (p & 1) === 0 ? this.first : 1 - this.first; }

  private setTop(c: number, t: number) {
    const old = this.top[c];
    if (old === t) return;
    const { c0, c1, four, state } = this; let score = this.score;
    const shift = SHIFT[old + 1][t + 1];
    const step = (t === 0 ? 6 : t === 1 ? 1 : 0) - (old === 0 ? 6 : old === 1 ? 1 : 0);
    for (let i = CW_AT[c], end = CW_AT[c + 1]; i < end; i++) {
      const w = CW[i];
      score += shift[state[w]]; state[w] += step;
      if (old === 0) { if (--c0[w] === 3) four[0]--; } else if (old === 1) { if (--c1[w] === 3) four[1]--; }
      if (t === 0) { if (++c0[w] === 4) four[0]++; } else if (t === 1) { if (++c1[w] === 4) four[1]++; }
    }
    this.top[c] = t; this.score = score;
  }
  private push(c: number, v: number) {
    const k = this.h[c]++;
    this.st[c * 3 + k] = v;
    const z = (c * 3 + k) * 2 + v; this.ha ^= ZA[z]; this.hb ^= ZB[z];
    if (k === 2) this.third[v]++;
    this.setTop(c, v);
  }
  private pop(c: number): number {
    const k = --this.h[c];
    const v = this.st[c * 3 + k];
    this.st[c * 3 + k] = -1;
    const z = (c * 3 + k) * 2 + v; this.ha ^= ZA[z]; this.hb ^= ZB[z];
    if (k === 2) this.third[v]--;
    this.setTop(c, k ? this.st[c * 3 + k - 1] : -1);
    return v;
  }
  make(m: number, me: number) {
    if (m < 128) { this.supply[me]--; this.push(m, me); } else { this.pop((m >> 7) - 1); this.push(m & 127, me); }
    this.ply++;
  }
  unmake(m: number, me: number) {
    this.ply--;
    if (m < 128) { this.pop(m); this.supply[me]++; } else { this.pop(m & 127); this.push((m >> 7) - 1, me); }
  }

  /** Is there a run of exactly five of `s` that contains `c`? */
  private fiveAt(c: number, s: number) {
    const ls = CELL_LINES[c], top = this.top;
    for (let k = 0; k < ls.length; k++) {
      const { line, at } = ls[k];
      let a = at, b = at;
      while (a > 0 && top[line[a - 1]] === s) a--;
      while (b < line.length - 1 && top[line[b + 1]] === s) b++;
      if (b - a === 4) return true;
    }
    return false;
  }
  /** Is there a run of exactly five of `s` right beside `c` (a longer run just cut at `c`)? */
  private fiveBeside(c: number, s: number) {
    const ls = CELL_LINES[c], top = this.top;
    for (let k = 0; k < ls.length; k++) {
      const { line, at } = ls[k];
      let n = 0;
      for (let a = at - 1; a >= 0 && top[line[a]] === s; a--) n++;
      if (n === 5) return true;
      n = 0;
      for (let b = at + 1; b < line.length && top[line[b]] === s; b++) n++;
      if (n === 5) return true;
    }
    return false;
  }
  private thirdWin(c: number, s: number) {
    if (this.third[s] >= 5) return true;
    if (this.third[s] < 3 || this.h[c] !== 3 || this.top[c] !== s) return false;
    // Three joined third-level stones through c (line, bend or triangle): c in the middle, or c at one end.
    const { h, top } = this, nb = NEIGHBOURS[c];
    let k = 0;
    for (let i = 0; i < nb.length; i++) {
      const x = nb[i];
      if (h[x] !== 3 || top[x] !== s) continue;
      if (++k >= 2) return true;
      const nx = NEIGHBOURS[x];
      for (let j = 0; j < nx.length; j++) { const y = nx[j]; if (y !== c && h[y] === 3 && top[y] === s) return true; }
    }
    return false;
  }
  /** Plays `m` for `me`: 1 it wins, -1 it hands the other player a win, 0 neither. The move stays on the board. */
  play(m: number, me: number): number {
    const to = m & 127, op = 1 - me;
    const was = this.top[to];
    this.make(m, me);
    if (this.fiveAt(to, me) || (this.third[me] >= 3 && this.thirdWin(to, me))) return 1;
    if (m >= 128) {
      const from = (m >> 7) - 1;
      const now = this.top[from];
      if (now !== me && this.fiveBeside(from, me)) return 1;
      if (now === op && this.fiveAt(from, op)) return -1;
    }
    if (was === op && this.fiveBeside(to, op)) return -1;
    return 0;
  }

  private tests(m: number, me: number) { const r = this.play(m, me); this.unmake(m, me); return r === 1; }
  /** Moves that win at once for `s` if it were its turn, put in `out` (stops at `max`). */
  winsFor(s: number, out: number[], max: number): number {
    out.length = 0;
    if (this.ply < 6) return 0;
    const cnt = s === 0 ? this.c0 : this.c1, { top, h } = this;
    if (this.four[s] > 0) for (let w = 0; w < NW; w++) {
      const n = cnt[w];
      if (n < 4) continue;
      const cells = WIN5[w];
      if (n === 4) {
        let x = -1;
        for (let i = 0; i < 5; i++) if (top[cells[i]] !== s) { x = cells[i]; break; }
        const hx = h[x];
        if (hx === 0 && this.supply[s] > 0 && !out.includes(x) && this.tests(x, s)) { out.push(x); if (out.length >= max) return out.length; }
        if (hx < 3) {
          const nb = NEIGHBOURS[x];
          for (let i = 0; i < nb.length; i++) {
            const f = nb[i];
            if (top[f] !== s || h[f] < hx) continue;
            const m = (f + 1) * 128 + x;
            if (!out.includes(m) && this.tests(m, s)) { out.push(m); if (out.length >= max) return out.length; }
          }
        }
      } else {
        // Six or more in a row: lifting a stone off it can leave exactly five.
        for (let i = 0; i < 5; i++) {
          const f = cells[i], nb = NEIGHBOURS[f];
          for (let j = 0; j < nb.length; j++) {
            const x = nb[j];
            if (h[x] > h[f] || h[x] >= 3) continue;
            const m = (f + 1) * 128 + x;
            if (!out.includes(m) && this.tests(m, s)) { out.push(m); if (out.length >= max) return out.length; }
          }
        }
      }
    }
    if (this.third[s] >= 2) {
      for (let x = 0; x < N_CELLS; x++) {
        if (h[x] !== 2) continue;
        const nb = NEIGHBOURS[x];
        for (let i = 0; i < nb.length; i++) {
          const f = nb[i];
          if (top[f] !== s || h[f] < 2) continue;
          const m = (f + 1) * 128 + x;
          if (!out.includes(m) && this.tests(m, s)) { out.push(m); if (out.length >= max) return out.length; }
        }
      }
    }
    return out.length;
  }

  /** The board for the side to move. */
  evaluate(me: number): number {
    let v = this.score;
    const { h, top } = this;
    for (let c = 0; c < N_CELLS; c++) {
      const k = h[c];
      if (k < 2) continue;
      const sign = top[c] === 0 ? 1 : -1;
      if (k === 2) v += sign * 230;
      else {
        v += sign * 430;
        // Two joined third-level stones of one colour: any third joined to them wins (line, bend or triangle).
        const nb = NEIGHBOURS[c];
        for (let i = 0; i < nb.length; i++) { const x = nb[i]; if (x > c && h[x] === 3 && top[x] === top[c]) v += sign * 280; }
      }
    }
    const a = this.third[0], b = this.third[1];
    if (a >= 2) v += (a - 1) * 70;
    if (b >= 2) v -= (b - 1) * 70;
    if (this.noise) v += ((Math.imul(this.ha ^ this.seed, 0x45d9f3b) >>> 16) % (2 * this.noise + 1)) - this.noise;
    return (me === 0 ? v : -v) + 230;
  }

  private lists: MoveList[] = Array.from({ length: MAX_PLY }, () => ({ m: new Int32Array(320), s: new Int32Array(320), n: 0 }));
  private wl: number[][] = Array.from({ length: MAX_PLY }, () => []);
  private hot = new Uint8Array(N_CELLS);
  private gainMe = new Int32Array(N_CELLS); private lossFrom = new Int32Array(N_CELLS);

  /** All legal moves with an ordering score (the change in window value, plus height). `forcing`: only those that make four in a window. */
  private generate(me: number, ply: number, hash: number, forcing: boolean) {
    const { h, st, top, c0, c1, state, gainMe, lossFrom } = this;
    const L = this.lists[ply], lm = L.m, ls = L.s, history = this.history, hist = me * 92 * 128;
    let count = 0;
    const sg = me === 0 ? 1 : -1;
    const open = this.ply < 6;
    const mine = me === 0 ? c0 : c1;
    const k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    const placed = [SHIFT[0][me + 1], SHIFT[1][me + 1], SHIFT[2][me + 1]], lifted = SHIFT[me + 1];
    for (let c = 0; c < N_CELLS; c++) {
      const t = top[c], at = CW_AT[c], end = CW_AT[c + 1];
      if (t === me) {
        gainMe[c] = 0;
        if (open) continue;
        // Lifting my stone: what shows beneath.
        const u = h[c] > 1 ? st[c * 3 + h[c] - 2] : -1;
        let g = 0;
        if (u !== me) { const shift = lifted[u + 1]; for (let i = at; i < end; i++) g += shift[state[CW[i]]]; }
        lossFrom[c] = g * sg;
      } else if (h[c] < 3) {
        if (forcing) {
          let four = false;
          for (let i = at; i < end; i++) if (mine[CW[i]] >= 3) { four = true; break; }
          if (!four) { gainMe[c] = -0x3fffffff; continue; }
        }
        const shift = placed[t + 1];
        let g = 0;
        for (let i = at; i < end; i++) g += shift[state[CW[i]]];
        gainMe[c] = g * sg;
      }
    }
    const rises = this.third[me] >= 1, canPlace = this.supply[me] > 0;
    for (let c = 0; c < N_CELLS; c++) {
      const hf = h[c];
      if (hf === 0) {
        if (!canPlace || gainMe[c] < -1e8) continue;
        if (open && (c === CENTER || NEIGHBOURS[c].some((n) => top[n] === me))) continue;
        lm[count] = c; ls[count++] = gainMe[c] + (history[hist + c] >> 4);
        continue;
      }
      if (open || top[c] !== me) continue;
      for (let i = c * 6, end = i + 6; i < end; i++) {
        const x = NB[i];
        if (x < 0) continue;
        const hx = h[x];
        if (hx > hf || hx >= 3) continue;
        const third = hx === 2 && rises, dull = gainMe[x] < -1e8;
        if (dull && !third) continue;
        if (forcing && top[x] === me && !third) continue;
        const m = (c + 1) * 128 + x;
        lm[count] = m; ls[count++] = (dull ? 0 : gainMe[x]) + lossFrom[c] + (hx === 1 ? 230 : hx === 2 ? 430 : -10) + (history[hist + m] >> 4);
      }
    }
    for (let i = 0; i < count; i++) { const m = lm[i]; if (m === hash) ls[i] += 1e8; else if (m === k1) ls[i] += 900; else if (m === k2) ls[i] += 600; }
    L.n = count;
    return L;
  }
  /** Moves the best remaining one to place `i`. */
  private pick(L: MoveList, i: number) {
    const lm = L.m, ls = L.s, n = L.n;
    let b = i, top = ls[i];
    for (let j = i + 1; j < n; j++) if (ls[j] > top) { b = j; top = ls[j]; }
    if (b !== i) { const m = lm[i]; lm[i] = lm[b]; ls[b] = ls[i]; ls[i] = top; lm[b] = m; }
    return lm[i];
  }

  /** Every move of `me` that touches one of the threats' cells; the caller checks which of them really stop all the wins. */
  private defences(me: number, threats: number[], ply: number, hash: number) {
    const L = this.generate(me, ply, hash, false);
    const op = 1 - me, cnt = me === 0 ? this.c1 : this.c0;
    const hot = this.hot; hot.fill(0);
    for (const m of threats) {
      const x = m & 127;
      hot[x] = 1;
      if (m >= 128) hot[(m >> 7) - 1] = 1;
      for (const w of CELL_WIN[x]) if (cnt[w] >= 4 || (cnt[w] === 3 && this.top[x] !== op)) for (const c of WIN5[w]) hot[c] = 1;
      if (this.third[op] >= 2) for (let c = 0; c < N_CELLS; c++) if (this.h[c] >= 2) hot[c] = 1;
    }
    let k = 0;
    for (let i = 0; i < L.n; i++) if (hot[L.m[i] & 127] || (L.m[i] >= 128 && hot[(L.m[i] >> 7) - 1])) { L.m[k] = L.m[i]; L.s[k] = L.s[i]; k++; }
    L.n = k;
    return L;
  }

  /** The clock. The first depths are always finished, however slow the device. */
  private last = 0; private mayStop = false;
  private tick() {
    if ((++this.nodes & 255) !== 0) return;
    const now = performance.now();
    if (now - this.last > 400) this.deadline += now - this.last; // the page was asleep: that time was not spent thinking
    this.last = now;
    if (this.mayStop && now > this.deadline) throw new Stop();
  }

  /** Value for the side to move. `q`: quiescence plies used so far. */
  private search(depth: number, alpha: number, beta: number, ply: number, q: number): number {
    this.tick();
    if (this.ply >= TSO_PLY_LIMIT) return 0;
    const me = this.turn(), op = 1 - me;
    if (ply >= MAX_PLY - 2) return this.evaluate(me);
    const wl = this.wl[ply];
    if (this.winsFor(me, wl, 1)) return MATE - ply - 1;
    const threats = this.winsFor(op, wl, 8);
    if (-(MATE - ply - 2) >= beta) return beta;

    const ha = this.ha ^ ZPLY[this.ply < 6 ? this.ply : 8 + this.turn()];
    const slot = (ha & (TT_SIZE - 1)) * 4, tt = this.tt;
    let hash = -1;
    if (tt[slot] === ha && tt[slot + 1] === this.hb && tt[slot + 2] !== 0) {
      hash = (tt[slot + 2] & 0xffff) - 1;
      const d = (tt[slot + 2] >> 18) - 32, bound = (tt[slot + 2] >> 16) & 3;
      let v = tt[slot + 3];
      if (v > MATE - 500) v -= ply; else if (v < -MATE + 500) v += ply;
      if (d >= depth - q && (bound === 1 || (bound === 2 && v >= beta) || (bound === 3 && v <= alpha))) return v;
    }

    let best = -Infinity, bestM = -1;
    const a0 = alpha;
    // Passing: with no threat on the board, a side that would still be ahead after giving the turn away need not be searched in full.
    if (!threats && depth >= 3 && this.ply >= 6 && beta - alpha === 1 && Math.abs(beta) < MATE - 500 && !this.passed && this.evaluate(me) >= beta) {
      this.ply++; this.passed = true;
      const v = -this.search(depth - 3, -beta, -beta + 1, ply + 1, 0);
      this.passed = false; this.ply--;
      if (v >= beta && v < MATE - 500) return v;
    }
    this.passed = false;
    let L: MoveList;
    let limit: number;
    const quiet = !threats && depth <= 0;
    if (threats) { L = this.defences(me, wl, ply, hash); limit = L.n; } else if (quiet) {
      best = this.evaluate(me);
      if (best >= beta || q >= this.width.length) return best;
      if (best > alpha) alpha = best;
      L = this.generate(me, ply, hash, true); limit = this.width[q];
    } else { L = this.generate(me, ply, hash, false); limit = Math.min(L.n, depth >= 4 ? 34 : depth >= 2 ? 26 : 18); }

    let tried = 0;
    const tmp = this.wl[ply];
    for (let i = 0; i < L.n && tried < limit; i++) {
      const m = this.pick(L, i);
      const r = this.play(m, me);
      let v: number;
      if (r !== 0) v = r > 0 ? MATE - ply - 1 : -(MATE - ply - 1);
      else if (threats && this.winsFor(op, tmp, 1)) { this.unmake(m, me); continue; } // does not stop them all
      else if (quiet && !this.winsFor(me, tmp, 1)) { this.unmake(m, me); tried++; continue; } // not a threat after all
      else {
        tried++;
        const same = this.turn() === me; // the opening's double turns
        const nd = threats ? (depth > 0 ? depth - (ply > 24 ? 1 : 0) : 0) : quiet ? 0 : depth - 1;
        const nq = quiet ? q + 1 : q;
        if (same) v = this.search(nd, alpha, beta, ply + 1, nq);
        else if (tried === 1) v = -this.search(nd, -beta, -alpha, ply + 1, nq);
        else {
          const red = threats || quiet || depth < 3 || tried <= 4 ? 0 : depth >= 5 ? (tried > 20 ? 3 : tried > 8 ? 2 : 1) : tried > 14 ? 2 : 1;
          v = -this.search(nd - red, -alpha - 1, -alpha, ply + 1, nq);
          if (v > alpha && (red || v < beta)) v = -this.search(nd, -beta, -alpha, ply + 1, nq);
        }
      }
      this.unmake(m, me);
      if (v > best) { best = v; bestM = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!quiet) {
          if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
          const k = me * 92 * 128 + m; this.history[k] = Math.min(this.history[k] + depth * depth, 12000);
        }
        break;
      }
    }
    if (best === -Infinity) return threats ? -(MATE - ply - 2) : this.evaluate(me);
    {
      let v = best;
      if (v > MATE - 500) v += ply; else if (v < -MATE + 500) v -= ply;
      tt[slot] = ha; tt[slot + 1] = this.hb; tt[slot + 3] = v;
      tt[slot + 2] = ((Math.max(Math.min(depth, 31), 0) - q + 32) << 18) | ((best >= beta ? 2 : best > a0 ? 1 : 3) << 16) | (bestM + 1);
    }
    return best;
  }

  private forceNodes = 0;
  /**
   * Can `me`, to move, win by moves that each threaten to win at once? Every answer the other player has is tried, so a yes is a proof;
   * a no only means none was found in `left` attacking moves and the nodes given. `out` gets the first move.
   */
  private forces(me: number, left: number, ply: number, out?: number[]): boolean {
    if (ply >= MAX_PLY - 4 || this.ply >= TSO_PLY_LIMIT - 2 || --this.forceNodes < 0) return false;
    this.tick();
    const op = 1 - me, wl = this.wl[ply];
    if (this.winsFor(me, wl, 1)) { if (out) out[0] = wl[0]; return true; }
    if (!left) return false;
    const held = this.winsFor(op, wl, 1) > 0;
    const L = this.generate(me, ply, -1, true), reply = this.wl[ply + 1];
    for (let i = 0, tried = 0; i < L.n && tried < 10; i++) {
      const m = this.pick(L, i), r = this.play(m, me);
      let won = r > 0;
      if (r === 0 && this.winsFor(me, reply, 8) && !(held && this.winsFor(op, wl, 1))) {
        tried++;
        // They may win at once instead of answering.
        won = !this.winsFor(op, wl, 1);
        if (won) {
          this.winsFor(me, reply, 8);
          const D = this.defences(op, reply, ply + 1, -1), again = this.wl[ply + 1];
          for (let j = 0; won && j < D.n; j++) {
            const d = this.pick(D, j), rd = this.play(d, op);
            if (rd > 0 || (rd === 0 && !this.winsFor(me, again, 1) && !this.forces(me, left - 1, ply + 2))) won = false;
            this.unmake(d, op);
          }
        }
      }
      this.unmake(m, me);
      if (won) { if (out) out[0] = m; return true; }
      if (this.forceNodes < 0) return false;
    }
    return false;
  }

  /** The move for the side to move, thinking for about `ms`. */
  choose(g: TsoRound, ms: number, rng: () => number = Math.random): { action: TsoAction | null; score: number; depth: number } {
    this.load(g);
    const me = this.turn(), op = 1 - me;
    this.nodes = 0; this.passed = false; this.killers.fill(0); this.history.fill(0);
    // Values from the last move are kept (they hold its noise too, which is small); a new round starts clean.
    if (g.ply < 8 || g.ply < this.age) this.tt.fill(0);
    this.age = g.ply;
    this.seed = Math.floor(rng() * 0x7fffffff); this.noise = this.ply < 8 ? 60 : 18;
    const start = performance.now();
    this.deadline = Infinity;
    const wins: number[] = [];
    if (this.winsFor(me, wins, 1)) return { action: dec(wins[0]), score: MATE, depth: 1 };
    const L0 = this.generate(me, 0, -1, false);
    let root = Array.from(L0.m.subarray(0, L0.n), (m, i) => ({ m, s: L0.s[i] })).sort((x, y) => y.s - x.s);
    if (!root.length) return { action: null, score: 0, depth: 0 };
    // Drop moves that lose at once, unless every move does.
    const safe = root.filter(({ m }) => { const r = this.play(m, me); const bad = r < 0 || this.winsFor(op, wins, 1) > 0; this.unmake(m, me); return !bad; });
    if (safe.length) root = safe;
    if (root.length === 1) return { action: dec(root[0].m), score: 0, depth: 1 };
    let best = root[0].m, bestScore = 0, reached = 0;
    this.deadline = start + ms; this.last = start; this.mayStop = true;
    try {
      if (this.ply >= 8) {
        const first = [-1];
        this.deadline = start + ms * 0.1;
        try {
          for (let left = 2; left <= 12; left += 2) {
            this.forceNodes = 1 << 30;
            if (this.forces(me, left, 1, first)) return { action: dec(first[0]), score: MATE - left * 2, depth: left * 2 };
          }
        } catch (e) { if (!(e instanceof Stop)) throw e; this.load(g); }
        this.deadline = start + ms;
      }
      for (let depth = 2; depth <= 24; depth++) {
        this.mayStop = depth > 3;
        let alpha = -Infinity, top = -1, n = 0;
        const beta = Infinity;
        const width = Math.min(root.length, 60);
        for (let i = 0; i < width; i++) {
          const m = root[i].m;
          const r = this.play(m, me);
          let v: number;
          if (r < 0) v = -MATE + 1;
          else {
            const same = this.turn() === me;
            if (same) v = this.search(depth - 1, alpha, beta, 1, 0);
            else if (n === 0) v = -this.search(depth - 1, -beta, -alpha, 1, 0);
            else {
              const red = depth >= 4 && n > 8 ? 1 : 0;
              v = -this.search(depth - 1 - red, -alpha - 1, -alpha, 1, 0);
              if (v > alpha) v = -this.search(depth - 1, -beta, -alpha, 1, 0);
            }
          }
          this.unmake(m, me);
          n++;
          root[i].s = v;
          if (v > alpha) { alpha = v; top = m; best = m; bestScore = v; }
        }
        reached = depth;
        // Best first next time; the others keep their order.
        const k = root.findIndex((x) => x.m === top);
        if (k > 0) root.unshift(...root.splice(k, 1));
        if (Math.abs(alpha) > MATE - 500) break; // a forced win or loss is read out
        if (performance.now() - start > ms * 0.55) break;
      }
    } catch (e) { if (!(e instanceof Stop)) throw e; }
    this.depthReached = reached;
    return { action: dec(best), score: bestScore, depth: reached };
  }
}

export { enc as encodeTsoMove };

/** Thinking time per action in the AI match. */
export const TSO_HELL_MS = 2400;

let engine: TsoEngine | null = null;
export function chooseTsoHell(g: TsoRound, ms = TSO_HELL_MS, rng?: () => number): TsoAction | null {
  engine ??= new TsoEngine();
  return engine.choose(g, ms, rng).action;
}
