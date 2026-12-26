// Shared by the /lab page (server) and its browser (LabBrowser, client): the slim article shape the page hands the
// client, the URL filter state, and date formatting. No imports from the registries here (client-safe).

export type LabCat = 'guides' | 'gameTheory' | 'devlog' | 'boardGames' | 'shows' | 'sudoku' | 'job';

/** One article as the client sees it (src/content/lab.ts LabArticle, trimmed: no lead, keywords folded into `q`). */
export type LabItem = {
  /** Unique key, '<category>:<slug>'. */
  k: string;
  c: LabCat;
  /** Series id, if the article belongs to one. */
  s?: string;
  /** Path without the locale prefix. */
  p: string;
  t: string;
  /** 'YYYY-MM-DD' or undefined. */
  d?: string;
  /** Minutes to read. */
  m?: number;
  /** Accent colour. */
  col: string;
  /** Site game ids (the game filter). */
  g: string[];
  /** 조회수 key, 'section/slug'. */
  v: string;
  /** Search text: title, series, games, keywords, lower case, no spaces. */
  q: string;
};

export type LabCatMeta = { id: LabCat; title: string; tag: string; desc: string; count: number; href: string; accent: string };
export type LabSeriesMeta = { id: string; c: LabCat; title: string; lead: string; href: string; n: number };
export type LabGameMeta = { id: string; name: string; n: number };

export type LabSort = 'new' | 'popular';
/** The list's filters, as kept in the URL (?c=devlog&s=devlog-ai&g=wallgo&q=…&sort=popular). */
export type LabFilter = { c: LabCat | null; s: string | null; g: string | null; q: string; sort: LabSort };

export const LAB_CATS: LabCat[] = ['devlog', 'guides', 'gameTheory', 'boardGames', 'shows', 'sudoku', 'job'];

/** Reads the filters from the URL's query (unknown values are dropped). */
export function parseLabFilter(sp: Record<string, string | string[] | undefined>): LabFilter {
  const one = (k: string) => { const v = sp[k]; return typeof v === 'string' ? v : Array.isArray(v) ? v[0] ?? '' : ''; };
  const c = one('c');
  const s = one('s');
  const g = one('g');
  return {
    c: (LAB_CATS as string[]).includes(c) ? (c as LabCat) : null,
    s: /^[a-z0-9-]{1,40}$/.test(s) ? s : null,
    g: /^[A-Za-z0-9]{1,40}$/.test(g) ? g : null,
    q: one('q').slice(0, 60),
    sort: one('sort') === 'popular' ? 'popular' : 'new',
  };
}

/** The query string for a filter state ('' when nothing is set). */
export function labQuery(f: LabFilter): string {
  const p = new URLSearchParams();
  if (f.c) p.set('c', f.c);
  if (f.s) p.set('s', f.s);
  if (f.g) p.set('g', f.g);
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.sort === 'popular') p.set('sort', 'popular');
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Search text for an item: lower case, spaces removed (데블스 플랜 3 and 데블스플랜3 match alike). */
export const searchText = (parts: (string | undefined)[]) => parts.filter(Boolean).join('|').toLowerCase().replace(/\s+/g, '');

export const labDate = (day: string | undefined) => (day ? day.replace(/-/g, '.') : '');
