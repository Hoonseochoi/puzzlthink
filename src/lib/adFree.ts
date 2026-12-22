import type { GameId } from './gameCatalog';

/**
 * Games whose pages carry no ads yet (entry screen, guide sections, ranking). 퍼즐띵크 큐브 opened on 12/23 while the ad
 * layout was being measured (until 12/24): taking it out of this set gives its pages the same units as every other game.
 */
const AD_FREE: ReadonlySet<GameId> = new Set<GameId>(['puzzleCube']);
export const showsAds = (game: GameId) => !AD_FREE.has(game);
