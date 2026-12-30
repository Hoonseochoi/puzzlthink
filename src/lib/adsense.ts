// AdSense publisher ID, e.g. "ca-pub-1234567890123456". Set NEXT_PUBLIC_ADSENSE_CLIENT in Vercel.
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || '';

// Ad unit slot IDs (AdSense → Ads → By ad unit → Display ads → the data-ad-slot number).
// A placement whose slot is empty renders nothing in production and a dashed placeholder in development.
export const AD_SLOTS = {
  /** Game-over / result panels (all games). */
  result: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULT?.trim() || '',
  /** Solo puzzle results (슬리더링크, logic puzzles, 히든 워드, 안개 슬리더, 명제 바둑): most of the site's plays end here. */
  puzzle: process.env.NEXT_PUBLIC_ADSENSE_SLOT_PUZZLE?.trim() || '',
  /** Between the game area and the guide/FAQ below it, and on content pages. */
  inline: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INLINE?.trim() || '',
  /** Home page (640px and wider): a wide unit under the game grid. */
  home: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME?.trim() || '',
  /** A game page's entry screen, under the ranking card, in its own zone between two rules (AdBand), and a
   *  friend/open room's waiting room (RoomLobbyAd). */
  intro: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INTRO?.trim() || '',
  /** Home page: a banner near the top, under the events (before the game list). */
  top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP?.trim() || '',
  /** Home page: a full-width row between the game cards (every three rows of cards). */
  feed: process.env.NEXT_PUBLIC_ADSENSE_SLOT_FEED?.trim() || '',
  /** Home page, desktop right rail (about 316px wide, sticks while scrolling). Only on windows where it sticks
   *  (.ad-sticky-xl); elsewhere it sat static at the foot of a long rail and was rarely reached. */
  rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RAIL?.trim() || '',
  /** In-article (native, fluid) unit between sections of long articles: guides, devlog, game theory, encyclopedia,
   *  survival-show pages and the guide part of game pages. */
  articleMid: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE_MID?.trim() || '',
  /** Multiplex (a grid of native ads) at the very end of an article, after its own related lists. */
  multiplex: process.env.NEXT_PUBLIC_ADSENSE_SLOT_MULTIPLEX?.trim() || '',
  /** Display unit on list pages: the game list, ranking pages, a show's game list, and the hubs (게임 설명, 오리지널,
   *  논리 퍼즐, 기록실, 헬, 퍼즐의 탑) through AdBand. */
  list: process.env.NEXT_PUBLIC_ADSENSE_SLOT_LIST?.trim() || '',
  /** Desktop only: a unit (300px or 160px wide) in the right margin of article, list and game entry pages, the tower
   *  and puzzle lobbies (SideStickyAd), and beside a game being played (PlayExtraAds); and the one unit on the mock exam screen, on phones too (job/ExamAd). AdSense unit
   *  pt-sticky-top. */
  stickySide: process.env.NEXT_PUBLIC_ADSENSE_SLOT_STICKY?.trim() || '',
  /** Small phone banners outside a game being played: a solo puzzle's lobby, under the 새로운 맵 start button
   *  (PuzzleLobbyAd), 퍼즐스테이지's album screen, and OX's answer card. It reuses AdSense unit pt-howto,
   *  which had no place since the how-to-play section's ad was taken off (12/21: almost never seen). */
  lobby: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOWTO?.trim() || '',
} as const;

export type AdPlacement = keyof typeof AD_SLOTS;

/** Units that are not plain display ads; each needs its own ad code (data-ad-format / data-ad-layout). */
export const AD_KIND: Partial<Record<AdPlacement, 'in-article' | 'multiplex'>> = {
  articleMid: 'in-article',
  multiplex: 'multiplex',
};
