// The games this browser played last (paths, newest first): 최근 플레이 on the home and 이어서 하기 in the phone menu. Stays in the browser.
import { GAMES } from './gameCatalog';

const RECENT_KEY = 'puzzlthink:home-recent';
export const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
export const pushRecent = (href: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([href, ...readRecent().filter((h) => h !== href)].slice(0, 8))); } catch { /* private mode */ } };

/** Remembers a game whichever way its page was reached (a shared link, a search, the menu). Its guide is reading, not playing. */
export function rememberVisit(pathname: string) {
  const game = GAMES.find((g) => pathname === g.href || pathname.startsWith(`${g.href}/`));
  if (game && !pathname.endsWith('/guide')) pushRecent(game.href);
}
