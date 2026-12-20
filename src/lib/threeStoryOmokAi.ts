/*
 * 3층 오목 AI. Plays from the public board only (everything in this game is public).
 *
 *  - easy:   takes a win in one most of the time, otherwise a noisy pick among the better-looking actions.
 *  - normal: takes a win in one, never leaves the opponent a win in one if it can help it, best action by the
 *            board evaluation.
 *  - hard:   a two-ply search over the most promising actions (the opponent's best reply, then the threats it
 *            leaves), plus the normal checks.
 * The search works on a small mutable board (apply / undo): the hard level takes ~20 ms a decision on a desktop
 * (slowest ~110 ms), so it runs inside the room reducer like the site's other board-game AIs.
 * Self-play (scripts/three-story-omok/sim.ts): hard beats normal ~90%, normal beats easy ~95%.
 */
import {
  type TsoAction, type TsoRound, type TsoSeat, LINES, N_CELLS, NEIGHBOURS, OPENING, CENTER, TSO_MAX_H, TSO_PLY_LIMIT, other, turnOf,
} from './threeStoryOmok';

/** 'hell' (매우 어려움) is the deep search in threeStoryOmokHell.ts; here it plays as 'hard' (a stand-in that is never normally asked). */
export type TsoLevel = 'easy' | 'normal' | 'hard' | 'hell';
export const TSO_LEVELS: TsoLevel[] = ['easy', 'normal', 'hard', 'hell'];

// 5-cell windows along every line.
const WINDOWS: number[][] = [];
for (const line of LINES) for (let i = 0; i + 5 <= line.length; i++) WINDOWS.push(line.slice(i, i + 5));

/** Mutable board for the search. */
class Board {
  h: Int8Array; st: Int8Array; supply: [number, number]; ply: number; first: TsoSeat;
  constructor(g: TsoRound) {
    this.h = new Int8Array(N_CELLS); this.st = new Int8Array(N_CELLS * 3).fill(-1);
    g.stacks.forEach((s, c) => { this.h[c] = s.length; s.forEach((v, k) => { this.st[c * 3 + k] = v; }); });
    this.supply = [g.supply[0], g.supply[1]]; this.ply = g.ply; this.first = g.first;
  }
  top(c: number) { const h = this.h[c]; return h ? this.st[c * 3 + h - 1] : -1; }
  turn(): TsoSeat {
    if (this.ply < OPENING.length) return OPENING[this.ply] === 'first' ? this.first : other(this.first);
    return (this.ply - OPENING.length) % 2 === 0 ? this.first : other(this.first);
  }
  opening() { return this.ply < OPENING.length; }
  actions(seat: TsoSeat): TsoAction[] {
    const out: TsoAction[] = [];
    const open = this.opening();
    if (this.supply[seat] > 0) {
      for (let c = 0; c < N_CELLS; c++) {
        if (this.h[c]) continue;
        if (open && (c === CENTER || NEIGHBOURS[c].some((n) => this.top(n) === seat))) continue;
        out.push({ k: 'place', to: c });
      }
    }
    if (!open) {
      for (let from = 0; from < N_CELLS; from++) {
        const hf = this.h[from];
        if (!hf || this.st[from * 3 + hf - 1] !== seat) continue;
        for (const to of NEIGHBOURS[from]) { const ht = this.h[to]; if (ht <= hf && ht < TSO_MAX_H) out.push({ k: 'move', from, to }); }
      }
    }
    return out;
  }
  apply(a: TsoAction, seat: TsoSeat) {
    if (a.k === 'place') { this.st[a.to * 3] = seat; this.h[a.to] = 1; this.supply[seat] -= 1; }
    else { const hf = --this.h[a.from]; this.st[a.from * 3 + hf] = -1; this.st[a.to * 3 + this.h[a.to]] = seat; this.h[a.to] += 1; }
    this.ply += 1;
  }
  undo(a: TsoAction, seat: TsoSeat) {
    this.ply -= 1;
    if (a.k === 'place') { this.st[a.to * 3] = -1; this.h[a.to] = 0; this.supply[seat] += 1; }
    else { this.h[a.to] -= 1; this.st[a.to * 3 + this.h[a.to]] = -1; this.st[a.from * 3 + this.h[a.from]] = seat; this.h[a.from] += 1; }
  }
  wins(seat: TsoSeat): boolean {
    for (const line of LINES) {
      let run = 0;
      for (const c of line) { if (this.top(c) === seat) run += 1; else { if (run === 5) return true; run = 0; } }
      if (run === 5) return true;
    }
    let n = 0;
    for (let c = 0; c < N_CELLS; c++) if (this.h[c] === 3 && this.st[c * 3 + 2] === seat) n += 1;
    if (n >= 5) return true;
    if (n >= 3) {
      // Three joined third-level stones (line, bend or triangle): a third-level stone with two such neighbours.
      for (let c = 0; c < N_CELLS; c++) {
        if (!this.third(c, seat)) continue;
        let k = 0;
        for (const x of NEIGHBOURS[c]) if (this.third(x, seat) && ++k >= 2) return true;
      }
    }
    return false;
  }
  third(c: number, seat: TsoSeat) { return this.h[c] === 3 && this.st[c * 3 + 2] === seat; }
  /** Result of the last action by `mover`: 1 mover wins, -1 the other wins, 0 nothing. */
  outcome(mover: TsoSeat): number {
    if (this.wins(mover)) return 1;
    if (this.wins(other(mover))) return -1;
    return 0;
  }
}

const LINE_W = [0, 1, 6, 30, 160, 0];
/** Static value of the board for `me` (positive = good). */
function evaluate(b: Board, me: TsoSeat): number {
  const op = other(me);
  let score = 0;
  for (const w of WINDOWS) {
    let m = 0, o = 0;
    for (const c of w) { const t = b.top(c); if (t === me) m++; else if (t === op) o++; }
    // A window with the opponent's stones in it is not dead (they can be covered), only much weaker.
    if (o === 0) score += LINE_W[m]; else if (m === 0) score -= LINE_W[o] * 1.15;
    else score += (LINE_W[m] - LINE_W[o]) * 0.15;
  }
  let my3 = 0, op3 = 0;
  for (let c = 0; c < N_CELLS; c++) {
    const h = b.h[c];
    if (!h) continue;
    const t = b.st[c * 3 + h - 1];
    const sign = t === me ? 1 : -1;
    if (h === 3) { if (t === me) my3++; else op3++; }
    else if (h === 2) {
      // A two-high stack I top next to another two-high stack can climb to level three.
      let pairs = 0;
      for (const n of NEIGHBOURS[c]) if (b.h[n] === 2) pairs++;
      score += sign * (4 + pairs * 6);
    } else score += sign * 1;
  }
  score += THIRD_W[Math.min(my3, 5)] - THIRD_W[Math.min(op3, 5)] * 1.15;
  score += thirdPairs(b, me) - thirdPairs(b, op) * 1.2;
  // Stones in hand are options.
  score += (b.supply[me] - b.supply[op]) * 0.6;
  return score;
}
const THIRD_W = [0, 22, 55, 110, 240, 0];

/**
 * Pairs of `seat`'s third-level stones that one more joined third-level stone would turn into a win: side by side
 * (any third-level stone of `seat` next to either end wins), or one cell apart with the middle not topped at level
 * three by the other side (a third-level stone in the middle wins).
 */
function thirdPairs(b: Board, seat: TsoSeat): number {
  const mine: number[] = [];
  for (let c = 0; c < N_CELLS; c++) if (b.third(c, seat)) mine.push(c);
  if (mine.length < 2) return 0;
  const op = other(seat);
  let v = 0;
  for (let i = 0; i < mine.length; i++) {
    const nb = NEIGHBOURS[mine[i]];
    for (let j = i + 1; j < mine.length; j++) {
      if (nb.includes(mine[j])) { v += 70; continue; }
      for (const m of nb) if (NEIGHBOURS[m].includes(mine[j]) && !b.third(m, op)) { v += 30; break; }
    }
  }
  return v;
}

const WIN = 1e6;

/** Actions of `seat` that win at once. */
function winningActions(b: Board, seat: TsoSeat, list = b.actions(seat)): TsoAction[] {
  const out: TsoAction[] = [];
  for (const a of list) { b.apply(a, seat); if (b.outcome(seat) === 1) out.push(a); b.undo(a, seat); }
  return out;
}

/** How many actions would win for `seat` if it were its turn (the threats the side to move must answer). */
function threatCount(b: Board, seat: TsoSeat): number {
  let n = 0;
  for (const a of b.actions(seat)) { b.apply(a, seat); if (b.outcome(seat) === 1) n++; b.undo(a, seat); if (n >= 2) break; }
  return n;
}

/** One-ply scores of every action of the side to move (wins are WIN, self-losses -WIN). */
function scored(b: Board, seat: TsoSeat): { a: TsoAction; s: number }[] {
  return b.actions(seat).map((a) => {
    b.apply(a, seat);
    const o = b.outcome(seat);
    const s = o === 1 ? WIN : o === -1 ? -WIN : evaluate(b, seat);
    b.undo(a, seat);
    return { a, s };
  });
}

type Rng = () => number;

/** Chooses `seat`'s action in round `g`. `rng` is for tests and self-play (defaults to Math.random). */
export function chooseTsoAction(g: TsoRound, level: TsoLevel, rng: Rng = Math.random): TsoAction | null {
  const seat = turnOf(g);
  const b = new Board(g);
  const all = scored(b, seat);
  if (!all.length) return null;
  all.sort((x, y) => y.s - x.s);
  const wins = all.filter((x) => x.s >= WIN);
  if (wins.length && (level !== 'easy' || rng() < 0.8)) return wins[0].a;
  if (level === 'easy') {
    const pool = all.filter((x) => x.s > -WIN).slice(0, 10);
    const pick = pool.length ? pool : all;
    // Softly prefer the top of the pool.
    return pick[Math.floor(Math.pow(rng(), 1.8) * pick.length)].a;
  }
  const op = other(seat);
  const opening = g.ply < OPENING.length;
  const K = level === 'hard' || level === 'hell' ? (opening ? 10 : 56) : 24;
  let candidates = all.filter((x) => x.s > -WIN).slice(0, K);
  // Facing a win in one (a five, or a third-level stone joining two): look only at the actions that stop every such
  // win, from the whole list. The best few by the one-ply score can all miss the one quiet move that blocks.
  if (winningActions(b, op).length) {
    const stops = all.filter((x) => {
      if (x.s <= -WIN) return false;
      b.apply(x.a, seat);
      const safe = b.ply >= TSO_PLY_LIMIT || winningActions(b, op).length === 0;
      b.undo(x.a, seat);
      return safe;
    });
    if (stops.length) candidates = stops.slice(0, K);
  }
  if (!candidates.length) return all[0].a;
  let best: TsoAction = candidates[0].a;
  let bestScore = -Infinity;
  for (const { a, s } of candidates) {
    b.apply(a, seat);
    let value: number;
    const opMoves = b.ply >= TSO_PLY_LIMIT ? [] : b.actions(op);
    const opWins = opMoves.length ? winningActions(b, op, opMoves) : [];
    if (opWins.length) value = -WIN / 2 + s * 1e-3;
    else if (level === 'normal') value = s + (rng() - 0.5) * 6;
    else {
      // Minimax over the opponent's most promising replies; each leaf is my evaluation plus the wins I then threaten.
      const replies = opMoves.map((r) => {
        b.apply(r, op);
        const o = b.outcome(op);
        const v = o === 1 ? WIN : o === -1 ? -WIN : evaluate(b, op);
        b.undo(r, op);
        return { r, v };
      }).filter((x) => x.v > -WIN).sort((x, y) => y.v - x.v).slice(0, 28);
      value = replies.length ? Infinity : s;
      for (const { r } of replies) {
        b.apply(r, op);
        const myWins = b.ply >= TSO_PLY_LIMIT ? 0 : winningActions(b, seat).length;
        const theirThreats = myWins ? 0 : threatCount(b, op);
        // My turn again: a win in one is a won line; facing two threats is close to lost.
        const leaf = myWins ? WIN / 4 : evaluate(b, seat) - (theirThreats >= 2 ? 3000 : theirThreats * 900);
        b.undo(r, op);
        if (leaf < value) value = leaf;
        if (value <= bestScore) break; // cannot beat the best candidate any more
      }
      value += (rng() - 0.5) * 2;
    }
    b.undo(a, seat);
    if (value > bestScore) { bestScore = value; best = a; }
  }
  return best;
}

/** Whether the AI (as the chooser) goes first: first player is ahead in self-play, so the stronger levels take it. */
export function chooseTsoFirst(level: TsoLevel, rng: Rng = Math.random): boolean {
  return level === 'easy' ? rng() < 0.5 : true;
}
