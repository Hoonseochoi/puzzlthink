import type { MetadataRoute } from 'next';
import { GAMES } from '@/lib/gameCatalog';
import { HELL_LIVE } from '@/lib/hell';
import { GUIDES, guideByGame, guidePath } from '@/content/guides';
import { CUBE_ARTICLES, cubeArticlePath } from '@/content/cube';
import { LEGACY_GUIDES } from '@/content/guides/legacy';
import { devlogArticles, devlogPath } from '@/content/devlog';
import { ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SECTION_PATH, SHOWS_UPCOMING, SHOWS_WRITTEN, showPath, upcomingPath } from '@/content/shows';
import { GT_PATH, articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { SUDOKU_LAB_PATH, labVariants, variantPath as labVariantPath } from '@/content/sudoku-lab';
import { JOB_ARTICLES } from '@/content/job/articles';
import { EXAMS } from '@/content/job/exams';
import { JOB_TYPES, setOf } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_PATH, JOB_UPDATED, MOCKS_PATH, SCHEDULE_PATH, examPath, mockPath, readPath, setPath } from '@/content/job/paths';
import { CHECKED as SCHEDULE_CHECKED } from '@/content/job/schedule';
import { lastChanged } from '@/lib/pageDates';

const BASE_URL = 'https://www.puzzlthink.com';
const locales = ['ko', 'en'] as const;
type Page = { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly'; /** Content date(s), 'YYYY-MM-DD'. */ updated?: Dated | Dated[]; /** No English page: listed once, without an English alternate. */ koOnly?: true };
/** A content file: its date, and the English copy's own date when that text was revised later. */
type Dated = { updated: string; en?: object };
// Built per request (sitemap.xml is not prerendered on this stack), so scheduled articles join on their publishAt day.
const pages = (): Page[] => [
  { path: '', priority: 1, changeFrequency: 'daily' },
  // Game pages come from the catalog, so a new game is listed automatically. Most of a game page's text is its guide's.
  ...GAMES.map((game) => ({ path: game.href, priority: 0.9, changeFrequency: 'weekly' as const, updated: guideByGame(game.id) ?? undefined })),
  { path: '/games', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/game-list', priority: 0.7, changeFrequency: 'weekly' },
  // 방송별 게임: every show's games by season, playable ones first (built from the show registry).
  { path: '/shows', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/originals', priority: 0.7, changeFrequency: 'weekly' },
  // 퍼즐 크라임: the series page of the mobile-web escape games (its episodes are game pages, listed from the catalog).
  { path: '/puzzle-crime', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/puzzle-tower', priority: 0.8, changeFrequency: 'daily' },
  // AI 헬모드: listed once a hell AI is live.
  ...(HELL_LIVE.length ? [{ path: '/hell', priority: 0.8, changeFrequency: 'daily' as const }] : []),
  { path: '/logic-puzzles', priority: 0.8, changeFrequency: 'weekly' },
  // 슬리더링크 대항전: the weekly region map.
  { path: '/region-war', priority: 0.7, changeFrequency: 'daily' },
  // 게임 연구소: the hub that gathers every reading section below.
  { path: '/lab', priority: 0.8, changeFrequency: 'weekly', updated: [...GUIDES, ...devlogArticles(), ...ARTICLES, ...gtArticles(), ...labVariants()] },
  // Guide pages: the hub, then every guide (the 8 logic-puzzle pages and each one registered in src/content/guides).
  { path: '/guides', priority: 0.8, changeFrequency: 'weekly', updated: GUIDES },
  ...LEGACY_GUIDES.map((g) => ({ path: g.path, priority: 0.7, changeFrequency: 'monthly' as const })),
  ...GUIDES.map((g) => ({ path: guidePath(g.game), priority: 0.7, changeFrequency: 'monthly' as const, updated: g })),
  // 퍼즐띵크 큐브's other columns (큐브 공식, 큐브 종류).
  ...CUBE_ARTICLES.map((a) => ({ path: cubeArticlePath(a.slug), priority: 0.7, changeFrequency: 'monthly' as const, updated: a })),
  // 개발 노트: the hub and every article in src/content/devlog.
  { path: '/devlog', priority: 0.6, changeFrequency: 'weekly', updated: devlogArticles() },
  ...devlogArticles().map((a) => ({ path: devlogPath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const, updated: a })),
  // 보드게임 백과: the hub, then every article in src/content/encyclopedia.
  { path: WIKI_BASE, priority: 0.8, changeFrequency: 'weekly', updated: ARTICLES },
  ...ARTICLES.map((a) => ({ path: wikiPath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const, updated: a })),
  // 두뇌 서바이벌 게임 정리: the hub and every show overview (src/content/shows). The per-game rule pages stay on the
  // site but are noindex,follow and left out here: they retell TV-show rules, so they are not original content for search.
  { path: SECTION_PATH, priority: 0.8, changeFrequency: 'monthly', updated: [...SHOWS_UPCOMING, ...SHOWS_WRITTEN] },
  // Announced shows not yet aired: pre-release pages, updated often until the show airs.
  ...SHOWS_UPCOMING.map((show) => ({ path: upcomingPath(show), priority: 0.8, changeFrequency: 'weekly' as const, updated: show })),
  ...SHOWS_WRITTEN.map((show) => ({ path: showPath(show), priority: 0.7, changeFrequency: 'monthly' as const, updated: show })),
  // 게임 이론 section: the hub, then every article in src/content/game-theory.
  { path: GT_PATH, priority: 0.7, changeFrequency: 'weekly', updated: gtArticles() },
  ...gtArticles().map((a) => ({ path: gtArticlePath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const, updated: a })),
  // 스도쿠 연구소: the index and every variant page in src/content/sudoku-lab.
  { path: SUDOKU_LAB_PATH, priority: 0.7, changeFrequency: 'monthly', updated: labVariants() },
  ...labVariants().map((v) => ({ path: labVariantPath(v.slug), priority: 0.6, changeFrequency: 'monthly' as const, updated: v })),
  // 취업띵크: aptitude-test practice, mock exams, articles and the hiring calendar. Korean only; the print pages are noindex.
  ...[
    { path: JOB_PATH, priority: 0.8, updated: [{ updated: JOB_UPDATED }, ...JOB_ARTICLES] },
    ...EXAMS.map((e) => ({ path: examPath(e.id), priority: 0.8, updated: { updated: JOB_UPDATED } })),
    { path: `${JOB_PATH}/info`, priority: 0.7, updated: [{ updated: SCHEDULE_CHECKED }, ...JOB_ARTICLES] },
    { path: MOCKS_PATH, priority: 0.8, updated: { updated: JOB_UPDATED } },
    ...MOCKS.map((m) => ({ path: mockPath(m.id), priority: 0.8, updated: { updated: JOB_UPDATED } })),
    ...JOB_TYPES.map((t) => ({ path: setPath(setOf(t)), priority: 0.7, updated: { updated: JOB_UPDATED } })),
    { path: SCHEDULE_PATH, priority: 0.7, updated: { updated: SCHEDULE_CHECKED } },
    ...JOB_ARTICLES.map((a) => ({ path: readPath(a.slug), priority: 0.6, updated: { updated: a.updated } })),
  ].map((p) => ({ ...p, changeFrequency: 'monthly' as const, koOnly: true as const })),
  { path: '/records', priority: 0.5, changeFrequency: 'daily' },
  { path: '/icons', priority: 0.4, changeFrequency: 'daily' },
  // /ranking/<game> (nickname lists) is noindex,follow and not listed.
  { path: '/about', priority: 0.3, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/privacy-policy', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
];

const datesOf = (updated: Page['updated'], locale: string) => [updated ?? []].flat().flatMap((x) => {
  const own = locale === 'en' ? (x.en as { updated?: string } | undefined)?.updated : undefined;
  return own ? [x.updated, own] : [x.updated];
});

/** Every address in sitemap.xml. Reads every article on the site, so only src/app/sitemap.ts may import this, and only when asked. */
export function sitemapEntries(): MetadataRoute.Sitemap {
  return pages().flatMap(({ path, priority, changeFrequency, updated, koOnly }) => (koOnly ? (['ko'] as const) : locales).map((locale) => ({
    url: `${BASE_URL}/${locale}${path}`,
    // Only a date the page really changed on (src/lib/pageDates.ts); left out when none is known, never the request time.
    lastModified: lastChanged(path, locale, ...datesOf(updated, locale)),
    changeFrequency,
    priority: locale === 'ko' ? priority : Math.round(priority * 0.9 * 10) / 10,
    // Same hreflang set as the page <head> (src/lib/seo.ts): x-default is the English page.
    alternates: { languages: koOnly ? { ko: `${BASE_URL}/ko${path}` } : { ko: `${BASE_URL}/ko${path}`, en: `${BASE_URL}/en${path}`, 'x-default': `${BASE_URL}/en${path}` } },
  })));
}
