// Paint it tutorial boards: 1 one push paints the whole lane; 2 a wall stops the painter, turn there; 3 painted cells may be
// crossed again; 4 a way in with no way back, so the order matters (up or down first and the middle can never be painted);
// 5 a colour star changes the brush, and the colour painted last stays.
// Proved by the solver (scripts/paint-it/engine.test.ts): fewest pushes 1, 3, 5, 5, 5.
import { board } from './engine';

export const LESSONS = [
  { key: 'push', board: board(['#####', 'S....', '#####']), answer: 'R' },
  { key: 'stop', board: board(['S..##', '##.##', '##...']), answer: 'RDR' },
  { key: 'back', board: board(['S...', '.##.', '....', '###.']), answer: 'DRDUL' },
  { key: 'trap', board: board(['...#', '.#.#', 'S..#', '....']), answer: 'RULDR' },
  { key: 'star', board: board(['baaa', 'B##a', 'Aaaa'], 8), answer: 'RULDU' },
] as const;
