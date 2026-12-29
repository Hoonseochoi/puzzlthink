// Small helpers for the site-wide widgets that live apart in the layout.
import { GAMES } from '@/lib/gameCatalog';

/**
 * A game's own pages (its board, rooms, guide), the 복기 of a finished game, and a 퍼즐의 탑 floor (the floor's game played
 * inside the tower, on the clock): the phone tab bar and the site popups stay out of these. On a floor the bar used to
 * cover the game's own bottom buttons (초이스 홀덤, Hit, Stay, 컬러 링크 대전). /wallgo-look tries out looks for 벽바둑.
 */
export const isGamePath = (pathname: string) => pathname === '/replay' || pathname === '/wallgo-look' || pathname.startsWith('/puzzle-tower/play/')
  || GAMES.some((g) => pathname === g.href || pathname.startsWith(`${g.href}/`));
