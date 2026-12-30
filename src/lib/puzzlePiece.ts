/**
 * 퍼즐피스 (supabase/migrations/20280101008200_puzzle_pieces.sql): what each puzzle and solo game pays, in words. Keys are the
 * records ids (snake_case); the server decides with piece_win_source / puzzle_piece_amount / piece_grant_cap.
 */
export type PayText = { ko: string; en: string };
const map: PayText = { ko: '맵을 깰 때마다 1개', en: '1 for every map you clear' }, solve: PayText = { ko: '한 판 깰 때마다 1개', en: '1 for every clear' }, win: PayText = { ko: '이길 때마다 1개', en: '1 for every win' };
const score = (ko: string, en: string): PayText => ({ ko: `${ko} 1개`, en: `1 for ${en}` });
export const PUZZLE_PAY: Readonly<Record<string, PayText>> = {
  ...Object.fromEntries(['slitherlink', 'hexslither', 'nonogram', 'starbattle', 'colorlink', 'binairo', 'lightup', 'kakuro', 'kenken', 'hitori', 'masyu', 'nurikabe', 'onestroke', 'blockglass', 'blockstack', 'magicswap',
    'puzzle_snug', 'parking', 'ice_delivery'].map((k) => [k, map])),
  fog_slither: { ko: '맵을 깰 때마다 1개, 10×10은 2개', en: '1 for every map you clear, 2 for a 10×10' },
  sudoku: solve, merge2048: { ko: '도전에서 2048을 만들 때마다 1개', en: '1 every time you make 2048 in a challenge' },
  hidden_word: win, hidden_word_plus: win, mystery_sign: { ko: '챌린지에서 하나라도 풀면 1개', en: '1 for a challenge with at least one solved' },
  equation_signal: score('챌린지 3점부터', 'a challenge score of 3 or more'), equation_tower: score('챌린지 15점부터', 'a challenge score of 15 or more'), gyulhap: score('챌린지 10점부터', 'a challenge score of 10 or more'),
  hexagon: score('챌린지 5점부터', 'a challenge score of 5 or more'), nemo_count: score('5개를 맞히면', '5 right answers or more'), three_doors: score('10번째 방에 닿으면', 'reaching room 10'),
  puzzle_stage: score('A 등급 이상으로 클리어하면', 'a clear with grade A or better'), puzzle_tower: { ko: '5층마다 1개 (5층, 10층 … 100층)', en: '1 for every 5th floor (5, 10 … 100)' },
  proposition_go: { ko: '5분 안에 풀면 1개, 그날 1~3위는 5개 더', en: '1 for solving in 5 minutes, 5 more for the top three' },
  puzzle_half: score('오늘의 하프를 마치면', "finishing today's cuts"), ox_quiz: score('오늘의 OX를 마치면', "finishing today's quiz"), puzzle_cube: score('오늘의 큐브를 맞추면', "solving today's cube"),
};
/** Daily challenges pay once a day; everything else up to five a day per game. */
export const puzzleDayCap = (game: string) => (['puzzle_half', 'ox_quiz', 'puzzle_cube', 'proposition_go'].includes(game) ? 1 : 5);
/** Points of one 퍼즐피스 in 누적 종합 (a 피스 1, a 블랙피스 1.5). */
export const PUZZLE_PIECE_POINTS = 1.2;
