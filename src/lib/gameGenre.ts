import { GAMES, isOriginal, type CatalogGame, type GameId } from './gameCatalog';
import { POPULAR } from './popularGames';

/**
 * Genre of each catalog game, for the chip on its title screen and the "다른 게임도 해 보세요" picks under it.
 * A new game: add it here (TypeScript asks for every id).
 */
export type Genre = 'logic' | 'brain' | 'board' | 'mind' | 'word' | 'rhythm';

export const GENRE: Record<GameId, Genre> = {
  // 논리 퍼즐: one answer to find, alone.
  slitherlink: 'logic', hexslither: 'logic', fogSlither: 'logic', puzzleCube: 'logic', puzzleHalf: 'logic', puzzleSnug: 'logic', iceDelivery: 'logic', parking: 'logic', nonogram: 'logic', starbattle: 'logic', colorlink: 'logic', onestroke: 'logic',
  binairo: 'logic', nurikabe: 'logic', hitori: 'logic', kenken: 'logic', lightup: 'logic', kakuro: 'logic', masyu: 'logic', sudoku: 'logic', magicswap: 'logic', blockstack: 'logic',
  merge2048: 'logic', propositionGo: 'logic', equationTower: 'logic',
  // 두뇌·추리: memory, speed, sums and hidden rules.
  // 운: no skill at all, just the draw.
  threeDoors: 'mind',
  oxQuiz: 'brain', equationSignal: 'brain', mysterySign: 'brain', gyulhap: 'brain', nemoCount: 'brain', hexagon: 'brain', missingStudy: 'brain', piggyBank: 'brain',
  // 보드 대전: a board, a rival, the AI.
  wallgo: 'board', wallgo2: 'board', janggi: 'board', russianJanggi: 'board', laserJanggi: 'board', cardJanggi: 'board', colorLinkDuel: 'board',
  pointOmok: 'board', flipOmok: 'board', blindGomoku: 'board', threeStoryOmok: 'board', nineMensMorris: 'board', monorail: 'board', fourThree: 'board',
  mineOblivion: 'board',
  // 심리전·베팅: hidden numbers, bids and bluffs.
  indianPoker: 'mind', twoSidedPoker: 'mind', sniperHoldem: 'mind', choiceHoldem: 'mind', hitStay: 'mind', heavy13: 'mind', timeAuction: 'mind',
  goldSilverBronze: 'mind', russianRoulette: 'mind', blackWhite: 'mind', blackWhite2: 'mind', gradation: 'mind',
  // 단어 게임
  hiddenWord: 'word', hiddenWordPlus: 'word', hiddenWordLiar: 'word',
  // 리듬게임
  puzzleStage: 'rhythm',
};

export const GENRE_LABEL: Record<Genre, { ko: string; en: string }> = {
  logic: { ko: '논리 퍼즐', en: 'Logic puzzle' },
  brain: { ko: '두뇌 · 추리', en: 'Brain & deduction' },
  board: { ko: '보드 대전', en: 'Board match' },
  mind: { ko: '심리전 · 베팅', en: 'Mind games & bets' },
  word: { ko: '단어 게임', en: 'Word game' },
  rhythm: { ko: '리듬게임', en: 'Rhythm game' },
};

/** The order the genres are listed in (the phone menu, 게임 리스트, 바로 플레이): the most played first. */
export const GENRES: readonly Genre[] = ['logic', 'board', 'mind', 'brain', 'word', 'rhythm'];
/** 게임 리스트 on one genre: '/game-list#board'. Already on that page, a link there changes the hash without telling anyone, so the menu says it too. */
export const GENRE_EVENT = 'puzzlthink:genre';
export const pickGenre = (genre: Genre | null) => { window.dispatchEvent(new CustomEvent(GENRE_EVENT, { detail: genre })); };
export const genreOfHash = (hash: string): Genre | null => GENRES.find((g) => `#${g}` === hash) ?? null;

const rank = (id: GameId) => { const i = POPULAR.indexOf(id); return i < 0 ? POPULAR.length : i; };
const byPlays = (a: CatalogGame, b: CatalogGame) => rank(a.id) - rank(b.id);

/**
 * The two games under a game page.
 * - Same kind: a PUZZLTHINK ORIGINAL → another ORIGINAL; otherwise another non-ORIGINAL game of the same genre. Each
 *   game points at the one right after it in its kind's most-played order, wrapping around, so every game is pointed at
 *   by exactly one other page instead of all of them sending players to the most played one. Fixed per game: the
 *   server HTML stays the same.
 * - Popular: one of the top three from anywhere, by the game's place in the catalog; never the same-kind pick.
 */
export function moreGames(id: GameId): { same: CatalogGame | null; popular: CatalogGame | null } {
  const original = isOriginal(id);
  const kin = GAMES.filter((g) => (original ? g.original : !g.original && GENRE[g.id] === GENRE[id])).sort(byPlays);
  const at = kin.findIndex((g) => g.id === id);
  const same = kin.length > 1 ? kin[(at + 1) % kin.length] : null;
  const top = GAMES.filter((g) => g.id !== id && g.id !== same?.id).sort(byPlays).slice(0, 3);
  const popular = top.length ? top[GAMES.findIndex((g) => g.id === id) % top.length] : null;
  return { same, popular: popular ?? null };
}
