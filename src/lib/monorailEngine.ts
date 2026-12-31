// 모노레일 "어려움" look-ahead. Every loop the sixteen tiles can make is listed once; a position is then just the list
// of loops that still contain every tile on the table, so "can it still be closed?" and "can it be closed this turn?"
// are exact answers. Only the board is read (both players see all of it).
//
// Hard reads five turns: it plays a win it can force within them, and gives the other side no win it can see and avoid.
//
// This file has no runtime imports, so a Node script can load it directly.
import type { RailShape, RailTile } from './monorail';

const N = 15, CELLS = N * N;
const SHAPES: readonly RailShape[] = ['h', 'v', 'ne', 'se', 'sw', 'nw'];
const STATION_A = 7 * N + 6, STATION_B = 7 * N + 7, START = STATION_A - 1, GOAL = STATION_B + 1;
const MAX_TILES = 16;
const READ = 5; // turns
/** Loops looked at per decision before it settles for what it has read (keeps a phone quick on an open table). */
const WORK = 700_000;

/** One tile on one square: square × 6 + shape. A turn is up to three of them. */
type Item = number;
type Loop = { cells: Int16Array; items: Int16Array };

let loops: Loop[] | null = null;

/** Every closed loop through both stations with at most sixteen tiles (about 23 000). */
function allLoops(): Loop[] {
  if (loops) return loops;
  const found: Loop[] = [], used = new Uint8Array(CELLS), path: number[] = [], came: number[] = [];
  const step = [-N, 1, N, -1]; // n, e, s, w
  // two open sides → shape, by the bits n1 e2 s4 w8
  const shapeOf = (a: number, b: number) => ({ 10: 0, 5: 1, 3: 2, 6: 3, 12: 4, 9: 5 })[(1 << a) | (1 << b)]!;
  used[STATION_A] = 1; used[STATION_B] = 1;
  const walk = (cell: number, back: number) => {
    path.push(cell); came.push(back); used[cell] = 1;
    if (cell === GOAL && back !== 3) {
      found.push({
        cells: Int16Array.from(path),
        items: Int16Array.from(path, (c, i) => c * 6 + shapeOf(came[i], i + 1 < path.length ? (came[i + 1] + 2) % 4 : 3)),
      });
    }
    const left = MAX_TILES - path.length;
    if (left > 0) for (let d = 0; d < 4; d += 1) {
      const next = cell + step[d];
      if (d === back || next < 0 || next >= CELLS || used[next] || (d === 1 && next % N === 0) || (d === 3 && cell % N === 0)) continue;
      if (Math.abs(Math.floor(next / N) - 7) + Math.abs((next % N) - 8) <= left - 1) walk(next, (d + 2) % 4);
    }
    path.pop(); came.pop(); used[cell] = 0;
  };
  walk(START, 1);
  loops = found;
  return found;
}

/** Side by side in one row or column. */
const inLine = (a: number, b: number) => { const d = Math.abs(a - b); return d === N || (d === 1 && Math.floor(a / N) === Math.floor(b / N)); };

const BASE = CELLS * 6 + 1; // a turn as one number: up to three items in base BASE
const itemsOf = (turn: number): Item[] => { const out: Item[] = []; for (let k = turn; k > 0; k = Math.floor(k / BASE)) out.push((k % BASE) - 1); return out; };
type Turn = { items: Item[]; left: number[] }; // the tiles laid, and the loops still possible after them

class Reader {
  private readonly all = allLoops();
  private readonly on = new Uint8Array(CELLS);
  private readonly laid: Item[] = [];
  private readonly mark = new Int32Array(CELLS);
  private readonly itemAt = new Int32Array(CELLS);
  private readonly known = new Map<string, boolean>();
  private stamp = 0;
  work = 0;

  constructor(items: Item[]) {
    this.on[STATION_A] = 1; this.on[STATION_B] = 1;
    this.lay(items);
  }
  possible() { return this.all.flatMap((loop, i) => (this.laid.every((item) => loop.items.includes(item)) ? [i] : [])); }
  lay(items: Item[]) { for (const item of items) { this.laid.push(item); this.on[Math.floor(item / 6)] = 1; } }
  lift(n: number) { for (let i = 0; i < n; i += 1) this.on[Math.floor(this.laid.pop()! / 6)] = 0; }

  /** The tiles that close a loop this turn, if there are any. */
  closing(list: number[]): Item[] | null {
    const { on, all } = this, laid = this.laid.length;
    this.work += list.length;
    for (const index of list) {
      const { cells, items } = all[index], missing = cells.length - laid;
      if (missing > 3) continue;
      const at: number[] = [];
      for (let i = 0; i < cells.length; i += 1) if (!on[cells[i]]) at.push(i);
      at.sort((a, b) => cells[a] - cells[b]);
      const [a, b, c] = at.map((i) => cells[i]);
      if (missing === 1 || (missing === 2 && inLine(a, b)) || (missing === 3 && inLine(a, b) && inLine(b, c) && b - a === c - b)) return at.map((i) => items[i]);
    }
    return null;
  }

  /** Every turn after which some loop is still possible. */
  turns(list: number[]): Turn[] {
    const { on, mark, itemAt, all } = this, found = new Map<number, number[]>();
    const add = (key: number, index: number) => { const known = found.get(key); if (known) known.push(index); else found.set(key, [index]); };
    const touches = (c: number) => on[c - N] === 1 || on[c + 1] === 1 || on[c + N] === 1 || on[c - 1] === 1;
    this.work += list.length * 12;
    for (const index of list) {
      const { cells, items } = all[index];
      this.stamp += 1;
      for (let i = 0; i < cells.length; i += 1) if (!on[cells[i]]) { mark[cells[i]] = this.stamp; itemAt[cells[i]] = items[i]; }
      for (let i = 0; i < cells.length; i += 1) {
        const a = cells[i];
        if (on[a]) continue;
        const one = items[i] + 1, near = touches(a);
        if (near) add(one, index);
        for (let d = 1; d <= N; d += N - 1) {
          const b = a + d;
          if (mark[b] !== this.stamp || (d === 1 && b % N === 0)) continue;
          const two = one * BASE + itemAt[b] + 1, nearer = near || touches(b);
          if (nearer) add(two, index);
          const c = b + d;
          if (mark[c] === this.stamp && !(d === 1 && c % N === 0) && (nearer || touches(c))) add(two * BASE + itemAt[c] + 1, index);
        }
      }
    }
    // Few loops left first: those are the quickest to read, and the likeliest to settle it.
    return [...found].map(([key, left]) => ({ items: itemsOf(key), left })).sort((x, y) => x.left.length - y.left.length);
  }

  /** Can the side to move force a win within `depth` turns? */
  wins(list: number[], depth: number): boolean {
    if (this.closing(list)) return true;
    if (depth <= 1 || this.work > WORK) return false;
    const key = `${[...this.laid].sort((a, b) => a - b).join()}|${depth}`, known = this.known.get(key);
    if (known !== undefined) return known;
    const won = this.turns(list).some((turn) => this.after(turn, () => this.loses(turn.left, depth - 1)));
    if (this.work <= WORK) this.known.set(key, won);
    return won;
  }
  /** Does every turn of the side to move let the other side win within `depth` turns? */
  loses(list: number[], depth: number): boolean {
    if (depth <= 0 || this.closing(list) || this.work > WORK) return false;
    return this.turns(list).every((turn) => this.after(turn, () => this.wins(turn.left, depth - 1)));
  }
  after<T>(turn: Turn, read: () => T): T {
    this.lay(turn.items);
    const value = read();
    this.lift(turn.items.length);
    return value;
  }
}

const toItem = (tile: RailTile): Item => (tile.r * N + tile.c) * 6 + SHAPES.indexOf(tile.shape);
const toTiles = (items: Item[]): RailTile[] => items
  .map((item) => ({ r: Math.floor(item / 6 / N), c: Math.floor(item / 6) % N, shape: SHAPES[item % 6], skin: Math.floor(item / 6) % 6 }))
  .sort((a, b) => a.r - b.r || a.c - b.c);

/** Hard's turn: the tiles to lay, or null when no loop can be closed any more (call Impossible). */
export function readMonorail(tiles: RailTile[], random: () => number = Math.random): RailTile[] | null {
  const reader = new Reader(tiles.map(toItem)), list = reader.possible();
  if (!list.length) return null;
  const closing = reader.closing(list);
  if (closing) return toTiles(closing);
  const every = reader.turns(list);
  let open = every.filter((turn) => reader.after(turn, () => !reader.closing(turn.left)));
  if (!open.length) open = every;
  else for (let depth = 2; depth < READ; depth += 1) {
    if (depth % 2 === 0) {
      // Is there a turn after which I win whatever the answer is?
      const forced = open.find((turn) => reader.after(turn, () => reader.loses(turn.left, depth)));
      if (forced) return toTiles(forced.items);
    } else {
      const safe = open.filter((turn) => !reader.after(turn, () => reader.wins(turn.left, depth)));
      if (!safe.length) break; // lost against the best answers: any of these still asks for them
      open = safe;
    }
    if (reader.work > WORK) break;
  }
  // Turns it cannot tell apart are drawn from at random, so no game can be replayed.
  return toTiles(open[Math.floor(random() * open.length)].items);
}
