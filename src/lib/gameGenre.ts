import { GAMES, isOriginal, type CatalogGame, type GameId } from './gameCatalog';
import { POPULAR } from './popularGames';

/**
 * Genre of each catalog game, for the chip on its title screen and the "다른 게임도 해 보세요" picks under it.
 * A new game: add it here (TypeScript asks for every id).
 */
export type Genre = 'logic' | 'brain' | 'board' | 'mind' | 'word';

export const GENRE: Record<GameId, Genre> = {
  // 논리 퍼즐: one answer to find, alone.
  slitherlink: 'logic', hexslither: 'logic', fogSlither: 'logic', nonogram: 'logic', starbattle: 'logic', colorlink: 'logic', onestroke: 'logic',
  binairo: 'logic', nurikabe: 'logic', hitori: 'logic', kenken: 'logic', masyu: 'logic', sudoku: 'logic', magicswap: 'logic', blockstack: 'logic',
  merge2048: 'logic', propositionGo: 'logic', equationTower: 'logic',
  // 두뇌·추리: memory, speed, sums and hidden rules.
  equationSignal: 'brain', mysterySign: 'brain', gyulhap: 'brain', nemoCount: 'brain', hexagon: 'brain', missingStudy: 'brain', piggyBank: 'brain',
  // 보드 대전: a board, a rival, the AI.
  wallgo: 'board', wallgo2: 'board', janggi: 'board', russianJanggi: 'board', laserJanggi: 'board', cardJanggi: 'board', colorLinkDuel: 'board',
  pointOmok: 'board', flipOmok: 'board', blindGomoku: 'board', threeStoryOmok: 'board', nineMensMorris: 'board', monorail: 'board', fourThree: 'board',
  mineOblivion: 'board',
  // 심리전·베팅: hidden numbers, bids and bluffs.
  indianPoker: 'mind', twoSidedPoker: 'mind', sniperHoldem: 'mind', choiceHoldem: 'mind', hitStay: 'mind', heavy13: 'mind', timeAuction: 'mind',
  goldSilverBronze: 'mind', russianRoulette: 'mind', blackWhite: 'mind', blackWhite2: 'mind', gradation: 'mind',
  // 단어 게임
  hiddenWord: 'word', hiddenWordPlus: 'word', hiddenWordLiar: 'word',
};

export const GENRE_LABEL: Record<Genre, { ko: string; en: string }> = {
  logic: { ko: '논리 퍼즐', en: 'Logic puzzle' },
  brain: { ko: '두뇌 · 추리', en: 'Brain & deduction' },
  board: { ko: '보드 대전', en: 'Board match' },
  mind: { ko: '심리전 · 베팅', en: 'Mind games & bets' },
  word: { ko: '단어 게임', en: 'Word game' },
};

const rank = (id: GameId) => { const i = POPULAR.indexOf(id); return i < 0 ? POPULAR.length : i; };
const byPlays = (a: CatalogGame, b: CatalogGame) => rank(a.id) - rank(b.id);

/**
 * The two games under a game page: the most played other game of its kind (a PUZZLTHINK ORIGINAL → another ORIGINAL;
 * otherwise the same genre), then a popular one from anywhere. The popular pick turns through the top three by the
 * game's place in the catalog, so the most played game isn't the only one every page points at.
 */
export function moreGames(id: GameId): { same: CatalogGame | null; popular: CatalogGame | null } {
  const others = GAMES.filter((g) => g.id !== id);
  const kin = others.filter((g) => (isOriginal(id) ? g.original : GENRE[g.id] === GENRE[id])).sort(byPlays);
  const same = kin[0] ?? null;
  const top = others.filter((g) => g.id !== same?.id).sort(byPlays).slice(0, 3);
  const popular = top.length ? top[GAMES.findIndex((g) => g.id === id) % top.length] : null;
  return { same, popular: popular ?? null };
}
