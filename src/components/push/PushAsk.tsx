"use client";

// Asks for push notifications, softly and in many places (mounted once in the locale layout). A game says "now would be
// a good moment" (offerPush, src/lib/push/offer.ts); here is decided whether the card comes up at all:
//  - signed-in members only, never on a first visit, at most one card a visit, never the browser's dialog by itself;
//  - after 나중에 it rests 3, 7, 14, then 30 days and comes back in another place; a "no" in the browser's dialog ends
//    every card; a kind the member turned off is not asked about (src/lib/push/askRules.ts, numbers in push_config);
//  - it joins the other popups: the app's review ask and "get the app" go first (a result has one card), it waits while
//    a dialog is open, somebody types or a game is at stake, and useAdClearSpot keeps it 150px from every ad.
// The card itself (PushAskCard) is loaded only when it is about to come up.
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useAuth } from '@/components/AuthProvider';
import { useFocusState } from '@/components/focus/focusStore';
import { usePathname } from '@/i18n/routing';
import { isStoreVisitor, pitchDue } from '@/lib/appPitch';
import { popupDueToday } from '@/lib/appReview';
import { isPlayApp } from '@/lib/playApp';
import { ASK_PLACES, type AskPlace, mayAsk } from '@/lib/push/askRules';
import { askedThisVisit, readAsk } from '@/lib/push/askState';
import { type PushMe, pushDenied, pushMe, pushOffered, pushSupport, touchPush } from '@/lib/push/device';
import { PUSH_OFFER_EVENT, type PushOffer } from '@/lib/push/offer';
import { isGamePath } from '@/lib/siteBus';

const PushAskCard = dynamic(() => import('./PushAskCard'), { ssr: false });

const FIRST_KEY = 'puzzlthink:push-first'; // the day this browser was first seen
const DAY = 24 * 3600_000;
/** After the result has landed, and after the after-game cards of InstallBanner and AppReviewAsk had their turn. */
const LAND_MS = 4200;
const AGAIN_MS = 1500;

/** The first day in this browser of an account made less than a day ago: nothing is asked yet. */
function firstVisit(created: string | undefined): boolean {
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  let first = today;
  try { first = localStorage.getItem(FIRST_KEY) ?? today; localStorage.setItem(FIRST_KEY, first); } catch { return true; }
  return first === today && !(created && Date.now() - Date.parse(created) > DAY);
}

/** Another card has this moment, on screen or about to be. */
const otherCard = () => !!document.querySelector('[data-app-review], [data-app-launch], [data-play-hide="install"][role="dialog"]')
  || (isStoreVisitor() && pitchDue()) || (isPlayApp() && popupDueToday());
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');

type Armed = { place: AskPlace; me: PushMe; howto: boolean; result: string | null };

export default function PushAsk() {
  const locale = useLocale() === 'en' ? 'en' : 'ko';
  const pathname = usePathname();
  const focus = useFocusState();
  const { user, ready } = useAuth();
  const uid = user?.id ?? null; const created = user?.created_at;
  const [armed, setArmed] = useState<Armed | null>(null);
  const now = useRef({ focus, pathname, playing: false, seen: false });
  useEffect(() => { now.current.focus = focus; now.current.pathname = pathname; });

  useEffect(() => { if (ready) void touchPush(uid, locale); }, [ready, uid, locale]);
  useEffect(() => { firstVisit(undefined); }, []);

  useEffect(() => {
    if (!uid) return;
    let timer = 0; let turn = 0;
    const offer = async (e: Event) => {
      const { places, delayMs } = (e as CustomEvent<PushOffer>).detail;
      const support = pushSupport();
      if (!places.length || support === 'none' || pushDenied() || askedThisVisit() || firstVisit(created)) return;
      const s = readAsk();
      if (s.off || Date.now() < s.next) return; // no need to ask the server
      const mine = ++turn;
      window.clearTimeout(timer);
      const me = await pushMe(uid);
      if (mine !== turn || !pushOffered(me)) return;
      // not a kind the member turned off, nor one that is on already and reaches this device
      const place = places.find((p) => { const on = me[ASK_PLACES[p]]; return on !== false && !(on && me.here) && mayAsk(readAsk(), p, me, Date.now()); });
      if (!place) return;
      const come = (tries: number) => {
        const f = now.current.focus;
        if (askedThisVisit() || tries < 0) return;
        if (f.stake || typing() || document.visibilityState !== 'visible') { timer = window.setTimeout(() => come(tries - 1), AGAIN_MS); return; }
        if (otherCard()) return; // this result is theirs
        now.current.playing = f.playing; now.current.seen = false;
        setArmed({ place, me, howto: support === 'ios-install', result: now.current.pathname });
      };
      timer = window.setTimeout(() => come(6), Math.max(0, delayMs) + LAND_MS);
    };
    window.addEventListener(PUSH_OFFER_EVENT, offer);
    return () => { turn = -1; window.clearTimeout(timer); window.removeEventListener(PUSH_OFFER_EVENT, offer); setArmed(null); };
  }, [uid, created]);

  // Like the review ask: on the result, or on the page the player goes to next (never a game page past that result).
  // Once it was seen, moving on ends it.
  useEffect(() => {
    if (!armed || armed.result === null) return;
    const n = now.current;
    if (pathname !== armed.result || focus.stake || (focus.playing && !n.playing)) setArmed(n.seen ? null : { ...armed, result: null });
    else n.playing = focus.playing;
  }, [armed, focus.stake, focus.playing, pathname]);

  if (!armed || !uid || focus.stake || (armed.result === null ? isGamePath(pathname) || pathname === '/notifications' : armed.result !== pathname)) return null;
  return <PushAskCard uid={uid} locale={locale} place={armed.place} me={armed.me} howto={armed.howto} onSeen={() => { now.current.seen = true; }} onClose={() => setArmed(null)} />;
}
