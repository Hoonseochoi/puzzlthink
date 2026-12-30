// AI 헬모드 ('매우 어려움', difficulty id 'hell'): which games have it, how to start one, and the hell certificate.
import { GAMES, type CatalogGame, type GameId as CatalogId } from './gameCatalog';
import { CERT_GAMES } from './hardClear';
import type { GameId } from './stats';

export const HELL_CLEAR_EVENT = 'puzzlthink:hell-clear';
/** id/no are missing when the player is signed out (they get a number after signing in). */
export type HellClearDetail = { game: GameId; id?: string; no?: number; delayMs: number };

/** Records id (game_results.game) of each catalog game that has a hell AI. */
const STAT_ID: Partial<Record<CatalogId, GameId>> = { wallgo2: 'wallgo2', wallgo: 'wallgo', janggi: 'janggi', russianJanggi: 'russian_janggi', blindGomoku: 'blind_gomoku', colorLinkDuel: 'color_link_duel', threeStoryOmok: 'three_story_omok' };
/** Page order: 벽바둑 II, 벽바둑, 십이장기, 러시아장기, 블라인드 오목, 3층 오목 (in from 7W), 컬러 링크 (out from 7W). */
const ORDER: CatalogId[] = ['wallgo2', 'wallgo', 'janggi', 'russianJanggi', 'blindGomoku', 'threeStoryOmok', 'colorLinkDuel'];
/**
 * The last 블랙피스 week a game was in hell mode. From the next week it leaves the hell list, the black-piece board and
 * the ALL HELL mission (same rule as the SQL hell_game_on); its certificates, records and icons stay.
 * 러시아장기: out from 2W (owner 12/01). 컬러 링크: out from 7W, 2027-01-06 00:00 KST (owner 12/30).
 */
const HELL_LAST_WEEK: Partial<Record<CatalogId, number>> = { russianJanggi: 1, colorLinkDuel: 6 };
/**
 * The first 블랙피스 week of a game that joined later (the others: from launch). Same rule as the SQL hell_game_on:
 * a win from before it is no black piece and no certificate.
 * 3층 오목: in from 7W, 2027-01-06 00:00 KST; its 매우 어려움 level itself has been there since 12/11.
 */
const HELL_FIRST_WEEK: Partial<Record<CatalogId, number>> = { threeStoryOmok: 7 };

export type HellGame = CatalogGame & { hell: NonNullable<CatalogGame['hell']>; stat: GameId };
/** Every game that has ever had a hell AI (for certificates and labels). For the games in hell mode now, use hellGames(). */
export const HELL_GAMES: HellGame[] = ORDER
  .map((id) => GAMES.find((g) => g.id === id))
  .filter((g): g is CatalogGame & { hell: NonNullable<CatalogGame['hell']> } => !!g?.hell)
  .map((g) => ({ ...g, stat: STAT_ID[g.id]! }));
/** Games whose hell AI is on main (the only ones any link may point at). */
export const HELL_LIVE = HELL_GAMES.filter((g) => g.hell.live);
const inWeek = (id: CatalogId, week: number) => (HELL_FIRST_WEEK[id] ?? 1) <= week && week <= (HELL_LAST_WEEK[id] ?? Infinity);
/** The games in hell mode at a moment (the hell page, the board, the mission, the home tags): HELL_GAMES without the retired and the coming ones. */
export const hellGames = (at = Date.now()) => HELL_GAMES.filter((g) => inWeek(g.id, hellWeekOf(at)));
/** Has this game left hell mode at a moment? Then its 매우 어려움 is not offered any more (a game already under way plays on). */
export const hellRetired = (id: CatalogId, at = Date.now()) => (HELL_LAST_WEEK[id] ?? Infinity) < hellWeekOf(at);
/** Games that join, or leave, hell mode when the running week ends (the hell page says so ahead of time). */
export const hellNextWeek = (at = Date.now()) => {
  const week = hellWeekOf(at);
  return { week: week + 1, from: hellWeekEnds(week), joins: HELL_GAMES.filter((g) => HELL_FIRST_WEEK[g.id] === week + 1), leaves: HELL_GAMES.filter((g) => HELL_LAST_WEEK[g.id] === week) };
};
/** "벽바둑 II·벽바둑·…" / "Wallgo II, Wallgo and …": the hell games' names in one line. */
export const hellGameList = (names: string[], locale: string) =>
  locale === 'en' && names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(locale === 'en' ? ', ' : '·');
/** Is this catalog game in hell mode (and live) at a moment? */
export const isHellNow = (id: CatalogId, at = Date.now()) => hellGames(at).some((g) => g.id === id && g.hell.live);

/**
 * "HELL UPDATE" tags: a game whose 매우 어려움 AI just got stronger, tagged on the hell page and the home game lists
 * until `until` (ms), after which the tag drops off by itself.
 */
const HELL_UPDATES: Partial<Record<CatalogId, { until: number }>> = {
  janggi: { until: Date.parse('2027-01-13T00:00:00+09:00') },
  threeStoryOmok: { until: Date.parse('2027-01-13T00:00:00+09:00') },
};
/** Does this game carry the "HELL UPDATE" tag at a moment (pass a real time: 0 means not known yet, no tag)? */
export const hellUpdated = (id: CatalogId, at: number) => at > 0 && at < (HELL_UPDATES[id]?.until ?? 0) && isHellNow(id, at);

/**
 * Start link for a hell game: `?difficulty=hell` (after the game's own query, e.g. `mode=two`) plus `#play`,
 * which makes the game page skip its start screen. Each game reads `difficulty=hell` on load.
 */
export const hellHref = (g: HellGame) => `${g.href}?${g.hell.query ? `${g.hell.query}&` : ''}difficulty=hell#play`;

/** "벽바둑 AI 매우 어려움" / "Wallgo · Very Hard AI". */
export function hellLabel(game: GameId, locale: string) {
  const g = CERT_GAMES[game];
  return locale === 'en' ? `${g.en} · Very Hard AI` : `${g.ko} AI 매우 어려움`;
}

/** A win that earns black pieces and the hell certificate (same rule as the SQL function is_hell_clear). */
export function isHellClear(game: GameId, mode: string, result: string, detail: Record<string, unknown>) {
  if (result !== 'win' || mode !== 'ai') return false;
  if ((detail.difficulty ?? detail.level) !== 'hell') return false;
  if (!hellGames().some((g) => g.stat === game)) return false;
  return (game !== 'wallgo' && game !== 'wallgo2') || Number(detail.players) === 2;
}

/** Hell certificate ids start with 'h' (hard ones are 12 hex digits). */
export const isHellCertId = (id: string) => /^h[0-9a-f]{12}$/.test(id);

export type BlackPieceRow = { rank: number; nickname: string; avatar_url: string | null; pieces: number; per_game: Partial<Record<GameId, number>>; last_win: string; is_me: boolean | null; prev_rank: number | null; /** all-time board only: week → black pieces earned that week */ per_week?: Record<string, number> };

/**
 * 블랙피스 경쟁전 runs in 7-day weeks (same as the SQL hell_week_of): 1W = launch → 2026-12-02 00:00 KST,
 * then a new week every 7 days. A finished week's top three get the hell-mode icons (h{week}-{place}).
 */
const HELL_WEEK2_START = Date.parse('2026-12-02T00:00:00+09:00');
const DAY = 86_400_000;
export const hellWeekOf = (at = Date.now()) => (at < HELL_WEEK2_START ? 1 : 2 + Math.floor((at - HELL_WEEK2_START) / (7 * DAY)));
/** First and last day (KST, ms at that day's 00:00) of a hell week; week 1's first day is launch day, 11/24. */
export const hellWeekDays = (week: number) => ({
  first: week <= 1 ? Date.parse('2026-11-24T00:00:00+09:00') : HELL_WEEK2_START + (week - 2) * 7 * DAY,
  last: HELL_WEEK2_START + (week - 1) * 7 * DAY - DAY,
});
/** When a hell week ends (ms): the next week's first moment, 00:00 KST on a Wednesday. */
export const hellWeekEnds = (week: number) => HELL_WEEK2_START + (Math.max(week, 1) - 1) * 7 * DAY;
/** "12/1(화)" / "Tue 12/1", in KST. */
export function kstDay(ms: number, locale: string) {
  const d = new Date(ms + 9 * 3_600_000);
  const md = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
  const wd = d.getUTCDay();
  return locale === 'en' ? `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd]} ${md}` : `${md}(${'일월화수목금토'[wd]})`;
}
