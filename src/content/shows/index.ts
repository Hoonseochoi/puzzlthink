// Registry of the 두뇌 서바이벌 게임 정리 section: every written show, newest first by release date.
// Adding a show = one folder under src/content/shows/ exporting a `Show`, plus one line in SHOW_LIST.
// Server-only: never import this from a client component.
import type { MatchKind, Show, ShowGame, ShowLocale, UpcomingShow } from './types';
import devilsPlan3 from './dp3';
import devilsPlan2 from './dp2';
import bloodyGameX from './bgx';
import deathGame2 from './dg2';
import deathGame1 from './dg1';
import bloodyGame3 from './bg3';
import timeHotel from './th';
import bloodyGame2 from './bg2';
import bloodyGame1 from './bg1';
import devilsPlan1 from './dp1';
import societyGame2 from './sg2';
import societyGame1 from './sg1';
import genius4 from './genius4';
import genius3 from './genius3';
import theGenius2 from './genius2';
import genius1 from './genius1';
import bettingOnFact from './bof';
import synchroGame from './synchro';
import universityWar1 from './uw/s1';
import universityWar2 from './uw/s2';
import universityWar3 from './uw/s3';
import geniusGameUk from './genius-uk';
import noExitGameRoom from './noexit';
import fourWishes from './wishes';
import lifesGame from './life';
import hexagonGame from './hexagon-game';
import jangDongMinGame from './upcoming/jang-dong-min-game';
import thePlayNoriWar from './upcoming/the-play-nori-war';

const SHOW_LIST: Show[] = [devilsPlan3, devilsPlan2, bloodyGameX, deathGame2, deathGame1, bloodyGame3, timeHotel, bloodyGame2, bloodyGame1, devilsPlan1, societyGame2, societyGame1, genius4, genius3, theGenius2, genius1, bettingOnFact, synchroGame, universityWar1, universityWar2, universityWar3, geniusGameUk, noExitGameRoom, fourWishes, lifesGame, hexagonGame];

/** Written shows, most recently released first. */
export const SHOWS_WRITTEN: Show[] = [...SHOW_LIST].sort((a, b) => b.aired.start.localeCompare(a.aired.start));

export const SECTION_PATH = '/survival-games';
export const showPath = (show: Show) => `${SECTION_PATH}/${show.slug}`;
export const gamePath = (show: Show, game: ShowGame) => `${SECTION_PATH}/${show.slug}/${game.slug}`;
export const showLocale = (locale: string): ShowLocale => (locale === 'en' ? 'en' : 'ko');

export const showBySlug = (slug: string) => SHOWS_WRITTEN.find((s) => s.slug === slug) ?? null;

/**
 * Announced shows not yet released (src/content/shows/upcoming): one page each at /survival-games/<slug>, with reported
 * facts and games to try instead of a game list. Soonest premiere first; a show without a date goes last. When a show
 * airs and its games are written up, it moves to SHOW_LIST under the same slug.
 */
export const SHOWS_UPCOMING: UpcomingShow[] = [thePlayNoriWar, jangDongMinGame];
export const upcomingPath = (show: UpcomingShow) => `${SECTION_PATH}/${show.slug}`;
export const upcomingBySlug = (slug: string) => SHOWS_UPCOMING.find((s) => s.slug === slug) ?? null;
export const gameBySlugs = (showSlug: string, gameSlug: string) => {
  const show = showBySlug(showSlug);
  const game = show?.games.find((g) => g.slug === gameSlug);
  return show && game ? { show, game } : null;
};

/** Every page of the section, without the locale, for the sitemap and llms.txt. */
export const SECTION_PATHS: string[] = [
  SECTION_PATH,
  ...SHOWS_UPCOMING.map(upcomingPath),
  ...SHOWS_WRITTEN.flatMap((show) => [showPath(show), ...show.games.map((game) => gamePath(show, game))]),
];

export const KIND_LABEL: Record<MatchKind, { ko: string; en: string }> = {
  main: { ko: '메인 매치', en: 'Main match' },
  prison: { ko: '감옥 매치', en: 'Prison match' },
  final: { ko: '결승', en: 'Final' },
  exile: { ko: '유배지 매치', en: 'Exile match' },
  mini: { ko: '미니게임', en: 'Mini-game' },
  death: { ko: '데스매치', en: 'Death match' },
  hidden: { ko: '히든 스테이지', en: 'Hidden stage' },
  money: { ko: '머니 챌린지', en: 'Money challenge' },
  opening: { ko: '오프닝 게임', en: 'Opening game' },
  casino: { ko: '유령 카지노', en: 'Ghost casino' },
  semi: { ko: '세미파이널', en: 'Semifinal' },
  revival: { ko: '리바이벌 매치', en: 'Revival match' },
  tournament: { ko: '토너먼트', en: 'Tournament' },
  duel: { ko: '1:1 매치', en: 'One-on-one match' },
  kairos: { ko: '카이로스 게임', en: 'Kairos game' },
  checkout: { ko: '체크아웃 게임', en: 'Checkout game' },
  prize: { ko: '상금 매치', en: 'Prize match' },
  selection: { ko: '에이스 선발전', en: 'Ace selection' },
  ace: { ko: '에이스 매치', en: 'Ace match' },
  benefit: { ko: '베네핏 매치', en: 'Benefit match' },
  winners: { ko: '위너스 매치', en: 'Winners’ match' },
};

/**
 * Shows this section will cover next, for the hub. Release dates checked against news reports (2026-11-26);
 * a show moves to SHOW_LIST once its pages are written.
 */
export const SHOWS_PLANNED: { name: { ko: string; en: string }; released: string; network: { ko: string; en: string } }[] = [];

/** The year a show was first released, for the hub's year groups. */
export const showYear = (show: Show) => Number(show.aired.start.slice(0, 4));

/** Written shows grouped by the year they were first released, newest year first (shows inside stay newest first). */
export const SHOWS_BY_YEAR: { year: number; shows: Show[] }[] = SHOWS_WRITTEN.reduce<{ year: number; shows: Show[] }[]>((groups, show) => {
  const year = showYear(show);
  const last = groups[groups.length - 1];
  if (last?.year === year) last.shows.push(show);
  else groups.push({ year, shows: [show] });
  return groups;
}, []);

/** How many of a show's games can be played on PUZZLTHINK. */
export const playableCount = (show: Show) => show.games.filter((g) => g.site).length;
