// 게임 연구소 (/[locale]/lab), the magazine: every article PUZZLTHINK has written, read from each section's own
// registry and sorted into one set of categories and series. A new article joins the magazine (its row, its series,
// the cover if it is the newest) with no edit here. Server-only, like the registries it reads.
//
// Scheduled publishing (src/lib/publishAt.ts): devlog and game-theory articles count only once live; /lab renders
// per request, so a scheduled article appears on its day.
import { GUIDES, guideListings, guideLocale, guidePath } from '@/content/guides';
import { DEVLOG_CATEGORIES, devlogArticles, devlogPath } from '@/content/devlog';
import { CATEGORIES as GT_CATEGORIES, GT_PATH, articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { ARTICLES as WIKI_ARTICLES, CATEGORIES as WIKI_CATEGORIES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SECTION_PATH as SHOWS_PATH, SHOWS_UPCOMING, SHOWS_WRITTEN, showPath, upcomingPath } from '@/content/shows';
import { GAMES } from '@/lib/gameCatalog';
import { contentNow } from '@/lib/publishAt';
import { SUDOKU_LAB_PATH, labVariants, variantPath } from '@/content/sudoku-lab';

export const LAB_PATH = '/lab';

type Loc = 'ko' | 'en';
type Bi = { ko: string; en: string };

/** The magazine's categories, in the order the front page shows them. */
export type LabCategoryId = 'guides' | 'gameTheory' | 'devlog' | 'boardGames' | 'shows' | 'sudoku';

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
  /** Minutes to read, from the article's own text. */
  minutes: number;
  /** Accent for the card and cover: the article's first game's colour, else the category's. */
  color: string;
};

export type LabSeries = { id: string; category: LabCategoryId; title: string; lead: string; href: string; articles: LabArticle[] };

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
  guides: '#ff6b4a', gameTheory: '#7c5cff', devlog: '#d99a12', boardGames: '#3b82f6', shows: '#e0283a', sudoku: '#12a594',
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
  })));
  return { id: 'sudoku', href: SUDOKU_LAB_PATH, count: articles.length, articles };
}

/** Every category of the magazine with its articles, newest first. Categories with nothing published are left out. */
export function labCategories(locale: string, now: number = contentNow()): LabCategory[] {
  const loc: Loc = guideLocale(locale);

  const guides = newest(GUIDES.map((g): LabArticle => ({
    key: `guides:${g.game}`, category: 'guides', path: guidePath(g.game), title: g[loc].title, lead: g[loc].summary, date: g.updated,
    minutes: readingMinutes(`guides:${g.game}`, loc, g[loc]), color: gameColor(g.game, CATEGORY_ACCENT.guides),
    series: g.origin.kind === 'show' ? { id: 'guides-show', title: loc === 'ko' ? '서바이벌 예능 게임' : 'Show games', href: '/guides' }
      : g.origin.kind === 'original' ? { id: 'guides-original', title: 'PUZZLTHINK ORIGINAL', href: '/guides' }
        : { id: 'guides-classic', title: loc === 'ko' ? '전통·클래식' : 'Classics', href: '/guides' },
  })));

  const gt = newest(gtArticles(now).map((a): LabArticle => {
    const cat = GT_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `gt:${a.slug}`, category: 'gameTheory', path: gtArticlePath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.publishAt ?? a.updated,
      minutes: readingMinutes(`gt:${a.slug}`, loc, a[loc]), color: gameColor(a.games[0], CATEGORY_ACCENT.gameTheory),
      series: cat ? { id: `gt-${cat.id}`, title: cat[loc].title, href: `${GT_PATH}#${cat.id}` } : undefined,
    };
  }));

  const devlog = newest(devlogArticles(now).map((a): LabArticle => {
    const cat = DEVLOG_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `devlog:${a.slug}`, category: 'devlog', path: devlogPath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.published,
      minutes: readingMinutes(`devlog:${a.slug}`, loc, a[loc]), color: gameColor(a.games[0], CATEGORY_ACCENT.devlog),
      series: cat ? { id: `devlog-${cat.id}`, title: cat[loc], href: `/devlog#${cat.id}` } : undefined,
    };
  }));

  const wiki = newest(WIKI_ARTICLES.map((a): LabArticle => {
    const cat = WIKI_CATEGORIES.find((c) => c.id === a.category);
    return {
      key: `wiki:${a.slug}`, category: 'boardGames', path: wikiPath(a.slug), title: a[loc].title, lead: a[loc].summary, date: a.updated,
      minutes: readingMinutes(`wiki:${a.slug}`, loc, a[loc]), color: cat?.accent ?? CATEGORY_ACCENT.boardGames,
      series: cat ? { id: `wiki-${cat.id}`, title: cat[loc].title, href: `${WIKI_BASE}#${cat.id}` } : undefined,
    };
  }));

  // Show overviews only: the per-game rule pages are noindex (they retell TV rules), so they are counted, not listed.
  const shows = [
    // Announced shows not yet aired (pre-release pages) first.
    ...SHOWS_UPCOMING.map((s): LabArticle => ({
      key: `shows:${s.slug}`, category: 'shows', path: upcomingPath(s), title: s[loc].name, lead: s[loc].summary, date: s.updated,
      minutes: readingMinutes(`shows:${s.slug}`, loc, s[loc]), color: s.color,
    })),
    ...SHOWS_WRITTEN.map((s): LabArticle => ({
      key: `shows:${s.slug}`, category: 'shows', path: showPath(s), title: s[loc].name, lead: s[loc].summary, date: s.updated,
      minutes: readingMinutes(`shows:${s.slug}`, loc, s[loc]), color: s.color,
    })),
  ];

  const list: (LabCategory | null)[] = [
    { id: 'guides', href: '/guides', count: guideListings(locale).length, articles: guides },
    { id: 'gameTheory', href: GT_PATH, count: gt.length, articles: gt },
    { id: 'devlog', href: '/devlog', count: devlog.length, articles: devlog },
    { id: 'boardGames', href: WIKI_BASE, count: wiki.length, articles: wiki },
    { id: 'shows', href: SHOWS_PATH, count: shows.length, sub: SHOWS_WRITTEN.reduce((n, s) => n + s.games.length, 0), articles: shows },
    sudokuCategory(loc),
  ];
  return list.filter((c): c is LabCategory => !!c && c.count > 0);
}

/**
 * The cover story: FEATURED when it is set and live, otherwise the newest dated article among the sections that
 * publish on a schedule (game theory, dev notes). Set FEATURED to an article key ('gt:<slug>', 'devlog:<slug>', …)
 * to pin one.
 */
const FEATURED: string | null = null;
export function coverStory(categories: LabCategory[]): LabArticle | null {
  const all = categories.flatMap((c) => c.articles);
  const pinned = FEATURED ? all.find((a) => a.key === FEATURED) : undefined;
  if (pinned) return pinned;
  return newest(all.filter((a) => a.category === 'gameTheory' || a.category === 'devlog'))[0] ?? null;
}

/** Series worth following as a set, in this order (only those with two or more live articles are shown). */
const SERIES_ORDER = ['gt-puzzles', 'devlog-ai', 'devlog-making', 'gt-basics', 'devlog-systems', 'wiki-lineage', 'gt-cooperation', 'gt-information'];
const SERIES_LEAD: Record<string, Bi> = Object.fromEntries([
  ...GT_CATEGORIES.map((c) => [`gt-${c.id}`, { ko: c.ko.lead, en: c.en.lead }]),
  ...DEVLOG_CATEGORIES.map((c) => [`devlog-${c.id}`, { ko: c.koLead, en: c.enLead }]),
  ...WIKI_CATEGORIES.map((c) => [`wiki-${c.id}`, { ko: c.ko.blurb, en: c.en.blurb }]),
]);
export function labSeries(categories: LabCategory[], locale: string): LabSeries[] {
  const loc: Loc = guideLocale(locale);
  const all = categories.flatMap((c) => c.articles);
  return SERIES_ORDER.flatMap((id) => {
    const articles = all.filter((a) => a.series?.id === id);
    if (articles.length < 2) return [];
    const s = articles[0].series!;
    return [{ id, category: articles[0].category, title: s.title, lead: SERIES_LEAD[id]?.[loc] ?? '', href: s.href, articles }];
  });
}

/**
 * 처음이라면: a reading path for newcomers, from "what should I play" to how the site was built. Steps whose article
 * is not live (or was renamed) are skipped, so the path never shows a dead link.
 */
const PATH: { key: string; why: Bi }[] = [
  { key: 'wiki:what-to-play', why: { ko: '지금 상황에 맞는 게임부터 골라요.', en: 'Pick a game that fits the moment.' } },
  { key: 'guides:wallgo', why: { ko: '사이트의 대표 게임, 벽바둑을 제대로 두는 법.', en: 'Play Wallgo, our flagship game, properly.' } },
  { key: 'gt:nash-equilibrium', why: { ko: '모든 게임이론 글의 공통 언어.', en: 'The shared language of every game-theory article.' } },
  { key: 'gt:prisoners-dilemma', why: { ko: '협력과 배신, 서바이벌 예능의 단골 구도.', en: 'Cooperation and betrayal, the survival-show classic.' } },
  { key: 'gt:solving-black-white', why: { ko: '이론을 실제 게임에 적용해 끝까지 풀어 본 글.', en: 'The theory applied to a real game, solved to the end.' } },
  { key: 'devlog:story-timeline', why: { ko: '그리고 이 모든 게 어떻게 만들어졌는지.', en: 'And how all of this was built.' } },
];
export function readingPath(categories: LabCategory[], locale: string): { article: LabArticle; why: string }[] {
  const loc: Loc = guideLocale(locale);
  const all = categories.flatMap((c) => c.articles);
  return PATH.flatMap((p) => {
    const article = all.find((a) => a.key === p.key);
    return article ? [{ article, why: p.why[loc] }] : [];
  });
}
