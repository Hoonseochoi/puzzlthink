// 마슈 · 노노그램 · 스타배틀 · 비나이로 · 한붓길 · 컬러 잇기 · 마방진 스왑 · 블록쌓기: one interface over the engines, so the solo game, the challenge and the rooms share their code.
// A board is built from (size, seed); the player's work is a flat array of marks
// (edges for 마슈 / 한붓길 / 컬러 잇기, cells for the others, cubes for 블록쌓기).
import * as masyu from './masyu';
import * as nonogram from './nonogram';
import * as starbattle from './starbattle';
import * as binairo from './binairo';
import * as onestroke from './onestroke';
import * as colorlink from './colorlink';
import * as magicswap from './magicswap';
import * as blockstack from './blockstack';
import * as nurikabe from './nurikabe';
import * as hitori from './hitori';
import * as kenken from './kenken';
import * as hexslither from './hexslither';
import * as lightup from './lightup';
import * as kakuro from './kakuro';

export type LogicGameId = 'masyu' | 'nonogram' | 'starbattle' | 'binairo' | 'onestroke' | 'colorlink' | 'magicswap' | 'blockstack' | 'blockglass' | 'nurikabe' | 'hitori' | 'kenken' | 'hexslither' | 'lightup' | 'kakuro';
export type MasyuBoard = { kind: 'masyu'; size: number; seed: number; pearls: masyu.Pearl[]; answer: number[] };
export type NonoBoard = { kind: 'nonogram'; size: number; seed: number; clues: nonogram.Clues; answer: number[] };
export type StarBoard = { kind: 'starbattle'; size: number; seed: number; regions: number[]; answer: number[] };
export type BinairoBoard = { kind: 'binairo'; size: number; seed: number; givens: number[]; signs: binairo.Sign[]; answer: number[] };
export type OneStrokeBoard = { kind: 'onestroke'; size: number; seed: number; numbers: number[]; answer: number[] };
export type ColorLinkBoard = { kind: 'colorlink'; size: number; seed: number; ends: number[]; answer: number[] };
/** 마방진 스왑: marks are the numbers in the cells (1…n²), starting from `start`; `swaps` undo the scramble (for the replay). */
export type MagicSwapBoard = { kind: 'magicswap'; size: number; seed: number; start: number[]; answer: number[]; swaps: [number, number][]; fixed: number[] };
/** 블록쌓기: marks are the cubes, index z·n² + r·n + c (0 empty, 1…8 a colour, 9 glass); `answer` is the one build. */
/**
 * 블록쌓기 (기본 'blockstack' and 유리 블록 'blockglass'): a map is one or more boards solved in order. Marks are the
 * cubes of every board one after another: board k, cube z·n² + r·n + c at k·n²·h + … (0 empty, 1…8 a colour, 9 glass).
 */
export type BlockStackBoard = { kind: 'blockstack'; mode: blockstack.BlockMode; size: number; seed: number; parts: blockstack.BlockStackPuzzle[]; answers: number[][]; answer: number[] };
/** Cubes in one board of a 블록쌓기 map. */
export const partLength = (b: BlockStackBoard) => b.size * b.size * b.parts[0].height;
/** 누리카베: `clues` holds the island sizes (0 elsewhere); marks are 1 stone (sea), 2 dot (land). */
export type NurikabeBoard = { kind: 'nurikabe'; size: number; seed: number; clues: number[]; answer: number[] };
/** 히토리: `grid` holds the numbers; marks are 1 stone (covered), 2 ring (kept). */
export type HitoriBoard = { kind: 'hitori'; size: number; seed: number; grid: number[]; answer: number[] };
/** 켄켄: `cages` with their operation and target; marks are the numbers 1…n (0 empty). */
export type KenKenBoard = { kind: 'kenken'; size: number; seed: number; cages: kenken.Cage[]; answer: number[] };
/** 육각 슬리더링크: `size` = cells per side of the hexagon; `clues` per cell (-1 none); marks are the sides (0 empty, 1 line, 2 ✕). */
export type HexSlitherBoard = { kind: 'hexslither'; size: number; seed: number; clues: number[]; answer: number[] };
/** 라이트업: `cells` holds WHITE (-1), WALL (-2) or a black cell's number 0…4; marks are 1 bulb, 2 dot (no bulb). */
export type LightUpBoard = { kind: 'lightup'; size: number; seed: number; cells: number[]; answer: number[] };
/** 카쿠로: `puzzle` holds the black cells and their sums; marks are the digits 1…9 in the white cells (0 empty, always 0 in a black one). */
export type KakuroBoard = { kind: 'kakuro'; size: number; seed: number; puzzle: kakuro.KakuroPuzzle; answer: number[] };
export type LogicBoard = KakuroBoard | LightUpBoard | HexSlitherBoard | KenKenBoard | HitoriBoard | NurikabeBoard | MasyuBoard | NonoBoard | StarBoard | BinairoBoard | OneStrokeBoard | ColorLinkBoard | MagicSwapBoard | BlockStackBoard;

export type LogicSpec = {
  id: LogicGameId;
  /** Catalog id, route and accent. */
  catalog: LogicGameId;
  path: '/masyu' | '/nonogram' | '/star-battle' | '/binairo' | '/one-stroke' | '/color-link' | '/magic-square' | '/block-stack' | '/block-stack-glass' | '/nurikabe' | '/hitori' | '/kenken' | '/hex-slitherlink' | '/light-up' | '/kakuro';
  /** Header subtitle. */
  latin: string;
  accent: string;
  ink: string;
  /** Background fog ("r, g, b") and the shards' tint. */
  fog: string;
  shard: string;
  /** Room progress label: lines drawn, cells filled or stones placed. */
  progress: 'linesN' | 'cellsN' | 'stonesN' | 'sumsN' | 'cubesN';
  sizes: readonly number[];
  challengeSize: number;
  /** Rooms race on this size by default. */
  roomSizes: readonly number[];
  /** Most players in a friend / open room (4 unless set). */
  maxPlayers?: number;
  /** No challenge pool, rankings or rooms yet: the page opens straight on practice, with no mode tabs. */
  practiceOnly?: boolean;
  /** Practice sizes read as levels (쉬움 · 보통 · 어려움) on their buttons (라이트업, 카쿠로). */
  levels?: boolean;
  /** Practice boards are kept in this browser, one per size, under this key prefix + size (카쿠로). */
  practiceSave?: string;
};

export const LOGIC: Record<LogicGameId, LogicSpec> = {
  masyu: { id: 'masyu', catalog: 'masyu', path: '/masyu', latin: 'MASYU', accent: '#ff4d5e', ink: '#ffffff', fog: '255, 77, 94', shard: '#3a1d24', progress: 'linesN', sizes: masyu.MASYU_SIZES, challengeSize: masyu.MASYU_CHALLENGE_SIZE, roomSizes: [6, 8, 10] },
  nonogram: { id: 'nonogram', catalog: 'nonogram', path: '/nonogram', latin: 'NONOGRAM', accent: '#3fcf6a', ink: '#06210f', fog: '63, 207, 106', shard: '#16301f', progress: 'cellsN', sizes: nonogram.NONO_SIZES, challengeSize: nonogram.NONO_CHALLENGE_SIZE, roomSizes: [5, 10, 15] },
  binairo: { id: 'binairo', catalog: 'binairo', path: '/binairo', latin: 'BINAIRO', accent: '#3f8cff', ink: '#ffffff', fog: '63, 140, 255', shard: '#162540', progress: 'stonesN', sizes: binairo.BINAIRO_SIZES, challengeSize: binairo.BINAIRO_CHALLENGE_SIZE, roomSizes: [6, 8, 10] },
  onestroke: { id: 'onestroke', catalog: 'onestroke', path: '/one-stroke', latin: 'ONE STROKE', accent: '#ff8a2b', ink: '#2a1400', fog: '255, 138, 43', shard: '#3a2412', progress: 'linesN', sizes: onestroke.ONESTROKE_SIZES, challengeSize: onestroke.ONESTROKE_CHALLENGE_SIZE, roomSizes: [5, 6, 7] },
  colorlink: { id: 'colorlink', catalog: 'colorlink', path: '/color-link', latin: 'COLOR LINK', accent: '#21c2b5', ink: '#04211e', fog: '33, 194, 181', shard: '#12302d', progress: 'linesN', sizes: colorlink.COLORLINK_SIZES, challengeSize: colorlink.COLORLINK_CHALLENGE_SIZE, roomSizes: [5, 6, 7] },
  magicswap: { id: 'magicswap', catalog: 'magicswap', path: '/magic-square', latin: 'MAGIC SQUARE', accent: '#e45bd6', ink: '#ffffff', fog: '228, 91, 214', shard: '#341b33', progress: 'sumsN', sizes: magicswap.MAGIC_SIZES, challengeSize: magicswap.MAGIC_CHALLENGE_SIZE, roomSizes: [5, 6, 7], maxPlayers: 6 },
  blockstack: { id: 'blockstack', catalog: 'blockstack', path: '/block-stack', latin: 'BLOCK STACK', accent: '#8b6cff', ink: '#ffffff', fog: '139, 108, 255', shard: '#241d3d', progress: 'cubesN', sizes: blockstack.BLOCKSTACK_SIZES, challengeSize: blockstack.BLOCKSTACK_CHALLENGE_SIZE, roomSizes: [3, 4, 5] },
  blockglass: { id: 'blockglass', catalog: 'blockglass', path: '/block-stack-glass', latin: 'BLOCK STACK · GLASS', accent: '#5fd0ff', ink: '#06202b', fog: '95, 208, 255', shard: '#13283a', progress: 'cubesN', sizes: blockstack.BLOCKSTACK_SIZES, challengeSize: blockstack.BLOCKSTACK_CHALLENGE_SIZE, roomSizes: [3, 4, 5] },
  starbattle: { id: 'starbattle', catalog: 'starbattle', path: '/star-battle', latin: 'STAR BATTLE', accent: '#ffc23d', ink: '#2a1d00', fog: '255, 194, 61', shard: '#33280f', progress: 'stonesN', sizes: starbattle.STAR_SIZES, challengeSize: starbattle.STAR_CHALLENGE_SIZE, roomSizes: [6, 8, 10] },
  nurikabe: { id: 'nurikabe', catalog: 'nurikabe', path: '/nurikabe', latin: 'NURIKABE', accent: '#8fe05a', ink: '#132406', fog: '143, 224, 90', shard: '#1f3318', progress: 'stonesN', sizes: nurikabe.NURI_SIZES, challengeSize: nurikabe.NURI_CHALLENGE_SIZE, roomSizes: [6, 8, 10] },
  hitori: { id: 'hitori', catalog: 'hitori', path: '/hitori', latin: 'HITORI', accent: '#d977ff', ink: '#250b33', fog: '217, 119, 255', shard: '#2c1a36', progress: 'stonesN', sizes: hitori.HITORI_SIZES, challengeSize: hitori.HITORI_CHALLENGE_SIZE, roomSizes: [6, 8, 10] },
  kenken: { id: 'kenken', catalog: 'kenken', path: '/kenken', latin: 'KENKEN', accent: '#f2e14a', ink: '#2a2400', fog: '242, 225, 74', shard: '#33301a', progress: 'cellsN', sizes: kenken.KENKEN_SIZES, challengeSize: kenken.KENKEN_CHALLENGE_SIZE, roomSizes: [4, 5, 6] },
  lightup: { id: 'lightup', catalog: 'lightup', path: '/light-up', latin: 'LIGHT UP · AKARI', accent: '#ffd45e', ink: '#2a1f00', fog: '255, 212, 94', shard: '#332a12', progress: 'stonesN', sizes: lightup.LIGHTUP_SIZES, challengeSize: lightup.LIGHTUP_CHALLENGE_SIZE, roomSizes: [7, 10, 14], levels: true },
  kakuro: { id: 'kakuro', catalog: 'kakuro', path: '/kakuro', latin: 'KAKURO', accent: '#ff9a5c', ink: '#2b1300', fog: '255, 154, 92', shard: '#3a2418', progress: 'cellsN', sizes: kakuro.KAKURO_SIZES, challengeSize: kakuro.KAKURO_CHALLENGE_SIZE, roomSizes: kakuro.KAKURO_SIZES, levels: true, practiceSave: 'puzzlthink_kakuro_save_' },
  hexslither: { id: 'hexslither', catalog: 'hexslither', path: '/hex-slitherlink', latin: 'HEX SLITHERLINK', accent: '#9ad8ff', ink: '#06283a', fog: '154, 216, 255', shard: '#1a2a36', progress: 'linesN', sizes: hexslither.HEX_SIZES, challengeSize: hexslither.HEX_CHALLENGE_SIZE, roomSizes: [4, 5, 6] },
};

const cache = new Map<string, LogicBoard>();
/** The board for (game, size, seed): the same everywhere (browser, rooms, the server's pool script). */
export function buildBoard(game: LogicGameId, size: number, seed: number): LogicBoard {
  const key = `${game}-${size}-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let board: LogicBoard;
  if (game === 'masyu') {
    const { pearls, lines } = masyu.generate(size, seed);
    board = { kind: 'masyu', size, seed, pearls, answer: lines };
  } else if (game === 'nonogram') {
    const { grid, clues } = nonogram.generate(size, seed);
    board = { kind: 'nonogram', size, seed, clues, answer: grid };
  } else if (game === 'nurikabe') {
    const { clues, answer } = nurikabe.generate(size, seed);
    board = { kind: 'nurikabe', size, seed, clues, answer };
  } else if (game === 'hitori') {
    const { grid, answer } = hitori.generate(size, seed);
    board = { kind: 'hitori', size, seed, grid, answer };
  } else if (game === 'kenken') {
    const { cages, answer } = kenken.generate(size, seed);
    board = { kind: 'kenken', size, seed, cages, answer };
  } else if (game === 'lightup') {
    const { cells, answer } = lightup.generate(size, seed);
    board = { kind: 'lightup', size, seed, cells, answer };
  } else if (game === 'kakuro') {
    const { puzzle, answer } = kakuro.generate(size, seed);
    board = { kind: 'kakuro', size, seed, puzzle, answer };
  } else if (game === 'hexslither') {
    const { clues, answer } = hexslither.generate(size, seed);
    board = { kind: 'hexslither', size, seed, clues, answer };
  } else if (game === 'starbattle') {
    const { regions, answer } = starbattle.generate(size, seed);
    board = { kind: 'starbattle', size, seed, regions, answer };
  } else if (game === 'binairo') {
    const { givens, signs, answer } = binairo.generate(size, seed);
    board = { kind: 'binairo', size, seed, givens, signs, answer };
  } else if (game === 'onestroke') {
    const { numbers, answer } = onestroke.generate(size, seed);
    board = { kind: 'onestroke', size, seed, numbers, answer };
  } else if (game === 'magicswap') {
    const { start, answer, swaps, fixed } = magicswap.generate(size, seed);
    board = { kind: 'magicswap', size, seed, start, answer, swaps, fixed };
  } else if (game === 'blockstack' || game === 'blockglass') {
    const mode = game === 'blockglass' ? 'glass' : 'base';
    const set = blockstack.generateSet(mode, size, seed);
    board = { kind: 'blockstack', mode, size, seed, parts: set.map((g) => g.puzzle), answers: set.map((g) => g.answer), answer: set.flatMap((g) => g.answer) };
  } else {
    const { ends, answer } = colorlink.generate(size, seed);
    board = { kind: 'colorlink', size, seed, ends, answer };
  }
  if (cache.size > 24) cache.clear();
  cache.set(key, board);
  return board;
}

/** How many marks the player's work holds (edges or cells). */
/** How a board size reads on buttons and kickers: N×N, or ⬡N (cells per side) for the hex board. */
export const sizeLabel = (game: LogicGameId | string, size: number | undefined) => (game === 'hexslither' ? `⬡${size ?? ''}` : `${size ?? ''}×${size ?? ''}`);

export const markCount = (b: LogicBoard) =>
  b.kind === 'masyu' ? masyu.geometry(b.size).edgeCount
    : b.kind === 'onestroke' || b.kind === 'colorlink' ? onestroke.geometry(b.size).edgeCount
      : b.kind === 'blockstack' ? b.parts.length * partLength(b)
        : b.kind === 'hexslither' ? hexslither.geometry(b.size).edges.length
          : b.size * b.size;
/** A fresh board's marks: empty, except 비나이로's starting stones. */
export const emptyMarks = (b: LogicBoard) => (b.kind === 'binairo' ? b.givens.slice() : b.kind === 'magicswap' ? b.start.slice() : new Array<number>(markCount(b)).fill(0));
/** The starting stones as moves at 0 ms, so the server's replay (which starts from an empty board) sees them too. */
export const startSteps = (b: LogicBoard): [number, number, number][] => (b.kind === 'binairo' ? b.givens.flatMap((v, i) => (v ? [[i, v, 0] as [number, number, number]] : []))
  : b.kind === 'magicswap' ? b.start.map((v, i) => [i, v, 0] as [number, number, number]) : []);
/** Cells the player may not change (비나이로's starting stones, 마방진 스왑's three locked tiles). */
export const isFixed = (b: LogicBoard, i: number) => (b.kind === 'binairo' && b.givens[i] !== 0) || (b.kind === 'magicswap' && b.fixed.includes(i))
  || (b.kind === 'nurikabe' && b.clues[i] !== 0) // 누리카베's numbers
  || (b.kind === 'lightup' && b.cells[i] !== lightup.WHITE) // 라이트업's black cells
  || (b.kind === 'kakuro' && b.puzzle.black[i]); // 카쿠로's clue cells

export function solved(b: LogicBoard, marks: ArrayLike<number>): boolean {
  if (b.kind === 'masyu') return masyu.isSolved({ id: b.seed, size: b.size, pearls: b.pearls }, marks);
  if (b.kind === 'nonogram') return nonogram.isSolved({ id: b.seed, size: b.size, clues: b.clues }, marks);
  if (b.kind === 'nurikabe') return nurikabe.isSolved({ size: b.size, clues: b.clues }, marks);
  if (b.kind === 'hitori') return hitori.isSolved({ size: b.size, grid: b.grid }, marks);
  if (b.kind === 'kenken') return kenken.isSolved({ size: b.size, cages: b.cages }, marks);
  if (b.kind === 'lightup') return lightup.isSolved({ size: b.size, cells: b.cells }, marks);
  if (b.kind === 'kakuro') return kakuro.isSolved(b.puzzle, marks);
  if (b.kind === 'hexslither') return hexslither.isSolved({ size: b.size, clues: b.clues }, marks);
  if (b.kind === 'starbattle') return starbattle.isSolved({ id: b.seed, size: b.size, regions: b.regions }, marks);
  if (b.kind === 'binairo') return binairo.isSolved({ size: b.size, givens: b.givens, signs: b.signs }, marks);
  if (b.kind === 'onestroke') return onestroke.isSolved({ size: b.size, numbers: b.numbers }, marks);
  if (b.kind === 'magicswap') return magicswap.isSolvedWith(b.size, marks, b.start, b.fixed);
  if (b.kind === 'blockstack') return b.parts.every((p, k) => blockstack.isSolved(p, Array.prototype.slice.call(marks, k * partLength(b), (k + 1) * partLength(b))));
  return colorlink.isSolved({ size: b.size, ends: b.ends }, marks);
}

/** The work as the "0/1" string the server compares with its stored answer. */
// 비나이로 keeps both colours ('1' black, '2' white); elsewhere a ✕ (2) is not part of the answer.
// 마방진 스왑 sends its numbers, comma-separated; 블록쌓기 one digit per cube (0–9); 켄켄 and 카쿠로 one digit per cell.
export const encodeMarks = (b: LogicBoard, marks: ArrayLike<number>) => b.kind === 'magicswap' ? magicswap.encodeCells(marks) : b.kind === 'kenken' || b.kind === 'kakuro' ? kenken.encodeCells(Array.from({ length: markCount(b) }, (_, i) => marks[i] ?? 0)) : b.kind === 'blockstack' ? blockstack.encodeBuild(marks) :
  Array.from({ length: markCount(b) }, (_, i) => (marks[i] === 1 ? '1' : marks[i] === 2 && b.kind === 'binairo' ? '2' : '0')).join('');
export const decodeMarks = (s: string) => (s.includes(',') ? magicswap.decodeCells(s) : [...s].map((ch) => (ch >= '0' && ch <= '9' ? Number(ch) : 0)));

/** Progress for the room's player list: lines drawn, cells filled or stones placed (비나이로 counts both colours). */
export const progressOf = (marks: ArrayLike<number>, b?: LogicBoard) => b?.kind === 'magicswap' ? magicswap.linesRight(b.size, marks)
  : b?.kind === 'blockstack' || b?.kind === 'kenken' || b?.kind === 'kakuro' ? Array.prototype.filter.call(marks, (m: number) => m !== 0).length
  : Array.prototype.filter.call(marks, (m: number) => m === 1 || (m === 2 && b?.kind === 'binairo')).length;

/** A fresh seed for practice and rooms. 컬러 잇기 draws from its unique range (boards proven to have one answer). */
export const newSeed = (game?: LogicGameId) => (game === 'colorlink' ? colorlink.uniqueSeed() : 1 + Math.floor(Math.random() * 2_000_000_000));

export const formatClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
};
