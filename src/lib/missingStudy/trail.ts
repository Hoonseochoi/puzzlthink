// 1막 「눈 위 발자국」: a trail of footprints across the snowy front yard, seen from above, mostly covered by the night's
// snow. The board is a square of cells: the top row is the house (one cell, the porch steps, is where the trail starts),
// the left column is the hedge, and props (a lamp post, a stone urn) stand in some cells. The rules come from the snow:
//   1. One line of steps from the porch steps to the dug spot by the hedge, cell to cell across or down, never the same
//      cell twice.
//   2. Where the walker turned, the twisted foot dug deep, so a print is left even under new snow: every turn is on a
//      visible print.
//   3. Every visible print is on the trail.
//   4. Nobody walks through a lamp post or an urn, the house or the hedge.
// A board here has one trail, so a line that keeps the rules is the answer (the server compares the cells).

export type TrailProp = { at: number; kind: 'lamp' | 'urn' };
export type TrailBoard = { size: number; start: number; end: number; prints: number[]; props: TrailProp[] };

const DIRS: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Whether a walker can stand in cell `i`. */
export function walkable(b: TrailBoard, i: number): boolean {
  if (i === b.start) return true;
  const r = Math.floor(i / b.size), c = i % b.size;
  if (r < 1 || c < 1 || r >= b.size || c >= b.size) return false;
  return !b.props.some((p) => p.at === i);
}

/** Every trail that keeps the rules, as the cells it covers (start and end included), up to `limit`. */
export function trails(b: TrailBoard, limit = 2): number[][] {
  const n = b.size, prints = new Set([...b.prints, b.end]), out: number[][] = [];
  const seen = new Set<number>([b.start]), path = [b.start];
  const go = (cell: number, dr: number, dc: number) => {
    if (out.length >= limit) return;
    if (cell === b.end) { if ([...prints].every((p) => seen.has(p))) out.push([...path]); return; }
    const turnable = cell !== b.start && prints.has(cell);
    for (const [r, c] of turnable ? DIRS.filter(([r, c]) => !(r === -dr && c === -dc)) : [[dr, dc] as [number, number]]) {
      const row = Math.floor(cell / n) + r, col = (cell % n) + c;
      if (row < 0 || col < 0 || row >= n || col >= n) continue;
      const next = row * n + col;
      if (!walkable(b, next) || seen.has(next)) continue;
      seen.add(next); path.push(next); go(next, r, c); path.pop(); seen.delete(next);
    }
  };
  go(b.start, 1, 0);
  return out;
}

/** The cells a player has marked (start, end and the prints count as marked) → the code to send when they form a
 *  trail that keeps the rules, else null. */
export function trailCode(b: TrailBoard, marked: boolean[]): string | null {
  const n = b.size, on = (i: number) => marked[i] || i === b.start || i === b.end || b.prints.includes(i);
  const cells = Array.from({ length: n * n }, (_, i) => i).filter(on);
  // walk from the steps: straight on, except at a print, where the one marked way on is taken
  const seen = new Set<number>([b.start]);
  let cell = b.start, dr = 1, dc = 0;
  while (cell !== b.end) {
    const ways = (cell !== b.start && b.prints.includes(cell) ? DIRS.filter(([r, c]) => !(r === -dr && c === -dc)) : [[dr, dc] as [number, number]])
      .map(([r, c]) => ({ r, c, i: (Math.floor(cell / n) + r) * n + (cell % n) + c, ok: Math.floor(cell / n) + r >= 0 && (cell % n) + c >= 0 && Math.floor(cell / n) + r < n && (cell % n) + c < n }))
      .filter((w) => w.ok && on(w.i) && !seen.has(w.i) && walkable(b, w.i));
    if (ways.length !== 1) return null;
    ({ r: dr, c: dc } = ways[0]);
    cell = ways[0].i; seen.add(cell);
  }
  if (cells.some((i) => !seen.has(i))) return null;
  return Array.from({ length: n * n }, (_, i) => (seen.has(i) ? '1' : '0')).join('');
}
