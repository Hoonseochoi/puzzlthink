// Small helpers for the site-wide widgets that live apart in the layout.
import { GAMES } from '@/lib/gameCatalog';

/** A game's own pages (its board, rooms, guide): the phone tab bar and the site popups stay out of these. */
export const isGamePath = (pathname: string) => GAMES.some((g) => pathname === g.href || pathname.startsWith(`${g.href}/`));
