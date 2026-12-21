// 퍼즐 스너그 board outlines: which cells of the fixed n×n grid belong to a board ('X') and which do not ('.'), holes
// and islands included. The generator turns each by a random symmetry and may punch a few more holes. Names are in
// the page's messages (PuzzleSnug.shape.<key>). Challenge maps use the 9×9 grid only; 연습 also has 5×5, 6×6, 7×7.

export type Outline = { key: string; n: number; rows: string[] };

const disk = (n: number, rad: number, cx = (n - 1) / 2, cy = (n - 1) / 2) => (r: number, c: number) => (r - cy) ** 2 + (c - cx) ** 2 <= rad * rad;
const draw = (n: number, f: (r: number, c: number) => boolean) =>
  Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (f(r, c) ? 'X' : '.')).join(''));

export const OUTLINES: Outline[] = [
  // ── 9×9 ───────────────────────────────────────────────────────────────────
  { key: 'octagon', n: 9, rows: ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..'] },
  { key: 'octaRing', n: 9, rows: ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXX...XXX', 'XXX...XXX', 'XXX...XXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..'] },
  { key: 'hexagon', n: 9, rows: ['.........', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '.........'] },
  { key: 'hexaRing', n: 9, rows: ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXX...XXX', 'XXX...XXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '.........'] },
  { key: 'planet', n: 9, rows: draw(9, (r, c) => disk(9, 4.3)(r, c) && !(r === 4 && c === 4)) },
  { key: 'donut', n: 9, rows: draw(9, (r, c) => disk(9, 4.45)(r, c) && !disk(9, 1.5)(r, c)) },
  { key: 'moon', n: 9, rows: ['..XXXXX..', '.XXXXX...', 'XXXX.....', 'XXXX.....', 'XXXX.....', 'XXXX.....', 'XXXX.....', '.XXXXX...', '..XXXXX..'] },
  { key: 'saturn', n: 9, rows: ['.........', '...XXX...', '..XXXXX..', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', '..XXXXX..', '...XXX...', '.........'] },
  { key: 'tiltSaturn', n: 9, rows: ['.......XX', '...XXXXXX', '..XXXXXX.', '.XXXXXXX.', '.XXX.XXX.', '.XXXXXXX.', '.XXXXXX..', 'XXXXXX...', 'XX.......'] },
  { key: 'cross', n: 9, rows: ['..XXXXX..', '..XXXXX..', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '..XXXXX..', '..XXXXX..'] },
  { key: 'plusRing', n: 9, rows: ['...XXX...', '...XXX...', '..XXXXX..', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', '..XXXXX..', '...XXX...', '...XXX...'] },
  { key: 'diamond', n: 9, rows: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'] },
  { key: 'sparkle', n: 9, rows: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXX.XXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'] },
  { key: 'star', n: 9, rows: ['....X....', '...XXX...', '...XXX...', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '..XXXXX..', '.XXX.XXX.', '.XX...XX.'] },
  { key: 'heart', n: 9, rows: ['.........', '.XXX.XXX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'] },
  { key: 'rocket', n: 9, rows: ['....X....', '...XXX...', '...XXX...', '..XXXXX..', '..XX.XX..', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XX.XXX.XX'] },
  { key: 'ufo', n: 9, rows: ['.........', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..X.X.X..', '.........'] },
  { key: 'comet', n: 9, rows: ['XX.......', 'XXX......', '.XXX.....', '..XXXXX..', '...XXXXX.', '..XXXXXXX', '..XXXXXXX', '...XXXXX.', '....XXX..'] },
  { key: 'twinStars', n: 9, rows: ['.XXX.....', 'XXXXX....', 'XXXXX....', 'XXXXX....', '.XXX.XXX.', '....XXXXX', '....XXXXX', '....XXXXX', '.....XXX.'] },
  { key: 'constellation', n: 9, rows: ['XXX...XXX', 'XXXX.XXXX', 'XXX...XXX', '.........', '...XXX...', '..XXXXX..', '..XXXXX..', '...XXX...', '.........'] },
  { key: 'moonIsland', n: 9, rows: ['XXXXXXXXX', 'XXXXXXXXX', 'XX.....XX', 'XX.XXX.XX', 'XX.XXX.XX', 'XX.XXX.XX', 'XX.....XX', 'XXXXXXXXX', 'XXXXXXXXX'] },
  { key: 'spiral', n: 9, rows: ['XXXXXXXXX', 'XXXXXXXXX', '.......XX', 'XXXXX..XX', 'XX.XX..XX', 'XX..XXXXX', 'XX..XXXXX', 'XXX......', 'XXXXXXXXX'] },
  { key: 'galaxy', n: 9, rows: ['...XXXXX.', '..XXXXXXX', '.XX....XX', 'XX..XX.XX', 'XX.XXX.XX', 'XX.XX..XX', 'XX....XX.', 'XXXXXXX..', '.XXXXX...'] },
  { key: 'hourglass', n: 9, rows: ['XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX'] },
  { key: 'butterfly', n: 9, rows: ['XXX...XXX', 'XXXX.XXXX', 'XXXXXXXXX', '.XXXXXXX.', '...XXX...', '.XXXXXXX.', 'XXXXXXXXX', 'XXXX.XXXX', 'XXX...XXX'] },
  { key: 'station', n: 9, rows: ['XXX...XXX', 'XXX...XXX', 'XXX...XXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXX...XXX', 'XXX...XXX', 'XXX...XXX'] },
  { key: 'craters', n: 9, rows: ['..XXXXX..', '.XXXXXXX.', 'XX.XXX.XX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XX.XXX.XX', '.XXXXXXX.', '..XXXXX..'] },
  { key: 'frame', n: 9, rows: ['XXXXXXXXX', 'XXXXXXXXX', 'XX.....XX', 'XX.....XX', 'XX..X..XX', 'XX.....XX', 'XX.....XX', 'XXXXXXXXX', 'XXXXXXXXX'] },
  { key: 'blackhole', n: 9, rows: ['..XXXXX..', '.XXXXXXX.', 'XXX...XXX', 'XX..X..XX', 'XX.XXX.XX', 'XX..X..XX', 'XXX...XXX', '.XXXXXXX.', '..XXXXX..'] },
  { key: 'square', n: 9, rows: ['.........', '.XXXXXXXX', '.XXXXXXXX', '.XXXXXXXX', '.XXX..XXX', '.XXX..XXX', '.XXXXXXXX', '.XXXXXXXX', '.XXXXXXXX'] },

  // ── 7×7 (연습 보통) ───────────────────────────────────────────────────────
  { key: 'square', n: 7, rows: ['XXXXXX.', 'XXXXXX.', 'XXXXXX.', 'XXXXXX.', 'XXXXXX.', 'XXXXXX.', '.......'] },
  { key: 'octagon', n: 7, rows: ['.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXX.XXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'] },
  { key: 'donut', n: 7, rows: ['.XXXXX.', 'XXXXXXX', 'XX...XX', 'XX...XX', 'XX...XX', 'XXXXXXX', '.XXXXX.'] },
  { key: 'cross', n: 7, rows: ['..XXX..', '..XXX..', 'XXXXXXX', 'XXX.XXX', 'XXXXXXX', '..XXX..', '..XXX..'] },
  { key: 'diamond', n: 7, rows: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
  { key: 'heart', n: 7, rows: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
  { key: 'hexagon', n: 7, rows: ['.......', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '.......'] },
  { key: 'planet', n: 7, rows: draw(7, (r, c) => disk(7, 3.3)(r, c)) },
  { key: 'rocket', n: 7, rows: ['...X...', '..XXX..', '..XXX..', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XX.X.XX'] },
  { key: 'twinStars', n: 7, rows: ['XXX....', 'XXXX...', 'XXXX...', '.XX.XX.', '...XXXX', '...XXXX', '....XXX'] },

  // ── 6×6 (연습 쉬움) ───────────────────────────────────────────────────────
  { key: 'square', n: 6, rows: ['XXXXX.', 'XXXXX.', 'XXXXX.', 'XXXXX.', 'XXXXX.', '......'] },
  { key: 'octagon', n: 6, rows: ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', '.XXXX.'] },
  { key: 'donut', n: 6, rows: ['.XXXX.', 'XXXXXX', 'XX..XX', 'XX..XX', 'XXXXXX', '.XXXX.'] },
  { key: 'cross', n: 6, rows: ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', '.XXXX.'] },
  { key: 'heart', n: 6, rows: ['XX..XX', 'XXXXXX', 'XXXXXX', '.XXXX.', '..XX..', '......'] },
  { key: 'rocket', n: 6, rows: ['..XX..', '.XXXX.', '.XXXX.', '.XXXX.', 'XXXXXX', 'XX..XX'] },

  // ── 5×5 (연습 입문) ───────────────────────────────────────────────────────
  { key: 'square', n: 5, rows: ['XXXX.', 'XXXX.', 'XXXX.', 'XXXX.', '.....'] },
  { key: 'octagon', n: 5, rows: ['.XXX.', 'XXXXX', 'XXXXX', 'XXXXX', '.XXX.'] },
  { key: 'cross', n: 5, rows: ['.XXX.', 'XXXXX', 'XX.XX', 'XXXXX', '.XXX.'] },
  { key: 'heart', n: 5, rows: ['XX.XX', 'XXXXX', 'XXXXX', '.XXX.', '..X..'] },
  { key: 'diamond', n: 5, rows: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'] },
  { key: 'rocket', n: 5, rows: ['..X..', '.XXX.', '.XXX.', 'XXXXX', 'X.X.X'] },
];

export const SHAPE_KEYS = [...new Set(OUTLINES.map((o) => o.key))];
