// The one-time news of new 퍼즐하프 shapes (src/components/puzzleHalf/HalfNewsPopup.tsx), for members with 100 solo clears. The server
// decides who hears it and remembers who has, on any device (half_news, half_news_read); this device only avoids asking
// over and over: 'done' = told, 'no:<time>' = not for this member (yet), asked again some hours later.
import type { HalfShape } from './halfApi';
import { getSupabase } from './supabase';

/** The popup ends by itself at this moment (the server's 'news_until' says the same day). Change both for the next news. */
const ENDS_AT = Date.parse('2027-01-19T00:00:00+09:00');
const KEY = `puzzlthink:half-news:${ENDS_AT}:`, AGAIN_MS = 6 * 3600_000;
export type HalfNews = { n: number; /** how many HELL shapes there are; 0 = not open */ hell: number; shapes: HalfShape[] };

/** The lobby saw 100 clears: ask now, whatever was answered before. */
export const HALF_NEWS_EVENT = 'puzzlthink:half-news';
export const askHalfNews = () => { window.dispatchEvent(new Event(HALF_NEWS_EVENT)); };
/** The popup's button, on the game page itself: straight into solo. */
export const HALF_SOLO_EVENT = 'puzzlthink:half-solo';

const read = (uid: string) => { try { return localStorage.getItem(KEY + uid) ?? ''; } catch { return null; } };
const write = (uid: string, v: string) => { try { localStorage.setItem(KEY + uid, v); } catch { /* read() says null then */ } };
/** Whether to ask at all. No storage (private mode): the server still remembers, so ask. */
export function halfNewsDue(uid: string, now = false): boolean {
  if (Date.now() >= ENDS_AT) return false;
  const v = read(uid);
  return v !== 'done' && (now || !v?.startsWith('no:') || Date.now() - Number(v.slice(3)) > AGAIN_MS);
}
export async function fetchHalfNews(uid: string): Promise<HalfNews | null> {
  try {
    const { data, error } = (await getSupabase()?.rpc('half_news')) ?? { data: null, error: true };
    if (error) return null; // unknown: asked again on the next page
    const news = data as HalfNews | null;
    if (!news?.n) { write(uid, `no:${Date.now()}`); return null; }
    return news;
  } catch { return null; }
}
export function finishHalfNews(uid: string) { write(uid, 'done'); getSupabase()?.rpc('half_news_read').then(() => {}, () => {}); }
