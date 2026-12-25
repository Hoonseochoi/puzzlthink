// Turns kept moves (encode.ts) back into positions, with each game's own engine. Loaded on the replay page only.
// Everything read here came out of the database, where the player's browser put it: each move is checked, and a list
// that cannot be played through gives null ("this game can't be replayed") instead of a broken board.
import * as J from '../janggi';
import * as RJ from '../russianJanggi';
import { type GomokuMove, STONE_COLORS } from '../blindGomoku';
import { type PoBets, type PoBoard, type PoLine, type PoSeat, type PoTriple, emptyBoard as poEmpty, fiveLines, isLegalTriple, placeStones } from '../pointOmok';
import * as F from '../flipOmok';
import * as T from '../threeStoryOmok';
import { type LaserAction, type LaserPiece, type LaserShot, applyLaserAction, initialLaserPieces } from '../laserJanggi';
import * as M from '../morris';
import { type LogEntry, type MonorailState, type Player, type RailTile, newMonorail } from '../monorail';
import { type CldBoard, type CldPaths, place as cldPlace } from '../colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../colorLinkDuelBoards';
import { type ModeId, type Piece, type PieceKind, type PlayerId, type Variant, getMoveOptions, modesOf, nextPlayerOf } from '../wallgo';
import { BLIND_COLORS, JANGGI_HAND, LASER_IDS, RAILS, RAIL_KINDS, encodeWallGo, readMorrisMove } from './encode';

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, lo: number, hi: number): x is number => Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;
const ints = (x: unknown, hi: number, lo = 0): number[] | null => (Array.isArray(x) && x.length > 0 && x.length <= 1000 && x.every((n) => int(n, lo, hi)) ? x : null);
const seat = (x: unknown): 0 | 1 => (x === 1 ? 1 : 0);
const winnerOf = (x: unknown): 0 | 1 | null => (x === 0 || x === 1 ? x : null);
const text = (x: unknown) => (typeof x === 'string' ? x : null);
/** Kept in the new form? Otherwise `x` may be an old 매우 어려움 replay from the result itself. */
const kept = (x: unknown): x is Obj => isObj(x) && x.v === 1;

/** Runs one decoder; anything unexpected in the data means "cannot be replayed". */
export function safely<X>(decode: () => X | null): X | null {
  try { return decode(); } catch { return null; }
}

// ── 십이장기, 러시안 장기 ──
export type JanggiReplayData = { me: J.Side; states: J.JanggiState[]; moves: J.Action[] };
export function decodeJanggi(x: unknown): JanggiReplayData | null {
  let moves: J.Action[], first: J.Side, me: J.Side = 0, w: 0 | 1 | null = null, r: string | null = null;
  if (kept(x)) {
    const m = ints(x.m, 179); if (!m) return null;
    moves = m.map((n) => (n < 144 ? { kind: 'move', from: Math.floor(n / 12), to: n % 12 } : { kind: 'drop', type: JANGGI_HAND[Math.floor((n - 144) / 12)], to: n % 12 }));
    first = seat(x.f); me = seat(x.me); w = winnerOf(x.w); r = text(x.r);
  } else if (isObj(x) && Array.isArray(x.moves) && x.moves.length) { moves = x.moves; first = seat(x.first); w = 0; } else return null;
  const states = [J.initialState(first)];
  for (const a of moves) {
    const s = states[states.length - 1];
    if (!J.legalActions(s).some((b) => b.kind === a.kind && b.to === a.to && (b.kind === 'move' ? b.from === (a as { from: number }).from : b.type === (a as { type: string }).type))) return null;
    states.push(J.applyAction(s, a));
  }
  // A resignation or a lost clock has no move of its own: the last position carries the real ending.
  const last = states[states.length - 1];
  states[states.length - 1] = { ...last, winner: w ?? last.winner, reason: (r as J.WinReason | null) ?? last.reason };
  return { me, states, moves };
}

export type RJReplayData = { me: RJ.Side; states: RJ.RJState[]; moves: RJ.Action[] };
export function decodeRussianJanggi(x: unknown): RJReplayData | null {
  let moves: RJ.Action[], first: RJ.Side, me: RJ.Side = 0, w: 0 | 1 | null = null, r: string | null = null;
  if (kept(x)) {
    const m = ints(x.m, 108); if (!m) return null;
    moves = m.map((n): RJ.Action => (n === 108 ? { kind: 'pass' } : n < 27 ? { kind: 'place', size: Math.floor(n / 9) as RJ.Size, to: n % 9 } : { kind: 'move', from: Math.floor((n - 27) / 9), to: (n - 27) % 9 }));
    first = seat(x.f); me = seat(x.me); w = winnerOf(x.w); r = text(x.r);
  } else if (isObj(x) && Array.isArray(x.moves) && x.moves.length) { moves = x.moves; first = seat(x.first); w = 0; } else return null;
  const states = [RJ.initialState(first)];
  for (const a of moves) {
    const s = states[states.length - 1], next = RJ.applyAction(s, a);
    if (next === s) return null; // refused
    states.push(next);
  }
  const last = states[states.length - 1];
  states[states.length - 1] = { ...last, winner: w ?? last.winner, reason: (r as RJ.Reason | null) ?? last.reason };
  return { me, states, moves };
}

// ── 블라인드 오목 ──
export function decodeBlindGomoku(x: unknown): { me: 0 | 1; moves: GomokuMove[] } | null {
  const raw: [number, number, string][] = [];
  if (kept(x)) {
    const m = ints(x.m, 225 * 7 - 1); if (!m) return null;
    for (const n of m) { const cell = Math.floor(n / 7); raw.push([Math.floor(cell / 15), cell % 15, BLIND_COLORS[n % 7]]); }
  } else if (Array.isArray(x) && x.length) for (const e of x) raw.push([e[1], e[2], e[3]]); else return null;
  const used = new Set<number>();
  const moves = raw.map(([row, col, color], i): GomokuMove => ({ row, col, owner: i % 2 ? 'white' : 'black', color: color as GomokuMove['color'], turn: i + 1 }));
  for (const m of moves) {
    if (!int(m.row, 0, 14) || !int(m.col, 0, 14) || used.has(m.row * 15 + m.col) || !STONE_COLORS.some((c) => c.id === m.color)) return null;
    used.add(m.row * 15 + m.col);
  }
  return { me: kept(x) ? seat(x.me) : 0, moves };
}

// ── 포인트 오목 ──
export type PoFrame = { board: PoBoard; round: { chooser: PoSeat; triple: PoTriple; owners: PoSeat[]; bets: [PoBets, PoBets] | null } | null; lines: PoLine[] };
export function decodePointOmok(x: unknown): { me: PoSeat; frames: PoFrame[] } | null {
  if (!kept(x) || !Array.isArray(x.m) || !x.m.length || x.m.length > 80) return null;
  const frames: PoFrame[] = [{ board: poEmpty(), round: null, lines: [] }];
  for (const row of x.m) {
    const n = ints(row, 224), before = frames[frames.length - 1].board;
    if (!n || (n.length !== 7 && n.length !== 13) || n[0] > 1 || n.slice(4, 7).some((o) => o > 1)) return null;
    const triple = n.slice(1, 4) as PoTriple, owners = n.slice(4, 7) as PoSeat[];
    if (!isLegalTriple(before, triple)) return null;
    const board = placeStones(before, triple, owners as [PoSeat, PoSeat, PoSeat]);
    frames.push({ board, round: { chooser: n[0] as PoSeat, triple, owners, bets: n.length === 13 ? [n.slice(7, 10) as PoBets, n.slice(10, 13) as PoBets] : null }, lines: fiveLines(board) });
  }
  return { me: seat(x.me), frames };
}

// ── 뒤집기 오목 ──
export type FlipFrame = { board: F.Board; last: number | null; flipped: number[]; charges: F.Charges; win: F.Line | null };
export function decodeFlipOmok(x: unknown): { me: F.Player; frames: FlipFrame[] } | null {
  const m = kept(x) ? ints(x.m, 449) : null;
  if (!m || !kept(x)) return null;
  const frames: FlipFrame[] = [{ board: F.emptyBoard(), last: null, flipped: [], charges: F.fullCharges(), win: null }];
  for (const [i, n] of m.entries()) {
    const a = frames[i], p: F.Player = i % 2 ? 2 : 1, at = n >> 1, flip = !!(n & 1);
    if (a.board[at] || a.win || (flip && !F.canFlip(a.board, at, p, a.charges))) return null;
    const res = F.play(a.board, at, p, flip), charges = [...a.charges] as F.Charges;
    if (flip) charges[p] -= 1;
    frames.push({ board: res.board, last: at, flipped: res.flipped, charges, win: res.win });
  }
  return { me: x.me === 2 ? 2 : 1, frames };
}

// ── 3층 오목 ── every round in a row; each round opens with its empty board.
export type TsoFrame = { round: number; state: T.TsoRound; last: T.LogStep | null };
export function decodeThreeStory(x: unknown): { me: T.TsoSeat; frames: TsoFrame[] } | null {
  const rounds: { f: T.TsoSeat; m: number[]; w: 0 | 1 | null; e: string | null }[] = [];
  if (kept(x) && Array.isArray(x.g)) for (const g of x.g) {
    if (!isObj(g) || !Array.isArray(g.m)) return null;
    rounds.push({ f: seat(g.f), m: g.m, w: winnerOf(g.w), e: text(g.e) });
  } else if (Array.isArray(x)) for (const g of x) rounds.push({ f: seat(g.first), m: g.moves.map((s: number[]) => (s.length === 2 ? 91 + s[0] * 91 + s[1] : s[0])), w: null, e: null });
  if (!rounds.length || rounds.length > T.TSO_MAX_ROUNDS) return null;
  const frames: TsoFrame[] = [];
  for (const [i, g] of rounds.entries()) {
    let s = T.newRound(g.f);
    frames.push({ round: i + 1, state: s, last: null });
    for (const n of g.m) {
      if (n === -1) continue; // the engine passes by itself
      if (!int(n, 0, 91 + 91 * 91 - 1)) return null;
      const next = T.play(s, n < 91 ? { k: 'place', to: n } : { k: 'move', from: Math.floor((n - 91) / 91), to: (n - 91) % 91 });
      if (!next) return null;
      s = next;
      frames.push({ round: i + 1, state: s, last: [...s.log].reverse().find((l) => l.k !== 'pass') ?? null });
    }
    if (g.e && !s.ending) frames[frames.length - 1].state = { ...s, winner: g.w, ending: g.e as T.Ending };
  }
  return { me: kept(x) ? seat(x.me) : 0, frames };
}

// ── 레이저 장기 ──
export type LaserFrame = { pieces: LaserPiece[]; shot: LaserShot | null };
export function decodeLaser(x: unknown): { me: 0 | 1; first: 0 | 1; frames: LaserFrame[] } | null {
  const m = kept(x) ? ints(x.m, 1319) : null;
  if (!m || !kept(x)) return null;
  const first = seat(x.f), frames: LaserFrame[] = [{ pieces: initialLaserPieces(), shot: null }];
  for (const [i, n] of m.entries()) {
    const id = n < 1280 ? n >> 6 : (n - 1280) >> 1, pieceId = `${id >= 10 ? 'r' : 'b'}-${LASER_IDS[id % 10]}`;
    const a: LaserAction = n < 1280 ? { type: 'move', pieceId, row: (n >> 3) & 7, col: n & 7 } : { type: 'rotate', pieceId, delta: n & 1 ? 1 : -1 };
    const res = applyLaserAction(frames[i].pieces, ((first + i) % 2) as 0 | 1, a);
    if (!res) return null;
    frames.push({ pieces: res.pieces, shot: res.shot });
  }
  return { me: seat(x.me), first, frames };
}

// ── 나인 멘스 모리스 ── every round in a row.
export type MorrisFrame = { round: number; mine: M.Player; state: M.MorrisState };
export function decodeMorris(x: unknown): { frames: MorrisFrame[] } | null {
  if (!kept(x) || !Array.isArray(x.g) || !x.g.length || x.g.length > 5) return null;
  const frames: MorrisFrame[] = [];
  for (const [i, g] of x.g.entries()) {
    if (!isObj(g) || !Array.isArray(g.m)) return null;
    let s = M.newMorris();
    const mine = seat(g.c);
    frames.push({ round: i + 1, mine, state: s });
    for (const n of g.m) {
      if (!int(n, 0, 25 * 24 * 25 - 1)) return null;
      const move = readMorrisMove(n);
      if (!M.isLegal(s, move)) return null;
      s = M.play(s, move);
      frames.push({ round: i + 1, mine, state: s });
    }
    if (s.winner === null) frames[frames.length - 1].state = { ...s, winner: g.w === 'draw' ? 'draw' : winnerOf(g.w), reason: text(g.r) as M.MorrisState['reason'] };
  }
  return { frames };
}

// ── 모노레일 ── the finished game itself; monorailFrames (MonorailParts) makes the steps, as after a game.
export function decodeMonorail(x: unknown): { me: Player; game: MonorailState } | null {
  if (!kept(x) || !Array.isArray(x.m) || !x.m.length || x.m.length > 60 || !Array.isArray(x.t)) return null;
  const tile = (n: unknown): RailTile => {
    if (!int(n, 0, 225 * 36 - 1)) throw new Error('tile');
    const cell = Math.floor(n / 36);
    return { r: Math.floor(cell / 15), c: cell % 15, shape: RAILS[Math.floor(n / 6) % 6], skin: n % 6 };
  };
  const log: LogEntry[] = x.m.map((e) => {
    if (!Array.isArray(e) || !int(e[0], 0, 1) || !int(e[1], 0, 3) || !int(e[2], 0, 16)) throw new Error('log');
    return { by: e[0] as Player, kind: RAIL_KINDS[e[1]], n: e[2] };
  });
  const tiles = x.t.map(tile);
  // Every tile belongs to one move of the log, on a square of its own.
  if (log.reduce((n, e) => n + e.n, 0) !== tiles.length || new Set(tiles.map((t) => `${t.r},${t.c}`)).size !== tiles.length) return null;
  return { me: seat(x.me), game: { ...newMonorail(), tiles, log, moveNo: log.length, winner: winnerOf(x.w), reason: text(x.r) as MonorailState['reason'], proof: Array.isArray(x.p) ? x.p.map(tile) : null } };
}

// ── 컬러 링크 대결 ── the placements, then the call and its proof as one more step.
export type CldFrame = { board: CldBoard; stones: [number, number][]; by: 0 | 1 | null; paths: CldPaths | null; call: 0 | 1 | null };
export function decodeColorLink(x: unknown): { me: 0 | 1; first: 0 | 1; winner: 0 | 1 | null; reason: string | null; frames: CldFrame[] } | null {
  if (!kept(x) || !Array.isArray(x.m) || !x.m.length || x.m.length > 40 || !CLD_LAYOUTS.some((l) => l.id === x.b)) return null;
  const first = seat(x.f), frames: CldFrame[] = [{ board: layoutBoard(x.b as string), stones: [], by: null, paths: null, call: null }];
  for (const [i, row] of x.m.entries()) {
    const n = ints(row, 120), before = frames[i].board;
    if (!n || (n.length !== 2 && n.length !== 4)) return null;
    const stones: [number, number][] = [];
    for (let k = 0; k < n.length; k += 2) { if (before[n[k]] !== 0 || !int(n[k + 1], 1, 14)) return null; stones.push([n[k], n[k + 1]]); }
    frames.push({ board: cldPlace(before, stones), stones, by: ((first + i) % 2) as 0 | 1, paths: null, call: null });
  }
  if (x.d === 0 || x.d === 1) {
    const paths = Array.isArray(x.p) ? x.p.map((p) => (Array.isArray(p) && p.every((c) => int(c, 0, 120)) ? (p as number[]) : null)) : null;
    frames.push({ ...frames[frames.length - 1], stones: [], by: null, paths, call: x.d });
  }
  return { me: seat(x.me), first, winner: winnerOf(x.w), reason: text(x.r), frames };
}

// ── 벽바둑, 벽바둑 2 ──
export type WallGoStep = 'place' | 'move' | 'break' | 'wall' | 'both';
export type WallGoFrame = { pieces: Piece[]; walls: string[]; by: PlayerId | null; kind: WallGoStep | null };
const wallKey = (n: number) => { const c = n >> 1, r = Math.floor(c / 7), k = c % 7; return `${r},${k}|${n & 1 ? `${r + 1},${k}` : `${r},${k + 1}`}`; };
export type WallGoReplayData = { me: PlayerId; mode: ModeId; winners: number[]; frames: WallGoFrame[] };
export function decodeWallGo(x: unknown, variant: Variant): WallGoReplayData | null {
  if (Array.isArray(x)) return legacyWallGo(x, variant);
  if (!kept(x) || !Array.isArray(x.m) || !x.m.length || x.m.length > 400 || (x.o !== 'two' && x.o !== 'three')) return null;
  const mode = modesOf(variant)[x.o];
  const frames: WallGoFrame[] = [{ pieces: mode.fixedPieces, walls: [], by: null, kind: null }];
  let turn: PlayerId = 0, built = true; // `built`: the last turn ended with its wall
  const broken = new Set<PlayerId>(); // who has used their one wall break
  /** Who changed `edges` without moving a piece, with `from` next in turn: players who cannot move are passed over, as in the game. */
  const stayed = (from: PlayerId, at: WallGoFrame, edges: string[]): PlayerId => {
    const walls = new Set(at.walls), next = [from];
    while (next.length < mode.players.length) next.push(nextPlayerOf(mode, next[next.length - 1]));
    const able = next.filter((p) => getMoveOptions(at.pieces, walls, p, mode.wallBreak && !broken.has(p), variant).length > 0);
    const beside = (p: PlayerId) => at.pieces.some((q) => q.player === p && edges.every((e) => e.split('|').includes(`${q.row},${q.col}`)));
    return able.find(beside) ?? able[0] ?? from;
  };
  for (const step of x.m) {
    const n = ints(step, 4097), before = frames[frames.length - 1];
    if (!n) return null;
    const edges: string[] = [];
    let pieces = before.pieces, walls = before.walls, by: PlayerId | null = null, moved = false, placed = false, broke = false, wall = false;
    for (const c of n) {
      if (c >= 4000) { const w = wallKey(c - 4000); walls = walls.filter((k) => k !== w); edges.push(w); broke = true; }
      else if (c >= 3000) {
        const w = wallKey(c - 3000);
        if (c >= 3098 || /7/.test(w) || walls.includes(w)) return null; // off the board, or there already
        walls = [...walls, w]; edges.push(w); wall = true;
      }
      else if (c >= 2000) {
        const i = Math.floor((c - 2000) / 49), cell = (c - 2000) % 49;
        if (!pieces[i]) return null;
        by = pieces[i].player; moved = true;
        pieces = pieces.map((p, k) => (k === i ? { ...p, row: Math.floor(cell / 7), col: cell % 7 } : p));
      } else if (c >= 1000) {
        const who = Math.floor((c - 1000) / 49), cell = (c - 1000) % 49, player = Math.floor(who / 3) as PlayerId, kind = ([undefined, 'square', 'circle'] as (PieceKind | undefined)[])[who % 3];
        if (!mode.players.includes(player) || pieces.length >= mode.totalPieces) return null;
        by = player; placed = true;
        pieces = [...pieces, { id: `${player}-${pieces.length}`, player, row: Math.floor(cell / 7), col: cell % 7, ...(kind ? { kind } : {}) }];
      } else return null;
    }
    if (new Set(pieces.map((p) => p.row * 7 + p.col)).size !== pieces.length) return null;
    // A wall on its own: the player who just moved, or the next one able to move, who stayed put. The first to place plays first.
    if (by === null) by = built ? stayed(frames.length - 1 === mode.totalPieces - mode.fixedPieces.length ? frames[1].by ?? 0 : nextPlayerOf(mode, turn), before, edges) : turn;
    if (broke) broken.add(by);
    turn = by; built = wall || placed;
    frames.push({ pieces, walls, by, kind: placed ? 'place' : moved && wall ? 'both' : wall ? 'wall' : broke ? 'break' : 'move' });
  }
  return { me: (int(x.me, 0, 2) ? x.me : 0) as PlayerId, mode: x.o, winners: Array.isArray(x.w) ? x.w.filter((n) => int(n, 0, 2)) : [], frames };
}
/** Old 매우 어려움 wins (1:1 only) hold every position in full, as `{ p: [[player, kind, row, col]…], w: [wall…] }`. */
function legacyWallGo(x: unknown[], variant: Variant): WallGoReplayData | null {
  const frames = (x as { p: [PlayerId, PieceKind | null, number, number][]; w: string[] }[]).map((f) => ({
    pieces: f.p.map(([player, kind, row, col], i): Piece => ({ id: `${i}`, player, row, col, ...(kind ? { kind } : {}) })), walls: f.w,
  }));
  return decodeWallGo(encodeWallGo(frames, { mode: 'two', me: 0, winners: [0], fixed: modesOf(variant).two.fixedPieces.length }), variant);
}
