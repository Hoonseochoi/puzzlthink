// Schema for a 개발 노트 (developer notes) article: /[locale]/devlog/<slug>. One file per article in this folder
// exports a `DevlogArticle`; ./index.ts lists them. Sections reuse the guide block types (and their renderer,
// src/components/guide/GuideBlocks.tsx), so `**bold**` works in every text field.
//
// Truth rule: everything in these articles comes from the code, the git history or aggregate numbers from the
// database (always with the date they were taken). No invented anecdotes, dates, people or numbers.
// Articles with figures (charts, replays) are .tsx; client components may be used as figure nodes.
import type { GameId } from '@/lib/gameCatalog';
import type { GuideSection } from '@/content/guides/types';

export type DevlogLocale = 'ko' | 'en';

/** Hub grouping: behind-the-scenes stories told from the data, game AIs, site systems, the site's story (timeline), or
 * how top-ranked players solve (one post per player, from their own aggregated records; public nickname only), or why players
 * lose a game ('losing': one post per game, claims labelled as records, simulation or reading; shares only, no counts). */
export type DevlogCategory = 'making' | 'ai' | 'systems' | 'story' | 'players' | 'losing';

export type DevlogCopy = {
  meta: { title: string; description: string; keywords: string[] };
  /** The page's <h1>. */
  title: string;
  /** One line under the h1. */
  lead: string;
  /** Opening paragraphs, before the table of contents. */
  intro: string[];
  /** One or two lines for the hub card. */
  summary: string;
  sections: GuideSection[];
  /** "Where this comes from": files, commits and queries the article is built on. Rendered as the last section. */
  sources: string[];
};

export type DevlogArticle = {
  /** URL segment under /devlog. Must not contain a game route like "/wallgo" (the footer hides on those). */
  slug: string;
  category: DevlogCategory;
  /** Games the article is about; the first one sets the accent colour and the "play" link. */
  games: GameId[];
  /** The 「게임 해보러 가기」 block above the comments: these games (default: `games`), from the catalog. */
  play?: GameId[];
  /** Extra entries in that block: a page under a catalog game's route (e.g. slitherlink + '/region'). */
  playExtras?: { game: GameId; sub: string; ko: string; en: string }[];
  /** First published, 'YYYY-MM-DD'. For a scheduled article, the same day as publishAt. */
  published: string;
  /** Scheduled: hidden everywhere (lists, sitemap, its URL 404s) until 00:00 KST of this 'YYYY-MM-DD' (src/lib/publishAt.ts). */
  publishAt?: string;
  /** Last substantive revision, 'YYYY-MM-DD'. */
  updated: string;
  ko: DevlogCopy;
  en: DevlogCopy;
};
