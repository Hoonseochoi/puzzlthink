// Schema for the 두뇌 서바이벌 게임 정리 section (/[locale]/survival-games). One file per show and one per game
// under src/content/shows/<show>/; src/content/shows/index.ts is the registry. Server-only (long copy).
//
// Text fields are plain strings; **double asterisks** mark bold, as in the guide pages (GuideBlocks renders both).
// Rules are written fresh from the facts of each game. Never paste or closely paraphrase a source's wording.
import type { GuideBlock } from '@/content/guides/types';
import type { GameId } from '@/lib/gameCatalog';
import type { ShowId } from '@/lib/seo';

export type ShowLocale = 'ko' | 'en';
export type Bi = { ko: string; en: string };

/** What part of a show a game was: main match, death/prison match, final, a side stage… */
export type MatchKind = 'main' | 'prison' | 'final' | 'exile' | 'mini' | 'death' | 'hidden' | 'money' | 'opening' | 'casino' | 'semi' | 'revival' | 'tournament' | 'duel' | 'kairos' | 'checkout' | 'prize' | 'selection' | 'ace' | 'benefit' | 'winners';

/** A reference at the bottom of a page. */
export type Source = { label: Bi; url?: string };

/** A real board game that shares the mechanic. */
export type SimilarGame = { name: string; players: string; alike: string; differs: string };

export type ShowGameCopy = {
  meta: { title: string; description: string; keywords: string[] };
  /** The page's <h1>. */
  title: string;
  /** The game's own name, as on air ("미스터리 거래소"). */
  name: string;
  /** One line under the h1. */
  lead: string;
  /** One line for the show page's game list. */
  summary: string;
  /** 인원·준비물 */
  setup: GuideBlock[];
  /** 진행 순서 */
  flow: GuideBlock[];
  /** 승리 조건 (and what the result meant on the show) */
  win: GuideBlock[];
  /** 예외 규칙 */
  exceptions: GuideBlock[];
  /** 승부를 가르는 지점: what the game tests, whether a dominant strategy exists. Our own reasoning. */
  analysis: GuideBlock[];
  /** How the PUZZLTHINK version differs from the broadcast rules (only for games the site has). */
  siteDiff?: GuideBlock[];
  similar: SimilarGame[];
  /** Shown above the references when the rules rest on one source, or when something could not be verified. */
  sourceNote?: string;
};

export type ShowGame = {
  /** URL slug inside the show ('mystery-stock-market'). */
  slug: string;
  kind: MatchKind;
  /** Day / round label shown in lists ("1일차", "결승 1회전"). */
  when: Bi;
  /** Episode numbers, when known ("1–2화"). */
  episode?: Bi;
  /** Playable PUZZLTHINK game, if the site has it. */
  site?: GameId;
  /** Similar games on this site (catalog ids). */
  related: GameId[];
  /** The same game's page on another show (a remake reusing it), linked near the top: { show slug, game slug }. */
  original?: { show: string; game: string }[];
  updated: string;
  sources: Source[];
  ko: ShowGameCopy;
  en: ShowGameCopy;
};

export type ShowCopy = {
  meta: { title: string; description: string; keywords: string[] };
  title: string;
  name: string;
  lead: string;
  intro: string[];
  /** One line for the hub card. */
  summary: string;
  /** Format: how a day runs, how players are eliminated, the final. Rendered as one section. */
  format: GuideBlock[];
  /** Optional extra sections after the game list (side stages, notes). */
  extra?: { id: string; title: string; blocks: GuideBlock[] }[];
  /** Optional FAQ after the extra sections, also sent as FAQPage JSON-LD. Plain text answers (no ** marks). */
  faq?: { q: string; a: string }[];
  disclaimer: string;
};

export type Show = {
  /** URL slug ('devils-plan-3'). */
  slug: string;
  /** The SHOWS entry in src/lib/seo.ts, when the site already attributes games to this show. */
  seo?: ShowId;
  /** Series key, to group seasons on the hub ('devils-plan'). */
  series: string;
  /** Short name for the hub's title and lists ('데블스플랜3'). */
  short: Bi;
  /** First and last release dates, 'YYYY-MM-DD'. The hub sorts by `start`, newest first. */
  aired: { start: string; end: string };
  network: Bi;
  episodes: number;
  color: string;
  /** Recent season: the pages carry a spoiler notice (results are never stated anyway). */
  spoiler: boolean;
  updated: string;
  /** Games in the order they were played on air. */
  games: ShowGame[];
  sources: Source[];
  ko: ShowCopy;
  en: ShowCopy;
};

// ── Upcoming shows ──────────────────────────────────────────────────────────────────────────────────────────────
// A show announced but not yet released: its games are unknown, so instead of a game list the page carries what has
// been reported (with sources), our own reading of it, and games on PUZZLTHINK tied to the show's people. Never an
// official page: no logos, key art or photos, and every page says it is an unofficial fan guide.

/** A game to try from an upcoming show's page. At least one of `site` and `page` is set. */
export type UpcomingPick = {
  /** Playable PUZZLTHINK game. */
  site?: GameId;
  /** The game's rule page in this section ({ show slug, game slug }); its on-air name is shown when there is one. */
  page?: { show: string; game: string };
  /** Where it was played, one line ("더 지니어스: 블랙가넷 · 10회전 데스매치"). Only verified facts. */
  tag: Bi;
  /** Why it is on the list, one or two sentences. */
  note: Bi;
};

export type UpcomingCopy = {
  meta: { title: string; description: string; keywords: string[] };
  /** The page's <h1>. */
  title: string;
  /** The show's name as announced ("장동민 게임 (가제)"). */
  name: string;
  lead: string;
  intro: string[];
  /** One line for the hub card. */
  summary: string;
  /** The "알려진 정보" table: [항목, 내용, 출처]. Only reported facts, each with where it was reported. */
  facts: string[][];
  /** Sections after the facts (our own reading, clearly marked as such where it is a guess). */
  sections: { id: string; title: string; lead?: string; blocks: GuideBlock[] }[];
  faq: { q: string; a: string }[];
  disclaimer: string;
};

export type UpcomingShow = {
  /** URL slug ('jang-dong-min-game'). */
  slug: string;
  short: Bi;
  /** Eyebrow line: network and release status ("MBC · 2027.01.06 첫 방송"). */
  status: Bi;
  /** Release year, for the hub. */
  year: number;
  /** Announced premiere date 'YYYY-MM-DD', when there is one. */
  premiere?: string;
  color: string;
  updated: string;
  pickGroups: { id: string; title: Bi; lead: Bi; picks: UpcomingPick[] }[];
  /** Slugs of game-theory columns about the show (scheduled ones stay hidden until their day). */
  columns: string[];
  sources: Source[];
  ko: UpcomingCopy;
  en: UpcomingCopy;
};
