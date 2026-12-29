// Turns the private games.jsonl (extract.sh) into one record per turn of the human player.
import { readFileSync } from 'node:fs';
import { decodeWallGo } from '../../src/lib/replay/decode';
import { type Piece, type PlayerId, type Variant, edgeKey } from '../../src/lib/wallgo';

export const OUT = process.env.WALLGO_STYLE_DIR ?? `${process.env.HOME}/wallgo/reports/wallgo-style`;
export type Turn = {
  id: string; game: number; variant: Variant; no: number; won: boolean; at: string;
  pieces: Piece[]; walls: string[]; queue: PlayerId[]; first: PlayerId;
  /** What the human did. `cell` for a placement; otherwise the piece's way and the wall's side (0 up, 1 right, 2 down, 3 left). */
  cell?: number; from?: number; to?: number; dir?: number;
  /** The position after it, so two ways of writing the same turn count as the same. */
  after: string; ply: number;
};
const DR = [-7, 1, 7, -1];
const cellOf = (p: { row: number; col: number }) => p.row * 7 + p.col;
export const keyOf = (pieces: { row: number; col: number; player: number; kind?: string }[], walls: Iterable<string>) =>
  `${pieces.map((p) => `${cellOf(p)}:${p.player}${p.kind?.[0] ?? ''}`).sort().join()}/${[...walls].sort().join()}`;
export const wallOf = (cell: number, dir: number) => edgeKey({ row: Math.floor(cell / 7), col: cell % 7 }, { row: Math.floor((cell + DR[dir]) / 7), col: (cell + DR[dir]) % 7 });
export const afterMove = (pieces: Piece[], walls: string[], from: number, to: number, dir: number) =>
  keyOf(pieces.map((p) => (cellOf(p) === from ? { ...p, row: Math.floor(to / 7), col: to % 7 } : p)), [...walls, wallOf(to, dir)]);

export function loadTurns(file = `${OUT}/games.jsonl`): Turn[] {
  const turns: Turn[] = [];
  let skipped = 0;
  readFileSync(file, 'utf8').trim().split('\n').forEach((line, game) => {
    const row = JSON.parse(line);
    const variant: Variant = row.game === 'wallgo2' ? 2 : 1;
    const data = decodeWallGo(row.moves ?? row.replay, variant);
    if (!data || data.mode !== 'two') { skipped += 1; return; }
    const { frames, me } = data;
    const first = frames[1].by!, order: PlayerId[] = [first, (first ^ 1) as PlayerId, (first ^ 1) as PlayerId, first];
    const base = { game, variant, no: row.no, won: row.result === 'win', at: row.at, first };
    let ply = 0;
    for (let from = 0; from < frames.length - 1;) {
      const by = frames[from + 1].by; let at = from + 1;
      while (at < frames.length - 1 && !['wall', 'both', 'place'].includes(frames[at].kind ?? '') && frames[at + 1].by === by) at += 1;
      const start = frames[from], end = frames[at];
      const shared = { ...base, id: `${game}-${from}`, pieces: start.pieces.map((p, i) => ({ ...p, id: `${i}` })), walls: start.walls, after: keyOf(end.pieces, end.walls), ply };
      if (by === me && end.kind === 'place') turns.push({ ...shared, queue: order.slice(start.pieces.length - 4), cell: cellOf(end.pieces.at(-1)!) });
      else if (by === me && (end.kind === 'wall' || end.kind === 'both')) {
        const i = end.pieces.findIndex((p, k) => cellOf(p) !== cellOf(start.pieces[k]));
        const wall = end.walls.find((w) => !start.walls.includes(w))!;
        const [a, b] = wall.split('|').map((s) => { const [r, c] = s.split(',').map(Number); return r * 7 + c; });
        const mover = i >= 0 ? end.pieces[i] : end.pieces.find((p) => p.player === me && [a, b].includes(cellOf(p)));
        if (mover && [a, b].includes(cellOf(mover))) {
          const to = cellOf(mover);
          turns.push({ ...shared, queue: [], from: i >= 0 ? cellOf(start.pieces[i]) : to, to, dir: DR.indexOf((to === a ? b : a) - to) });
        }
      }
      ply += 1;
      from = at;
    }
  });
  if (skipped) console.error(`${skipped} games could not be read`);
  return turns;
}
