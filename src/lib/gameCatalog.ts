// Single source for the game list used by the header dropdown, the games page and the footer.
// Order: see the comment at the top of GAMES.
export type GameId = 'puzzleStage' | 'oxQuiz' | 'puzzleHalf' | 'iceDelivery' | 'puzzleCube' | 'puzzleSnug' | 'parking' | 'threeDoors' | 'fogSlither' | 'mysterySign' | 'choiceHoldem' | 'missingStudy' | 'hiddenWordLiar' | 'propositionGo' | 'sniperHoldem' | 'hiddenWord' | 'hiddenWordPlus' | 'equationSignal' | 'equationTower' | 'gradation' | 'cardJanggi' | 'colorLinkDuel' | 'hitStay' | 'timeAuction' | 'mineOblivion' | 'threeStoryOmok' | 'goldSilverBronze' | 'pointOmok' | 'merge2048' | 'magicswap' | 'blockstack' | 'fourThree' | 'binairo' | 'onestroke' | 'colorlink' | 'starbattle' | 'nurikabe' | 'hitori' | 'kenken' | 'lightup' | 'kakuro' | 'hexslither' | 'masyu' | 'nonogram' | 'twoSidedPoker' | 'monorail' | 'flipOmok' | 'nineMensMorris' | 'wallgo2' | 'slitherlink' | 'gyulhap' | 'indianPoker' | 'hexagon' | 'piggyBank' | 'nemoCount' | 'blackWhite' | 'blackWhite2' | 'laserJanggi' | 'blindGomoku' | 'wallgo' | 'russianRoulette' | 'heavy13' | 'janggi' | 'russianJanggi' | 'sudoku';

export interface CatalogGame {
  id: GameId;
  /** Route of the playable page. */
  href: '/puzzle-stage' | '/ox-quiz' | '/puzzle-half' | '/ice-delivery' | '/puzzle-cube' | '/puzzle-snug' | '/parking' | '/three-doors' | '/fog-slither' | '/mystery-sign' | '/choice-holdem' | '/missing-study' | '/hidden-word-liar' | '/proposition-go' | '/sniper-holdem' | '/hidden-word' | '/hidden-word-plus' | '/equation-signal' | '/equation-tower' | '/gradation' | '/card-janggi' | '/color-link-duel' | '/hit-stay' | '/time-auction' | '/mine-of-oblivion' | '/three-story-omok' | '/gold-silver-bronze' | '/point-omok' | '/2048' | '/magic-square' | '/block-stack' | '/four-three' | '/binairo' | '/one-stroke' | '/color-link' | '/star-battle' | '/nurikabe' | '/hitori' | '/kenken' | '/light-up' | '/kakuro' | '/hex-slitherlink' | '/masyu' | '/nonogram' | '/two-sided-poker' | '/monorail' | '/flip-omok' | '/nine-mens-morris' | '/wallgo-2' | '/slitherlink' | '/gyulhap' | '/indian-poker' | '/hexagon' | '/piggy-bank' | '/nemo-count' | '/black-white' | '/black-white-2' | '/laser-janggi' | '/blind-gomoku' | '/wallgo' | '/russian-roulette' | '/heavy13' | '/janggi' | '/russian-janggi' | '/play';
  /** Accent color, matching the home page cards. */
  color: string;
  /** Whether the game page renders a long-form guide below the board (anchored at #guide) and has its own page at `${href}/guide`. */
  hasGuide: boolean;
  /**
   * AI 헬모드 ('매우 어려움', difficulty id 'hell'). `query` is put before `difficulty=hell` on the start link
   * (벽바둑 counts 1:1 only). `live` = the hell AI is on main (all five since #173–#175); while false the game shows as 준비 중 and no link points at it.
   */
  hell?: { query?: string; live: boolean };
  /** PUZZLTHINK ORIGINAL: a game the site made up itself (not from a TV show or a classic). Badge on cards and headers, its own home row and /originals. */
  original?: boolean;
}

export const GAMES: readonly CatalogGame[] = [
  // Order set by the owner on 12/28: the ten most played games of 12/25–12/27 KST in play order (game_plays_daily),
  // then the newest games, then the rest as they stood (plays over 12/19–12/21; 서재 by ms_runs, 블록쌓기 with 블록 유리).
  { id: 'fogSlither', href: '/fog-slither', color: '#ffb547', hasGuide: true, original: true }, // new on 12/16
  { id: 'slitherlink', href: '/slitherlink', color: '#8f7cff', hasGuide: true },
  { id: 'colorlink', href: '/color-link', color: '#21c2b5', hasGuide: true },
  { id: 'starbattle', href: '/star-battle', color: '#ffc23d', hasGuide: true },
  { id: 'nonogram', href: '/nonogram', color: '#3fcf6a', hasGuide: true },
  { id: 'threeDoors', href: '/three-doors', color: '#ffcf7a', hasGuide: true, original: true }, // new on 12/18
  { id: 'hiddenWord', href: '/hidden-word', color: '#a8ef70', hasGuide: true },
  { id: 'hiddenWordPlus', href: '/hidden-word-plus', color: '#b79cff', hasGuide: true },
  { id: 'wallgo2', href: '/wallgo-2', color: '#e0283a', hasGuide: true, hell: { query: 'mode=two', live: true } },
  { id: 'colorLinkDuel', href: '/color-link-duel', color: '#7c6cff', hasGuide: true, hell: { live: true } },
  { id: 'puzzleStage', href: '/puzzle-stage', color: '#a56bff', hasGuide: true, original: true }, // 퍼즐스테이지(PUZZLSTAGE), ORIGINAL: the rhythm game
  { id: 'oxQuiz', href: '/ox-quiz', color: '#e4203a', hasGuide: true }, // new on 12/28 (OX:실력과운)
  { id: 'puzzleHalf', href: '/puzzle-half', color: '#ff6b57', hasGuide: true, original: true }, // new on 12/27 (퍼즐하프, ORIGINAL)
  { id: 'iceDelivery', href: '/ice-delivery', color: '#ff5a5f', hasGuide: true, original: true }, // new on 12/25 (산타의 빙판 배달, ORIGINAL, Christmas season)
  { id: 'puzzleSnug', href: '/puzzle-snug', color: '#b49bff', hasGuide: true, original: true }, // new on 12/22 (퍼즐 스너그, ORIGINAL)
  { id: 'parking', href: '/parking', color: '#ff4fd8', hasGuide: true, original: true }, // new on 12/18 (오늘의 주차장, ORIGINAL)
  { id: 'puzzleCube', href: '/puzzle-cube', color: '#3d8bff', hasGuide: true }, // new on 12/23 (퍼즐띵크 큐브); a classic puzzle, so no ORIGINAL badge
  { id: 'onestroke', href: '/one-stroke', color: '#ff8a2b', hasGuide: true },
  { id: 'janggi', href: '/janggi', color: '#e8a33c', hasGuide: true, hell: { live: true } },
  { id: 'hitStay', href: '/hit-stay', color: '#6f7dff', hasGuide: true },
  { id: 'hexslither', href: '/hex-slitherlink', color: '#9ad8ff', hasGuide: true }, // new on 12/12
  { id: 'wallgo', href: '/wallgo', color: '#ff6b4a', hasGuide: true, hell: { query: 'mode=two', live: true } },
  { id: 'heavy13', href: '/heavy13', color: '#c9a061', hasGuide: true },
  { id: 'pointOmok', href: '/point-omok', color: '#ff5d8f', hasGuide: true },
  { id: 'lightup', href: '/light-up', color: '#ffd45e', hasGuide: true }, // new on 12/17; 맵 뺏기 from 12/18
  { id: 'choiceHoldem', href: '/choice-holdem', color: '#4fe3c1', hasGuide: true },
  { id: 'equationSignal', href: '/equation-signal', color: '#b6e33a', hasGuide: true },
  { id: 'russianJanggi', href: '/russian-janggi', color: '#e2283c', hasGuide: true, hell: { live: true } },
  { id: 'indianPoker', href: '/indian-poker', color: '#e6b94f', hasGuide: true },
  { id: 'gyulhap', href: '/gyulhap', color: '#ffcf3f', hasGuide: true },
  { id: 'equationTower', href: '/equation-tower', color: '#f08c5a', hasGuide: true },
  { id: 'blackWhite', href: '/black-white', color: '#2b2b31', hasGuide: true },
  { id: 'propositionGo', href: '/proposition-go', color: '#9b7bff', hasGuide: true, original: true },
  { id: 'blindGomoku', href: '/blind-gomoku', color: '#d39b2f', hasGuide: true, hell: { live: true } },
  { id: 'sniperHoldem', href: '/sniper-holdem', color: '#ff4f5e', hasGuide: true },
  { id: 'gradation', href: '/gradation', color: '#3fd67a', hasGuide: true },
  { id: 'threeStoryOmok', href: '/three-story-omok', color: '#f5b83d', hasGuide: true, hell: { live: true } }, // new on 12/11
  { id: 'missingStudy', href: '/missing-study', color: '#e0a43a', hasGuide: true, original: true },
  { id: 'twoSidedPoker', href: '/two-sided-poker', color: '#9b87ff', hasGuide: true },
  { id: 'mysterySign', href: '/mystery-sign', color: '#ff5bd6', hasGuide: true }, // new on 12/05
  { id: 'monorail', href: '/monorail', color: '#f3b64a', hasGuide: true },
  { id: 'sudoku', href: '/play', color: '#4b7bff', hasGuide: true },
  { id: 'goldSilverBronze', href: '/gold-silver-bronze', color: '#f2c14e', hasGuide: true },
  { id: 'nemoCount', href: '/nemo-count', color: '#7d86a8', hasGuide: true },
  { id: 'blockstack', href: '/block-stack', color: '#8b6cff', hasGuide: true, original: true },
  { id: 'blackWhite2', href: '/black-white-2', color: '#ef3340', hasGuide: true },
  { id: 'flipOmok', href: '/flip-omok', color: '#3fb8ff', hasGuide: true, original: true },
  { id: 'kakuro', href: '/kakuro', color: '#ff9a5c', hasGuide: true }, // new on 12/17; 맵 뺏기 from 12/18
  { id: 'cardJanggi', href: '/card-janggi', color: '#b07cff', hasGuide: true },
  { id: 'nurikabe', href: '/nurikabe', color: '#8fe05a', hasGuide: true }, // new on 12/11
  { id: 'merge2048', href: '/2048', color: '#ff8fa3', hasGuide: true },
  { id: 'hitori', href: '/hitori', color: '#d977ff', hasGuide: true }, // new on 12/11
  { id: 'hiddenWordLiar', href: '/hidden-word-liar', color: '#a98bff', hasGuide: true, original: true },
  { id: 'binairo', href: '/binairo', color: '#3f8cff', hasGuide: true },
  { id: 'timeAuction', href: '/time-auction', color: '#ff3b30', hasGuide: true },
  { id: 'russianRoulette', href: '/russian-roulette', color: '#238ca8', hasGuide: true },
  { id: 'nineMensMorris', href: '/nine-mens-morris', color: '#3ec9d6', hasGuide: true },
  { id: 'kenken', href: '/kenken', color: '#f2e14a', hasGuide: true }, // new on 12/11
  { id: 'laserJanggi', href: '/laser-janggi', color: '#28b9d7', hasGuide: true },
  { id: 'masyu', href: '/masyu', color: '#ff4d5e', hasGuide: true },
  { id: 'fourThree', href: '/four-three', color: '#ffb52e', hasGuide: true },
  { id: 'magicswap', href: '/magic-square', color: '#e45bd6', hasGuide: true, original: true },
  { id: 'hexagon', href: '/hexagon', color: '#e8b04a', hasGuide: true },
  { id: 'mineOblivion', href: '/mine-of-oblivion', color: '#ffb020', hasGuide: true },
  { id: 'piggyBank', href: '/piggy-bank', color: '#e0a91c', hasGuide: true },
];

/** PUZZLTHINK ORIGINAL: the site's own games, in catalogue order. */
export const ORIGINALS: readonly CatalogGame[] = GAMES.filter((g) => g.original);
export const isOriginal = (id: GameId) => GAMES.some((g) => g.id === id && g.original);
