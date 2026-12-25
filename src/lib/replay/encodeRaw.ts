// (The encoders themselves; game pages import them through encode.ts, which keeps a throw here away from the result.)
// A finished game's moves in a small, plain form, kept for the player's own 복기 (my_match_save, src/lib/matchRecords.ts).
// One encoder per game; decode.ts turns them back into positions with the game's own engine. Only types are imported
// here, so a game page carries no other game's code. An encoder answers null when the moves are not all there.
import type { JanggiState, Action as JanggiAction } from '../janggi';
import type { RJState, Action as RJAction } from '../russianJanggi';
import type { GomokuMove } from '../blindGomoku';
import type { PoRoom } from '../pointOmokRoom';
import type { TsoMatch, TsoRound, TsoSeat } from '../threeStoryOmok';
import type { LaserAction } from '../laserJanggi';
import type { Move as MorrisMove, MorrisState } from '../morris';
import type { MonorailState, RailTile } from '../monorail';
import type { CldRoom, CldSeat } from '../colorLinkDuelRoom';
import type { ModeId, Piece } from '../wallgo';

/** `v` is the format's version; the rest depends on the game. */
export type MatchMoves = { v: 1 } & Record<string, unknown>;

export const JANGGI_HAND = ['jang', 'sang', 'ja'] as const;
export const BLIND_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'] as const;
export const RAILS = ['h', 'v', 'ne', 'se', 'sw', 'nw'] as const;
export const RAIL_KINDS = ['move', 'call', 'prove', 'give-up'] as const;
/** 레이저 장기's piece ids without the side's letter. */
export const LASER_IDS = ['laser', 'splitter', 'king', 'square-0', 'square-1', 'triangle-0', 'triangle-1', 'triangle-2', 'triangle-3', 'triangle-4'] as const;

const janggiMove = (a: JanggiAction) => (a.kind === 'move' ? a.from * 12 + a.to : 144 + JANGGI_HAND.indexOf(a.type) * 12 + a.to);
export const encodeJanggi = (g: JanggiState, me: number): MatchMoves | null =>
  !g.moves?.length || g.moves.length !== g.ply ? null : { v: 1, me, f: g.first ?? 0, w: g.winner, r: g.reason, m: g.moves.map(janggiMove) };

const rjMove = (a: RJAction) => (a.kind === 'pass' ? 108 : a.kind === 'place' ? a.size * 9 + a.to : 27 + a.from * 9 + a.to);
export const encodeRussianJanggi = (g: RJState, me: number): MatchMoves | null =>
  !g.moves?.length ? null : { v: 1, me, f: g.first ?? 0, w: g.winner, r: g.reason, m: g.moves.map(rjMove) };

/** `me`: 0 black, 1 white. */
export const encodeBlindGomoku = (moves: GomokuMove[], me: number, w: 'black' | 'white' | 'draw' | null, r: string | null): MatchMoves | null =>
  !moves.length || moves.some((m, i) => m.owner !== (i % 2 ? 'white' : 'black')) ? null
    : { v: 1, me, w: w === 'black' ? 0 : w === 'white' ? 1 : null, r, m: moves.map((m) => (m.row * 15 + m.col) * 7 + BLIND_COLORS.indexOf(m.color)) };

/** Each round: chooser, the three points, who took each, then both bids (left out when a bid is not known here). */
export function encodePointOmok(s: PoRoom, me: number): MatchMoves | null {
  if (!s.rounds.length) return null;
  const b = s.secret?.bets;
  return { v: 1, me, w: s.winner === 'draw' ? null : s.winner, r: s.reason,
    m: s.rounds.map((x, i) => [x.chooser, ...x.triple, ...x.owners, ...(b?.[0]?.[i] && b[1]?.[i] ? [...b[0][i], ...b[1][i]] : [])]) };
}

export const flipMove = (at: number, flip: boolean) => at * 2 + (flip ? 1 : 0);
/** `me`: 1 red (moves first), 2 blue. */
export const encodeFlipOmok = (m: number[] | null, me: number, w: number | null, r: string | null): MatchMoves | null =>
  !m?.length ? null : { v: 1, me, w, r, m };

export type TsoPart = { f: TsoSeat; w: TsoSeat | null; e: string | null; m: number[] };
export const tsoRound = (g: TsoRound): TsoPart => ({ f: g.first, w: g.winner, e: g.ending, m: g.log.map((s) => (s.k === 'pass' ? -1 : s.k === 'place' ? s.to : 91 + s.from * 91 + s.to)) });
export const encodeThreeStory = (m: TsoMatch, me: number, rounds: TsoPart[] | null): MatchMoves | null =>
  !rounds?.some((r) => r.m.length) ? null : { v: 1, me, w: m.winner, r: m.resigned !== undefined ? 'resign' : null, s: m.wins, g: rounds };

export function laserMove(a: LaserAction): number {
  const id = (a.pieceId[0] === 'r' ? 10 : 0) + LASER_IDS.indexOf(a.pieceId.slice(2) as (typeof LASER_IDS)[number]);
  return a.type === 'move' ? id * 64 + a.row * 8 + a.col : 1280 + id * 2 + (a.delta > 0 ? 1 : 0);
}
export const encodeLaser = (m: number[] | null, me: number, f: number, w: number | null, r: string | null): MatchMoves | null =>
  !m?.length ? null : { v: 1, me, f, w, r, m };

export const morrisMove = (m: MorrisMove) => (m.from === null ? 0 : m.from + 1) + 25 * (m.to + 24 * (m.remove === null ? 0 : m.remove + 1));
export const readMorrisMove = (n: number): MorrisMove => { const from = n % 25, rest = Math.floor(n / 25); return { from: from ? from - 1 : null, to: rest % 24, remove: rest >= 24 ? Math.floor(rest / 24) - 1 : null }; };
/** One round of 나인 멘스 모리스; `c` is my colour in it (0 black, who moves first). */
export type MorrisPart = { c: number; w: MorrisState['winner']; r: MorrisState['reason']; m: number[] };
export const encodeMorris = (g: MorrisPart[] | null, w: number | null): MatchMoves | null =>
  !g?.some((r) => r.m.length) ? null : { v: 1, me: 0, w, r: null, g };

const rail = (t: RailTile) => ((t.r * 15 + t.c) * 6 + RAILS.indexOf(t.shape)) * 6 + (Math.abs(t.skin) % 6);
/** `me`: which player of the game I was (0 moves first). */
export const encodeMonorail = (g: MonorailState, me: number): MatchMoves | null =>
  !g.log?.length ? null : { v: 1, me, w: g.winner, r: g.reason, t: g.tiles.map(rail), m: g.log.map((e) => [e.by, RAIL_KINDS.indexOf(e.kind), e.n]), ...(g.proof ? { p: g.proof.map(rail) } : {}) };

/** `cells`: the cells of each placement in order; their colours are read off the final board. */
export function encodeColorLink(s: CldRoom, me: CldSeat, cells: number[][] | null): MatchMoves | null {
  if (!cells?.length) return null;
  const end = s.log.at(-1);
  return { v: 1, me, b: s.layout, f: s.first, w: s.winner, r: s.reason === 'resign' ? 'resign' : end?.reason ?? null, d: end?.declarer ?? null,
    m: cells.map((c) => c.flatMap((x) => [x, s.board[x]])), ...(end?.proof?.some((p) => p?.length) ? { p: end.proof.map((p) => p ?? 0) } : {}) };
}

/** A wall between two cells ("r,c|r,c") as one number: its first cell, then 0 to the right or 1 down. */
export function wallNo(key: string): number {
  const [a, b] = key.split('|').map((p) => p.split(',').map(Number));
  return (a[0] * 7 + a[1]) * 2 + (a[0] === b[0] ? 0 : 1);
}
type WallFrame = { pieces: Piece[]; walls: readonly string[] };
const wallSig = (f: WallFrame) => `${f.pieces.map((p) => `${p.player}${p.row}${p.col}`).join()}|${[...f.walls].sort().join()}`;
/**
 * 벽바둑 from the positions this browser went through: per step, what changed. A move taken back is dropped with its undo.
 * A piece placed is 1000 + (player·3 + kind)·49 + cell, a piece moved 2000 + piece·49 + cell, a wall built 3000 + wall,
 * a wall broken 4000 + wall.
 */
export function encodeWallGo(seen: WallFrame[], info: { mode: ModeId; me: number; winners: number[]; fixed: number }): MatchMoves | null {
  // From this game's opening on (only the fixed pieces, no wall): without it the game was not watched from the start.
  let from = seen.length - 1; // not findLastIndex: some browsers still in use lack it
  while (from > 0 && !(seen[from].pieces.length === info.fixed && !seen[from].walls.length)) from--;
  const frames = seen.slice(Math.max(0, from));
  const list: WallFrame[] = [], sigs: string[] = [];
  for (const f of frames) {
    const sig = wallSig(f);
    if (sig === sigs.at(-1)) continue;
    if (sig === sigs.at(-2)) { list.pop(); sigs.pop(); continue; }
    list.push(f); sigs.push(sig);
  }
  if (list.length < 2 || list[0].pieces.length !== info.fixed || list[0].walls.length) return null;
  const steps: number[][] = [];
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], step: number[] = [];
    if (b.pieces.length < a.pieces.length) return null;
    b.pieces.forEach((p, k) => {
      const cell = p.row * 7 + p.col, was = a.pieces[k];
      if (!was) step.push(1000 + (p.player * 3 + (p.kind === 'square' ? 1 : p.kind === 'circle' ? 2 : 0)) * 49 + cell);
      else if (was.row !== p.row || was.col !== p.col) step.push(2000 + k * 49 + cell);
    });
    for (const w of a.walls) if (!b.walls.includes(w)) step.push(4000 + wallNo(w));
    for (const w of b.walls) if (!a.walls.includes(w)) step.push(3000 + wallNo(w));
    steps.push(step);
  }
  return { v: 1, me: info.me, o: info.mode, w: info.winners, m: steps };
}
