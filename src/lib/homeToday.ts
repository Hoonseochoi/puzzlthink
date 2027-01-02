// The rebuilt home ("오늘 판", 2026-12-25): its switch, and the few facts it needs in code.
import type { CatalogGame, GameId } from './gameCatalog';
import { STATS_ID } from './openRooms';

/** The switch. false = the old home (HomeClient: HomeApp on phones, HomeWeb above), its header and its counter, as before. */
export const HOME_TODAY = true;

/** The day each game opened (KST). NEW lasts 14 days from it; a game not listed is older than that. A new game: add its line. */
const RELEASED: Partial<Record<GameId, string>> = {
  paintIt: '2027-01-01', puzzleStage: '2026-12-28', oxQuiz: '2026-12-28', puzzleHalf: '2026-12-27', puzzleCube: '2026-12-23', puzzleSnug: '2026-12-22', parking: '2026-12-19', threeDoors: '2026-12-18',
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

type HomeUpdate = { id: GameId; day: string; /** Its picture wears UPDATE and a border all over the home: redesign-size updates, or one the owner picks. */ mark?: boolean; ko: string; en: string };
/**
 * 업데이트된 게임: the home's row of games that changed in a way worth coming back for (a new look, AI or mode), newest first.
 * `day` is KST; an entry leaves by itself 14 days later. Not for new games (RELEASED has them; the owner may pick one) or for small fixes. One short
 * line each: what is different now. The full note stays in gameUpdates.ts.
 */
const UPDATED: readonly HomeUpdate[] = [
  // the owner asked for the 1/1 changes here; both games are still NEW: no mark, so their pictures keep NEW elsewhere
  { id: 'paintIt', day: '2027-01-01', ko: '산타의 빙판 배달이 은하 색칠 퍼즐로 바뀌었어요', en: 'Santa’s Ice Delivery is now a galaxy painting puzzle' },
  { id: 'puzzleStage', day: '2027-01-01', ko: '친구랑 1:1 대결이 열렸어요. 신곡 다섯 곡도!', en: '1:1 duels with a friend, plus five new songs' },
  { id: 'blindGomoku', day: '2026-12-31', mark: true, ko: '모든 돌이 같은 안대를! 새 판, 새\u00a0AI', en: 'Every stone blindfolded, a new board and AI' },
  { id: 'janggi', day: '2026-12-31', mark: true, ko: '매우 어려움 AI가 훨씬 단단해졌어요', en: 'A much sturdier Very Hard AI' },
  { id: 'threeStoryOmok', day: '2026-12-31', mark: true, ko: '더 세진 매우 어려움으로 헬모드에 합류', en: 'A stronger Very Hard, now in Hell Mode' },
  { id: 'flipOmok', day: '2026-12-31', mark: true, ko: '여러 수 앞을 읽는 새 어려움 AI', en: 'A new Hard AI that reads ahead' },
  { id: 'fogSlither', day: '2026-12-30', mark: true, ko: '9×9와 10×10 맵이 열렸어요. 종합 순위까지', en: '9×9 and 10×10 maps, plus an overall ranking' },
  { id: 'wallgo', day: '2026-12-30', mark: true, ko: '차지한 땅이 솟아올라요. 「1위\u00a0스타일」 AI도 등장', en: 'Your land rises, and a “No.\u00a01’s\u00a0style” AI joins' },
  { id: 'wallgo2', day: '2026-12-30', mark: true, ko: '새 디자인에서 「1위\u00a0스타일」 AI와 붙어 보세요', en: 'A new look and a “No.\u00a01’s\u00a0style” AI to beat' },
  { id: 'heavy13', day: '2026-12-25', ko: '큐브가 쿵 내려앉고, 넘치면 무너져요', en: 'Cubes drop, settle and tumble over' },
  { id: 'indianPoker', day: '2026-12-25', ko: '건 칩이 테이블 가운데에 쌓여요', en: 'Your bets pile up on a real-looking table' },
];
const updatedAt = (u: HomeUpdate) => Date.parse(`${u.day}T00:00:00+09:00`);
/** The updates of the last 14 days. Before the clock is known (now = 0, the server HTML): as of the newest one's day, like newGames. */
export const homeUpdates = (now: number) => { const at = now || Math.max(...UPDATED.map(updatedAt)); return UPDATED.filter((u) => at >= updatedAt(u) && at - updatedAt(u) < NEW_MS); };
/** Does this game's picture wear UPDATE now? False until the clock is known, like isNewGame. */
export const isUpdatedGame = (id: GameId, now: number) => now > 0 && homeUpdates(now).some((u) => u.id === id && u.mark);
/** '12/30' */
export const updateDay = (u: HomeUpdate) => `${Number(u.day.slice(5, 7))}/${Number(u.day.slice(8))}`;

/** The header's 게임 찾기 asks the home to open its search (HomeToday listens): the header is on every page, the search is not. */
export const HOME_SEARCH_EVENT = 'puzzlthink:home-search';
export const openHomeSearch = () => { window.dispatchEvent(new Event(HOME_SEARCH_EVENT)); };
