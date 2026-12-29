// Reads the turns out of a game's recorded positions: who moved what where, which wall went up, which land it closed.
// Everything the screen shows about a move (the last one, the wave over new land, the move that decided the game) is
// worked out from here, so none of it touches the game's own state.
import { type GameMode, type Piece, type PlayerId, type Position, estimateTerritory, getTerritory, nextPlayerOf } from '@/lib/wallgo';

/** One recorded position: after a piece went down, after a move, after its wall. */
export type Frame = { pieces: Piece[]; walls: string[]; breaks?: boolean[] };

export type Turn = {
  player: PlayerId; pieceId: string; from: Position; to: Position; wall: string; broken?: string;
  /** Frame index before and after the turn. */
  start: number; end: number;
  /** Squares this turn closed off, by their new owner. */
  gained: { cell: string; owner: PlayerId; step: number }[];
  /** The player who moved clearly ahead with this turn, if the lead changed hands. */
  lead: PlayerId | null;
};

const cellsOf = (wall: string): Position[] => wall.split('|').map((s) => { const [row, col] = s.split(',').map(Number); return { row, col }; });
const at = (p: Position) => `${p.row},${p.col}`;

/** Where a wall stands: on the line above (`h`) or left (`v`) of a square. */
export function wallAt(wall: string) {
  const [a, b] = cellsOf(wall);
  return a.row === b.row ? { dir: 'v' as const, row: a.row, col: Math.max(a.col, b.col) } : { dir: 'h' as const, row: Math.max(a.row, b.row), col: a.col };
}

/** Steps from the closing wall to every new square, walking only over new squares of the same owner. */
function spread(cells: Map<string, PlayerId>, wall: string, walls: Set<string>) {
  const step = new Map<string, number>();
  let edge = cellsOf(wall).map(at).filter((c) => cells.has(c));
  const seeds = edge.length ? edge : [...cells.keys()].slice(0, 1);
  seeds.forEach((c) => step.set(c, 0));
  edge = seeds;
  for (let n = 1; edge.length; n += 1) {
    const next: string[] = [];
    for (const c of edge) {
      const [row, col] = c.split(',').map(Number);
      for (const q of [`${row - 1},${col}`, `${row + 1},${col}`, `${row},${col - 1}`, `${row},${col + 1}`]) {
        if (!cells.has(q) || step.has(q) || cells.get(q) !== cells.get(c) || walls.has(c < q ? `${c}|${q}` : `${q}|${c}`)) continue;
        step.set(q, n); next.push(q);
      }
    }
    edge = next;
  }
  return step;
}

const LEAD = 5; // squares ahead of the next player before it counts as leading

export function readTurns(frames: Frame[], mode: GameMode): Turn[] {
  const turns: Turn[] = [];
  let start = frames.findIndex((f) => f.pieces.length >= mode.totalPieces);
  if (start < 0) return turns;
  let owners = getTerritory(frames[start].pieces, new Set(frames[start].walls), mode.totalPieces).cellOwners;
  let leader: PlayerId | null = null;
  for (let end = start + 1; end < frames.length; end += 1) {
    const a = frames[start], b = frames[end];
    const wall = b.walls.find((w) => !a.walls.includes(w));
    if (!wall) continue; // moved, or took the move back: the turn ends with its wall
    const expected: PlayerId | null = turns.length ? nextPlayerOf(mode, turns[turns.length - 1].player) : null;
    const beside = cellsOf(wall).map(at);
    const near = b.pieces.filter((p) => beside.includes(at(p)));
    const moved = b.pieces.find((p) => { const q = a.pieces.find((x) => x.id === p.id); return q && at(q) !== at(p); })
      ?? near.find((p) => p.player === expected) ?? near[0];
    if (!moved) continue;
    const before = a.pieces.find((p) => p.id === moved.id) ?? moved;
    const walls = new Set(b.walls);
    const now = getTerritory(b.pieces, walls, mode.totalPieces).cellOwners;
    const fresh = new Map<string, PlayerId>();
    for (const [cell, owner] of Object.entries(now)) if (owner !== null && owners[cell] !== owner) fresh.set(cell, owner);
    const step = spread(fresh, wall, walls);
    const est = estimateTerritory(b.pieces, walls, mode.players);
    const [first, second] = [...mode.players].sort((x, y) => est[y] - est[x]);
    // Told only when the board shows it too: the one ahead also holds the most closed land.
    const held = (player: PlayerId) => Object.values(now).filter((o) => o === player).length;
    let lead: PlayerId | null = null;
    if (est[first] - est[second] >= LEAD && first !== leader && mode.players.every((x) => x === first || held(x) < held(first))) { if (leader !== null) lead = first; leader = first; }
    turns.push({
      player: moved.player, pieceId: moved.id, from: { row: before.row, col: before.col }, to: { row: moved.row, col: moved.col },
      wall, broken: a.walls.find((w) => !walls.has(w)), start, end, lead,
      // A second area closed by the same wall starts with it, at step 0.
      gained: [...fresh].map(([cell, owner]) => ({ cell, owner, step: step.get(cell) ?? 0 })),
    });
    owners = now; start = end;
  }
  return turns;
}

/** The turn that moved the balance towards the winner the most. */
export function decidingTurn(turns: Turn[], frames: Frame[], mode: GameMode, winner: PlayerId): number {
  const margin = (f: Frame) => {
    const walls = new Set(f.walls), land = getTerritory(f.pieces, walls, mode.totalPieces);
    const s = land.separated ? land.scores : estimateTerritory(f.pieces, walls, mode.players);
    return s[winner] - Math.max(...mode.players.filter((p) => p !== winner).map((p) => s[p]));
  };
  let best = -1, most = 0;
  turns.forEach((t, i) => { const d = margin(frames[t.end]) - margin(frames[t.start]); if (d >= most) { most = d; best = i; } });
  return best;
}

export type Region = { owner: PlayerId; size: number; label: Position | null; step: number };
/** Closed areas with their size, and the empty square nearest their middle to print it on. */
export function regionsOf(owners: Record<string, PlayerId | null>, walls: Set<string>, pieces: Piece[], step: (cell: string) => number): Region[] {
  const seen = new Set<string>(), taken = new Set(pieces.map(at)), out: Region[] = [];
  for (const [cell, owner] of Object.entries(owners)) {
    if (owner === null || seen.has(cell)) continue;
    const queue = [cell]; seen.add(cell);
    for (const c of queue) {
      const [row, col] = c.split(',').map(Number);
      for (const q of [`${row - 1},${col}`, `${row + 1},${col}`, `${row},${col - 1}`, `${row},${col + 1}`]) {
        if (owners[q] !== owner || seen.has(q) || walls.has(c < q ? `${c}|${q}` : `${q}|${c}`)) continue;
        seen.add(q); queue.push(q);
      }
    }
    const cells = queue.map((c) => { const [row, col] = c.split(',').map(Number); return { row, col }; });
    const mid = { row: cells.reduce((n, c) => n + c.row, 0) / cells.length, col: cells.reduce((n, c) => n + c.col, 0) / cells.length };
    const far = (c: Position) => Math.hypot(c.row - mid.row, c.col - mid.col);
    const label = cells.filter((c) => !taken.has(at(c))).sort((x, y) => far(x) - far(y))[0] ?? null;
    out.push({ owner, size: cells.length, label, step: Math.max(...queue.map(step)) });
  }
  return out;
}
