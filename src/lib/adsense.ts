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
  /** A game page's intro, under the ranking card (above the key facts). */
  intro: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INTRO?.trim() || '',
  /** A game page's how-to-play (tutorial) section, under the steps. */
  howto: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOWTO?.trim() || '',
  /** Home page: a banner near the top, under the events (before the game list). */
  top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP?.trim() || '',
  /** Home page: a full-width row between the game cards (every three rows of cards). */
  feed: process.env.NEXT_PUBLIC_ADSENSE_SLOT_FEED?.trim() || '',
  /** Home page, desktop right rail (about 316px wide, sticks while scrolling). */
  rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RAIL?.trim() || '',
} as const;

export type AdPlacement = keyof typeof AD_SLOTS;
