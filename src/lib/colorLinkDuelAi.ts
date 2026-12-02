// 컬러 링크 AI. 매우 어려움 ('hell') plays best by the rules' own logic (below); 어려움 and 보통 are the same player
// with human-like gaps: they plan only some of their turns and now and then miss a board that can no longer be
// joined (see CLD_LEVELS). 매우 어려움:
//
// - It calls 불가능 exactly when the solver proves the board cannot be joined, and proves its own boards with the
//   solver's lines, so it never loses a proof it could win and never calls a board that can be saved.
// - Placing: a player can always complete two lone colours at the ends of their lines, so the only way to get
//   stuck is to face exactly one lone colour with no room left for a new colour's line. The AI looks for a
//   placement that leaves the opponent exactly there (checked cell by cell with the solver). Failing that it
//   keeps the race of space in its favour: it counts how many more 6-cell lines the free ground still holds
//   and steers to the side of that count the opponent cannot win from, and it avoids placements that hand
//   the opponent such a finishing move.
import {
  CLD_CELLS, CLD_COLORS, CLD_MIN, type CldBoard, type CldPaths, type SolveResult, cldNeighbors, dist, emptyCount, leftOf, loneColors, place, solve,
  stonesOf, stonesToPlace,
} from './colorLinkDuel';
import { rng } from './colorlink';

/**
 * AI strength. 'hell' (매우 어려움) is the full AI: it was the game's only AI until 11/26 and people won 2.7% of 590 games.
 * - plan: share of its turns on which it looks for a finishing move and steers the race of space; on the other turns
 *   it places anywhere the lines can still be joined.
 * - miss: chance per turn that it overlooks a board that can no longer be joined (it then plays on instead of calling it).
 * - slip: chance per turn that it places without checking the lines at all (the placement may break the board).
 * 어려움 aims at about one human win in four, 보통 at about one in two; first guesses, to be retuned from play data.
 */
export type CldLevel = 'normal' | 'hard' | 'hell';
export const CLD_LEVELS: Record<CldLevel, { plan: number; miss: number; slip: number }> = {
  normal: { plan: 0, miss: 0.5, slip: 0.07 },
  hard: { plan: 0.4, miss: 0.3, slip: 0 },
  hell: { plan: 1, miss: 0, slip: 0 },
};
export const isCldLevel = (v: unknown): v is CldLevel => v === 'normal' || v === 'hard' || v === 'hell';

export type CldAiMove = { kind: 'declare' } | { kind: 'place'; stones: [number, number][] };

const FAST_CAP = 40_000;
const SURE_CAP = 4_000_000;

/** The board after the opponent's move: call 불가능 only when the solver proves it. */
export const aiShouldDeclare = (board: ArrayLike<number>) => solve(board, { cap: SURE_CAP }).status === 'none';

/** Lines that prove the board (the AI's proof), or null when it cannot. */
export const aiProof = (board: ArrayLike<number>): CldPaths | null => solve(board, { cap: SURE_CAP }).paths;

/* ------------------------------------------------------------------ space counting */

/** Cells no stone or line uses in `paths`. */
function freeCells(board: ArrayLike<number>, paths: CldPaths): Uint8Array {
  const free = new Uint8Array(CLD_CELLS);
  for (let i = 0; i < CLD_CELLS; i++) free[i] = board[i] ? 0 : 1;
  for (const p of paths) if (p) for (const c of p) free[c] = 0;
  return free;
}

/** A simple run of `len` free cells starting at `start` (itself free), hugging walls; null when none. */
function runFrom(free: Uint8Array, start: number, len: number): number[] | null {
  const path = [start];
  free[start] = 0;
  const grow = (): boolean => {
    if (path.length === len) return true;
    const head = path[path.length - 1];
    const moves = cldNeighbors[head].filter((j) => free[j]);
    moves.sort((a, b) => around(free, a) - around(free, b));
    for (const j of moves) {
      free[j] = 0; path.push(j);
      if (grow()) return true;
      path.pop(); free[j] = 1;
    }
    return false;
  };
  const ok = grow();
  for (const c of path) free[c] = 1;
  return ok ? path : null;
}
const around = (free: Uint8Array, cell: number) => { let n = 0; for (const j of cldNeighbors[cell]) if (free[j]) n++; return n; };

/** Roughly how many more new colours' lines (CLD_MIN cells each) the free ground holds: greedy packing, corners first. */
export function freeLines(free: Uint8Array): number {
  const f = free.slice();
  let count = 0;
  for (;;) {
    const cells = [];
    for (let i = 0; i < CLD_CELLS; i++) if (f[i]) cells.push(i);
    cells.sort((a, b) => around(f, a) - around(f, b));
    let found: number[] | null = null;
    for (const c of cells) { found = runFrom(f, c, CLD_MIN); if (found) break; }
    if (!found) return count;
    for (const c of found) f[c] = 0;
    count++;
  }
}

/* ------------------------------------------------------------------ race of space */

// Abstract race: `s` lone colours facing the mover (always odd after the opening stone), `f` free lines.
// Moves: complete two lone colours (s-2), complete one and start one (f-1), start two (s+2, f-2).
// The mover with one lone colour and no free line is stuck. WIN[s][f]: the mover wins.
const MAX_S = 15, MAX_F = 12;
const WIN: boolean[][] = (() => {
  const win = Array.from({ length: MAX_S + 3 }, () => Array<boolean>(MAX_F + 1).fill(false));
  for (let f = 0; f <= MAX_F; f++) {
    for (let s = MAX_S; s >= 0; s--) {
      const next: [number, number][] = [];
      if (s >= 2) next.push([s - 2, f]);
      if (s >= 1 && f >= 1) next.push([s, f - 1]);
      if (f >= 2 && s + 2 <= MAX_S) next.push([s + 2, f - 2]);
      win[s][f] = next.some(([a, b]) => !win[a][b]);
    }
  }
  return win;
})();
export const raceWin = (s: number, f: number) => WIN[Math.min(s, MAX_S)][Math.min(f, MAX_F)];

/* ------------------------------------------------------------------ placements */

/** Every legal placement, as [cell, colour] lists. New colours are interchangeable, so one stands for all. */
function placements(board: CldBoard, opening: boolean): [number, number][][] {
  const need = stonesToPlace(board, opening);
  if (!need) return [];
  const lone = loneColors(board);
  const unused = Array.from({ length: CLD_COLORS }, (_, i) => i + 1).filter((k) => leftOf(board, k) === 2);
  const empty: number[] = [];
  for (let i = 0; i < CLD_CELLS; i++) if (!board[i]) empty.push(i);
  const kinds: number[] = [...lone, ...(unused.length ? [unused[0]] : [])];
  const out: [number, number][][] = [];
  if (need === 1) {
    for (const k of kinds) for (const c of empty) out.push([[c, k]]);
    return out;
  }
  for (let a = 0; a < kinds.length; a++) {
    for (let b = a; b < kinds.length; b++) {
      let ka = kinds[a], kb = kinds[b];
      if (ka === kb) {
        // Two new colours.
        if (!unused.length || lone.includes(ka) || unused.length < 2) continue;
        ka = unused[0]; kb = unused[1];
        for (let i = 0; i < empty.length; i++) for (let j = i + 1; j < empty.length; j++) out.push([[empty[i], ka], [empty[j], kb]]);
        continue;
      }
      for (const c of empty) for (const d of empty) if (c !== d) out.push([[c, ka], [d, kb]]);
    }
  }
  return out;
}

/** Whether a player facing `board` (two stones to place) is stuck: one lone colour and no cell for a new colour. */
export function stuck(board: CldBoard, budget = { n: Infinity }): boolean {
  if (stonesToPlace(board, false) < 2) return false;
  const lone = loneColors(board);
  if (lone.length !== 1) return lone.length === 0 ? stuckFresh(board, budget) : false;
  const unused = Array.from({ length: CLD_COLORS }, (_, i) => i + 1).find((k) => leftOf(board, k) === 2);
  if (!unused) return false;
  // Completing the lone colour at the end of its line is always free, so it comes down to fitting one new colour.
  for (let c = 0; c < CLD_CELLS; c++) {
    if (board[c]) continue;
    if (budget.n-- <= 0) return false;
    const trial = board.slice(); trial[c] = unused;
    if (solve(trial, { cap: FAST_CAP }).status !== 'none') return false;
  }
  return true;
}
// No lone colour: two new colours have to fit (only reachable through odd placements, kept for completeness).
function stuckFresh(board: CldBoard, budget: { n: number }): boolean {
  const unused = Array.from({ length: CLD_COLORS }, (_, i) => i + 1).filter((k) => leftOf(board, k) === 2);
  if (unused.length < 2) return false;
  for (let c = 0; c < CLD_CELLS; c++) {
    if (board[c]) continue;
    if (budget.n-- <= 0) return false;
    const trial = board.slice(); trial[c] = unused[0];
    const res = solve(trial, { cap: FAST_CAP });
    if (res.status !== 'none' && !stuck(trial, budget)) return false;
  }
  return true;
}

type Scored = { stones: [number, number][]; board: CldBoard; score: number; s: number; f: number };

/**
 * The AI's placement. `deadline` (ms timestamp) bounds the thinking; `seed` varies its choice between
 * equally good placements. 매우 어려움 reads the moves (hellPlace); 어려움 and 보통 play the space race below.
 */
export function aiPlace(board: CldBoard, opening: boolean, seed = Date.now(), deadline = Date.now() + 2500, level: CldLevel = 'hell'): [number, number][] {
  return level === 'hell' ? hellPlace(board, opening, seed, deadline) : aiPlaceClassic(board, opening, seed, deadline, level);
}

/**
 * The space-race player: 어려움 and 보통 (with their gaps), and 매우 어려움 until 12/02 (the arena's "old hell").
 * `level` 'hell' here means the full space-race player, every turn planned.
 */
export function aiPlaceClassic(board: CldBoard, opening: boolean, seed = Date.now(), deadline = Date.now() + 2500, level: CldLevel = 'hell'): [number, number][] {
  const rand = rng(seed);
  const all = placements(board, opening);
  if (!all.length) return [];
  const skill = CLD_LEVELS[level];
  // The softer levels on a turn without a plan: the first placement (in random order) that can still be joined,
  // or on a slip any placement at all.
  if (!opening && level !== 'hell' && rand() >= skill.plan) {
    const slip = rand() < skill.slip;
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    if (slip) return all[0];
    for (const stones of all) {
      if (Date.now() > deadline + 1500) break;
      if (solve(place(board, stones), { cap: FAST_CAP }).status === 'ok') return stones;
    }
    return all[0];
  }
  if (opening) {
    // Any opening stone; away from the very edge leaves more for the race.
    const inner = all.filter(([[c]]) => cldNeighbors[c].length === 4 && cldNeighbors[c].every((j) => board[j] === 0));
    return (inner.length ? inner : all)[Math.floor(rand() * (inner.length || all.length))];
  }
  // Shuffle, then keep the placements the solver can join.
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const good: Scored[] = [];
  let hardest: { stones: [number, number][]; nodes: number } | null = null;
  for (const stones of all) {
    // Out of time: stop with what was found (a squeezed board with nothing joinable gets a little longer).
    if (Date.now() > deadline && (good.length || Date.now() > deadline + 1500)) break;
    const next = place(board, stones);
    const res = solve(next, { cap: FAST_CAP });
    if (res.status !== 'ok') {
      // Nothing joinable at all: keep the one that is hardest to see through.
      if (!hardest || res.nodes > hardest.nodes) hardest = { stones, nodes: res.nodes };
      continue;
    }
    const s = loneColors(next).length;
    const f = freeLines(freeCells(next, res.paths!));
    // The opponent is stuck only facing one lone colour with no free line in some way of joining.
    const score = (s === 1 && f === 0 ? 1000 : 0) + (raceWin(s, f) ? 0 : 100) - f + rand() * 0.5;
    good.push({ stones, board: next, score, s, f });
  }
  if (!good.length) return hardest?.stones ?? all[0];
  good.sort((a, b) => b.score - a.score);
  // Placements that may leave the opponent stuck: confirm with every cell.
  for (const cand of good) {
    if (cand.score < 1000 || Date.now() > deadline + 1500) break;
    if (stuck(cand.board)) return cand.stones;
    cand.score -= 1000;
  }
  good.sort((a, b) => b.score - a.score);
  // Among the rest, skip placements after which the opponent has a finishing move of their own.
  const end = Date.now() + Math.max(600, deadline - Date.now());
  for (const cand of good.slice(0, 12)) {
    if (Date.now() > end) return cand.stones;
    if (!opponentFinishes(cand.board, end)) return cand.stones;
  }
  return good[0].stones;
}

/** Whether the player to move on `board` has a placement that leaves the other one stuck. */
function opponentFinishes(board: CldBoard, end: number): boolean {
  const options = placements(board, false);
  for (const stones of options) {
    if (Date.now() > end) return false;
    const next = place(board, stones);
    if (loneColors(next).length !== 1) continue;
    const res = solve(next, { cap: FAST_CAP });
    if (res.status !== 'ok') continue;
    if (freeLines(freeCells(next, res.paths!)) > 0) continue;
    if (stuck(next, { n: 60 })) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ 매우 어려움: reading the moves (from 12/02) */

// The space-race player above trusts one count of the open ground. From 12/02 매우 어려움 reads the moves on top
// of it. What decides a game is the finishing move: a placement after which the opponent faces one lone colour and
// no room left for a new colour's line (they are stuck). With the time it has (hellPlace):
//
// 1. It works out every placement, one stone at a time from a way of joining the board drawn tight: a stone whose
//    line fits beside the others needs no solver; a line that runs into another one (under the stone or in the way)
//    has that one drawn again around it; a first stone that still does not fit goes to the solver.
// 2. It looks for a finishing move of its own: among those placements, with the solver's sweep, then (once the
//    open ground is small) every placement that could finish, each with the full solver. One found is played.
// 3. Otherwise it takes the space-race player's choice (the placement leaving the opponent the fewest new lines,
//    on the winning side of the race) and reads the opponent's answers to it: a quick look, the sweep, then every
//    finishing-type answer with the full solver. If none finishes, that choice is played.
// 4. If one does, it reads the other placements, alpha-beta and one ply deeper each pass until the deadline
//    (positions remembered), ordered by the room they leave the opponent (the open cells a new colour could
//    still start on: fewer first) with the space race on top, and plays the best one that holds.
// Every placement it works out comes with lines that join the board. Step 3 is the space-race player with its usual
// 0.9 s whenever there is room for it, so on a slow phone it still plays at least that well in practice.

/** A joined position: the board, one way of joining it, its open cells and the lone colours the mover faces. */
type Pos = { board: CldBoard; paths: CldPaths; free: Uint8Array; s: number };
/** A placement and the position it leaves (the opponent to move). */
type Kid = Pos & { stones: [number, number][]; key?: string; room: number; f?: number; tight?: boolean };
const keyOf = (k: Kid) => (k.key ??= k.board.join(','));
/** `proof`: the solver effort per cell when checking that a placement leaves the opponent stuck (see stuckBy). */
type Search = {
  end: number; solved: Map<string, SolveResult>; stuck: Map<string, boolean>; tt: Map<string, { depth: number; v: number }>; out: boolean; proof: number;
  /** Checking the opponent's finishing moves: a cell the solver cannot decide within `proof` counts as no room. */
  wary: boolean;
};

const WIN_V = 100_000;
/** 매우 어려움's think time per placement on the game page (in its worker; the other levels get 900 ms). */
export const CLD_HELL_THINK_MS = 2500;
/** Each pass searches this many of the best placements at the root (the rest keep the shallower reading). */
const ROOT_BEAM = [Infinity, Infinity, 16, 10, 8, 6];
/**
 * Per search for a finishing move (the full search at the root has no limits): boards checked cell by cell at most,
 * the time (ms) those checks may take, and the time the sweep's solver may take.
 */
const KILL_CHECKS = 60;
const SCAN_PROOF_MS = 100;
const SWEEP_MS = 150;
/** Open room (after the first stone) at or below which the sweep also tries second stones with the solver. */
const TIGHT_ROOM = 30;
/** Open room at or below which the opponent's answers to a root placement get the solver's sweep too. */
const SWEEP_ROOM = 45;
/** Time (ms) one board may take to be checked cell by cell while reading ahead. */
const STUCK_MS = 40;
/** Solver effort per cell when checking a finishing move while reading ahead. */
const READ_PROOF = 3_000;
/** Open room (after the first stone) above which a second stone is not tried as a finishing move. */
const KILL_ROOM = 30;
/** Solver effort for stones tried with the solver while looking for finishing moves (past it the stone is skipped). */
const SECOND_CAP = 3_000;
/** Answers read at each node below the root before stopping, once one of them holds (all of them otherwise). */
const NODE_BEAM = 8;

const solveCached = (board: CldBoard, sr: Search, cap = FAST_CAP) => {
  const key = board.join(',');
  let res = sr.solved.get(key);
  if (!res) {
    res = solve(board, { cap });
    if (res.paths) res = { ...res, paths: tighten(board, res.paths) };
    sr.solved.set(key, res);
  }
  return res;
};

/**
 * A way of joining redrawn tight: lone colours' lines lifted, pairs' lines shortened (the shortest route of CLD_MIN
 * cells or more around the others), then the lone lines drawn again hugging walls. The open ground left over is then
 * measured fairly, and new stones fit beside the lines more often. Falls back to the pairs alone if a lone line no
 * longer fits.
 */
function tighten(board: CldBoard, paths: CldPaths): CldPaths {
  const pairsOnly = shortenPairs(board, paths.slice(), freeCells(board, paths));
  const out = paths.slice();
  const free = freeCells(board, out);
  const lone: number[] = [];
  for (let k = 1; k < out.length; k++) {
    const p = out[k];
    if (!p || board[p[p.length - 1]] === k) continue;
    lone.push(k);
    for (let i = 1; i < p.length; i++) free[p[i]] = 1;
  }
  if (!lone.length) return pairsOnly;
  shortenPairs(board, out, free);
  for (const k of lone) {
    const a = out[k]![0];
    free[a] = 1;
    const line = runFrom(free, a, CLD_MIN);
    free[a] = 0;
    if (!line) return pairsOnly;
    for (const c of line) free[c] = 0;
    out[k] = line;
  }
  return out;
}
/** Pairs' lines shortened in place (`free`: the open cells, kept up to date). */
function shortenPairs(board: CldBoard, out: CldPaths, free: Uint8Array): CldPaths {
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 1; k < out.length; k++) {
      const p = out[k];
      if (!p || p.length <= CLD_MIN || board[p[p.length - 1]] !== k) continue;
      for (let i = 1; i < p.length - 1; i++) free[p[i]] = 1;
      const end = p[p.length - 1];
      free[end] = 1;
      const q = lineTo(free, p[0], end);
      free[end] = 0;
      const best = q && q.length < p.length ? q : p;
      for (let i = 1; i < best.length - 1; i++) free[best[i]] = 0;
      out[k] = best;
    }
  }
  return out;
}

/** Open cells in pockets big enough for a new colour's line (CLD_MIN cells or more): the opponent's room. */
function openRoom(free: Uint8Array): number {
  const seen = new Uint8Array(CLD_CELLS);
  const stack: number[] = [];
  let room = 0;
  for (let i = 0; i < CLD_CELLS; i++) {
    if (!free[i] || seen[i]) continue;
    let size = 0;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const x = stack.pop()!; size++;
      for (const j of cldNeighbors[x]) if (free[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
    }
    if (size >= CLD_MIN) room += size;
  }
  return room;
}
/** Pockets' new lines, counted roughly (each pocket's cells / CLD_MIN): a cheap stand-in for freeLines. */
function roughLines(free: Uint8Array): number {
  const seen = new Uint8Array(CLD_CELLS);
  const stack: number[] = [];
  let lines = 0;
  for (let i = 0; i < CLD_CELLS; i++) {
    if (!free[i] || seen[i]) continue;
    let size = 0;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const x = stack.pop()!; size++;
      for (const j of cldNeighbors[x]) if (free[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
    }
    lines += Math.floor(size / CLD_MIN);
  }
  return lines;
}

/** Whether a new colour's line fits in these open cells as they are. */
function hasRun(free: Uint8Array): boolean {
  for (let i = 0; i < CLD_CELLS; i++) if (free[i] && runFrom(free, i, CLD_MIN)) return true;
  return false;
}

/**
 * The shortest line from stone `a` to open cell `b` with CLD_MIN cells or more, over open cells: the shortest route
 * when that is long enough, else the shortest detour (so the room it leaves is measured fairly).
 */
function lineTo(free: Uint8Array, a: number, b: number, wind = true): number[] | null {
  const prev = new Int16Array(CLD_CELLS).fill(-1);
  prev[a] = a;
  const queue = [a];
  let found = false;
  for (let h = 0; h < queue.length && !found; h++) {
    for (const j of cldNeighbors[queue[h]]) {
      if (prev[j] >= 0 || !free[j]) continue;
      prev[j] = queue[h];
      if (j === b) { found = true; break; }
      queue.push(j);
    }
  }
  if (!found) return null;
  const route = [b];
  for (let c = prev[b]; c !== a; c = prev[c]) route.push(c);
  route.push(a);
  if (route.length >= CLD_MIN) return route.reverse();
  // Too short: a detour of exactly `len` cells, the shortest that fits (same colouring parity as the route).
  const path = [a];
  const on = new Uint8Array(CLD_CELLS);
  on[a] = 1;
  let steps = 0;
  const go = (len: number): boolean => {
    if (++steps > 4000) return false;
    const head = path[path.length - 1];
    const left = len - path.length;
    if (left === 1) return cldNeighbors[head].includes(b) ? (path.push(b), true) : false;
    if (dist(head, b) > left) return false;
    for (const j of cldNeighbors[head]) {
      if (!free[j] || on[j] || j === b) continue;
      on[j] = 1; path.push(j);
      if (go(len)) return true;
      path.pop(); on[j] = 0;
    }
    return false;
  };
  for (let len = CLD_MIN + ((CLD_MIN - route.length) % 2); len <= CLD_MIN + 5; len += 2) if (go(len)) return path;
  if (!wind) return null;
  // No short detour: a long one, winding round whatever is in the way (hugging walls, the way a squeezed line goes).
  path.length = 1;
  on.fill(0);
  on[a] = 1;
  steps = 0;
  const winding = (): boolean => {
    if (++steps > 1000) return false;
    const head = path[path.length - 1];
    if (path.length + 1 >= CLD_MIN && cldNeighbors[head].includes(b)) { path.push(b); return true; }
    const moves = cldNeighbors[head].filter((j) => free[j] && !on[j] && j !== b);
    moves.sort((x, y) => around(free, x) - around(free, y));
    for (const j of moves) {
      on[j] = 1; path.push(j);
      if (winding()) return true;
      path.pop(); on[j] = 0;
    }
    return false;
  };
  return winding() ? path : null;
}

/** A colour's line drawn again over the open cells `work` (its stones are let through), or null. */
function redraw(work: Uint8Array, line: number[], pair: boolean): number[] | null {
  const a = line[0], b = line[line.length - 1];
  if (pair) {
    work[b] = 1;
    const out = lineTo(work, a, b);
    work[b] = 0;
    return out;
  }
  work[a] = 1;
  const out = runFrom(work, a, CLD_MIN);
  work[a] = 0;
  return out;
}

/**
 * One stone added to a joined position (`partner`: the second stone of a lone colour, else a new colour's first),
 * with a way of joining the result, or null when it does not fit. Its line is drawn into the open ground; a stone
 * dropped on another colour's line has that line drawn again around it. Otherwise, with `solveOk`, the solver decides.
 */
function addStone(pos: Pos, cell: number, color: number, partner: boolean, solveOk: boolean, sr: Search, cap = FAST_CAP): Pos | null {
  if (pos.board[cell] !== 0) return null;
  const own = partner ? pos.paths[color]! : null;
  // The other colour whose line runs through the cell, if any.
  let other = -1;
  if (!pos.free[cell] && !own?.includes(cell)) {
    for (let k = 1; k < pos.paths.length && other < 0; k++) if (k !== color && pos.paths[k]?.includes(cell)) other = k;
  }
  const otherLine = other > 0 ? pos.paths[other]! : null;
  const otherPair = !!otherLine && pos.board[otherLine[otherLine.length - 1]] === other;
  for (let order = 0; order < (otherLine ? 2 : 1); order++) {
    const work = pos.free.slice();
    if (own) for (let i = 1; i < own.length; i++) work[own[i]] = 1;
    if (otherLine) for (let i = 1; i < otherLine.length - (otherPair ? 1 : 0); i++) work[otherLine[i]] = 1;
    let redrawn: number[] | null = null;
    if (order === 1) {
      work[cell] = 0;
      redrawn = redraw(work, otherLine!, otherPair);
      if (!redrawn) continue;
      for (const c of redrawn) work[c] = 0;
      work[cell] = 1;
    }
    const mine = own ? lineTo(work, own[0], cell) : runFrom(work, cell, CLD_MIN);
    if (!mine) continue;
    for (const c of mine) work[c] = 0;
    if (otherLine && order === 0) {
      redrawn = redraw(work, otherLine, otherPair);
      if (!redrawn) continue;
      for (const c of redrawn) work[c] = 0;
    }
    const paths = pos.paths.slice();
    paths[color] = mine;
    if (redrawn) paths[other] = redrawn;
    return { board: place(pos.board, [[cell, color]]), paths, free: work, s: pos.s + (partner ? -1 : 1) };
  }
  // A line that has to cross another colour's line: that line is freed and drawn again after this one.
  if (!otherLine) {
    for (let x = 1; x < pos.paths.length; x++) {
      const xl = pos.paths[x];
      if (x === color || !xl) continue;
      const xPair = pos.board[xl[xl.length - 1]] === x;
      const work = pos.free.slice();
      if (own) for (let n = 1; n < own.length; n++) work[own[n]] = 1;
      for (let n = 1; n < xl.length - (xPair ? 1 : 0); n++) work[xl[n]] = 1;
      if (!work[cell]) continue;
      const mine = own ? lineTo(work, own[0], cell, false) : runFrom(work, cell, CLD_MIN);
      if (!mine) continue;
      if (!mine.some((c) => xl.includes(c))) continue; // it did not need x's cells: the plain attempt covered it
      for (const c of mine) work[c] = 0;
      const again = redraw(work, xl, xPair);
      if (!again) continue;
      for (const c of again) work[c] = 0;
      const paths = pos.paths.slice();
      paths[color] = mine;
      paths[x] = again;
      return { board: place(pos.board, [[cell, color]]), paths, free: work, s: pos.s + (partner ? -1 : 1) };
    }
  }
  if (!solveOk) return null;
  const board = place(pos.board, [[cell, color]]);
  const res = solveCached(board, sr, cap);
  if (res.status !== 'ok') return null;
  return { board, paths: res.paths!, free: freeCells(board, res.paths!), s: pos.s + (partner ? -1 : 1) };
}

const unusedColors = (board: CldBoard) => Array.from({ length: CLD_COLORS }, (_, i) => i + 1).filter((k) => leftOf(board, k) === 2);

/**
 * The placements from `pos` (its mover's options), each with the position it leaves. `solveFirst`: a first stone that
 * does not fit beside the lines is tried with the solver (at the root; while reading ahead the lines drawn beside the
 * others are enough). When time runs out (sr.out), the placements worked out so far.
 */
function expand(pos: Pos, sr: Search, solveFirst = true): Kid[] {
  const need = stonesToPlace(pos.board, false);
  if (!need) return [];
  const lone = loneColors(pos.board);
  const unused = unusedColors(pos.board);
  const empty: number[] = [];
  for (let i = 0; i < CLD_CELLS; i++) if (pos.board[i] === 0) empty.push(i);
  const out = new Map<string, Kid>();
  // The same stones placed in either order are one placement.
  const add = (p: Pos, stones: [number, number][]) => {
    const id = stones.length === 1 ? `${stones[0][0]}:${stones[0][1]}` : stones[0][0] < stones[1][0]
      ? `${stones[0][0]}:${stones[0][1]},${stones[1][0]}:${stones[1][1]}` : `${stones[1][0]}:${stones[1][1]},${stones[0][0]}:${stones[0][1]}`;
    if (!out.has(id)) out.set(id, { ...p, stones, room: openRoom(p.free) });
  };
  // First stone: a lone colour's partner or a new colour; second: another partner, or a (second) new colour.
  const first: [number, boolean][] = lone.map((k) => [k, true]);
  if (unused.length) first.push([unused[0], false]);
  for (const [k1, partner1] of first) {
    const second: [number, boolean][] = partner1
      ? [...lone.filter((k) => k !== k1).map((k): [number, boolean] => [k, true]), ...(unused.length ? [[unused[0], false] as [number, boolean]] : [])]
      : [...lone.map((k): [number, boolean] => [k, true]), ...(unused.length > 1 ? [[unused[1], false] as [number, boolean]] : [])];
    for (const c of empty) {
      if (Date.now() > sr.end) { sr.out = true; return [...out.values()]; }
      const one = addStone(pos, c, k1, partner1, solveFirst, sr);
      if (!one) continue;
      if (need === 1) { add(one, [[c, k1]]); continue; }
      for (const [k2, partner2] of second) {
        for (const d of empty) {
          if (d === c || (!partner1 && !partner2 && d < c)) continue;
          const two = addStone(one, d, k2, partner2, false, sr);
          if (two) add(two, [[c, k1], [d, k2]]);
        }
      }
    }
  }
  return [...out.values()];
}

/**
 * A placement from `pos` that leaves the opponent stuck, or null. Only placements that leave one lone colour can
 * (a lone colour's partner and a new colour, or two partners). First those drawn beside the lines (finishing moves
 * usually come many at a time); then, with `sweep`, the ones that need the solver to show they fit.
 * `kids`: the placements already worked out, if any.
 */
function findKill(pos: Pos, sr: Search, sweep: boolean, kids?: Kid[]): Kid | null {
  if (kids) { for (const k of kids) if (leavesStuck(k, sr)) return k; } else {
    const k = scanKills(pos, sr, false);
    if (k || sr.out) return k;
  }
  return sweep ? scanKills(pos, sr, true) : null;
}

/**
 * findKill's search: placements are built and tested one by one, stopping at the first that finishes. `exact`: every
 * finishing-type placement, each tried with the full solver when it does not fit beside the lines, until `sr.end`.
 */
function scanKills(pos: Pos, sr: Search, sweep: boolean, exact = false): Kid | null {
  const need = stonesToPlace(pos.board, false);
  if (!need || (need === 2 && pos.s !== 1 && pos.s !== 3)) return null;
  const lone = loneColors(pos.board);
  const fresh = unusedColors(pos.board)[0];
  const test = (p: Pos, stones: [number, number][]): Kid | null => {
    if (p.s !== 1 && stonesToPlace(p.board, false)) return null;
    const room = openRoom(p.free);
    if (room && hasRun(p.free)) return null;
    const kid: Kid = { ...p, stones, room };
    if (--checks < 0 || Date.now() > proofEnd) { checks = -1; return null; }
    return leavesStuck(kid, sr) ? kid : null;
  };
  // Budgets: boards that look stuck but are not cost a solver run per cell to clear, and come in clusters.
  let checks = exact ? Infinity : KILL_CHECKS;
  const proofEnd = exact ? Infinity : Date.now() + SCAN_PROOF_MS;
  const sweepEnd = exact ? Infinity : Date.now() + SWEEP_MS;
  const solveLeft = () => Date.now() < sweepEnd;
  const cap = SECOND_CAP;
  if (exact) sweep = true;
  // [first stone, second stone] kinds, as [colour, partner?]; both orders, since each draws its line first.
  const pairs: [number, boolean][][] = [];
  if (need === 1) {
    for (const k of lone) pairs.push([[k, true]]);
    if (fresh) pairs.push([[fresh, false]]);
  } else if (pos.s === 1) {
    if (fresh) pairs.push([[lone[0], true], [fresh, false]], [[fresh, false], [lone[0], true]]);
  } else {
    for (const a of lone) for (const b of lone) if (a !== b) pairs.push([[a, true], [b, true]]);
  }
  const empty: number[] = [];
  for (let i = 0; i < CLD_CELLS; i++) if (pos.board[i] === 0) empty.push(i);
  // First stones, tightest first: a finishing move most likely starts from the one leaving the least open ground.
  const firsts: { one: Pos; c: number; k1: number; second?: [number, boolean]; room: number }[] = [];
  for (const [[k1, p1], second] of pairs) {
    for (const c of empty) {
      if (Date.now() > sr.end) { sr.out = true; return null; }
      const one = addStone(pos, c, k1, p1, sweep && solveLeft(), sr, cap);
      if (!one) continue;
      if (!second) { const k = test(one, [[c, k1]]); if (k || sr.out) return k; continue; }
      // One more stone (its line, and at most one line pushed aside) cannot clear much open ground.
      const room = openRoom(one.free);
      if (exact || room <= KILL_ROOM) firsts.push({ one, c, k1, second, room });
    }
  }
  firsts.sort((a, b) => a.room - b.room);
  for (const { one, c, k1, second, room } of firsts) {
    if (Date.now() > sr.end) { sr.out = true; return null; }
    if (checks < 0) return null;
    const solve2 = sweep && (exact || room <= TIGHT_ROOM);
    const [k2, p2] = second!;
    for (const d of empty) {
      if (d === c) continue;
      if (exact && Date.now() > sr.end) { sr.out = true; return null; }
      const two = addStone(one, d, k2, p2, solve2 && solveLeft(), sr, cap);
      if (!two) continue;
      const k = test(two, [[c, k1], [d, k2]]);
      if (k || sr.out) return k;
    }
  }
  return null;
}

/** Whether the opponent, to move after this placement, is stuck (no placement keeps the board joinable). */
function leavesStuck(kid: Kid, sr: Search): boolean {
  if (!stonesToPlace(kid.board, false)) return true;
  if (kid.s !== 1 || kid.room >= CLD_MIN * 3 || hasRun(kid.free)) return false;
  // Lines drawn one by one can be roundabout: drawn tight, the open ground may hold a new line after all.
  if (!kid.tight) {
    kid.paths = tighten(kid.board, kid.paths);
    kid.free = freeCells(kid.board, kid.paths);
    kid.room = openRoom(kid.free);
    kid.tight = true;
    if (hasRun(kid.free)) return false;
  }
  const id = (sr.wary ? 'w' : 's') + keyOf(kid);
  let v = sr.stuck.get(id);
  if (v === undefined) {
    const res = stuckBy(kid, sr);
    if (res === null) { sr.out = true; return false; }
    v = res;
    sr.stuck.set(id, v);
  }
  return v;
}

/**
 * stuck() for a placement's result, trying first the cells where a new colour most likely still fits (open cells,
 * then cells beside them), so a board that is not stuck is shown so quickly. null when time ran out.
 * Solver effort per cell is `sr.proof`. A cell the solver cannot decide counts as room (as in stuck()), except with
 * `sr.wary` (the opponent's finishing moves, while reading ahead), where it counts as no room.
 */
function stuckBy(kid: Kid, sr: Search): boolean | null {
  const board = kid.board;
  if (stonesToPlace(board, false) < 2) return false;
  const fresh = unusedColors(board)[0];
  if (!fresh) return false;
  const order: number[] = [];
  const queued = new Uint8Array(CLD_CELLS);
  const push = (c: number) => { if (board[c] === 0 && !queued[c]) { queued[c] = 1; order.push(c); } };
  for (let i = 0; i < CLD_CELLS; i++) if (kid.free[i]) push(i);
  for (let i = 0; i < CLD_CELLS; i++) if (kid.free[i]) for (const j of cldNeighbors[i]) push(j);
  for (let i = 0; i < CLD_CELLS; i++) push(i);
  // A new colour drawn in beside the lines (or pushing one line aside) shows room without the solver; so may another
  // way of joining the board (the solver's, drawn tight).
  for (const c of order) if (addStone(kid, c, fresh, false, false, sr)) return false;
  const other = solveCached(board, sr, sr.proof);
  if (other.status === 'ok' && hasRun(freeCells(board, other.paths!))) return false;
  // Reading ahead, a board that takes long to settle almost always has room somewhere: give it up as not stuck.
  const giveUp = sr.proof < FAST_CAP ? Date.now() + STUCK_MS : Infinity;
  for (const c of order) {
    if (Date.now() > sr.end) return null;
    if (Date.now() > giveUp) return false;
    const trial = board.slice(); trial[c] = fresh;
    const st = solve(trial, { cap: sr.proof }).status;
    if (st === 'ok' || (st === 'unknown' && !sr.wary)) return false;
  }
  return true;
}

/** The mover's outlook without reading further: the space race, then the room left to them (more room, more options). */
function staticValue(p: Kid, rough = false): number {
  const f = rough && p.f === undefined ? roughLines(p.free) : (p.f ??= freeLines(p.free));
  return (raceWin(p.s, f) ? 400 : -400) + p.room;
}

/** The value of `pos` for its mover, reading `depth` placements ahead (WIN_V: the mover finishes the opponent). */
function negamax(pos: Kid, depth: number, alpha: number, beta: number, sr: Search, sweep = false, mine = false): number {
  if (depth === 0) return staticValue(pos);
  const key = (mine ? 'm' : 'o') + keyOf(pos);
  const hit = sr.tt.get(key);
  if (hit && (hit.depth >= depth || Math.abs(hit.v) >= WIN_V - 100) && !(sweep && hit.depth === 1 && hit.v < WIN_V - 100)) return hit.v;
  sr.wary = !mine;
  if (depth === 1) {
    if (findKill(pos, sr, sweep && pos.room <= SWEEP_ROOM)) return store(sr, key, depth, WIN_V);
    return sr.out ? 0 : store(sr, key, depth, staticValue(pos));
  }
  const kids = expand(pos, sr, false);
  if (sr.out) return 0;
  if (!kids.length) return store(sr, key, depth, -WIN_V);
  sr.wary = !mine;
  if (findKill(pos, sr, false, kids)) return store(sr, key, depth, WIN_V);
  if (sr.out) return 0;
  // Fewest options for the opponent first.
  kids.sort((a, b) => a.room - b.room);
  let best = -Infinity;
  for (let i = 0; i < kids.length; i++) {
    if (i >= NODE_BEAM && best > -WIN_V + 100) break;
    const v = -negamax(kids[i], depth - 1, -beta, -alpha, sr, false, !mine);
    if (sr.out) return 0;
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return store(sr, key, depth, best);
}
const store = (sr: Search, key: string, depth: number, v: number) => { sr.tt.set(key, { depth, v }); return v; };

/** For scripts/color-link-duel-hell-check.ts: the placements the reader works out from a board, with their lines. */
export function hellMoves(board: CldBoard, ms = 5000) {
  const base = solve(board, { cap: SURE_CAP });
  if (base.status !== 'ok') return null;
  const sr: Search = { end: Date.now() + ms, solved: new Map(), stuck: new Map(), tt: new Map(), out: false, proof: FAST_CAP, wary: false };
  const paths = tighten(board, base.paths!);
  const root: Kid = { board, paths, free: freeCells(board, paths), s: loneColors(board).length, stones: [], room: 0 };
  return expand(root, sr).map((k) => ({ stones: k.stones, board: k.board, paths: k.paths }));
}

/** What hellPlace saw (for the arena): placements, whether it found a finishing one, how deep it read, the value. */
export type HellInfo = { kids?: number; kill?: boolean; depth?: number; best?: number; searched?: number; netted?: number; path?: string };

/** For the scripts: a finishing placement for the player to move on `board` (quick scan, then the sweep), or null. */
export function hellFindKill(board: CldBoard, ms = 2000): [number, number][] | null {
  const base = solve(board, { cap: SURE_CAP });
  if (base.status !== 'ok') return null;
  const sr: Search = { end: Date.now() + ms, solved: new Map(), stuck: new Map(), tt: new Map(), out: false, proof: FAST_CAP, wary: false };
  const paths = tighten(board, base.paths!);
  const root: Kid = { board, paths, free: freeCells(board, paths), s: loneColors(board).length, stones: [], room: 0 };
  return findKill(root, sr, true)?.stones ?? null;
}

/**
 * 매우 어려움's placement: reads the moves until `deadline` (see above). Falls back to the space-race player when
 * the board is too tangled to join quickly.
 */
export function hellPlace(board: CldBoard, opening: boolean, seed = Date.now(), deadline = Date.now() + 2500, info?: HellInfo): [number, number][] {
  if (opening) return aiPlaceClassic(board, opening, seed, deadline, 'hell');
  const start = Date.now();
  const think = Math.max(300, deadline - start);
  const at = (share: number) => start + think * share;
  const base = solve(board, { cap: SURE_CAP });
  if (base.status !== 'ok') { if (info) info.path = 'unsolved'; return aiPlaceClassic(board, opening, seed, deadline, 'hell'); }
  const sr: Search = { end: at(0.3), solved: new Map(), stuck: new Map(), tt: new Map(), out: false, proof: FAST_CAP, wary: false };
  const paths = tighten(board, base.paths!);
  const root: Kid = { board, paths, free: freeCells(board, paths), s: loneColors(board).length, stones: [], key: board.join(','), room: 0 };
  root.room = openRoom(root.free);
  let kids = expand(root, sr);
  if (sr.out && !kids.length) {
    // Nothing worked out yet: a tangled board where most stones need the solver (and few placements keep it joined).
    // Keep going for as long as the space-race player may overrun its deadline; the solver's answers are remembered.
    sr.out = false;
    sr.end = Math.max(deadline + 1500, Date.now() + 500);
    kids = expand(root, sr);
    if (!kids.length) { if (info) info.path = sr.out ? 'out' : 'stuck'; return rescue(board, seed, deadline, sr.out); }
    if (Date.now() > deadline) {
      // Out of time: the placement leaving the opponent the least, by the quick count.
      if (info) info.path = 'late';
      kids.sort((a, b) => staticValue(a, true) - staticValue(b, true));
      return kids[0].stones;
    }
  }
  sr.out = false;
  // None drawn beside the lines: maybe every placement breaks the board, maybe only ones that move several lines fit.
  if (!kids.length) { if (info) info.path = 'stuck'; return rescue(board, seed, deadline, false); }

  // 1. A finishing move: among the placements, with the sweep, then (on a small open ground) every one in full.
  sr.end = at(0.15);
  let kill = findKill(root, sr, true, kids);
  sr.out = false;
  if (!kill && root.room <= SWEEP_ROOM) {
    sr.end = at(0.3);
    kill = scanKills(root, sr, true, true);
    sr.out = false;
  }
  if (info) Object.assign(info, { kids: kids.length, kill: !!kill, depth: 1, best: 0, searched: 0 });
  if (info) info.path = kill ? 'kill' : 'pick';
  if (kill) return kill.stones;

  // 2. The space-race player's choice (with the time it had before, 0.9 s, when there is room for it), then read:
  // can the opponent finish after it? If not, it is played.
  const pick = aiPlaceClassic(board, false, seed, Date.now() + Math.max(300, Math.min(900, at(0.6) - Date.now())), 'hell');
  const pickBoard = place(board, pick).join(',');
  let pickKid = kids.find((k) => keyOf(k) === pickBoard);
  if (!pickKid) {
    const res = solve(place(board, pick), { cap: FAST_CAP });
    if (res.status === 'ok') {
      const next = place(board, pick);
      const tight = tighten(next, res.paths!);
      const free = freeCells(next, tight);
      pickKid = { board: next, paths: tight, free, s: loneColors(next).length, stones: pick, room: openRoom(free) };
    }
  }
  sr.wary = true;
  sr.stuck = new Map();
  const answered = (k: Kid, until: number): boolean => {
    if (k.s !== 1 && k.s !== 3 && stonesToPlace(k.board, false) === 2) return false;
    sr.proof = READ_PROOF;
    sr.end = Math.min(until, Date.now() + think * 0.2);
    if (findKill(k, sr, true)) return true;
    sr.out = false;
    if (k.room > SWEEP_ROOM) return false;
    sr.proof = FAST_CAP;
    sr.end = until;
    const answer = scanKills(k, sr, true, true);
    sr.out = false;
    return !!answer;
  };
  if (pickKid && !answered(pickKid, at(0.85))) {
    if (info) info.searched = -1;
    return pick;
  }

  // 3. The space-race choice loses (or breaks the board): read the other placements for one that holds.
  if (info) info.path = pickKid ? 'search' : 'search-nopick';
  const rand = rng(seed);
  sr.proof = READ_PROOF;
  sr.wary = false;
  sr.stuck = new Map();
  sr.end = at(0.97);
  const value = new Map<Kid, number>();
  const noise = new Map<Kid, number>(kids.map((k) => [k, rand()]));
  // Pass 1: the room left to the opponent (fewer cells for a new colour first) and the space race. A rough count of
  // new lines first (pockets / CLD_MIN), the greedy count for the best few hundred.
  for (const k of kids) value.set(k, -staticValue(k, true));
  kids.sort((a, b) => value.get(b)! - value.get(a)!);
  for (const k of kids.slice(0, 300)) value.set(k, -staticValue(k));
  if (pickKid) value.set(kids.find((k) => keyOf(k) === keyOf(pickKid!)) ?? pickKid, -WIN_V);
  const order = () => kids.sort((a, b) => value.get(b)! - value.get(a)! || a.room - b.room || noise.get(a)! - noise.get(b)!);
  order();
  for (let depth = 2; depth < ROOT_BEAM.length; depth++) {
    const passValue = new Map<Kid, number>();
    let held = false;
    for (let i = 0; i < kids.length; i++) {
      if (i >= ROOT_BEAM[depth] && held) break;
      if (value.get(kids[i])! <= -WIN_V) break;
      // The opponent's answers to each placement here are read with the solver's sweep too.
      const v = -negamax(kids[i], depth - 1, -WIN_V - 1, WIN_V + 1, sr, depth === 2, false);
      if (sr.out) break;
      passValue.set(kids[i], v);
      if (v > -WIN_V + 100) held = true;
      if (v >= WIN_V - 100) break;
    }
    // A pass cut short still counts for the placements it finished (the best of the last pass was read first).
    // Once one of them holds, a placement read less deeply ranks below the best one read through.
    let top = -Infinity;
    for (const [k, v] of passValue) { value.set(k, v); top = Math.max(top, v); }
    if (held) for (const k of kids) if (!passValue.has(k) && value.get(k)! >= top && value.get(k)! > -WIN_V) value.set(k, top - 1);
    order();
    if (info && passValue.size) Object.assign(info, { depth: sr.out ? depth - 0.5 : depth, best: value.get(kids[0]), searched: passValue.size });
    if (sr.out || value.get(kids[0])! >= WIN_V - 100) break;
  }
  return kids[0].stones;
}

/**
 * hellPlace when its reader has no placement to offer (out of time before any was worked out, or none drawn beside
 * the lines): a placement that keeps the board joined whenever there is one, since a broken board loses to 불가능.
 * With `tryClassic`, the space-race player's choice first, checked with the solver; then every legal placement in
 * turn with the solver, for as long as the space-race player may overrun its deadline (1.5 s, at least 0.5 s left).
 * Only when none keeps the board joined: the space-race player's pick of the one hardest to see through.
 */
function rescue(board: CldBoard, seed: number, deadline: number, tryClassic: boolean): [number, number][] {
  if (tryClassic) {
    const pick = aiPlaceClassic(board, false, seed, deadline, 'hell');
    if (pick.length && solve(place(board, pick), { cap: FAST_CAP }).status === 'ok') return pick;
  }
  const end = Math.max(deadline + 1500, Date.now() + 500);
  const rand = rng(seed ^ 0x2545f491);
  const all = placements(board, false);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  for (const stones of all) {
    if (Date.now() > end) break;
    if (solve(place(board, stones), { cap: FAST_CAP }).status === 'ok') return stones;
  }
  return aiPlaceClassic(board, false, seed, Date.now() - 1200, 'hell');
}

/** Whether the AI, as the round's loser, takes the first placement. */
export const aiGoesFirst = () => AI_FIRST;
/** Set from self-play (scripts/color-link-duel-arena.ts): the side that wins more often between two AIs. */
const AI_FIRST = false;

export const boardFull = (board: ArrayLike<number>) => emptyCount(board) === 0;
export { stonesOf };

/* ------------------------------------------------------------------ one entry point (page or worker) */

export type CldAiRequest =
  | { kind: 'turn'; board: CldBoard; opening: boolean; seed: number; thinkMs: number; level?: CldLevel }
  | { kind: 'proof'; board: CldBoard };
export type CldAiAnswer = { move?: CldAiMove; proof?: CldPaths | null };

/** The AI's turn (call 불가능, or place) or its proof. */
export function cldAiAnswer(request: CldAiRequest): CldAiAnswer {
  if (request.kind === 'proof') return { proof: aiProof(request.board) };
  const level = request.level ?? 'hell';
  // A softer level overlooks a broken board now and then; it then plays on (any placement, the board is already lost).
  const overlooks = rng(request.seed ^ 0x5bd1e995)() < CLD_LEVELS[level].miss;
  if (!request.opening && !overlooks && aiShouldDeclare(request.board)) return { move: { kind: 'declare' } };
  const stones = aiPlace(request.board, request.opening, request.seed, Date.now() + request.thinkMs, level);
  return { move: stones.length ? { kind: 'place', stones } : { kind: 'declare' } };
}

