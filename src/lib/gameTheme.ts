import type { GameId } from './gameCatalog';

/**
 * Title screen: a game page opens like the game's own title screen (key art from its board, the name as the page's
 * H1, one big start button and mode chips) instead of the plain intro (src/components/GameIntroHero.tsx).
 * The switch is per game: take a game out of TITLE_SCREEN to put its page back as it was.
 */
export const TITLE_SCREEN: ReadonlySet<GameId> = new Set<GameId>([
  'slitherlink', 'fogSlither', 'wallgo2', 'hiddenWord', 'puzzleCube', 'puzzleSnug', 'parking', 'threeDoors', 'iceDelivery', 'puzzleHalf', 'oxQuiz',
  // still key art (src/components/titleScreen/StillArt.tsx)
  'hexslither', 'nonogram', 'starbattle', 'colorlink', 'onestroke', 'binairo', 'nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro', 'masyu', 'magicswap', 'blockstack', 'merge2048',
  'wallgo', 'janggi', 'russianJanggi', 'laserJanggi', 'cardJanggi', 'colorLinkDuel', 'pointOmok', 'flipOmok', 'blindGomoku', 'threeStoryOmok', 'nineMensMorris', 'monorail', 'fourThree', 'mineOblivion',
  'equationSignal', 'mysterySign', 'gyulhap', 'nemoCount', 'hexagon', 'piggyBank', 'hiddenWordPlus', 'propositionGo', 'equationTower', 'sudoku',
  'indianPoker', 'twoSidedPoker', 'sniperHoldem', 'choiceHoldem', 'hitStay', 'heavy13', 'timeAuction', 'goldSilverBronze', 'russianRoulette', 'blackWhite', 'blackWhite2', 'gradation',
]);
export const hasTitleScreen = (id: GameId) => TITLE_SCREEN.has(id);

/** Per-game look of the title screen. Everything is optional: the page's --accent colours the rest. */
export type GameTheme = {
  /** Page background behind the title screen (the plain game page is #0b0b0e). */
  bg?: string;
  /** Background of the key-art stage; 'transparent': no stage, the art stands on the page's own colour. */
  stage?: string;
  /** How the big name is drawn: a soft glow in the accent (default), lamplight, or brushed steel; on a light page plain ink, or `block`: letters standing up. */
  logo?: 'glow' | 'lamp' | 'steel' | 'block';
  /** Loop length of the animated key art in seconds (the art restarts each loop while it is on screen). */
  loop?: number;
};

export const GAME_THEME: Partial<Record<GameId, GameTheme>> = {
  slitherlink: { bg: '#0c0a1d', stage: 'radial-gradient(ellipse 60% 70% at 50% 45%, #2a2160 0%, #151033 55%, transparent 100%)', loop: 10 },
  oxQuiz: { bg: '#0f0c17', stage: 'radial-gradient(ellipse 50% 60% at 22% 44%, rgba(228,32,58,.5) 0%, transparent 100%), radial-gradient(ellipse 50% 60% at 78% 44%, rgba(47,87,255,.52) 0%, transparent 100%), radial-gradient(ellipse 60% 70% at 50% 42%, #2a2040 0%, #171124 55%, transparent 100%)', loop: 6 },
  puzzleHalf: { bg: '#150e1f', stage: 'linear-gradient(100deg, rgba(255,107,87,.5) 0%, transparent 46%, transparent 54%, rgba(63,140,255,.5) 100%), radial-gradient(ellipse 60% 70% at 50% 42%, #3a2452 0%, #1e1430 55%, transparent 100%)', loop: 6 },
  puzzleCube: { bg: '#0b1424', stage: 'radial-gradient(ellipse 60% 70% at 50% 42%, #2b5c94 0%, #142a48 55%, transparent 100%)', loop: 8 },
  iceDelivery: { bg: '#0a1636', stage: 'radial-gradient(ellipse 60% 70% at 50% 42%, #3b5c94 0%, #13285a 55%, transparent 100%)', loop: 6 },
  puzzleSnug: { bg: '#050822', stage: 'radial-gradient(ellipse 60% 70% at 50% 42%, #3a2a8a 0%, #120f3e 55%, transparent 100%)', loop: 6 },
  parking: { bg: '#06070c', stage: 'radial-gradient(ellipse 60% 70% at 50% 40%, #2a1640 0%, #0c0f1e 55%, transparent 100%)', loop: 7 },
  threeDoors: { bg: '#0b0806', stage: 'radial-gradient(ellipse 60% 70% at 50% 45%, #4a2e18 0%, #1c120a 55%, transparent 100%)', logo: 'lamp', loop: 6 },
  fogSlither: { bg: '#0b121d', stage: 'radial-gradient(ellipse 60% 70% at 50% 40%, #2a3b52 0%, #16202e 55%, transparent 100%)', logo: 'lamp', loop: 11 },
  wallgo: { bg: '#c9dce0', stage: 'transparent', logo: 'block' },
  wallgo2: { bg: '#e9b6a6', stage: 'transparent', logo: 'block' },
  hiddenWord: { bg: '#0a120b', stage: 'radial-gradient(ellipse 60% 70% at 50% 45%, #1f3a1c 0%, #101d10 55%, transparent 100%)', loop: 9 },
  // animated logic scenes (src/components/titleScreen/LogicScenes.tsx): loop = the scene plus a few seconds on the solved board
  nonogram: { loop: 8 }, starbattle: { loop: 8 }, binairo: { loop: 7 }, colorlink: { loop: 8 },
  onestroke: { loop: 8 }, masyu: { loop: 8 }, sudoku: { loop: 8 }, kenken: { loop: 8 }, lightup: { loop: 7 }, kakuro: { loop: 7 },
  nurikabe: { loop: 8 }, hitori: { loop: 7 }, magicswap: { loop: 7 }, merge2048: { loop: 6 }, hexslither: { loop: 8 }, blockstack: { loop: 7 },
  propositionGo: { loop: 6 }, equationTower: { loop: 6 },
  // animated board scenes (src/components/titleScreen/BoardScenes.tsx)
  flipOmok: { loop: 7 }, blindGomoku: { loop: 7 }, pointOmok: { loop: 7 }, nineMensMorris: { loop: 6 }, laserJanggi: { loop: 6 }, monorail: { loop: 7 },
  janggi: { loop: 6 }, russianJanggi: { loop: 5 }, cardJanggi: { loop: 6 }, colorLinkDuel: { loop: 7 }, threeStoryOmok: { loop: 6 }, fourThree: { loop: 6 }, mineOblivion: { loop: 7 },
  // animated brain and word scenes (src/components/titleScreen/BrainScenes.tsx)
  equationSignal: { loop: 7 }, mysterySign: { loop: 6 }, gyulhap: { loop: 6 }, nemoCount: { loop: 6 }, hexagon: { loop: 6 }, piggyBank: { loop: 6 }, hiddenWordPlus: { loop: 6 },
  // animated mind and betting scenes (src/components/titleScreen/MindScenes.tsx)
  indianPoker: { loop: 7 }, twoSidedPoker: { loop: 6 }, sniperHoldem: { loop: 6 }, choiceHoldem: { loop: 6 }, hitStay: { loop: 6 }, heavy13: { loop: 6 },
  timeAuction: { loop: 6 }, goldSilverBronze: { loop: 6 }, russianRoulette: { loop: 6 }, blackWhite: { loop: 5 }, blackWhite2: { loop: 6 }, gradation: { loop: 6 },
};

export const gameTheme = (id: GameId): GameTheme => GAME_THEME[id] ?? {};
