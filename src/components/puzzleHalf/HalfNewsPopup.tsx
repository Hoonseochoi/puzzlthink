"use client";

// One-time popup: new shapes in 퍼즐하프 솔로, to members who have cleared 100 of them (src/lib/halfNews.ts says who and until when).
// On the home page and in the lobby of the game, never over a shape being cut. Like the other announcements it comes after
// them, waits while another dialog is up, and leaves the page load to the app launch popup where that one is due. The card,
// with the shapes, loads only when it shows. Counted with count_promo: row_shown / banner_click half-news(-close).
import { lazy, Suspense, useEffect, useState } from 'react';
import { usePathname } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { stakeNow } from '@/components/focus/focusStore';
import { launchPopupFirst } from '@/lib/appPitch';
import { fetchHalfNews, finishHalfNews, HALF_NEWS_EVENT, halfNewsDue, type HalfNews } from '@/lib/halfNews';

const HalfNewsCard = lazy(() => import('./HalfNewsCard'));

const FIRST_CHECK_MS = 6500; // after the other popups of the home page had their turn
const RETRY_MS = 1500;
const PATHS = ['/', '/puzzle-half'];

export default function HalfNewsPopup() {
  const path = usePathname(), { user, ready } = useAuth(), uid = user?.id ?? null, here = PATHS.includes(path);
  const [news, setNews] = useState<HalfNews | null>(null);

  useEffect(() => {
    if (!ready || !uid || !here) return;
    let alive = true, timer = 0, asking = false;
    const tryShow = (got: HalfNews) => {
      if (!alive || !halfNewsDue(uid, true)) return; // another tab said it meanwhile
      // a cut, a game or another dialog: wait for its end
      if (document.visibilityState !== 'visible' || stakeNow() || document.querySelector('[role="dialog"][aria-modal="true"]')) { timer = window.setTimeout(() => tryShow(got), RETRY_MS); return; }
      setNews(got);
    };
    const ask = async (now: boolean) => {
      if (asking || !halfNewsDue(uid, now)) return;
      asking = true; const got = await fetchHalfNews(uid); asking = false;
      if (got && alive) { window.clearTimeout(timer); timer = window.setTimeout(() => tryShow(got), now ? 900 : 0); }
    };
    if (halfNewsDue(uid) && !(path === '/' && launchPopupFirst())) timer = window.setTimeout(() => void ask(false), FIRST_CHECK_MS);
    const now = () => void ask(true);
    window.addEventListener(HALF_NEWS_EVENT, now);
    return () => { alive = false; window.clearTimeout(timer); window.removeEventListener(HALF_NEWS_EVENT, now); setNews(null); };
  }, [ready, uid, here, path]);

  if (!news || !uid || !here) return null;
  return <Suspense fallback={null}><HalfNewsCard news={news} inGame={path === '/puzzle-half'} onShown={() => finishHalfNews(uid)} onClose={() => setNews(null)} /></Suspense>;
}
