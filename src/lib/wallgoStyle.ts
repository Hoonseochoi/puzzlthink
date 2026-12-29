// 벽바둑 / 벽바둑 II "1위 스타일" AI for the 1:1 mode: how the player with the most wins over the
// 매우 어려움 AI (벽바둑) or the 어려움 AI (벽바둑 II) plays.
//
// The 매우 어려움 search (wallgoHell.ts) scores every move; among the moves it rates nearly as good as its best one, this
// file picks the one closest to that player's habits. A habit is a weight on a simple, board-symmetric feature
// ("the new wall touches another wall", "the piece stays put"), fitted to the player's games by
// scripts/wallgo-style/fit.ts. Only those weights are kept here, never a game. Solved endings and forced wins are the
// engine's alone, so style never costs a won game.
import { type HellRequest, type HellResult, hellRank, hellSearch } from './wallgoHell';
import { STYLE_WEIGHTS } from './wallgoStyleWeights';
import type { PlayerId } from './wallgo';

const N = 7, CELLS = 49;
const DR = [-N, 1, N, -1];

export type StyleBoard = { walls: Uint8Array; owner: Int8Array; me: PlayerId; cells: [number, number][]; wallCount: number };
export type StyleMove = { from: number; to: number; dir: number; distance: number };

const cellOf = (p: { row: number; col: number }) => p.row * N + p.col;
const cheb = (c: number) => Math.max(Math.abs(((c / N) | 0) - 3), Math.abs((c % N) - 3));

export function styleBoard(pieces: { row: number; col: number; player: PlayerId }[], wallKeys: Iterable<string>, me: PlayerId): StyleBoard {
  const walls = new Uint8Array(CELLS), owner = new Int8Array(CELLS).fill(-1);
  for (let c = 0; c < CELLS; c += 1) {
    const r = (c / N) | 0, k = c % N;
    if (r === 0) walls[c] |= 1; if (k === N - 1) walls[c] |= 2; if (r === N - 1) walls[c] |= 4; if (k === 0) walls[c] |= 8;
  }
  let wallCount = 0;
  for (const key of wallKeys) {
    const [a, b] = key.split('|').map((s) => { const [r, k] = s.split(',').map(Number); return r * N + k; });
    const lo = Math.min(a, b), dir = Math.abs(a - b) === 1 ? 1 : 2;
    walls[lo] |= 1 << dir; walls[lo + DR[dir]] |= 1 << (dir + 2 & 3);
    wallCount += 1;
  }
  const cells: [number, number][] = pieces.map((p) => { owner[cellOf(p)] = p.player; return [cellOf(p), p.player]; });
  return { walls, owner, me, cells, wallCount };
}

// ---------- Board reading ----------
const queue = new Int8Array(CELLS), seen = new Uint8Array(CELLS);
type Reading = { mine: number; theirs: number; regions: number; largest: number; myOpen: number; oppOpen: number; oppStuck: number; myLand: number; oppLand: number };

/** Closed land of each side, how freely the pieces can step, and who reaches the open squares first. */
function read(b: StyleBoard): Reading {
  const out: Reading = { mine: 0, theirs: 0, regions: 0, largest: 0, myOpen: 0, oppOpen: 0, oppStuck: 0, myLand: 0, oppLand: 0 };
  seen.fill(0);
  for (let s = 0; s < CELLS; s += 1) {
    if (seen[s]) continue;
    let head = 0, tail = 0, owners = 0;
    queue[tail++] = s; seen[s] = 1;
    while (head < tail) {
      const c = queue[head++];
      if (b.owner[c] >= 0) owners |= 1 << b.owner[c];
      for (let d = 0; d < 4; d += 1) { if (b.walls[c] & (1 << d)) continue; const n = c + DR[d]; if (!seen[n]) { seen[n] = 1; queue[tail++] = n; } }
    }
    if (owners === 1 << b.me) { out.mine += tail; out.regions += 1; if (tail > out.largest) out.largest = tail; }
    else if (owners === 1 << (b.me ^ 1)) out.theirs += tail;
  }
  const mine = distances(b, b.me), theirs = distances(b, b.me ^ 1);
  for (let c = 0; c < CELLS; c += 1) { if (mine[c] < theirs[c]) out.myLand += 1; else if (theirs[c] < mine[c]) out.oppLand += 1; }
  for (const [c, p] of b.cells) {
    let open = 0;
    for (let d = 0; d < 4; d += 1) if (!(b.walls[c] & (1 << d)) && b.owner[c + DR[d]] < 0) open += 1;
    if (p === b.me) out.myOpen += open; else { out.oppOpen += open; if (open <= 1) out.oppStuck += 1; }
  }
  return out;
}

function distances(b: StyleBoard, player: number) {
  const dist = new Uint8Array(CELLS).fill(99);
  let head = 0, tail = 0;
  for (const [c, p] of b.cells) if (p === player) { dist[c] = 0; queue[tail++] = c; }
  while (head < tail) {
    const c = queue[head++];
    for (let d = 0; d < 4; d += 1) {
      if (b.walls[c] & (1 << d)) continue;
      const n = c + DR[d];
      if (dist[n] <= dist[c] + 1 || b.owner[n] >= 0) continue;
      dist[n] = dist[c] + 1; queue[tail++] = n;
    }
  }
  return dist;
}

/** Straight-line steps to the nearest piece of `player` (walls ignored), other than the piece on `skip`. */
function near(b: StyleBoard, cell: number, player: number, skip = -1) {
  let best = 12;
  for (const [c, p] of b.cells) if (p === player && c !== skip) best = Math.min(best, Math.abs(((c / N) | 0) - ((cell / N) | 0)) + Math.abs((c % N) - (cell % N)));
  return best;
}

/** How many ends of the wall on side `dir` of `cell` touch another wall or the board's edge, and how many go straight on. */
function joints(b: StyleBoard, cell: number, dir: number) {
  const other = cell + DR[dir];
  let ends = 0, straight = 0, edge = 0;
  for (const side of [(dir + 1) & 3, (dir + 3) & 3]) {
    if (b.walls[cell] & (1 << side) && atEdge(cell, side)) { ends += 1; edge += 1; continue; }
    const beside = cell + DR[side];
    const on = !!(b.walls[beside] & (1 << dir));
    if (on) straight += 1;
    if (on || b.walls[cell] & (1 << side) || b.walls[other] & (1 << side)) ends += 1;
  }
  return { ends, straight, edge };
}
const atEdge = (c: number, side: number) => (side === 0 ? c < N : side === 1 ? c % N === N - 1 : side === 2 ? c >= CELLS - N : c % N === 0);

// ---------- Features ----------
export const MOVE_FEATURES = [
  'gap', 'stay', 'one', 'centreMove', 'nearOpp', 'nearOwn', 'touchOpp',
  'wallOnOpp', 'wallOnOwn', 'wallNearOpp', 'wallCentre', 'wallRing', 'wallJoin1', 'wallJoin2', 'wallStraight', 'wallEdge', 'wallAhead', 'wallBehind',
  'oppOpen', 'oppStuck', 'myOpen', 'closeMine', 'closeMineEarly', 'closeTheirs', 'closeTheirsEarly', 'split', 'largest', 'myLand', 'oppLand', 'earlyStay', 'earlyNearOpp',
  'pushOut', 'targetShut', 'targetShutEarly', 'fromCentre', 'toCentre', 'between2', 'edgeEarly', 'join2Early', 'onOppEarly', 'myLandEarly', 'loose',
] as const;
export const PLACE_FEATURES = [
  'gap', 'ring0', 'ring1', 'ring2', 'ring3', 'line', 'diag', 'nearOpp1', 'nearOpp2', 'nearOpp3', 'nearOwn1', 'nearOwn2', 'nearOwn3', 'touches', 'between', 'myLand', 'oppLand',
] as const;
/** Score gaps to the engine's best move count up to this much (its unit is about one square of land). */
export const GAP_CAP = 6;
/** Walls on the board while it is still the opening (four turns each). */
export const EARLY = 8;

export function moveFeatures(b: StyleBoard, before: Reading, m: StyleMove, gap: number): number[] {
  const opp = b.me ^ 1, other = m.to + DR[m.dir];
  const j = joints(b, m.to, m.dir);
  const step = m.to - m.from;
  const nearFrom = near(b, m.from, opp), nearTo = near(b, m.to, opp);
  // Play the turn on a copy.
  const walls = b.walls.slice(), owner = b.owner.slice();
  owner[m.from] = -1; owner[m.to] = b.me;
  walls[m.to] |= 1 << m.dir; walls[other] |= 1 << ((m.dir + 2) & 3);
  const after: StyleBoard = { walls, owner, me: b.me, cells: b.cells.map(([c, p]) => [c === m.from ? m.to : c, p]), wallCount: b.wallCount + 1 };
  const now = read(after);
  const early = b.wallCount < EARLY ? 1 : 0;
  const gainMine = now.mine - before.mine, gainTheirs = now.theirs - before.theirs;
  const r = (m.to / N) | 0, k = m.to % N;
  const onOpp = b.owner[other] === opp ? 1 : 0;
  let shut = 0, beside = 0, loose = 0;
  if (onOpp) { shut = 3; for (let d = 0; d < 4; d += 1) if (!(walls[other] & (1 << d)) && owner[other + DR[d]] < 0) shut -= 1; }
  for (let d = 0; d < 4; d += 1) {
    if (!(b.walls[m.to] & (1 << d)) && b.owner[m.to + DR[d]] === opp) beside += 1;
    if (!(b.walls[m.from] & (1 << d)) && b.owner[m.from + DR[d]] === opp) loose = 1;
  }
  // A "ring" wall runs around the centre (it faces in or out); the others run towards it.
  const ring = m.dir === 0 || m.dir === 2 ? Math.abs(r - 3) >= Math.abs(k - 3) : Math.abs(k - 3) >= Math.abs(r - 3);
  return [
    Math.min(gap, GAP_CAP), m.distance === 0 ? 1 : 0, m.distance === 1 ? 1 : 0, cheb(m.from) - cheb(m.to), nearFrom - nearTo, near(b, m.to, b.me, m.from) / 3, nearTo === 1 ? 1 : 0,
    b.owner[other] === opp ? 1 : 0, b.owner[other] === b.me && other !== m.from ? 1 : 0, Math.min(near(b, other, opp), 4) / 2, (3 - cheb(other)) / 3, ring ? 1 : 0,
    j.ends === 1 ? 1 : 0, j.ends === 2 ? 1 : 0, j.straight, j.edge, m.distance && (step === DR[m.dir] || step === 2 * DR[m.dir]) ? 1 : 0, m.distance && -step === DR[m.dir] ? 1 : 0,
    before.oppOpen - now.oppOpen, now.oppStuck - before.oppStuck, before.myOpen - now.myOpen, gainMine > 0 ? 1 : 0, gainMine > 0 ? early : 0, gainTheirs > 0 ? 1 : 0, gainTheirs > 0 ? early : 0,
    now.regions - before.regions, (now.largest - before.largest) / 6, (now.myLand - before.myLand) / 4, (now.oppLand - before.oppLand) / 4, m.distance === 0 ? early : 0, early * (nearFrom - nearTo),
    onOpp * (cheb(other) - cheb(m.to)), shut, shut * early, cheb(m.from) === 0 ? 1 : 0, cheb(m.to) === 0 ? 1 : 0, beside >= 2 ? 1 : 0, j.edge * early, j.ends === 2 ? early : 0, onOpp * early, early * (now.myLand - before.myLand) / 4, loose && m.distance ? 1 : 0,
  ];
}

export function placeFeatures(b: StyleBoard, before: Reading, cell: number, gap: number): number[] {
  const opp = b.me ^ 1, r = (cell / N) | 0, k = cell % N, ring = cheb(cell);
  const no = near(b, cell, opp), nm = near(b, cell, b.me);
  let touches = 0;
  for (let d = 0; d < 4; d += 1) if (!(b.walls[cell] & (1 << d)) && b.owner[cell + DR[d]] >= 0) touches += 1;
  const owner = b.owner.slice(); owner[cell] = b.me;
  const now = read({ ...b, owner, cells: [...b.cells, [cell, b.me]] });
  return [
    Math.min(gap, GAP_CAP), ring === 0 ? 1 : 0, ring === 1 ? 1 : 0, ring === 2 ? 1 : 0, ring === 3 ? 1 : 0, r === 3 || k === 3 ? 1 : 0, r === k || r + k === 6 ? 1 : 0,
    no === 1 ? 1 : 0, no === 2 ? 1 : 0, no === 3 ? 1 : 0, nm === 1 ? 1 : 0, nm === 2 ? 1 : 0, nm === 3 ? 1 : 0, touches >= 2 ? 1 : 0, no <= 2 && nm <= 2 ? 1 : 0,
    (now.myLand - before.myLand) / 4, (now.oppLand - before.oppLand) / 4,
  ];
}

export const readBoard = read;

// ---------- Choosing ----------
/** What the pick shows of the style, for the result screen's one scene (WallGo.styleHabit_<id> in the messages). */
export type StyleHabit = 'centre' | 'between' | 'cage' | 'front' | 'close' | 'stay' | 'line';
export type StyleResult = (Exclude<HellResult, null> & { habit?: StyleHabit; /** how much more in style than the engine's own first choice */ habitScore?: number }) | null;

/** Which features each habit is made of, and the feature that says the move really shows it. */
const HABITS: Record<StyleHabit, { place?: true; needs: string; of: string[] }> = {
  centre: { place: true, needs: 'ring0', of: ['ring0'] },
  between: { place: true, needs: 'between', of: ['between', 'nearOpp1', 'nearOpp2', 'nearOwn2'] },
  cage: { needs: 'oppStuck', of: ['oppStuck', 'oppOpen', 'closeTheirs', 'closeTheirsEarly', 'targetShut', 'targetShutEarly'] },
  front: { needs: 'wallOnOpp', of: ['wallOnOpp', 'onOppEarly', 'wallNearOpp', 'pushOut'] },
  close: { needs: 'touchOpp', of: ['touchOpp', 'nearOpp', 'earlyNearOpp'] },
  stay: { needs: 'stay', of: ['stay', 'earlyStay'] },
  line: { needs: 'wallStraight', of: ['wallStraight', 'wallJoin1', 'wallJoin2', 'join2Early'] },
};
/** A little chance between moves the player would like about equally, so games differ. */
const CHANCE = 0.35;
/** First moves looked at (매우 어려움 looks at 28): some of the player's typical ones look poor at first sight. */
const ROOT_WIDTH = 60;

/** The style AI's action: like hellSearch, within the same time. `sure` leaves the chance out (tests). */
export function styleSearch(req: HellRequest, sure = false): StyleResult {
  const w = STYLE_WEIGHTS[req.variant];
  // The opening is where the player leaves the engine's choices most, and where the engine's scores say least.
  const margin = w && (req.placeQueue.length ? w.margin.place : req.walls.length < EARLY ? w.margin.early : w.margin.late);
  const ranked = w && hellRank(req, margin, ROOT_WIDTH);
  if (!ranked) return hellSearch(req);
  const best = ranked.moves[0];
  if (ranked.decided || ranked.moves.length === 1) return best.result;
  const b = styleBoard(req.pieces, req.walls, req.toMove), before = read(b);
  const place = best.cell !== undefined, names: readonly string[] = place ? PLACE_FEATURES : MOVE_FEATURES, weights = place ? w.place : w.move;
  let pick = best, pickX: number[] = [], bestX: number[] = [], top = -Infinity;
  for (const m of ranked.moves) {
    const gap = best.score - m.score;
    const distance = place ? 0 : Math.abs(((m.to! / N) | 0) - ((m.from! / N) | 0)) + Math.abs((m.to! % N) - (m.from! % N));
    const x = place ? placeFeatures(b, before, m.cell!, gap) : moveFeatures(b, before, { from: m.from!, to: m.to!, dir: m.dir!, distance }, gap);
    if (m === best) bestX = x;
    const s = x.reduce((a, v, i) => a + v * weights[i], 0) + (sure ? 0 : -Math.log(-Math.log(Math.random() || 1e-9)) * CHANCE);
    if (s > top) { top = s; pick = m; pickX = x; }
  }
  const at = (x: number[], f: string) => x[names.indexOf(f)];
  let habit: StyleHabit | undefined, habitScore = 0;
  for (const [id, h] of Object.entries(HABITS) as [StyleHabit, (typeof HABITS)[StyleHabit]][]) {
    if (!!h.place !== place || !(at(pickX, h.needs) > 0)) continue;
    const s = h.of.reduce((a, f) => a + (at(pickX, f) - at(bestX, f)) * weights[names.indexOf(f)], 0);
    if (s > habitScore) { habit = id; habitScore = s; }
  }
  return { ...pick.result, ...(habit ? { habit, habitScore } : {}) };
}
