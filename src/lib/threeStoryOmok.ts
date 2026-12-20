/*
 * 3층 오목 (Three-Story Omok) — pure rules engine.
 *
 * [show] rules, from src/content/shows/bgx/three-story-omok.ts (피의 게임X, day-3 death match):
 *  - A triangular grid: every cell has six neighbours. 25 stones each.
 *  - Opening 1-2-2-1: first places 1, second 2, first 2, second 1. Never on the centre cell, never next to one of
 *    your own stones (the opponent's are fine).
 *  - Then each turn: place a new stone on any empty cell, or move one of your stones to a neighbouring cell, on top
 *    of whatever is there (either colour). Stacks hold at most three stones.
 *  - A stone may not move onto a stack taller than the one it stands on; equal height is fine. (The sourceNote's
 *    reading of "원래 있던 칸보다 더 높은 층으로 이동 불가" — the one under which a third level can be built.)
 *  - Wins, judged from above (a stack counts as its top stone; covered stones drop out of lines):
 *      five   — exactly five of your top stones in a line (six or more do not count);
 *      top5   — five of your stones on the third level anywhere;
 *      tri3   — three of your third-level stones joined through neighbouring cells: a straight line, a bend or a
 *               triangle (the show's 「인접한 3개 3층」). Until 12/20 only the triangle counted.
 *  - If one move completes both players' conditions, the mover wins.
 *  - Best of three rounds; the previous round's loser chooses who goes first.
 *
 * [site] rules (not covered by the show):
 *  - Board: a hexagon of side 6 (91 cells, 11 across). 50 stones on 91 cells: placing alone never fills the board,
 *    so moving and covering stay part of every round, and a phone still fits 11 cells across.
 *  - Only the top stone of a stack moves (a covered stone is under another one).
 *  - Round 1: a coin toss picks who chooses the order. After a drawn round, whoever moved second in it chooses.
 *  - A move that completes only the opponent's condition (by uncovering their stone) makes the opponent win.
 *  - A player with no legal action passes; if neither can act, the round is drawn.
 *  - Round limit: TSO_PLY_LIMIT actions in all (both players), then the round is drawn. Self-play showed that
 *    moving stones back and forth can go on without end (scripts/three-story-omok/sim.ts).
 *  - A drawn round does not count; the match goes on until someone has two wins, at most TSO_MAX_ROUNDS rounds,
 *    after which equal wins is a drawn match.
 */

export type TsoSeat = 0 | 1;
export const other = (s: TsoSeat): TsoSeat => (s === 0 ? 1 : 0);

/** Hexagon side length (cells per edge). */
export const TSO_SIDE = 6;
const R = TSO_SIDE - 1;
export const TSO_STONES = 25;
export const TSO_MAX_H = 3;
/** Actions in a round (opening included) before it is drawn. */
export const TSO_PLY_LIMIT = 160;
export const TSO_WINS = 2;
export const TSO_MAX_ROUNDS = 5;
/** Who places each of the six opening stones: first, second, second, first, first, second. */
export const OPENING: ('first' | 'second')[] = ['first', 'second', 'second', 'first', 'first', 'second'];

// ── Geometry: axial coordinates (q, r) with |q|, |r|, |q + r| ≤ R ──
export type Cell = { q: number; r: number };
export const CELLS: Cell[] = [];
const INDEX = new Map<string, number>();
for (let r = -R; r <= R; r++) {
  for (let q = -R; q <= R; q++) {
    if (Math.abs(q + r) > R) continue;
    INDEX.set(`${q},${r}`, CELLS.length);
    CELLS.push({ q, r });
  }
}
export const N_CELLS = CELLS.length; // 91
export const cellAt = (q: number, r: number): number => INDEX.get(`${q},${r}`) ?? -1;
export const CENTER = cellAt(0, 0);
/** The three line axes; each cell's six neighbours are ±each axis. */
export const AXES: [number, number][] = [[1, 0], [0, 1], [-1, 1]];
const DIRS: [number, number][] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
export const NEIGHBOURS: number[][] = CELLS.map(({ q, r }) => DIRS.map(([dq, dr]) => cellAt(q + dq, r + dr)).filter((i) => i >= 0));
export const adjacent = (a: number, b: number) => NEIGHBOURS[a].includes(b);
/** Every full line along each axis (cells in order), used for the five-in-a-row scan. */
export const LINES: number[][] = [];
for (const [dq, dr] of AXES) {
  for (let i = 0; i < N_CELLS; i++) {
    const { q, r } = CELLS[i];
    if (cellAt(q - dq, r - dr) >= 0) continue; // not the start of a line
    const line: number[] = [];
    for (let k = 0; ; k++) { const c = cellAt(q + dq * k, r + dr * k); if (c < 0) break; line.push(c); }
    if (line.length >= 5) LINES.push(line);
  }
}
/** Every triangle of three mutually adjacent cells (geometry only: the tri3 win is any joined three, connectedThree). */
export const TRIANGLES: [number, number, number][] = [];
for (let i = 0; i < N_CELLS; i++) {
  const { q, r } = CELLS[i];
  for (const [a, b] of [[[1, 0], [0, 1]], [[1, 0], [1, -1]]] as [number, number][][]) {
    const x = cellAt(q + a[0], r + a[1]); const y = cellAt(q + b[0], r + b[1]);
    if (x >= 0 && y >= 0) TRIANGLES.push([i, x, y]);
  }
}

/**
 * Three cells of `own` joined through neighbours (a line, a bend or a triangle), or null. Any joined three has a
 * middle cell next to the other two, so it is enough to find a cell of `own` with two neighbours in `own`.
 */
export function connectedThree(own: ReadonlySet<number>): number[] | null {
  for (const m of own) {
    const nb = NEIGHBOURS[m].filter((n) => own.has(n));
    if (nb.length >= 2) return [nb[0], m, nb[1]];
  }
  return null;
}

// ── State ──
export type TsoAction = { k: 'place'; to: number } | { k: 'move'; from: number; to: number };
export type WinKind = 'five' | 'top5' | 'tri3';
export type Win = { kind: WinKind; cells: number[] };
export type Ending = WinKind | 'limit' | 'stuck' | 'resign';
export type LogStep = (TsoAction & { seat: TsoSeat }) | { k: 'pass'; seat: TsoSeat };

export type TsoRound = {
  /** Stacks bottom → top; each stone is its owner's seat. */
  stacks: TsoSeat[][];
  supply: [number, number];
  first: TsoSeat;
  /** Actions taken so far (passes included). */
  ply: number;
  log: LogStep[];
  winner: TsoSeat | null;
  win: Win | null;
  ending: Ending | null;
};

export function newRound(first: TsoSeat): TsoRound {
  return { stacks: CELLS.map(() => []), supply: [TSO_STONES, TSO_STONES], first, ply: 0, log: [], winner: null, win: null, ending: null };
}

export const top = (g: TsoRound, cell: number): TsoSeat | null => { const s = g.stacks[cell]; return s.length ? s[s.length - 1] : null; };
export const height = (g: TsoRound, cell: number) => g.stacks[cell].length;
export const inOpening = (g: TsoRound) => g.ply < OPENING.length;
export const isOver = (g: TsoRound) => g.ending !== null;

/** Whose action it is. */
export function turnOf(g: TsoRound): TsoSeat {
  if (g.ply < OPENING.length) return OPENING[g.ply] === 'first' ? g.first : other(g.first);
  return ((g.ply - OPENING.length) % 2 === 0 ? g.first : other(g.first));
}

/** Whether `seat` may place a stone on `cell` now (empty cell; in the opening also not centre / next to own stones). */
export function canPlace(g: TsoRound, seat: TsoSeat, cell: number): boolean {
  if (cell < 0 || cell >= N_CELLS || g.stacks[cell].length || g.supply[seat] <= 0) return false;
  if (!inOpening(g)) return true;
  if (cell === CENTER) return false;
  return !NEIGHBOURS[cell].some((n) => top(g, n) === seat);
}

/** Whether `seat` may move the top stone of `from` onto the neighbouring `to`. */
export function canMove(g: TsoRound, seat: TsoSeat, from: number, to: number): boolean {
  if (inOpening(g) || from < 0 || to < 0 || from >= N_CELLS || to >= N_CELLS) return false;
  if (top(g, from) !== seat || !adjacent(from, to)) return false;
  const hTo = g.stacks[to].length;
  return hTo <= g.stacks[from].length && hTo < TSO_MAX_H;
}

/** Cells the top stone of `from` may move to. */
export const moveTargets = (g: TsoRound, seat: TsoSeat, from: number) => NEIGHBOURS[from].filter((to) => canMove(g, seat, from, to));
/** Cells `seat` may place on. */
export const placeTargets = (g: TsoRound, seat: TsoSeat) => {
  const out: number[] = [];
  for (let c = 0; c < N_CELLS; c++) if (canPlace(g, seat, c)) out.push(c);
  return out;
};
/** Stacks whose top stone `seat` can move somewhere. */
export const movableFrom = (g: TsoRound, seat: TsoSeat) => {
  const out: number[] = [];
  if (inOpening(g)) return out;
  for (let c = 0; c < N_CELLS; c++) if (top(g, c) === seat && moveTargets(g, seat, c).length) out.push(c);
  return out;
};

export function legalActions(g: TsoRound, seat: TsoSeat = turnOf(g)): TsoAction[] {
  if (isOver(g) || seat !== turnOf(g)) return [];
  const out: TsoAction[] = placeTargets(g, seat).map((to) => ({ k: 'place', to }));
  if (!inOpening(g)) {
    for (let from = 0; from < N_CELLS; from++) {
      if (top(g, from) !== seat) continue;
      for (const to of NEIGHBOURS[from]) if (canMove(g, seat, from, to)) out.push({ k: 'move', from, to });
    }
  }
  return out;
}

export function isLegal(g: TsoRound, seat: TsoSeat, a: TsoAction): boolean {
  if (isOver(g) || seat !== turnOf(g)) return false;
  return a.k === 'place' ? canPlace(g, seat, a.to) : canMove(g, seat, a.from, a.to);
}

// ── Wins ──
/** Runs of exactly five top stones of `seat` (a run of six or more counts for nothing). */
export function fives(g: TsoRound, seat: TsoSeat): number[][] {
  const out: number[][] = [];
  for (const line of LINES) {
    let run: number[] = [];
    const close = () => { if (run.length === 5) out.push(run); run = []; };
    for (const c of line) { if (top(g, c) === seat) run.push(c); else close(); }
    close();
  }
  return out;
}
/** Cells whose third-level stone is `seat`'s. */
export const thirdLevel = (g: TsoRound, seat: TsoSeat) => {
  const out: number[] = [];
  for (let c = 0; c < N_CELLS; c++) if (g.stacks[c].length === 3 && g.stacks[c][2] === seat) out.push(c);
  return out;
};

/** The first win condition `seat` meets on this board, or null. */
export function winFor(g: TsoRound, seat: TsoSeat): Win | null {
  const f = fives(g, seat);
  if (f.length) return { kind: 'five', cells: f[0] };
  const t3 = thirdLevel(g, seat);
  if (t3.length >= 5) return { kind: 'top5', cells: t3 };
  if (t3.length >= 3) {
    const own = new Set(t3);
    const three = connectedThree(own);
    if (three) return { kind: 'tri3', cells: three };
  }
  return null;
}

/** Resolves the board after `mover`'s action: the mover wins ties. */
function settle(g: TsoRound, mover: TsoSeat): TsoRound {
  const mine = winFor(g, mover);
  if (mine) return { ...g, winner: mover, win: mine, ending: mine.kind };
  const theirs = winFor(g, other(mover));
  if (theirs) return { ...g, winner: other(mover), win: theirs, ending: theirs.kind };
  return g;
}

/** Plays an action for whoever's turn it is; null if illegal. Handles the limit and forced passes after it. */
export function play(g: TsoRound, a: TsoAction): TsoRound | null {
  const seat = turnOf(g);
  if (!isLegal(g, seat, a)) return null;
  const stacks = g.stacks.slice();
  const supply: [number, number] = [g.supply[0], g.supply[1]];
  if (a.k === 'place') { stacks[a.to] = [seat]; supply[seat] -= 1; }
  else {
    const src = stacks[a.from];
    stacks[a.from] = src.slice(0, -1);
    stacks[a.to] = [...stacks[a.to], seat];
  }
  const next: TsoRound = settle({ ...g, stacks, supply, ply: g.ply + 1, log: [...g.log, { ...a, seat }] }, seat);
  if (isOver(next)) return next;
  return afterTurn(next);
}

/** The round limit, and passes for a player with nothing to do. */
function afterTurn(g: TsoRound): TsoRound {
  let next = g;
  for (let guard = 0; guard < 2; guard++) {
    if (next.ply >= TSO_PLY_LIMIT) return { ...next, ending: 'limit' };
    const s = turnOf(next);
    if (legalActions(next, s).length) return next;
    if (guard === 1) return { ...next, ending: 'stuck' };
    next = { ...next, ply: next.ply + 1, log: [...next.log, { k: 'pass', seat: s }] };
  }
  return next;
}

export function resignRound(g: TsoRound, seat: TsoSeat): TsoRound | null {
  if (isOver(g)) return null;
  return { ...g, winner: other(seat), win: null, ending: 'resign' };
}

/** Replays a log from a fresh round (for 복기 and checks). */
export function replay(first: TsoSeat, log: LogStep[]): TsoRound[] {
  const frames: TsoRound[] = [newRound(first)];
  let g = frames[0];
  for (const step of log) {
    if (step.k === 'pass') continue;
    const n = play(g, step);
    if (!n) break;
    g = n; frames.push(g);
  }
  return frames;
}

// ── Match (best of three) ──
export type RoundRecord = { first: TsoSeat; winner: TsoSeat | null; ending: Ending; plies: number };
export type TsoMatch = {
  gid: string;
  /** 'choose': `chooser` picks first or second; 'play': the round runs; 'between': a round just ended. */
  phase: 'choose' | 'play' | 'between' | 'finished';
  chooser: TsoSeat;
  wins: [number, number];
  rounds: RoundRecord[];
  round: TsoRound;
  winner: TsoSeat | null;
  resigned?: TsoSeat;
};

export function newMatch(chooser: TsoSeat, gid = ''): TsoMatch {
  return { gid, phase: 'choose', chooser, wins: [0, 0], rounds: [], round: newRound(0), winner: null };
}

/** `seat` (the chooser) picks whether it goes first. */
export function chooseOrder(m: TsoMatch, seat: TsoSeat, goFirst: boolean): TsoMatch | null {
  if (m.phase !== 'choose' || seat !== m.chooser) return null;
  return { ...m, phase: 'play', round: newRound(goFirst ? seat : other(seat)) };
}

/** Puts a played round into the match. */
export function withRound(m: TsoMatch, round: TsoRound): TsoMatch {
  if (!isOver(round)) return { ...m, round };
  const wins: [number, number] = [m.wins[0], m.wins[1]];
  if (round.winner !== null) wins[round.winner] += 1;
  const rounds = [...m.rounds, { first: round.first, winner: round.winner, ending: round.ending!, plies: round.ply }];
  const done = wins[0] >= TSO_WINS || wins[1] >= TSO_WINS || rounds.length >= TSO_MAX_ROUNDS || round.ending === 'resign';
  if (done) {
    const winner = round.ending === 'resign' ? round.winner : wins[0] === wins[1] ? null : wins[0] > wins[1] ? 0 : 1;
    return { ...m, round, wins, rounds, phase: 'finished', winner };
  }
  // The loser chooses; after a draw, whoever moved second.
  const chooser = round.winner !== null ? other(round.winner) : other(round.first);
  return { ...m, round, wins, rounds, phase: 'between', chooser };
}

export function playInMatch(m: TsoMatch, seat: TsoSeat, a: TsoAction): TsoMatch | null {
  if (m.phase !== 'play' || turnOf(m.round) !== seat) return null;
  const round = play(m.round, a);
  return round ? withRound(m, round) : null;
}

/** From 'between' to the next round's order choice. */
export function nextRound(m: TsoMatch): TsoMatch | null {
  if (m.phase !== 'between') return null;
  return { ...m, phase: 'choose' };
}

/** Resigning gives up the whole match. */
export function resignMatch(m: TsoMatch, seat: TsoSeat): TsoMatch | null {
  if (m.phase === 'finished') return null;
  const round = m.phase === 'play' ? resignRound(m.round, seat) : null;
  const rounds = round ? [...m.rounds, { first: round.first, winner: round.winner, ending: 'resign' as const, plies: round.ply }] : m.rounds;
  return { ...m, round: round ?? m.round, rounds, phase: 'finished', winner: other(seat), resigned: seat };
}
