import type { GameId as CatalogId } from '@/lib/gameCatalog';
import type { GameId } from '@/lib/stats';

/** Each hell game's own fire: on the hell page's cards, its certificate and the clear popup. */
export const FLAME: Partial<Record<CatalogId, string>> = {
  wallgo2: '#ffb52e', wallgo: '#ff6a3a', janggi: '#ff4a8d', russianJanggi: '#ff8f70', blindGomoku: '#ab74ff', threeStoryOmok: '#3fc0ff', colorLinkDuel: '#46dfa6',
};
/** The same by records id (certificates, results). */
export const FLAME_BY_STAT: Partial<Record<GameId, string>> = {
  wallgo2: FLAME.wallgo2, wallgo: FLAME.wallgo, janggi: FLAME.janggi, russian_janggi: FLAME.russianJanggi, blind_gomoku: FLAME.blindGomoku, three_story_omok: FLAME.threeStoryOmok, color_link_duel: FLAME.colorLinkDuel,
};
