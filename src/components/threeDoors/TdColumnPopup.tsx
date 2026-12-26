"use client";

// One-time popup for the 3개의 문 data column, to members who have passed a room (src/lib/tdColumnPopup.ts says who, and ends it
// after 14 days). Once per member per device, on the home page and on /three-doors outside a run (its entry screen: a run
// lives under #play). Like the other announcements it comes after them, waits while another dialog is up, and leaves the
// page load to the app launch popup where that one is due. The card, with the door art, loads only when it shows.
// Counted with count_promo: row_shown td-column-popup, banner_click td-column-popup (opened) / td-column-popup-close.
import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { usePathname } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { stakeNow } from '@/components/focus/focusStore';
import { launchPopupFirst } from '@/lib/appPitch';
import { amColumnSubject } from '@/lib/columnSubjects';
import { TD_COLUMN_ARTICLE, TD_COLUMN_PATH, finishTdColumnPopup, hasPassedTdRoom, tdColumnPopupDone, tdColumnPopupOpen } from '@/lib/tdColumnPopup';

const TdColumnCard = lazy(() => import('./TdColumnCard'));

const FIRST_CHECK_MS = 5500; // after the new-icon, piece-news, crown, column and share-event popups had their turn
const RETRY_MS = 2000;
const MAX_TRIES = 20;

const inRun = () => window.location.hash === '#play' || !!stakeNow();

export default function TdColumnPopup() {
  const en = useLocale() === 'en';
  const path = usePathname();
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [show, setShow] = useState(false);
  const here = path === '/' || path === '/three-doors';

  // The column was opened, from anywhere: no need to announce it.
  useEffect(() => { if (uid && path === TD_COLUMN_PATH) finishTdColumnPopup(uid); }, [uid, path]);

  useEffect(() => {
    if (!ready || !uid || !here || !tdColumnPopupOpen() || tdColumnPopupDone(uid) || launchPopupFirst()) return;
    let alive = true;
    let timer = 0;
    let tries = 0;
    const tryShow = () => {
      if (!alive || tdColumnPopupDone(uid)) return; // another tab said it meanwhile
      // A run may take a while: keep waiting for its end. Another dialog: give up for this page after ~40 s.
      if (inRun()) { timer = window.setTimeout(tryShow, RETRY_MS); return; }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        if (++tries <= MAX_TRIES) timer = window.setTimeout(tryShow, RETRY_MS);
        return;
      }
      setShow(true);
    };
    timer = window.setTimeout(async () => {
      if (!(await hasPassedTdRoom(uid))) return;
      // The column's own 1·2·3등 get the tribute popup (ColumnSubjectPopup) and never this one.
      const subject = await amColumnSubject(TD_COLUMN_ARTICLE);
      if (subject) finishTdColumnPopup(uid);
      else if (subject === false) tryShow();
    }, FIRST_CHECK_MS);
    return () => { alive = false; window.clearTimeout(timer); setShow(false); };
  }, [ready, uid, here, path]);

  if (!show || !uid || !here) return null;
  return <Suspense fallback={null}><TdColumnCard en={en} onShown={() => finishTdColumnPopup(uid)} onClose={() => setShow(false)} /></Suspense>;
}
