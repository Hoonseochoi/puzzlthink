export const BOARD_SIZE = 15;

export type StoneOwner = 'black' | 'white';
export type StoneColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink';
export type GomokuDifficulty = 'easy' | 'normal' | 'hard' | 'hell';

export interface GomokuMove {
  row: number;
  col: number;
  owner: StoneOwner;
  /** Never drawn: every stone looks the same. Games before 2027 had seven outer colours, and saved games and rooms still carry one. */
  color: StoneColor;
  turn: number;
}

export interface WinningLine {
  start: { row: number; col: number };
  end: { row: number; col: number };
  owner: StoneOwner;
}

/** The outer colours of the old rule, still read out of saved games and rooms. */
export const WIRE_COLORS: readonly StoneColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
/** What every stone carries now. */
export const WIRE_COLOR: StoneColor = 'red';

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

const at = (moves: GomokuMove[], row: number, col: number) =>
  moves.find((move) => move.row === row && move.col === col);

export function isOnBoard(row: number, col: number) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function findWinningLine(moves: GomokuMove[], last?: GomokuMove): WinningLine | null {
  const candidates = last ? [last] : moves;
  for (const stone of candidates) {
    for (const [dr, dc] of DIRECTIONS) {
      let start = { row: stone.row, col: stone.col };
      let end = { row: stone.row, col: stone.col };
      let count = 1;

      for (let distance = 1; distance < BOARD_SIZE; distance += 1) {
        const row = stone.row - dr * distance;
        const col = stone.col - dc * distance;
        if (at(moves, row, col)?.owner !== stone.owner) break;
        start = { row, col };
        count += 1;
      }
      for (let distance = 1; distance < BOARD_SIZE; distance += 1) {
        const row = stone.row + dr * distance;
        const col = stone.col + dc * distance;
        if (at(moves, row, col)?.owner !== stone.owner) break;
        end = { row, col };
        count += 1;
      }
      // Free Gomoku: overlines also win.
      if (count >= 5) return { start, end, owner: stone.owner };
    }
  }
  return null;
}

export function coordinateLabel(row: number, col: number) {
  // The letter I is skipped, as on a Go board.
  const letters = 'ABCDEFGHJKLMNOP';
  return `${letters[col]}${BOARD_SIZE - row}`;
}
