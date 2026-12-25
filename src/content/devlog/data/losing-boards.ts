// Boards of the 「왜 질까」 columns (category 'losing'). None is a player's game or a live map: the puzzle boards are small
// practice boards generated for these posts, the Wall Go and 12 Janggi positions come from self-play. Every position was
// checked with the site's own rules and engines before it was drawn (see each column's sources).
import type { FogData, GridCell, GridData, JanggiData, SlitherData, WallgoData } from '@/components/devlog/boards';

/** 벽바둑: the same piece again (1) / another piece (2). Frames: 0 the position, 1 the mistake, 2 the better turn. */
export const wgSame: WallgoData = { frames: [
  { p: [[0, 0, 1, 1], [0, 0, 4, 1], [1, 0, 1, 5], [1, 0, 5, 1], [1, 0, 1, 3], [0, 0, 6, 1], [0, 0, 1, 4], [1, 0, 2, 1]], w: ['1,3|2,3', '1,4|2,4', '2,1|3,1', '2,4|3,4', '2,5|3,5', '2,6|3,6', '3,2|3,3', '3,3|3,4', '3,5|4,5', '4,1|5,1', '4,2|4,3', '4,3|4,4', '4,4|4,5', '5,1|6,1', '5,2|5,3', '5,3|6,3', '5,4|5,5', '5,4|6,4', '5,5|5,6', '6,3|6,4', '6,4|6,5', '6,5|6,6'] },
  { p: [[0, 0, 1, 1], [0, 0, 3, 2], [1, 0, 1, 5], [1, 0, 5, 1], [1, 0, 1, 3], [0, 0, 6, 1], [0, 0, 1, 4], [1, 0, 2, 1]], w: ['1,3|2,3', '1,4|2,4', '2,1|3,1', '2,4|3,4', '2,5|3,5', '2,6|3,6', '3,2|3,3', '3,3|3,4', '3,5|4,5', '4,1|5,1', '4,2|4,3', '4,3|4,4', '4,4|4,5', '5,1|6,1', '5,2|5,3', '5,3|6,3', '5,4|5,5', '5,4|6,4', '5,5|5,6', '6,3|6,4', '6,4|6,5', '6,5|6,6', '3,2|4,2'] },
  { p: [[0, 0, 2, 2], [0, 0, 4, 1], [1, 0, 1, 5], [1, 0, 5, 1], [1, 0, 1, 3], [0, 0, 6, 1], [0, 0, 1, 4], [1, 0, 2, 1]], w: ['1,3|2,3', '1,4|2,4', '2,1|3,1', '2,4|3,4', '2,5|3,5', '2,6|3,6', '3,2|3,3', '3,3|3,4', '3,5|4,5', '4,1|5,1', '4,2|4,3', '4,3|4,4', '4,4|4,5', '5,1|6,1', '5,2|5,3', '5,3|6,3', '5,4|5,5', '5,4|6,4', '5,5|5,6', '6,3|6,4', '6,4|6,5', '6,5|6,6', '2,1|2,2'] },
] };
/** 벽바둑: one move, two walls. */
export const wgWall: WallgoData = { frames: [
  { p: [[0, 0, 3, 2], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 6, 4], [0, 0, 3, 0], [1, 0, 1, 1], [1, 0, 4, 5], [0, 0, 2, 5]], w: ['0,1|1,1', '0,2|0,3', '0,2|1,2', '0,3|1,3', '1,1|2,1', '1,2|2,2', '1,3|1,4', '1,4|1,5', '1,5|2,5', '2,0|2,1', '2,1|3,1', '3,0|3,1', '3,1|4,1', '3,2|4,2', '4,1|5,1', '4,2|4,3', '5,1|5,2', '5,1|6,1', '5,2|5,3', '5,2|6,2', '5,3|5,4', '5,4|6,4'] },
  { p: [[0, 0, 3, 2], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 6, 4], [0, 0, 1, 0], [1, 0, 1, 1], [1, 0, 4, 5], [0, 0, 2, 5]], w: ['0,1|1,1', '0,2|0,3', '0,2|1,2', '0,3|1,3', '1,1|2,1', '1,2|2,2', '1,3|1,4', '1,4|1,5', '1,5|2,5', '2,0|2,1', '2,1|3,1', '3,0|3,1', '3,1|4,1', '3,2|4,2', '4,1|5,1', '4,2|4,3', '5,1|5,2', '5,1|6,1', '5,2|5,3', '5,2|6,2', '5,3|5,4', '5,4|6,4', '1,0|2,0'] },
  { p: [[0, 0, 3, 2], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 6, 4], [0, 0, 1, 0], [1, 0, 1, 1], [1, 0, 4, 5], [0, 0, 2, 5]], w: ['0,1|1,1', '0,2|0,3', '0,2|1,2', '0,3|1,3', '1,1|2,1', '1,2|2,2', '1,3|1,4', '1,4|1,5', '1,5|2,5', '2,0|2,1', '2,1|3,1', '3,0|3,1', '3,1|4,1', '3,2|4,2', '4,1|5,1', '4,2|4,3', '5,1|5,2', '5,1|6,1', '5,2|5,3', '5,2|6,2', '5,3|5,4', '5,4|6,4', '1,0|1,1'] },
] };
/** 벽바둑: a three-square room now / out to the middle. */
export const wgEarly: WallgoData = { frames: [
  { p: [[0, 0, 1, 1], [0, 0, 5, 5], [1, 0, 0, 4], [1, 0, 5, 1], [1, 0, 3, 4], [0, 0, 1, 3], [0, 0, 4, 1], [1, 0, 1, 2]], w: ['0,4|0,5', '1,2|1,3', '1,4|1,5', '1,5|2,5', '2,4|3,4', '2,5|2,6', '3,4|3,5', '3,6|4,6', '4,5|4,6', '4,5|5,5', '5,5|5,6'] },
  { p: [[0, 0, 1, 1], [0, 0, 6, 6], [1, 0, 0, 4], [1, 0, 5, 1], [1, 0, 3, 4], [0, 0, 1, 3], [0, 0, 4, 1], [1, 0, 1, 2]], w: ['0,4|0,5', '1,2|1,3', '1,4|1,5', '1,5|2,5', '2,4|3,4', '2,5|2,6', '3,4|3,5', '3,6|4,6', '4,5|4,6', '4,5|5,5', '5,5|5,6', '6,5|6,6'] },
  { p: [[0, 0, 1, 1], [0, 0, 4, 4], [1, 0, 0, 4], [1, 0, 5, 1], [1, 0, 3, 4], [0, 0, 1, 3], [0, 0, 4, 1], [1, 0, 1, 2]], w: ['0,4|0,5', '1,2|1,3', '1,4|1,5', '1,5|2,5', '2,4|3,4', '2,5|2,6', '3,4|3,5', '3,6|4,6', '4,5|4,6', '4,5|5,5', '5,5|5,6', '4,3|4,4'] },
] };
/** 벽바둑 II: a square piece straight on / a round piece round the corner. Kind 1 = square. */
export const wg2Kind: WallgoData = { frames: [
  { p: [[0, 0, 3, 3], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 4, 1], [0, 1, 3, 0], [1, 1, 0, 3], [1, 1, 4, 5], [0, 1, 1, 4]], w: ['0,1|1,1', '0,2|0,3', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|2,2', '2,1|3,1', '2,2|3,2', '2,3|2,4', '3,0|4,0', '3,1|4,1', '3,2|3,3', '4,0|5,0', '4,1|5,1'] },
  { p: [[0, 0, 3, 3], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 4, 1], [0, 1, 3, 2], [1, 1, 0, 3], [1, 1, 4, 5], [0, 1, 1, 4]], w: ['0,1|1,1', '0,2|0,3', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|2,2', '2,1|3,1', '2,2|3,2', '2,3|2,4', '3,0|4,0', '3,1|4,1', '3,2|3,3', '4,0|5,0', '4,1|5,1', '3,2|4,2'] },
  { p: [[0, 0, 4, 2], [0, 0, 5, 5], [1, 0, 1, 5], [1, 0, 4, 1], [0, 1, 3, 0], [1, 1, 0, 3], [1, 1, 4, 5], [0, 1, 1, 4]], w: ['0,1|1,1', '0,2|0,3', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|2,2', '2,1|3,1', '2,2|3,2', '2,3|2,4', '3,0|4,0', '3,1|4,1', '3,2|3,3', '4,0|5,0', '4,1|5,1', '4,2|4,3'] },
] };
/** 벽바둑 II: the wall that shuts your own piece in. */
export const wg2Trap: WallgoData = { frames: [
  { p: [[0, 0, 1, 1], [0, 0, 4, 6], [1, 0, 1, 5], [1, 0, 3, 0], [1, 1, 1, 2], [0, 1, 4, 1], [0, 1, 2, 4], [1, 1, 3, 4]], w: ['2,0|2,1', '2,1|3,1', '2,4|2,5', '2,4|3,4', '2,5|3,5', '3,0|3,1', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '3,5|4,5', '4,0|4,1', '4,1|4,2', '4,3|4,4', '4,4|5,4', '4,5|4,6', '4,5|5,5', '5,1|5,2', '5,1|6,1', '5,2|6,2', '5,3|5,4', '6,3|6,4'] },
  { p: [[0, 0, 1, 1], [0, 0, 4, 6], [1, 0, 1, 5], [1, 0, 3, 0], [1, 1, 1, 2], [0, 1, 5, 1], [0, 1, 2, 4], [1, 1, 3, 4]], w: ['2,0|2,1', '2,1|3,1', '2,4|2,5', '2,4|3,4', '2,5|3,5', '3,0|3,1', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '3,5|4,5', '4,0|4,1', '4,1|4,2', '4,3|4,4', '4,4|5,4', '4,5|4,6', '4,5|5,5', '5,1|5,2', '5,1|6,1', '5,2|6,2', '5,3|5,4', '6,3|6,4', '5,0|5,1'] },
  { p: [[0, 0, 1, 1], [0, 0, 4, 6], [1, 0, 1, 5], [1, 0, 3, 0], [1, 1, 1, 2], [0, 1, 5, 1], [0, 1, 2, 4], [1, 1, 3, 4]], w: ['2,0|2,1', '2,1|3,1', '2,4|2,5', '2,4|3,4', '2,5|3,5', '3,0|3,1', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '3,5|4,5', '4,0|4,1', '4,1|4,2', '4,3|4,4', '4,4|5,4', '4,5|4,6', '4,5|5,5', '5,1|5,2', '5,1|6,1', '5,2|6,2', '5,3|5,4', '6,3|6,4', '4,1|5,1'] },
] };
/** 벽바둑 II: a three-square room now / closing on a blue piece. */
export const wg2Early: WallgoData = { frames: [
  { p: [[0, 0, 0, 2], [0, 0, 4, 4], [1, 0, 1, 5], [1, 0, 2, 0], [0, 1, 2, 5], [1, 1, 1, 2], [1, 1, 4, 2], [0, 1, 5, 3]], w: ['0,2|1,2', '0,3|1,3', '1,0|1,1', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|3,1', '2,2|2,3', '2,2|3,2', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '4,0|4,1', '4,3|4,4', '4,3|5,3', '4,4|4,5', '5,0|5,1', '5,3|5,4'] },
  { p: [[0, 0, 1, 1], [0, 0, 4, 4], [1, 0, 1, 5], [1, 0, 2, 0], [0, 1, 2, 5], [1, 1, 1, 2], [1, 1, 4, 2], [0, 1, 5, 3]], w: ['0,2|1,2', '0,3|1,3', '1,0|1,1', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|3,1', '2,2|2,3', '2,2|3,2', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '4,0|4,1', '4,3|4,4', '4,3|5,3', '4,4|4,5', '5,0|5,1', '5,3|5,4', '0,1|1,1'] },
  { p: [[0, 0, 0, 2], [0, 0, 4, 4], [1, 0, 1, 5], [1, 0, 2, 0], [0, 1, 2, 5], [1, 1, 1, 2], [1, 1, 4, 2], [0, 1, 5, 2]], w: ['0,2|1,2', '0,3|1,3', '1,0|1,1', '1,1|1,2', '1,2|2,2', '1,3|1,4', '2,0|2,1', '2,1|3,1', '2,2|2,3', '2,2|3,2', '3,1|4,1', '3,2|3,3', '3,2|4,2', '3,3|4,3', '4,0|4,1', '4,3|4,4', '4,3|5,3', '4,4|4,5', '5,0|5,1', '5,3|5,4', '4,2|5,2'] },
] };

type Step = readonly [number, number, number];
const board = (clues: number[], steps: Step[]): SlitherData => ({ rows: 5, cols: 5, clues, steps });
/** 슬리더링크: a line end with two ways out between two 3s. */
const slForkBase: Step[] = [[0, 4, 2], [0, 20, 2], [0, 25, 2], [0, 27, 2], [0, 35, 2], [0, 47, 2], [0, 48, 2], [0, 49, 2], [0, 54, 2], [0, 11, 1], [0, 15, 1], [0, 42, 1], [0, 44, 1]];
const slForkBad: Step[] = [[0, 16, 1]];
const slForkClues = [2, 1, 1, -1, -1, -1, -1, 1, -1, 0, 3, 3, -1, -1, -1, 1, 1, 2, 0, -1, -1, 0, -1, 2, -1];
export const slFork = { dot: 19, good: 43, bad: 16, base: slForkBase.length - 1, on: board(slForkClues, slForkBase), wrong: board(slForkClues, [...slForkBase, ...slForkBad]), right: board(slForkClues, [...slForkBase, [0, 43, 1]]) };
/** 슬리더링크: a corner 3; the wrong way goes on for twenty forced lines before anything breaks. */
const slFarBase: Step[] = [[0, 0, 1], [0, 29, 1], [0, 30, 1], [0, 59, 1]];
const slFarBad: Step[] = [[0, 28, 1], [0, 22, 1], [0, 24, 1], [0, 14, 1], [0, 8, 1], [0, 23, 1], [0, 27, 1], [0, 34, 1], [0, 46, 1], [0, 18, 1], [0, 12, 1], [0, 17, 1], [0, 39, 1], [0, 2, 1], [0, 3, 1], [0, 32, 1], [0, 6, 1], [0, 31, 1], [0, 36, 1], [0, 44, 1], [0, 47, 1]];
const slFarClues = [3, -1, 2, 3, -1, -1, -1, 2, -1, 1, -1, -1, 3, 2, 3, 3, 1, -1, -1, 1, -1, -1, 3, -1, 3];
export const slFar = { dot: 34, good: 58, bad: 28, base: slFarBase.length - 1, on: board(slFarClues, slFarBase), wrong: board(slFarClues, [...slFarBase, ...slFarBad]), right: board(slFarClues, [...slFarBase, [0, 58, 1]]) };
const fog = (clues: string, start: string, moves: Step[]): FogData => ({ n: 5, clues, start, moves });
/** 안개 슬리더: a fork into the fog, and a certain line elsewhere that lifts the deciding number. */
export const fogFork = { dot: 14, good: 44, bad: 11, safe: 50, lift: 16, on: fog('33.22.123....0.3120..2...', '0000000011000110000000000', [[0, 40, 1], [3000, 46, 0], [6000, 13, 0], [9000, 14, 1], [12000, 39, 1], [15000, 12, 1], [18000, 7, 0], [21000, 38, 0], [24000, 45, 0], [27000, 18, 0], [30000, 52, 0], [33000, 17, 0]]), next: fog('33.22.123....0.3120..2...', '0000000011000110000000000', [[0, 40, 1], [3000, 46, 0], [6000, 13, 0], [9000, 14, 1], [12000, 39, 1], [15000, 12, 1], [18000, 7, 0], [21000, 38, 0], [24000, 45, 0], [27000, 18, 0], [30000, 52, 0], [33000, 17, 0], [60000, 50, 1]]) };
/** 안개 슬리더: the same choice with one lamp left. */
export const fogLast = { dot: 15, good: 12, bad: 45, safe: 46, lift: 13, on: fog('..023...22.2112...1.33..3', '0011000110000000000000000', [[0, 33, 0], [3000, 7, 0], [6000, 2, 0], [9000, 32, 0], [12000, 3, 0], [15000, 34, 1], [18000, 1, 0], [21000, 35, 1], [24000, 4, 1], [27000, 9, 0], [30000, 8, 1], [33000, 40, 0], [36000, 39, 1], [39000, 14, 1]]), next: fog('..023...22.2112...1.33..3', '0011000110000000000000000', [[0, 33, 0], [3000, 7, 0], [6000, 2, 0], [9000, 32, 0], [12000, 3, 0], [15000, 34, 1], [18000, 1, 0], [21000, 35, 1], [24000, 4, 1], [27000, 9, 0], [30000, 8, 1], [33000, 40, 0], [36000, 39, 1], [39000, 14, 1], [60000, 46, 1]]) };
/** 스타배틀: a 6×6 practice board. `stones` first, then ✕ on every square they close (when `fill`). */
export const starRegions = [1, 3, 0, 0, 5, 5, 1, 3, 5, 5, 5, 5, 1, 3, 3, 2, 2, 5, 1, 3, 3, 4, 2, 5, 3, 3, 3, 4, 4, 5, 3, 5, 5, 5, 5, 5];
const TINTS = ['#ff9e8f', '#ffc56b', '#8fe3a0', '#9cc2ff', '#c3a8ff', '#ffe56b'];
const closed = (s: number) => {
  const r = Math.floor(s / 6), c = s % 6;
  return starRegions.map((_, k) => k).filter((k) => k !== s && (Math.floor(k / 6) === r || k % 6 === c || starRegions[k] === starRegions[s] || (Math.abs(Math.floor(k / 6) - r) <= 1 && Math.abs((k % 6) - c) <= 1)));
};
const starCells = (stones: number[], crosses: number[] = []): GridCell[] => {
  const x = new Set([...stones.flatMap(closed), ...crosses]);
  return starRegions.map((g, i) => ({ fill: TINTS[g], ...(stones.includes(i) ? { k: 'discB' as const } : x.has(i) ? { k: 'cross' as const, color: '#4a4d58' } : {}) }));
};
const starBoard = (...frames: GridCell[][]): GridData => ({ rows: 6, cols: 6, regions: starRegions, frames: frames.map((cells) => ({ cells })) });
/** Frames: empty, a stone on D4, row 1 and row 2 crossed from the C1–D1 region, the row 2 crosses dragged on to A2 (its true square). */
export const starGuess = starBoard(starCells([]), starCells([21]), starCells([], [0, 1, 4, 5, 8, 9]), starCells([], [0, 1, 4, 5, 6, 7, 8, 9]));
/** Frames: a stone on D3, the four stones it forces, the answer. */
export const starFar = starBoard(starCells([15]), starCells([15, 2, 28, 11, 19]), starCells([2, 6, 16, 19, 27, 35]));
/** 노노그램: a 10×10 practice board. Frames: what one look at each line gives, a guess on F4 and the 28 marks it leads to, E3 filled (one too many), E3 crossed and J3 filled, D4 and G4 filled so that F4 is crossed. */
const nonoState = 'xxxxxxxxxx####x#########..###.##......#.#.........x.........#.........#..####...######..#.##......#.', nonoGuess = 'xxxxxxxxxx####x#########xx###.##x#x#x.#.##xx##....xxx##x....##xxxx....#xx####...######x.#.##x#xx..#.';
const nonoCells = (s: string): GridCell[] => [...s].map((v) => (v === '#' ? { k: 'black' } : v === 'x' ? { k: 'cross' } : null));
const put = (s: string, at: Record<number, string>) => [...s].map((v, i) => at[i] ?? v).join('');
export const nono: GridData = { rows: 10, cols: 10, rowClues: ['0', '4 5', '4 4', '2 1 1 2', '2 2 2', '4', '2 2', '1 5 1', '6 2', '2 1 1 2'], colClues: ['4 4', '4 1 2', '2 1', '3 1 3', '2 2', '1 2 2', '3 1 1 1', '2 1', '4 1 2', '4 4'], frames: [nonoState, nonoGuess, put(nonoState, { 24: '#' }), put(nonoState, { 24: 'x', 29: '#' }), put(nonoState, { 33: '#', 34: 'x', 35: 'x', 36: '#' })].map((s) => ({ cells: nonoCells(s) })) };
/** 십이장기: positions by their moves from the start, then the mistake and the better move. Player 0 (below) is to move. */
const jgGreedyMoves: JanggiData['moves'] = [{ kind: 'move', from: 10, to: 8 }, { kind: 'move', from: 4, to: 7 }, { kind: 'move', from: 9, to: 7 }, { kind: 'move', from: 2, to: 4 }, { kind: 'move', from: 8, to: 10 }, { kind: 'drop', type: 'ja', to: 3 }, { kind: 'drop', type: 'ja', to: 9 }, { kind: 'move', from: 1, to: 2 }, { kind: 'move', from: 11, to: 8 }, { kind: 'move', from: 4, to: 8 }];
export const jgGreedy = { at: 9, bad: { first: 0, moves: [...jgGreedyMoves, ...[{ kind: 'move', from: 7, to: 3 }, { kind: 'move', from: 8, to: 10 }]] } as JanggiData, good: { first: 0, moves: [...jgGreedyMoves, ...[{ kind: 'move', from: 10, to: 8 }]] } as JanggiData };
const jgDropMoves: JanggiData['moves'] = [{ kind: 'move', from: 0, to: 3 }, { kind: 'move', from: 10, to: 8 }, { kind: 'move', from: 4, to: 7 }, { kind: 'move', from: 9, to: 7 }, { kind: 'move', from: 2, to: 4 }, { kind: 'move', from: 8, to: 10 }, { kind: 'move', from: 1, to: 0 }, { kind: 'drop', type: 'ja', to: 9 }, { kind: 'drop', type: 'ja', to: 6 }, { kind: 'move', from: 9, to: 6 }, { kind: 'move', from: 3, to: 6 }, { kind: 'move', from: 7, to: 5 }, { kind: 'move', from: 0, to: 3 }];
export const jgDrop = { at: 12, bad: { first: 1, moves: [...jgDropMoves, ...[{ kind: 'move', from: 11, to: 8 }]] } as JanggiData, good: { first: 1, moves: [...jgDropMoves, ...[{ kind: 'drop', type: 'ja', to: 7 }]] } as JanggiData };
const jgEntryMoves: JanggiData['moves'] = [{ kind: 'move', from: 11, to: 8 }, { kind: 'move', from: 4, to: 7 }, { kind: 'move', from: 9, to: 7 }, { kind: 'move', from: 2, to: 4 }, { kind: 'move', from: 10, to: 11 }, { kind: 'move', from: 0, to: 3 }, { kind: 'move', from: 7, to: 3 }, { kind: 'move', from: 1, to: 3 }];
export const jgEntry = { at: 7, bad: { first: 0, moves: [...jgEntryMoves, ...[{ kind: 'move', from: 8, to: 5 }, { kind: 'move', from: 3, to: 6 }, { kind: 'drop', type: 'jang', to: 10 }, { kind: 'drop', type: 'sang', to: 7 }, { kind: 'move', from: 10, to: 7 }, { kind: 'move', from: 6, to: 9 }]] } as JanggiData, good: { first: 0, moves: [...jgEntryMoves, ...[{ kind: 'drop', type: 'jang', to: 7 }]] } as JanggiData };
