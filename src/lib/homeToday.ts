// The rebuilt home ("오늘 판", 2026-12-25): its switch, and the few facts it needs in code.
import { GAMES, type CatalogGame, type GameId } from './gameCatalog';
import { STATS_ID } from './openRooms';

/** The switch. false = the old home (HomeClient: HomeApp on phones, HomeWeb above), its header and its counter, as before. */
export const HOME_TODAY = true;

/** The day each game opened (KST). NEW lasts 14 days from it; a game not listed is older than that. A new game: add its line. */
const RELEASED: Partial<Record<GameId, string>> = {
  puzzleStage: '2026-12-28', oxQuiz: '2026-12-28', puzzleHalf: '2026-12-27', iceDelivery: '2026-12-24', puzzleCube: '2026-12-23', puzzleSnug: '2026-12-22', parking: '2026-12-19', threeDoors: '2026-12-18',
  lightup: '2026-12-17', kakuro: '2026-12-17', fogSlither: '2026-12-16', hexslither: '2026-12-12', kenken: '2026-12-11', hitori: '2026-12-11',
  threeStoryOmok: '2026-12-11', nurikabe: '2026-12-11', mysterySign: '2026-12-05',
};
const NEW_MS = 14 * 86_400_000;
const releasedAt = (id: GameId) => { const d = RELEASED[id]; return d ? Date.parse(`${d}T00:00:00+09:00`) : NaN; };

/** Released in the last 14 days. `now` is useNow(): 0 (the server, hydration) answers false, so a stored page never shows an old NEW. */
export const isNewGame = (id: GameId, now: number) => { const at = releasedAt(id); return now > 0 && now >= at && now - at < NEW_MS; };
/** '12/24' for a new game's card. */
export const releaseDay = (id: GameId) => { const d = RELEASED[id]; return d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8))}` : ''; };
/** Newest first. Before the clock is known (now = 0, the server HTML): as of the newest game's own day. */
export const newGames = (games: readonly CatalogGame[], now: number) => {
  const at = now || Math.max(...Object.keys(RELEASED).map((id) => releasedAt(id as GameId)));
  return games.filter((g) => isNewGame(g.id, at)).sort((a, b) => releasedAt(b.id) - releasedAt(a.id));
};

/** 산타의 빙판 배달 deals maps until the end of 2026 (KST); after that the daily row and the shelves drop it. */
export const ICE_SEASON_END = Date.parse('2027-01-01T00:00:00+09:00');

/**
 * 지금 많이 하는 게임 before (or without) home_board(): the order of the last three full days when this was written (12/25–12/27).
 * The live order comes from the database (home_chart, refreshed every hour).
 */
const FALLBACK_CHART: readonly GameId[] = ['fogSlither', 'slitherlink', 'colorlink', 'starbattle', 'nonogram', 'threeDoors', 'hiddenWord', 'hiddenWordPlus', 'wallgo2', 'colorLinkDuel', 'parking', 'hexslither', 'lightup', 'russianJanggi', 'janggi', 'wallgo', 'hitStay', 'heavy13', 'puzzleSnug', 'blackWhite'];

const CATALOG_ID = new Map(Object.entries(STATS_ID).map(([id, stats]) => [stats as string, id as GameId]));
/** The games of a page in play order: the chart's first, then the rest in catalogue order. */
export function byChart(games: readonly CatalogGame[], chart: readonly string[] | undefined): CatalogGame[] {
  const ids = chart?.length ? chart.map((s) => CATALOG_ID.get(s)).filter((id): id is GameId => !!id) : FALLBACK_CHART;
  const at = new Map(ids.map((id, i) => [id, i]));
  return games.map((g, i) => ({ g, k: at.get(g.id) ?? 1000 + i })).sort((a, b) => a.k - b.k).map((x) => x.g);
}

/** home_board()'s `tops` (by stats id) by catalog id. */
export function topsByGame<T>(tops: Record<string, T> | undefined): Map<GameId, T> {
  const out = new Map<GameId, T>();
  for (const [stats, top] of Object.entries(tops ?? {})) { const id = CATALOG_ID.get(stats); if (id) out.set(id, top); }
  return out;
}

/** The last live order this page has seen, for a list that must not reorder under a finger: the phone menu keeps the order it opened with. */
let lastChart: readonly string[] | undefined;
export const rememberChart = (chart: readonly string[]) => { lastChart = chart; };
export const knownChart = () => lastChart;

/** 바로 한 판: where 혼자 풀기 and AI와 대전 lead. Fixed, so the target never changes under a finger. */
export const QUICK: { solo: CatalogGame; ai: CatalogGame } = {
  solo: GAMES.find((g) => g.id === 'slitherlink') ?? GAMES[0],
  ai: GAMES.find((g) => g.id === 'wallgo2') ?? GAMES[0],
};

/** The header's 게임 찾기 asks the home to open its search (HomeToday listens): the header is on every page, the search is not. */
export const HOME_SEARCH_EVENT = 'puzzlthink:home-search';
export const openHomeSearch = () => { window.dispatchEvent(new Event(HOME_SEARCH_EVENT)); };
