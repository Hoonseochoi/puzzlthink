// 산타의 빙판 배달 tutorial boards: 1 one push slides him all the way; 2 a tree stops him a cell short; 3 two houses,
// bump each one; 4 thin ice breaks behind him, so the order matters (right first and he is stuck).
import type { Board } from './engine';

export const board = (rows: string[]): Board => {
  const s = rows.join(''), start = s.indexOf('S');
  return { w: rows[0].length, h: rows.length, cells: s.replace('S', '.'), start };
};
// proved by the solver (scripts/ice-delivery/engine.test.ts): fewest pushes 1, 2, 3, 4; lesson 4 takes 3 without its thin ice
export const LESSONS = [
  { key: 'push', board: board(['....', 'S..H', '....']), answer: 'R' },
  { key: 'stop', board: board(['S..T.', '.....', '.....', '..H..']), answer: 'RD' },
  { key: 'two', board: board(['H...S', '.....', '.....', '....H']), answer: 'DUL' },
  { key: 'thin', board: board(['.SX.H', '....T', '.....', 'H....', '..T..']), answer: 'LDUR' },
] as const;
