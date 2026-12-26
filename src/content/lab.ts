// 게임 연구소 (/[locale]/lab), the magazine: every article PUZZLTHINK has written, read from each section's own
// registry and sorted into one set of categories and series. A new article joins the magazine (the list, its series,
// the 새 글 strip if it is new) with no edit here. Server-only, like the registries it reads; the page hands the
// client browser (src/components/lab/LabBrowser.tsx) a slim copy of each article (labItems).
//
// Scheduled publishing (src/lib/publishAt.ts): devlog and game-theory articles count only once live; /lab renders
// per request, so a scheduled article appears on its day.
import { GUIDES, guideLocale, guidePath } from '@/content/guides';
import { CUBE_ARTICLES, cubeArticlePath } from '@/content/cube';
import { LEGACY_GUIDES } from '@/content/guides/legacy';
import { DEVLOG_CATEGORIES, devlogArticles, devlogPath } from '@/content/devlog';
import { CATEGORIES as GT_CATEGORIES, GT_PATH, articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { ARTICLES as WIKI_ARTICLES, CATEGORIES as WIKI_CATEGORIES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SECTION_PATH as SHOWS_PATH, SHOWS_UPCOMING, SHOWS_WRITTEN, showPath, upcomingPath } from '@/content/shows';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { contentNow } from '@/lib/publishAt';
import { SUDOKU_LAB_PATH, labVariants, variantPath } from '@/content/sudoku-lab';
import { JOB_ARTICLES } from '@/content/job/articles';
import { JOB_PATH, readPath } from '@/content/job/paths';
import type { LabCat } from '@/components/lab/labShared';

export const LAB_PATH = '/lab';

type Loc = 'ko' | 'en';

/** The magazine's categories, in the order the front page shows them (개발 blog first, owner 12/22). */
export type LabCategoryId = LabCat;

export type LabArticle = {
  /** Unique across the magazine: '<category>:<slug>'. */
  key: string;
  category: LabCategoryId;
  /** Series within the category (e.g. 퍼즐의 게임이론, AI 상대 만들기), when the section groups its articles. */
  series?: { id: string; title: string; href: string };
  path: string;
  title: string;
  lead: string;
  /** 'YYYY-MM-DD': first published (devlog), live date (scheduled), otherwise the last revision. Undefined: no date. */
  date?: string;
  /** Minutes to read, from the article's own text (undefined for the old logic-puzzle guides, whose copy lives elsewhere). */
  minutes?: number;
  /** Accent for the row: the article's first game's colour, else the category's. */
  color: string;
  /** Site games the article is about (the game filter). */
  games: GameId[];
  /** The article's 조회수 key, 'section/slug' as ArticleViews counts it (src/lib/articleViews.ts). */
  views: string;
  /** Search words besides the title: the article's SEO keywords. */
  keywords: string[];
};


export type LabCategory = {
  id: LabCategoryId;
  /** The section's own hub, where "전체 보기" goes (the hubs are the category pages). */
  href: string;
  /** Articles published in the section (guides: every game with a guide, old logic-puzzle guides included). */
  count: number;
  /** A second figure where a section has two levels (shows: the per-game rule pages). */
  sub?: number;
  /** Newest first. */
  articles: LabArticle[];
};

// ── reading time ───────────────────────────────────────────────────────────────────────────────────────────────
// Every string in the article's copy (sections, intro, FAQ…), skipping SEO meta and source lists, and never walking
// into React figures. Korean reads at ~500 characters a minute, English at ~230 words. Cached per article: the text
// never changes between deploys, and this page renders per request (keeps CPU low on Workers).
const SKIP_KEYS = new Set(['meta', 'sources', 'refs', 'keywords', 'cta', 'disclaimer']);
function collect(v: unknown, out: string[]) {
  if (typeof v === 'string') { out.push(v); return; }
  if (!v || typeof v !== 'object') return;
  if ('$$typeof' in (v as object)) return; // a React element (figure)
  if (Array.isArray(v)) { for (const x of v) collect(x, out); return; }
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (!SKIP_KEYS.has(k)) collect(x, out);
}
const minutesCache = new Map<string, number>();
function readingMinutes(key: string, loc: Loc, copy: unknown): number {
  const id = `${loc}:${key}`;
  const hit = minutesCache.get(id);
  if (hit != null) return hit;
  const parts: string[] = [];
  collect(copy, parts);
  const text = parts.join(' ').replace(/\*\*|\[([^\]]*)\]\([^)]*\)/g, '$1');
  const n = loc === 'ko' ? text.replace(/\s/g, '').length / 500 : text.split(/\s+/).filter(Boolean).length / 230;
  const m = Math.max(1, Math.round(n));
  minutesCache.set(id, m);
  return m;
}

const gameColor = (id: string | undefined, fallback: string) => {
  const c = id ? GAMES.find((g) => g.id === id)?.color : undefined;
  return c && c !== '#2b2b31' ? c : fallback;
};

export const CATEGORY_ACCENT: Record<LabCategoryId, string> = {
  guides: '#ff6b4a', gameTheory: '#7c5cff', devlog: '#d99a12', boardGames: '#3b82f6', shows: '#e0283a', sudoku: '#12a594', job: '#e4572e',
};

/**
 * Newest first. Articles sharing a date are dealt out one series at a time (registry order inside each), so a row
 * of same-day articles mixes its series instead of showing six from the first one.
 */
function newest(list: LabArticle[]): LabArticle[] {
  const seen = new Map<string, number>();
  const ranked = list.map((x, i) => {
    const k = `${x.date ?? ''}|${x.series?.id ?? ''}`;
    const r = seen.get(k) ?? 0;
    seen.set(k, r + 1);
    return { x, i, r };
  });
  return ranked.sort((a, b) => (b.x.date ?? '').localeCompare(a.x.date ?? '') || a.r - b.r || a.i - b.i).map(({ x }) => x);
}

/** 스도쿠 연구소 (/lab/sudoku): one article per variant, from src/content/sudoku-lab (no scheduled publishing there). */
function sudokuCategory(loc: Loc): LabCategory | null {
  const articles = newest(labVariants().map((v): LabArticle => ({
    key: `sudoku:${v.slug}`, category: 'sudoku', path: variantPath(v.slug), title: v[loc].title, lead: v[loc].summary, date: v.updated,
    minutes: readingMinutes(`sudoku:${v.slug}`, loc, v[loc]), color: CATEGORY_ACCENT.sudoku,
    games: ['sudoku'], views: `lab-sudoku/${v.slug}`, keywords: v[loc].meta.keywords,
  })));
  return { id: 'sudoku', href: SUDOKU_LAB_PATH, count: articles.length, articles };
}

/** 취업띵크 (/job): its reading room, on the Korean lab only (the section has no English pages). */
function jobCategory(loc: Loc): LabCategory | null {
  if (loc !== 'ko') return null;
  const articles = newest(JOB_ARTICLES.map((a): LabArticle => ({
    key: `job:${a.slug}`, category: 'job', path: readPath(a.slug), title: a.title, lead: a.summary, date: a.updated,
    minutes: readingMinutes(`job:${a.slug}`, loc, [a.intro, a.sections]), color: CATEGORY_ACCENT.job,
    games: [], views: `job/${a.slug}`, keywords: a.meta.keywords,
  })));
  return { id: 'job', href: JOB_PATH, count: articles.length, articles };
}

/** Every category of the magazine with its articles, newest first. Categories with nothing published are left out. */
export function labCategories(locale: string, now: number = contentNow()): LabCategory[] {
  const loc: Loc = guideLocale(locale);

  const viewSlug = (game: GameId) => GAMES.find((x) => x.id === game)?.href.slice(1) ?? game;
  const guides = newest([
    ...GUIDES.map((g): LabArticle => ({
      key: `guides:${g.game}`, category: 'guides', path: guidePath(g.game), title: g[loc].title, lead: g[loc].summary, date: g.updated,
      minutes: readingMinutes(`guides:${g.game}`, loc, g[loc]), color: gameColor(g.game, CATEGORY_ACCENT.guides),
      series: g.origin.kind === 'show' ? { id: 'guides-show', title: loc === 'ko' ? '서바이벌 예능 게임' : 'Show games', href: '/guides' }
        : g.origin.kind === 'original' ? { id: 'guides-original', title: 'PUZZLTHINK ORIGINAL', href: '/guides' }
          : { id: 'guides-classic', title: loc === 'ko' ? '전통·클래식' : 'Classics', href: '/guides' },
      games: [g.game], views: `guide/${viewSlug(g.game)}`, keywords: g[loc].meta.keywords,
    })),
    ...CUBE_ARTICLES.map((a): LabArticle => ({
      key: `guides:puzzle-cube-${a.slug}`, category: 'guides', path: cubeArticlePath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.updated,
      minutes: readingMinutes(`guides:puzzle-cube-${a.slug}`, loc, a[loc]), color: gameColor('puzzleCube', CATEGORY_ACCENT.guides),
      series: { id: 'guides-classic', title: loc === 'ko' ? '전통·클래식' : 'Classics', href: '/guides' },
      games: ['puzzleCube'], views: `guide/puzzle-cube-${a.slug}`, keywords: a[loc].meta.keywords,
    })),
    // The logic-puzzle guides written before src/content/guides (own routes, no revision date in the registry).
    ...LEGACY_GUIDES.filter((l) => !GUIDES.some((g) => g.game === l.game)).map((l): LabArticle => {
      const copy = l.copy(loc);
      return {
        key: `guides:${l.game}`, category: 'guides', path: l.path, title: copy.title, lead: copy.summary,
        color: gameColor(l.game, CATEGORY_ACCENT.guides), series: { id: 'guides-logic', title: loc === 'ko' ? '로직 퍼즐' : 'Logic puzzles', href: '/guides' },
        games: [l.game], views: `guide/${viewSlug(l.game)}`, keywords: [],
      };
    }),
  ]);

  const gt = newest(gtArticles(now).map((a): LabArticle => {
    const cat = GT_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `gt:${a.slug}`, category: 'gameTheory', path: gtArticlePath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.publishAt ?? a.updated,
      minutes: readingMinutes(`gt:${a.slug}`, loc, a[loc]), color: gameColor(a.games[0], CATEGORY_ACCENT.gameTheory),
      series: cat ? { id: `gt-${cat.id}`, title: cat[loc].title, href: `${GT_PATH}#${cat.id}` } : undefined,
      games: a.games, views: `game-theory/${a.slug}`, keywords: a[loc].meta.keywords,
    };
  }));

  const devlog = newest(devlogArticles(now).map((a): LabArticle => {
    const cat = DEVLOG_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `devlog:${a.slug}`, category: 'devlog', path: devlogPath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.published,
      minutes: readingMinutes(`devlog:${a.slug}`, loc, a[loc]), color: gameColor(a.games[0], CATEGORY_ACCENT.devlog),
      series: cat ? { id: `devlog-${cat.id}`, title: cat[loc], href: `/devlog#${cat.id}` } : undefined,
      games: a.games, views: `devlog/${a.slug}`, keywords: a[loc].meta.keywords,
    };
  }));

  const wiki = newest(WIKI_ARTICLES.map((a): LabArticle => {
    const cat = WIKI_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `wiki:${a.slug}`, category: 'boardGames', path: wikiPath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.updated,
      minutes: readingMinutes(`wiki:${a.slug}`, loc, a[loc]), color: cat?.accent ?? CATEGORY_ACCENT.boardGames,
      series: cat ? { id: `wiki-${cat.id}`, title: cat[loc].title, href: `${WIKI_BASE}#${cat.id}` } : undefined,
      games: a.games.map((x) => x.game), views: `board-games/${a.slug}`, keywords: a[loc].meta.keywords,
    };
  }));

  // Show overviews only: the per-game rule pages are noindex (they retell TV rules), so they are counted, not listed.
  const shows = [
    // Announced shows not yet aired (pre-release pages) first.
    ...SHOWS_UPCOMING.map((s): LabArticle => ({
      key: `shows:${s.slug}`, category: 'shows', path: upcomingPath(s), title: s[loc].name, lead: s[loc].summary, date: s.updated,
      minutes: readingMinutes(`shows:${s.slug}`, loc, s[loc]), color: s.color,
      series: { id: 'shows-upcoming', title: loc === 'ko' ? '방영 예정' : 'Coming up', href: SHOWS_PATH },
      games: [], views: `show/${s.slug}`, keywords: s[loc].meta.keywords,
    })),
    ...SHOWS_WRITTEN.map((s): LabArticle => ({
      key: `shows:${s.slug}`, category: 'shows', path: showPath(s), title: s[loc].name, lead: s[loc].summary, date: s.updated,
      minutes: readingMinutes(`shows:${s.slug}`, loc, s[loc]), color: s.color,
      games: [], views: `show/${s.slug}`, keywords: s[loc].meta.keywords,
    })),
  ];

  const list: (LabCategory | null)[] = [
    { id: 'devlog', href: '/devlog', count: devlog.length, articles: devlog },
    { id: 'guides', href: '/guides', count: guides.length, articles: guides },
    { id: 'gameTheory', href: GT_PATH, count: gt.length, articles: gt },
    { id: 'boardGames', href: WIKI_BASE, count: wiki.length, articles: wiki },
    { id: 'shows', href: SHOWS_PATH, count: shows.length, sub: SHOWS_WRITTEN.reduce((n, s) => n + s.games.length, 0), articles: shows },
    sudokuCategory(loc),
    jobCategory(loc),
  ];
  return list.filter((c): c is LabCategory => !!c && c.count > 0);
}

/**
 * 새 글: the newest articles of the sections that publish (dev blog, game theory) — their dates are first-publication
 * days; the other sections only carry revision dates, which would make an old guide look new.
 */
export function newestArticles(categories: LabCategory[], limit = 8): LabArticle[] {
  return newest(categories.flatMap((c) => c.articles).filter((a) => a.category === 'devlog' || a.category === 'gameTheory')).slice(0, limit);
}

/** Every article of the magazine in one list, newest first (undated last), for search and the 모든 글 list. */
export function allArticles(categories: LabCategory[]): LabArticle[] {
  return newest(categories.flatMap((c) => c.articles));
}

/**
 * Series worth following as a set, in this order on the lab front (only those with two or more live articles are
 * shown). Every other series still appears as a filter chip inside its category.
 */
export const SERIES_ORDER = ['gt-puzzles', 'devlog-ai', 'devlog-players', 'devlog-losing', 'devlog-making', 'gt-basics', 'devlog-systems', 'wiki-lineage', 'gt-cooperation', 'gt-information'];

const SERIES_LEAD: Record<string, { ko: string; en: string }> = Object.fromEntries([
  ...GT_CATEGORIES.map((c) => [`gt-${c.id}`, { ko: c.ko.lead, en: c.en.lead }]),
  ...DEVLOG_CATEGORIES.map((c) => [`devlog-${c.id}`, { ko: c.koLead, en: c.enLead }]),
  ...WIKI_CATEGORIES.map((c) => [`wiki-${c.id}`, { ko: c.ko.blurb, en: c.en.blurb }]),
]);

export type LabSeriesInfo = { id: string; category: LabCategoryId; title: string; lead: string; href: string; count: number };

/** Every series with a live article: SERIES_ORDER first, then the rest by size (the filter chips' order). */
export function labSeriesList(categories: LabCategory[], locale: string): LabSeriesInfo[] {
  const loc: Loc = guideLocale(locale);
  const map = new Map<string, LabSeriesInfo>();
  for (const a of categories.flatMap((c) => c.articles)) {
    if (!a.series) continue;
    const s = map.get(a.series.id);
    if (s) s.count++;
    else map.set(a.series.id, { id: a.series.id, category: a.category, title: a.series.title, lead: SERIES_LEAD[a.series.id]?.[loc] ?? '', href: a.series.href, count: 1 });
  }
  const rank = (id: string) => { const i = SERIES_ORDER.indexOf(id); return i < 0 ? SERIES_ORDER.length : i; };
  return [...map.values()].sort((x, y) => rank(x.id) - rank(y.id) || y.count - x.count);
}
