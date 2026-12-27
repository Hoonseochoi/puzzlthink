// 퍼즐의 탑 (Puzzle Tower): the 100 floors, as data, so the tower can be retuned without touching the games.
//
// Every floor is one game from the catalogue with a size or AI level, a time limit for the whole floor, and sometimes
// an extra challenge that must be met as well (a floor with a challenge is only cleared when both hold).
// The server keeps its own copy of this table (public.tower_floors) and judges every clear against it: after editing
// this file run `npx tsx scripts/puzzle-tower/floors-sql.ts > floors.sql` and apply it (see the design doc).
//
// Game keys are the record ids of src/lib/stats.ts (snake_case), so a floor's game is the one its results are saved as.

/** Logic puzzles whose board comes from the tower pool and whose clear the server checks against the answer. */
export const POOL_GAMES = ['slitherlink', 'nonogram', 'starbattle', 'hexslither', 'colorlink', 'onestroke', 'binairo', 'masyu', 'nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro'] as const;
export type PoolGame = (typeof POOL_GAMES)[number];
/** Played on the server already (안개 슬리더 runs, 히든 워드 matches): the server reads the run it played. */
export const SERVER_GAMES = ['fog_slither', 'hidden_word', 'hidden_word_plus'] as const;
export type ServerGame = (typeof SERVER_GAMES)[number];
/** Played in the browser (mostly against the AI): the result is the page's, checked for timing and against the saved game
 *  result. 3개의 문 is judged from its server-played runs (td_runs) instead (see 'passes' below). */
export const CLIENT_GAMES = ['color_link_duel', 'wallgo2', 'hit_stay', 'gyulhap', 'heavy13', 'equation_signal', 'nemo_count', 'proposition_go', 'wallgo', 'janggi', 'choice_holdem', 'equation_tower', 'three_story_omok', 'point_omok', 'three_doors'] as const;
export type ClientGame = (typeof CLIENT_GAMES)[number];
export type TowerGame = PoolGame | ServerGame | ClientGame;

export const isPoolGame = (g: string): g is PoolGame => (POOL_GAMES as readonly string[]).includes(g);
export const isClientGame = (g: string): g is ClientGame => (CLIENT_GAMES as readonly string[]).includes(g);

/**
 * The extra challenge of a floor, on top of clearing it inside the time limit:
 * - time:   the limit itself is the challenge (a tight one, shown big: "3분 안에").
 * - nomiss: not one wrong move (logic: a line or a filled cell where the answer has none, a wrong stone; 안개 슬리더: no
 *           lamp lost). The page knows the answer and ends the floor at the first wrong move; the server replays it.
 * - margin: win by at least `points` (score games against the AI).
 * - first:  finish first of all players at the table (HIT, STAY / 무거운 13).
 * - second: the AI moves first (a handicap).
 * - score:  reach at least `points` in a solo score game's timed run (결합, 등식 신호, 네모 세기, 등식의 탑). Targets
 *           come from the games' own challenge records (12/19): the middle band (어려움) asks about the median run,
 *           the band below about the 30th percentile, the band above about the 70th.
 * - passes: 3개의 문: one run that passes `count` rooms in a row (the game's own score: "N번째 방까지 통과"), as many runs
 *           as the clock allows. The server reads its own runs (td_runs) started inside the attempt; the page's word is
 *           not enough. A run reaches room 10 one time in 58 ((2/3)^10).
 */
export type TowerChallenge = { kind: 'time' } | { kind: 'nomiss' } | { kind: 'margin'; points: number } | { kind: 'first' } | { kind: 'second' } | { kind: 'score'; points: number } | { kind: 'passes'; count: number };

export type TowerFloor = {
  floor: number;
  game: TowerGame;
  /** Logic: cells per side (육각 슬리더링크: cells per side of the hexagon). AI games: none. */
  size?: number;
  /** AI level, or the 히든 워드 / 연습 level a game plays at (none for 3개의 문). */
  level?: string;
  /** Time for the whole floor, from the moment the server hands it out. */
  limitSec: number;
  challenge?: TowerChallenge;
  /** Every 10th floor: a boss floor (bigger art, its own celebration). */
  boss?: boolean;
};

/** Difficulty bands (shown on the tower and used for the floor colours). */
export type TowerBand = 'base' | 'normal' | 'hard' | 'expert' | 'hell';
export const bandOf = (floor: number): TowerBand => (floor <= 10 ? 'base' : floor <= 30 ? 'normal' : floor <= 55 ? 'hard' : floor <= 79 ? 'expert' : 'hell');

const m = (min: number, sec = 0) => min * 60 + sec;
type Row = [game: TowerGame, sizeOrLevel: number | string | null, limitSec: number, challenge?: TowerChallenge];
const T: TowerChallenge = { kind: 'time' };
const NOMISS: TowerChallenge = { kind: 'nomiss' };
const FIRST: TowerChallenge = { kind: 'first' };
const SECOND: TowerChallenge = { kind: 'second' };
const by = (points: number): TowerChallenge => ({ kind: 'margin', points });
const goal = (points: number): TowerChallenge => ({ kind: 'score', points });
const passes = (count: number): TowerChallenge => ({ kind: 'passes', count });

const ROWS: Row[] = [
  // ── 1–10 기초: small boards, gentle AIs, a taste of each kind ──────────────────────────────────────────────────
  ['slitherlink', 5, m(5)],                   // 1
  ['hidden_word', 'basic', m(20)],            // 2
  ['nonogram', 5, m(3)],                      // 3
  ['color_link_duel', 'normal', m(10)],       // 4
  ['colorlink', 5, m(3)],                     // 5
  ['wallgo2', 'easy', m(10)],                 // 6
  ['starbattle', 6, m(6)],                    // 7
  ['heavy13', 'easy', m(12), FIRST],          // 8
  ['hexslither', 4, m(6)],                    // 9
  ['slitherlink', 7, m(3), T],                // 10 boss
  // ── 11–30 보통 ─────────────────────────────────────────────────────────────────────────────────────────────────
  ['hidden_word', 'basic', m(20)],            // 11
  ['onestroke', 5, m(3)],                     // 12
  ['hit_stay', 'normal', m(15), FIRST],       // 13
  ['nonogram', 10, m(8)],                     // 14
  ['fog_slither', 5, m(5)],                   // 15
  ['gyulhap', 'normal', m(6), goal(20)],      // 16
  ['slitherlink', 8, m(8)],                   // 17
  ['equation_signal', 'normal', m(11), goal(3)], // 18
  ['colorlink', 6, m(4)],                     // 19
  ['color_link_duel', 'hard', m(12)],         // 20 boss
  ['starbattle', 8, m(10)],                   // 21
  ['nemo_count', 'normal', m(10), goal(2)],   // 22
  ['slitherlink', 8, m(10), NOMISS],          // 23
  ['hidden_word_plus', 'plus', m(20)],        // 24
  ['binairo', 8, m(6)],                       // 25
  ['wallgo2', 'normal', m(12)],               // 26
  ['nonogram', 10, m(5), T],                  // 27
  ['proposition_go', 'normal', m(12)],        // 28
  ['masyu', 6, m(6)],                         // 29
  ['slitherlink', 9, m(7), T],                // 30 boss
  // ── 31–55 어려움 ───────────────────────────────────────────────────────────────────────────────────────────────
  ['hit_stay', 'normal', m(15), FIRST],       // 31
  ['hexslither', 5, m(8)],                    // 32
  ['heavy13', 'normal', m(12), FIRST],        // 33
  ['fog_slither', 7, m(8)],                   // 34
  ['janggi', 'easy', m(25)],                  // 35 (12/25: was the 보통 AI; one try in eight won, against one in three on 34F and nine in ten on 36F)
  ['colorlink', 7, m(5)],                     // 36
  ['hidden_word', 'basic', m(20), by(5)],     // 37
  ['starbattle', 8, m(10), NOMISS],           // 38
  ['equation_tower', 'normal', m(11), goal(20)], // 39
  ['wallgo2', 'hard', m(15)],                 // 40 boss
  ['slitherlink', 9, m(12), NOMISS],          // 41
  ['choice_holdem', 'normal', m(20)],         // 42
  ['nurikabe', 8, m(10)],                     // 43
  ['color_link_duel', 'hard', m(8), T],        // 44
  ['nonogram', 15, m(15)],                    // 45
  ['three_story_omok', 'normal', m(20)],      // 46
  ['hidden_word_plus', 'plus', m(20)],        // 47
  ['nonogram', 10, m(6), NOMISS],             // 48
  ['gyulhap', 'normal', m(6), goal(33)],      // 49
  ['slitherlink', 10, m(12)],                 // 50 boss
  ['point_omok', 'normal', m(20)],            // 51
  ['fog_slither', 7, m(8), NOMISS],           // 52
  ['wallgo', 'hard', m(15)],                  // 53
  ['hexslither', 6, m(12)],                   // 54
  ['hit_stay', 'normal', m(15), FIRST],       // 55
  // ── 56–79 고수 ─────────────────────────────────────────────────────────────────────────────────────────────────
  ['hitori', 8, m(8)],                        // 56
  ['equation_signal', 'normal', m(11), goal(5)], // 57
  ['starbattle', 10, m(15)],                  // 58
  ['nemo_count', 'hard', m(10), goal(5)],     // 59
  ['fog_slither', 10, m(15)],                 // 60 boss
  ['slitherlink', 10, m(8), T],               // 61
  ['heavy13', 'hard', m(12), FIRST],          // 62
  ['onestroke', 7, m(5)],                     // 63
  ['wallgo2', 'hard', m(15), SECOND],         // 64
  ['lightup', 10, m(10)],                     // 65
  ['proposition_go', 'hard', m(15)],          // 66
  ['nonogram', 15, m(10), T],                 // 67
  ['janggi', 'hard', m(25)],                  // 68
  ['colorlink', 7, m(2, 30), T],              // 69
  ['color_link_duel', 'hell', m(15)],         // 70 boss
  ['kakuro', 8, m(12)],                       // 71
  ['hidden_word_plus', 'plus', m(20), by(5)], // 72
  ['slitherlink', 12, m(15), NOMISS],         // 73
  ['three_story_omok', 'hard', m(20)],        // 74
  ['masyu', 10, m(12)],                       // 75
  ['choice_holdem', 'hard', m(20)],           // 76
  ['starbattle', 10, m(8), T],                // 77
  ['binairo', 10, m(5), T],                   // 78
  ['equation_tower', 'hard', m(11), goal(20)], // 79
  // ── 80–100 지옥: hell AIs, the biggest boards, tight clocks. 슬리더링크 13–15, 켄켄 9×9 and 안개 슬리더 13×13 exist only
  //    here (tower sizes: the games' own pages stop smaller) ─────────────────────────────────────────────────────
  ['slitherlink', 13, m(20)],                 // 80 boss
  ['wallgo2', 'hell', m(20)],                 // 81
  ['nonogram', 15, m(15), NOMISS],            // 82
  ['hexslither', 6, m(6), T],                 // 83
  ['color_link_duel', 'hell', m(15)],         // 84
  ['fog_slither', 10, m(15), NOMISS],         // 85
  ['heavy13', 'hard', m(12), FIRST],          // 86
  ['slitherlink', 14, m(16), T],              // 87
  ['three_doors', null, m(10), passes(10)],   // 88 (12/19: was 십이장기 매우 어려움 AI, 60 min; owner asked for a 3개의 문 floor in 80–90)
  ['starbattle', 10, m(12), NOMISS],          // 89
  ['fog_slither', 11, m(20)],                 // 90 boss
  ['wallgo', 'hell', m(20)],                  // 91
  ['kenken', 9, m(18)],                       // 92
  ['slitherlink', 14, m(22), NOMISS],         // 93
  ['three_story_omok', 'hard', m(3), T],      // 94 (12/25: was the 매우 어려움 AI, 50 min; next to nobody beats it, so climbers stopped at 93F)
  ['colorlink', 7, m(2), T],                  // 95
  ['wallgo2', 'hell', m(20), SECOND],         // 96
  ['nonogram', 15, m(7), T],                  // 97
  ['color_link_duel', 'hell', m(10), T],       // 98
  ['fog_slither', 13, m(25), NOMISS],         // 99
  ['slitherlink', 15, m(18), T],              // 100 boss
];

export const TOWER_TOP = 100;

/**
 * The rows above hold the first, tight clocks. On 12/18 the owner asked for roomy ones (a floor can take longer than it
 * looks), so every limit is scaled: plain floors ×2, 'time' challenge floors ×1.5 (still the tightest, but not a
 * sprint), rounded up to the half minute. Retune here, then refresh public.tower_floors (scripts/puzzle-tower/floors-sql.ts).
 */
const ROOMY = 2;
const ROOMY_TIMED = 1.5;
const roomy = (sec: number, challenge?: TowerChallenge) => Math.ceil((sec * (challenge?.kind === 'time' ? ROOMY_TIMED : ROOMY)) / 30) * 30;

export const FLOORS: readonly TowerFloor[] = ROWS.map(([game, sl, rawSec, challenge], i) => {
  const floor = i + 1;
  const limitSec = roomy(rawSec, challenge);
  const sized = isPoolGame(game) || game === 'fog_slither';
  return {
    floor, game, limitSec,
    ...(sized ? { size: sl as number } : sl !== null ? { level: sl as string } : {}),
    ...(challenge ? { challenge } : {}),
    ...(floor % 10 === 0 ? { boss: true } : {}),
  };
});

export const floorOf = (n: number): TowerFloor | null => FLOORS[n - 1] ?? null;

/**
 * Score games whose timed run has a length of its own, in seconds (the challenge their targets come from). The run ends
 * the floor, so this is the time a player really has; the floor's limit above only leaves room for loading.
 * Same values as the games' own clocks: GyulhapGame TOWER_MODE, equationSignal and equationTower CHALLENGE_MS.
 */
const RUN_SEC: Partial<Record<TowerGame, number>> = { gyulhap: 300, equation_signal: 600, equation_tower: 600 };
/** The game shows and keeps its own clock on a floor, so the tower's countdown stays hidden. */
export const hasOwnClock = (g: TowerGame) => RUN_SEC[g] !== undefined;
/** The time limit to show for a floor. */
export const shownLimitSec = (f: Pick<TowerFloor, 'game' | 'limitSec'>) => Math.min(f.limitSec, RUN_SEC[f.game] ?? Infinity);

/** Rewards: an icon every 10 floors, a border every 5. */
export const ICON_FLOORS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export const BORDER_FLOORS = Array.from({ length: 20 }, (_, i) => (i + 1) * 5);
/** The border tier for a highest cleared floor: 0 none, 1 (5F) … 20 (100F). */
export const borderTier = (best: number) => Math.max(0, Math.min(20, Math.floor(best / 5)));
/** The icon id earned at a milestone floor: tw-10 … tw-100. */
export const iconId = (floor: number) => `tw-${floor}`;

/** The catalogue route and stats id for each tower game (the page that teaches its rules). */
export const GAME_ROUTE: Record<TowerGame, string> = {
  slitherlink: '/slitherlink', nonogram: '/nonogram', starbattle: '/star-battle', hexslither: '/hex-slitherlink', colorlink: '/color-link',
  onestroke: '/one-stroke', binairo: '/binairo', masyu: '/masyu', nurikabe: '/nurikabe', hitori: '/hitori', kenken: '/kenken',
  lightup: '/light-up', kakuro: '/kakuro', fog_slither: '/fog-slither', hidden_word: '/hidden-word', hidden_word_plus: '/hidden-word-plus',
  color_link_duel: '/color-link-duel', wallgo2: '/wallgo-2', hit_stay: '/hit-stay', gyulhap: '/gyulhap', heavy13: '/heavy13',
  equation_signal: '/equation-signal', nemo_count: '/nemo-count', proposition_go: '/proposition-go', wallgo: '/wallgo', janggi: '/janggi',
  choice_holdem: '/choice-holdem', equation_tower: '/equation-tower', three_story_omok: '/three-story-omok', point_omok: '/point-omok',
  three_doors: '/three-doors',
};
/** The floor pages' slugs (/puzzle-tower/play/<slug>): the games' own routes. */
export const towerSlug = (game: TowerGame) => GAME_ROUTE[game].slice(1);
export const TOWER_SLUGS: readonly string[] = [...new Set(FLOORS.map((f) => towerSlug(f.game)))];
/** The game's name key in the Common namespace. */
export const NAME_KEY: Record<TowerGame, string> = {
  slitherlink: 'slitherlink', nonogram: 'nonogram', starbattle: 'starbattle', hexslither: 'hexslither', colorlink: 'colorlink',
  onestroke: 'onestroke', binairo: 'binairo', masyu: 'masyu', nurikabe: 'nurikabe', hitori: 'hitori', kenken: 'kenken',
  lightup: 'lightup', kakuro: 'kakuro', fog_slither: 'fogSlither', hidden_word: 'hiddenWord', hidden_word_plus: 'hiddenWordPlus',
  color_link_duel: 'colorLinkDuel', wallgo2: 'wallgo2', hit_stay: 'hitStay', gyulhap: 'gyulhap', heavy13: 'heavy13',
  equation_signal: 'equationSignal', nemo_count: 'nemoCount', proposition_go: 'propositionGo', wallgo: 'wallgo', janggi: 'janggi',
  choice_holdem: 'choiceHoldem', equation_tower: 'equationTower', three_story_omok: 'threeStoryOmok', point_omok: 'pointOmok',
  three_doors: 'threeDoors',
};
/** Accent colour per game (the catalogue's). */
export const GAME_COLOR: Record<TowerGame, string> = {
  slitherlink: '#8f7cff', nonogram: '#3fcf6a', starbattle: '#ffc23d', hexslither: '#9ad8ff', colorlink: '#21c2b5', onestroke: '#ff8a2b',
  binairo: '#3f8cff', masyu: '#ff4d5e', nurikabe: '#8fe05a', hitori: '#d977ff', kenken: '#f2e14a', lightup: '#ffd45e', kakuro: '#ff9a5c',
  fog_slither: '#ffb547', hidden_word: '#a8ef70', hidden_word_plus: '#b79cff', color_link_duel: '#7c6cff', wallgo2: '#e0283a',
  hit_stay: '#6f7dff', gyulhap: '#ffcf3f', heavy13: '#c9a061', equation_signal: '#b6e33a', nemo_count: '#7d86a8', proposition_go: '#9b7bff',
  wallgo: '#ff6b4a', janggi: '#e8a33c', choice_holdem: '#4fe3c1', equation_tower: '#f08c5a', three_story_omok: '#f5b83d', point_omok: '#ff5d8f',
  three_doors: '#ffcf7a',
};

/** Games left out of the tower and why (also in the design doc). */
export const EXCLUDED: Record<string, string> = {
  mystery_sign: 'rules-discovery game whose real rules live in a private seed and whose ranked play is in rooms; no solo floor',
  hidden_word_liar: 'multiplayer only',
  missing_study: '퍼즐 크라임: story episodes, not a repeatable floor',
  region_war: '슬리더링크 대항전 is a season map, not a single game (its 슬리더링크 is in the tower)',
  blockstack: 'rarely played; 3D build does not fit the pace of a floor',
  magicswap: 'rarely played; several valid answers',
  sudoku: 'not in the popularity list',
  others: 'rarely played (indian_poker, russian_*, laser_janggi, hexagon, piggy_bank, four_three, monorail, …): left out by the owner\'s rule',
};
