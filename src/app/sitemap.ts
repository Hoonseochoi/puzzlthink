import type { MetadataRoute } from 'next';
import { GAMES } from '@/lib/gameCatalog';
import { gameFromSlug } from '@/lib/rankings';
import { HELL_LIVE } from '@/lib/hell';
import { GUIDES, guidePath } from '@/content/guides';
import { LEGACY_GUIDES } from '@/content/guides/legacy';
import { DEVLOG, devlogPath } from '@/content/devlog';
import { ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SECTION_PATHS } from '@/content/shows';
import { ARTICLES as GT_ARTICLES, GT_PATH, articlePath as gtArticlePath } from '@/content/game-theory';

const BASE_URL = 'https://www.puzzlthink.com';
const locales = ['ko', 'en'] as const;
// Game pages come from the catalog, so a new game is listed automatically.
const GAME_PATHS: string[] = GAMES.map((game) => game.href);
const PAGES: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  ...GAME_PATHS.map((path) => ({ path, priority: 0.9, changeFrequency: 'weekly' as const })),
  { path: '/games', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/game-list', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/originals', priority: 0.7, changeFrequency: 'weekly' },
  // 퍼즐 크라임: the series page of the mobile-web escape games (its episodes are game pages, listed from the catalog).
  { path: '/puzzle-crime', priority: 0.8, changeFrequency: 'weekly' },
  // AI 헬모드: listed once a hell AI is live.
  ...(HELL_LIVE.length ? [{ path: '/hell', priority: 0.8, changeFrequency: 'daily' as const }] : []),
  { path: '/logic-puzzles', priority: 0.8, changeFrequency: 'weekly' },
  // 슬리더링크 지역전: the weekly region map.
  { path: '/slitherlink/region', priority: 0.7, changeFrequency: 'daily' },
  // Guide pages: the hub, then every guide (the 8 logic-puzzle pages and each one registered in src/content/guides).
  { path: '/guides', priority: 0.8, changeFrequency: 'weekly' },
  ...[...LEGACY_GUIDES.map((g) => g.path), ...GUIDES.map((g) => guidePath(g.game))].map((path) => ({ path, priority: 0.7, changeFrequency: 'monthly' as const })),
  // 개발 노트: the hub and every article in src/content/devlog.
  { path: '/devlog', priority: 0.6, changeFrequency: 'weekly' },
  ...DEVLOG.map((a) => ({ path: devlogPath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const })),
  // 보드게임 백과: the hub, then every article in src/content/encyclopedia.
  { path: WIKI_BASE, priority: 0.8, changeFrequency: 'weekly' },
  ...ARTICLES.map((a) => ({ path: wikiPath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const })),
  // 두뇌 서바이벌 게임 정리: the hub, every show and every game page (src/content/shows).
  ...SECTION_PATHS.map((path, i) => ({ path, priority: i === 0 ? 0.8 : 0.7, changeFrequency: 'monthly' as const })),
  // 게임 이론 section: the hub, then every article in src/content/game-theory.
  { path: GT_PATH, priority: 0.7, changeFrequency: 'weekly' },
  ...GT_ARTICLES.map((a) => ({ path: gtArticlePath(a.slug), priority: 0.6, changeFrequency: 'monthly' as const })),
  { path: '/records', priority: 0.5, changeFrequency: 'daily' },
  { path: '/icons', priority: 0.4, changeFrequency: 'daily' },
  ...GAME_PATHS.map((path) => (path === '/play' ? 'sudoku' : path.slice(1))).filter((slug) => gameFromSlug(slug)).map((slug) => ({ path: `/ranking/${slug}`, priority: 0.6, changeFrequency: 'daily' as const })),
  { path: '/about', priority: 0.3, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/privacy-policy', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(); // the site is rebuilt on every deploy
  return PAGES.flatMap(({ path, priority, changeFrequency }) => locales.map((locale) => ({
    url: `${BASE_URL}/${locale}${path}`,
    lastModified,
    changeFrequency,
    priority: locale === 'ko' ? priority : Math.round(priority * 0.9 * 10) / 10,
    alternates: { languages: { ko: `${BASE_URL}/ko${path}`, en: `${BASE_URL}/en${path}`, 'x-default': `${BASE_URL}/ko${path}` } },
  })));
}
