/**
 * The seasons of the puzzle boards (슬리더링크, the seven logic puzzles with skins, their home tiles and link pictures).
 * Every season has an end: Christmas until 2027-01-01 00:00 KST, 은하 / Galaxy until 2027-02-01 00:00 KST, then the
 * everyday look. A season is only the default: a look the player picked is kept (slitherTheme.ts, boardSkin.ts).
 * Pure and safe on the server; the browser's side is useSeason.ts.
 */
export type SeasonId = 'christmas' | 'galaxy';

/** 2027-01-01 00:00 KST: Christmas ends, Galaxy begins. */
export const GALAXY_FROM = Date.UTC(2026, 11, 31, 15);
/** 2027-02-01 00:00 KST: the everyday look is the default again. */
export const GALAXY_UNTIL = Date.UTC(2027, 0, 31, 15);

export const seasonAt = (ms: number): SeasonId | null => (ms < GALAXY_FROM ? 'christmas' : ms < GALAXY_UNTIL ? 'galaxy' : null);

declare const __OG_BUILD__: string | undefined;
/**
 * When this build was made (stamped by vite.config.ts into the server and the browser code alike). The stored pages
 * show the season of this moment, and so must a browser while it hydrates them; it moves to its own clock right after.
 * No stamp in `next dev`: the everyday look.
 */
export const BUILT_AT = typeof __OG_BUILD__ === 'string' ? parseInt(__OG_BUILD__, 36) : GALAXY_UNTIL;
