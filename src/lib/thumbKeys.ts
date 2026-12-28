// Which preview picture a page gets, worked out from its path alone (no content imports: src/lib/seo.ts uses this on
// every page). A key is `<kind>~<slug>`; /api/thumb/<locale>/<ratio>/<key> draws it (src/lib/thumbs.tsx), checks
// that the slug exists, and keeps the PNG in the edge cache.

const ORIGIN = 'https://www.puzzlthink.com';

/** Bump when the pictures change, so chat apps and search fetch the new ones instead of their copies. */
export const THUMB_VERSION = 2;

/** Game routes with their own card (each has an opengraph-image.tsx that exports `render`). */
export const GAME_THUMBS = [
  '2048', 'binairo', 'black-white-2', 'black-white', 'blind-gomoku', 'block-stack', 'card-janggi', 'choice-holdem', 'color-link-duel',
  'color-link', 'equation-signal', 'equation-tower', 'flip-omok', 'fog-slither', 'four-three', 'gold-silver-bronze', 'gradation',
  'gyulhap', 'heavy13', 'hell', 'hex-slitherlink', 'hexagon', 'hidden-word-liar', 'hidden-word-plus', 'hidden-word', 'hit-stay',
  'hitori', 'indian-poker', 'janggi', 'kakuro', 'kenken', 'laser-janggi', 'light-up', 'magic-square', 'masyu', 'mine-of-oblivion', 'monorail', 'parking', 'ice-delivery', 'ox-quiz', 'puzzle-half', 'puzzle-cube', 'puzzle-snug',
  'mystery-sign', 'nemo-count', 'nine-mens-morris', 'nonogram', 'nurikabe', 'one-stroke', 'piggy-bank', 'play', 'point-omok',
  'proposition-go', 'russian-janggi', 'russian-roulette', 'slitherlink', 'sniper-holdem', 'star-battle', 'three-doors', 'three-story-omok',
  'time-auction', 'two-sided-poker', 'wallgo-2', 'wallgo',
] as const;
const GAME_SET: ReadonlySet<string> = new Set(GAME_THUMBS);

/** Hub pages with a picture of their own; any other page (about, terms…) gets the home picture. */
export const HUB_THUMBS = ['guides', 'logic-puzzles', 'game-list', 'games', 'shows', 'originals', 'records', 'game-theory', 'devlog', 'board-games', 'survival-games', 'lab', 'sudoku-lab', 'recap', 'job'] as const;
const HUB_SET: ReadonlySet<string> = new Set(HUB_THUMBS);

/** The picture key of a page path such as '/wallgo', '/wallgo/guide' or '/game-theory/nash-equilibrium'. */
export function thumbKeyForPath(path: string): string {
  const [a, b, c] = path.split(/[/?#]/).filter(Boolean);
  if (!a) return 'site~home';
  if (a === 'puzzle-cube' && (b === 'guide' || b === 'formulas' || b === 'kinds')) return `cube~${b}`;
  if (GAME_SET.has(a)) return b === 'guide' ? `guide~${a}` : `game~${a}`;
  if (a === 'game-theory' && b) return `gt~${b}`;
  if (a === 'devlog' && b) return `devlog~${b}`;
  if (a === 'board-games' && b) return `wiki~${b}`;
  if (a === 'survival-games' && b) return c ? `showgame~${b}.${c}` : `show~${b}`;
  if (a === 'lab' && b === 'sudoku') return c ? `sudoku~${c}` : 'hub~sudoku-lab';
  if (a === 'job' && b) return c ? `job~${b}.${c}` : `job~${b}`;
  if (HUB_SET.has(a)) return `hub~${a}`;
  return 'site~home';
}

export const THUMB_RATIOS_LD = ['1x1', '4x3', '16x9'] as const;

export const thumbUrl = (locale: string, ratio: string, key: string) => `${ORIGIN}/api/thumb/${locale === 'en' ? 'en' : 'ko'}/${ratio}/${key}?v=${THUMB_VERSION}`;

/** 퍼즐 크라임 pages keep the series' painted key art (never a drawing that could hint at a case). */
const CRIME_PAGES: ReadonlySet<string> = new Set(['puzzle-crime', 'missing-study', 'puzzle-mansion', 'sleepless', 'puzzle-contest']);
export const CRIME_ART = `${ORIGIN}/puzzle-crime/og.jpg`;
const crimePage = (path: string) => path.split(/[/?#]/).filter(Boolean)[0] ?? '';
const isCrime = (path: string) => CRIME_PAGES.has(crimePage(path));
/** EP.2 plays in English, so its English page has a picture in English. */
const crimeArt = (locale: string, path: string) => (locale === 'en' && crimePage(path) === 'puzzle-mansion' ? `${ORIGIN}/puzzle-mansion/og-en.jpg` : CRIME_ART);

/** 지역대전's picture: the war's map with its eight games (made from RegionArt), with the 2027 sky until that season is over (2027-01-04 00:00 KST; the next deploy after it takes the plain one). */
const regionArt = (locale: string) => `${ORIGIN}/region-war/og-${Date.now() < Date.UTC(2027, 0, 3, 15) ? 'ny27-' : ''}${locale === 'en' ? 'en' : 'ko'}.jpg`;
/** 퍼즐스테이지 (the game and its guide): one picture baked by scripts/stage/og.mjs, never drawn per request. */
const STAGE_ART = `${ORIGIN}/puzzle-stage/stage-og.jpg`;
const ownArt = (locale: string, path: string) => (/^\/?puzzle-stage(\/|$)/.test(path) ? STAGE_ART : isCrime(path) ? crimeArt(locale, path) : /^\/?region-war\/?$/.test(path) ? regionArt(locale) : null);

/** A page's og:image (1200×630). */
export const ogImageUrl = (locale: string, path: string) => ownArt(locale, path) ?? thumbUrl(locale, 'og', thumbKeyForPath(path));

/** The JSON-LD `image` list of a page: the same picture at 1:1, 4:3 and 16:9 (what Google asks for). */
export const thumbImages = (locale: string, path: string) => ((own) => (own ? [own] : THUMB_RATIOS_LD.map((r) => thumbUrl(locale, r, thumbKeyForPath(path)))))(ownArt(locale, path));
