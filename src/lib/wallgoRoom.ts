// Shared-room state for "play with friends". The host's browser owns the state,
// applies every action through `reduceRoom`, and broadcasts the result.
import {
  BOARD_SIZE,
  type PieceKind,
  type Variant,
  chooseBotKind,
  kindsToPlace,
  modesOf,
  modeWinners,
  type Direction,
  type ModeId,
  type Piece,
  type PlayerId,
  type Position,
  applyMove,
  getMoveOptions,
  getTerritory,
  getWallOptions,
  getWinners,
  sameMove,
  isOccupied,
  nextPlayerOf,
} from './wallgo';
import { type Peer, type Seat, bump, seatOf as genericSeatOf, syncSeats as genericSyncSeats } from './room';
import { type LeaveFields, dueOut, isOut, markOut, resetLeave, trackOff } from './roomLeave';

export type { Peer, Seat };

export const TURN_MS = 90_000;

export type LogEntry = { k: string; s?: PlayerId; cell?: string; dir?: Direction };
export type RoomPhase = 'lobby' | 'placement' | 'playing' | 'finished';

export type RoomState = LeaveFields & {
  sid: string; // host session id; guests accept any state from a new session
  v: number;
  mode: ModeId;
  variant?: Variant; // 2 = 벽바둑 II (missing on 벽바둑 rooms)
  seats: Seat[];
  phase: RoomPhase;
  order: PlayerId[];
  placementIndex: number;
  pieces: Piece[];
  walls: string[];
  current: PlayerId;
  step: 'move' | 'wall';
  moved: string | null;
  breaks: boolean[];
  deadline: number;
  winner: PlayerId | null; // first winner (kept for older clients)
  winners?: PlayerId[]; // everyone tied for the most squares
  turn: number;
  log: LogEntry[];
  /** The board just before this turn's move, so the mover can take it back until the wall is placed. */
  undo?: { pieces: Piece[]; walls: string[]; breaks: boolean[]; log: LogEntry[] } | null;
};

export type RoomAction =
  | { t: 'start' }
  | { t: 'place'; row: number; col: number; kind?: PieceKind }
  | { t: 'move'; pieceId: string; row: number; col: number; breakWall?: string }
  | { t: 'wall'; direction: Direction }
  | { t: 'undo' }
  | { t: 'out'; seat: PlayerId } // host: a player left (off presence 20 s, or 나가기): their turns are skipped
  | { t: 'timeout' };


const cellName = (p: Position) => `${String.fromCharCode(65 + p.col)}${p.row + 1}`;
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const modeOf = (state: RoomState) => modesOf(state.variant)[state.mode];

export function createRoom(mode: ModeId, host: Peer, variant: Variant = 1): RoomState {
  const players = modesOf(variant)[mode].players;
  return {
    sid: Math.random().toString(36).slice(2, 10), v: 1, mode, ...(variant === 2 ? { variant } : {}),
    seats: players.map((_, i) => (i === 0 ? { id: host.id, name: host.name } : null)),
    phase: 'lobby', order: [], placementIndex: 0, pieces: [], walls: [], current: 0, step: 'move', moved: null,
    breaks: players.map(() => true), deadline: 0, winner: null, turn: 1, log: [{ k: 'onLogWaiting' }],
  };
}

export function seatOf(state: RoomState, clientId: string): PlayerId | null {
  return genericSeatOf(state, clientId) as PlayerId | null;
}

const running = (state: RoomState) => state.phase === 'placement' || state.phase === 'playing';
/** Players still in the game. */
const livePlayers = (state: RoomState) => modeOf(state).players.filter((p) => !isOut(state, p));
export const syncSeats = (state: RoomState, peers: Peer[]) =>
  trackOff(genericSyncSeats(state, peers), peers, running(state) ? livePlayers(state) : null);
/** Host clock: a player off the room long enough is out. */
export function wallgoAutoAction(state: RoomState): RoomAction | null {
  const seat = running(state) ? dueOut(state) : null;
  return seat !== null ? { t: 'out', seat: seat as PlayerId } : null;
}
/** Winners among the players still in (someone who left cannot win). */
const winnersOf = (state: RoomState, territory: ReturnType<typeof getTerritory>) =>
  state.out?.length ? getWinners(territory, livePlayers(state), modeOf(state).variant === 2) : modeWinners(territory, modeOf(state));

function withLog(state: RoomState, ...entries: LogEntry[]): RoomState {
  return { ...state, log: [...entries.reverse(), ...state.log].slice(0, 12) };
}

function startGame(state: RoomState): RoomState | null {
  if (state.seats.some((seat) => !seat)) return null;
  const mode = modeOf(state);
  let order: PlayerId[];
  if (mode.id === 'two') {
    const first: PlayerId = Math.random() < 0.5 ? 0 : 1;
    const second: PlayerId = first === 0 ? 1 : 0;
    order = [first, second, second, first];
  } else {
    const draw = [...mode.players].sort(() => Math.random() - 0.5);
    order = [...draw, ...[...draw].reverse()];
  }
  return withLog({
    ...state, phase: 'placement', order, placementIndex: 0, pieces: mode.fixedPieces, walls: [], current: order[0],
    step: 'move', moved: null, breaks: mode.players.map(() => true), deadline: Date.now() + TURN_MS, winner: null, winners: [], turn: 1, log: [],
    ...resetLeave(),
  }, { k: 'onLogDraw', s: order[0] });
}

function place(state: RoomState, player: PlayerId, position: Position, wanted?: PieceKind): RoomState | null {
  if (isOccupied(state.pieces, position)) return null;
  const count = state.pieces.filter((piece) => piece.player === player).length;
  // 벽바둑 II: the piece kind must be one this player still has (the only one left is used if none is given).
  const left = kindsToPlace(modeOf(state), state.pieces, player);
  const kind = left.length ? (wanted && left.includes(wanted) ? wanted : left[0]) : undefined;
  const pieces = [...state.pieces, { id: `${player}-${count}`, player, ...position, ...(kind ? { kind } : {}) }];
  const placementIndex = state.placementIndex + 1;
  const done = placementIndex >= state.order.length;
  let next: RoomState = { ...state, pieces, placementIndex, deadline: Date.now() + TURN_MS };
  next = withLog(next, { k: 'onLogPlaced', s: player, cell: cellName(position) });
  if (done) return giveTurn(withLog({ ...next, phase: 'playing' }, { k: 'onLogPlacementDone', s: state.order[0] }), state.order[0]);
  return placeForLeavers({ ...next, current: state.order[placementIndex] });
}

/** A player who left still has pieces to place: they go down at random right away (the board needs them). */
function placeForLeavers(state: RoomState): RoomState {
  if (state.phase !== 'placement' || !isOut(state, state.current)) return state;
  const player = state.current;
  const empty: Position[] = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) for (let col = 0; col < BOARD_SIZE; col += 1) if (!isOccupied(state.pieces, { row, col })) empty.push({ row, col });
  return place(state, player, pick(empty), chooseBotKind(modeOf(state), state.pieces, player)) ?? state;
}

/** Gives the turn to `candidate`, skipping players who have no legal move. */
function giveTurn(state: RoomState, candidate: PlayerId): RoomState {
  const mode = modeOf(state);
  const walls = new Set(state.walls);
  // a player who left is skipped like one with no move
  const canMove = (player: PlayerId) => !isOut(state, player) && getMoveOptions(state.pieces, walls, player, mode.wallBreak && state.breaks[player], mode.variant).length > 0;
  if (!mode.players.some(canMove)) {
    // Nobody can move but spaces are not fully separated: score the board as it stands.
    const winners = winnersOf(state, getTerritory(state.pieces, walls, mode.totalPieces));
    return withLog({ ...state, phase: 'finished', winner: winners[0], winners }, { k: 'onLogStalemate' }, ...winners.map((s) => ({ k: 'onLogWinner', s })));
  }
  let next = candidate;
  let result = state;
  while (!canMove(next)) {
    if (!isOut(state, next)) result = withLog(result, { k: 'onLogSkipped', s: next });
    next = nextPlayerOf(mode, next);
  }
  return { ...result, current: next };
}

function endTurn(state: RoomState, actor: PlayerId): RoomState {
  const mode = modeOf(state);
  const territory = getTerritory(state.pieces, new Set(state.walls), mode.totalPieces);
  const base = { ...state, step: 'move' as const, moved: null, undo: null, deadline: Date.now() + TURN_MS };
  if (territory.separated) {
    const winners = winnersOf(state, territory);
    return withLog({ ...base, phase: 'finished', winner: winners[0], winners }, ...winners.map((s) => ({ k: 'onLogWinner', s })));
  }
  const result = giveTurn(base, nextPlayerOf(mode, actor));
  return { ...result, turn: result.current === state.order[0] ? state.turn + 1 : state.turn };
}

function move(state: RoomState, player: PlayerId, pieceId: string, to: Position, breakWall?: string): RoomState | null {
  const mode = modeOf(state);
  const walls = new Set(state.walls);
  const option = getMoveOptions(state.pieces, walls, player, mode.wallBreak && state.breaks[player], mode.variant)
    .find((item) => sameMove(item, pieceId, to, breakWall));
  if (!option) return null;
  const moved = applyMove(state.pieces, walls, option);
  const breaks = option.brokenWall ? state.breaks.map((value, i) => (i === player ? false : value)) : state.breaks;
  return withLog(
    { ...state, pieces: moved.pieces, walls: [...moved.walls], breaks, step: 'wall', moved: pieceId, undo: { pieces: state.pieces, walls: state.walls, breaks: state.breaks, log: state.log } },
    { k: option.brokenWall ? 'onLogBreak' : 'onLogMoved', s: player, cell: cellName(to) },
  );
}

function wall(state: RoomState, player: PlayerId, direction: Direction): RoomState | null {
  if (!state.moved) return null;
  const walls = new Set(state.walls);
  const option = getWallOptions(state.pieces, walls, state.moved).find((item) => item.direction === direction);
  if (!option) return null;
  const piece = state.pieces.find((item) => item.id === state.moved)!;
  walls.add(option.key);
  return endTurn(withLog({ ...state, walls: [...walls] }, { k: 'onLogWall', s: player, cell: cellName(piece), dir: direction }), player);
}

/** Takes back this turn's move (before its wall), so the mover can pick another piece or square. */
function undoMove(state: RoomState): RoomState | null {
  if (!state.undo) return null;
  const { pieces, walls, breaks, log } = state.undo;
  return { ...state, pieces, walls, breaks, log, step: 'move', moved: null, undo: null };
}

function timeout(state: RoomState): RoomState | null {
  const player = state.current;
  if (state.phase === 'placement') {
    const empty: Position[] = [];
    for (let row = 0; row < BOARD_SIZE; row += 1) for (let col = 0; col < BOARD_SIZE; col += 1) if (!isOccupied(state.pieces, { row, col })) empty.push({ row, col });
    return place(withLog(state, { k: 'onLogTimeout', s: player }), player, pick(empty), chooseBotKind(modeOf(state), state.pieces, player));
  }
  if (state.phase !== 'playing') return null;
  let next = withLog(state, { k: 'onLogTimeout', s: player });
  if (next.step === 'move') {
    // An automatic move only spends the one-time wall break when nothing else is possible.
    const mode = modeOf(next);
    const plain = getMoveOptions(next.pieces, new Set(next.walls), player, false, mode.variant);
    const options = plain.length ? plain : getMoveOptions(next.pieces, new Set(next.walls), player, mode.wallBreak && next.breaks[player], mode.variant);
    if (!options.length) return endTurn(next, player);
    const option = pick(options);
    next = move(next, player, option.pieceId, option.to, option.brokenWall)!;
  }
  const wallOptions = getWallOptions(next.pieces, new Set(next.walls), next.moved!);
  return wall(next, player, pick(wallOptions).direction);
}

/** `seat` left: the last one in wins; otherwise their pieces stay as they are and their turns are skipped. */
function leave(state: RoomState, seat: PlayerId): RoomState {
  const mode = modeOf(state);
  let next = withLog(markOut(state, seat, state.current === seat), { k: 'onLogLeft', s: seat });
  const live = livePlayers(next);
  if (live.length <= 1) {
    return withLog({ ...next, phase: 'finished', winner: live[0] ?? null, winners: live, undo: null }, ...live.map((s) => ({ k: 'onLogLeftWin', s })));
  }
  if (next.phase === 'placement') return placeForLeavers(next);
  if (next.current !== seat) return next;
  // it was their turn: take back a move without its wall, then the next player goes
  if (next.step === 'wall' && next.undo) next = { ...next, ...next.undo, step: 'move', moved: null, undo: null };
  const base = { ...next, step: 'move' as const, moved: null, undo: null, deadline: Date.now() + TURN_MS };
  const result = giveTurn(base, nextPlayerOf(mode, seat));
  return { ...result, turn: result.current === state.order[0] ? state.turn + 1 : state.turn };
}

/** Applies an action from `player` (or the host, for start/timeout). Returns null when it is not allowed. */
export function reduceRoom(state: RoomState, action: RoomAction, player: PlayerId | null, isHost: boolean): RoomState | null {
  let next: RoomState | null = null;
  if (action.t === 'start') {
    if (!isHost || (state.phase !== 'lobby' && state.phase !== 'finished')) return null;
    next = startGame(state);
  } else if (action.t === 'out') {
    const seat = action.seat;
    if (!isHost || !running(state) || isOut(state, seat) || dueOut(state) !== seat || !modeOf(state).players.includes(seat)) return null;
    next = leave(state, seat);
  } else if (action.t === 'timeout') {
    if (!isHost || Date.now() < state.deadline) return null;
    next = timeout(state);
  } else {
    if (player === null || player !== state.current || isOut(state, player)) return null;
    if (action.t === 'place' && state.phase === 'placement') next = place(state, player, { row: action.row, col: action.col }, action.kind);
    if (action.t === 'move' && state.phase === 'playing' && state.step === 'move') next = move(state, player, action.pieceId, { row: action.row, col: action.col }, action.breakWall);
    if (action.t === 'wall' && state.phase === 'playing' && state.step === 'wall') next = wall(state, player, action.direction);
    if (action.t === 'undo' && state.phase === 'playing' && state.step === 'wall') next = undoMove(state);
  }
  return next ? bump(next) : null;
}
