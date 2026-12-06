// 게임 연구소 (/[locale]/lab): one card per content section, built from each section's own registry, so a new
// article shows up here (count and "latest") with no edit to this file. Server-only, like the registries it reads.
//
// Scheduled publishing (src/lib/publishAt.ts): only published articles are counted or listed. The /lab page renders
// per request, so a scheduled devlog / game-theory article joins the moment it goes live.
import { GUIDES, guideListings, guideLocale, guidePath } from '@/content/guides';
import { devlogArticles, devlogPath } from '@/content/devlog';
import { GT_PATH, articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { ARTICLES as WIKI_ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SECTION_PATH as SHOWS_PATH, SHOWS_WRITTEN, showPath } from '@/content/shows';
import { contentNow } from '@/lib/publishAt';

export const LAB_PATH = '/lab';

export type LabSectionId = 'guides' | 'gameTheory' | 'devlog' | 'boardGames' | 'shows' | 'sudoku';
export type LabItem = { title: string; path: string };
export type LabSection = {
  id: LabSectionId;
  /** The section's hub, without the locale. */
  path: string;
  /** Pages counted on the card (published only). */
  count: number;
  /** A second figure for sections with two levels (shows: game pages). */
  sub?: number;
  /** 2–3 newest or featured pages. */
  items: LabItem[];
};

/** Newest first by a 'YYYY-MM-DD' key; ties keep registry order. */
const newest = <T>(list: T[], day: (x: T) => string) =>
  list.map((x, i) => ({ x, i })).sort((a, b) => day(b.x).localeCompare(day(a.x)) || a.i - b.i).map(({ x }) => x);

/**
 * 스도쿠 연구소 (/lab/sudoku) is being built in another branch with its registry at src/content/sudoku-lab/index.ts.
 * TODO(sudoku-lab): once that registry is on main, import it here and return
 *   { id: 'sudoku', path: '/lab/sudoku', count: <published pages>, items: <2–3 newest> }
 * (respecting its publishAt, if it has one). Until then the card is left out of /lab: no dead link.
 */
function sudokuLabSection(): LabSection | null {
  return null;
}

/** Every card of /lab, in display order. Sections with nothing published are left out. */
export function labSections(locale: string, now: number = contentNow()): LabSection[] {
  const loc = guideLocale(locale); // 'ko' | 'en', the same key every registry uses
  const guides = guideListings(locale);
  const gt = gtArticles(now);
  const devlog = devlogArticles(now);
  const sections: (LabSection | null)[] = [
    {
      id: 'guides', path: '/guides', count: guides.length,
      items: newest(GUIDES, (g) => g.updated).slice(0, 3).map((g) => ({ title: g[loc].title, path: guidePath(g.game) })),
    },
    {
      id: 'gameTheory', path: GT_PATH, count: gt.length,
      items: newest(gt, (a) => a.publishAt ?? a.updated).slice(0, 3).map((a) => ({ title: a[loc].title, path: gtArticlePath(a.slug) })),
    },
    {
      id: 'devlog', path: '/devlog', count: devlog.length,
      items: newest(devlog, (a) => a.published).slice(0, 3).map((a) => ({ title: a[loc].title, path: devlogPath(a.slug) })),
    },
    {
      id: 'boardGames', path: WIKI_BASE, count: WIKI_ARTICLES.length,
      items: newest(WIKI_ARTICLES, (a) => a.updated).slice(0, 3).map((a) => ({ title: a[loc].title, path: wikiPath(a.slug) })),
    },
    {
      // Show overviews only: the per-game rule pages are noindex (they retell TV rules), so they are counted, not listed.
      id: 'shows', path: SHOWS_PATH, count: SHOWS_WRITTEN.length, sub: SHOWS_WRITTEN.reduce((n, s) => n + s.games.length, 0),
      items: SHOWS_WRITTEN.slice(0, 3).map((s) => ({ title: s[loc].name, path: showPath(s) })),
    },
    sudokuLabSection(),
  ];
  return sections.filter((s): s is LabSection => !!s && s.count > 0);
}
