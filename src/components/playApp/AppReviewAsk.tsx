"use client";

// Google Play app only (src/lib/playApp.ts): ask for a Play Store review. Who and how often: src/lib/appReview.ts.
//  - AppReviewPopup: a card after a finished game, at most once a day, once the result has landed (the same signal and
//    timing as the website's after-game card, InstallBanner): nothing at stake, no dialog open, no ad within 150px. With no
//    clear spot on the result, it waits for the page the player goes to next.
//  - AppReviewCard: under the result, where the web shows the support card (hidden in the app). It stays away on a
//    result the popup is about to come up on.
// Google Play policy: no reward for a review, no asking for a rating, the same buttons for everyone whatever they think of
// the app (the title is a greeting, not a question that sorts people), always easy to close.
// Counted with count_promo: banner_click (app-review-popup, app-review-result) for the store, app_shown
// (app-review-popup) and app_click (app-review-later, app-review-done).
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { PenLine, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useFocusState } from '@/components/focus/focusStore';
import { spotStyle, useAdClearSpot } from '@/components/useAdClearSpot';
import { usePathname } from '@/i18n/routing';
import { markAskedToday, markReviewed, popupDueToday, reviewed, syncReviewed } from '@/lib/appReview';
import { GAME_FINISHED_EVENT, type GameFinishedDetail } from '@/lib/gameFinished';
import { PLAY_STORE_URL, isPlayApp } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { isGamePath } from '@/lib/siteBus';
import { usePlayApp } from './usePlayApp';

const COPY = {
  ko: {
    title: '플레이는 즐거우신가요?!',
    body: '플레이하신 소감을 Play 스토어에 남겨 주세요. 한 줄이면 충분해요. 남겨 주신 리뷰로 앱을 더 다듬을게요!',
    cardTitle: 'Play 스토어에 리뷰 한 줄 부탁드려요',
    cardBody: '플레이하신 소감 한 줄이면 충분해요.',
    go: '리뷰 남기러 가기',
    done: '이미 남겼어요',
    later: '나중에',
    close: '닫기',
  },
  en: {
    title: 'Enjoying the games?!',
    body: 'Tell us how the app feels on the Play Store. One line is plenty, and every review helps us polish the app!',
    cardTitle: 'A one-line review on the Play Store helps a lot',
    cardBody: 'Just tell us how the app feels.',
    go: 'Write a review',
    done: 'Already did',
    later: 'Later',
    close: 'Close',
  },
} as const;

const useCopy = () => COPY[useLocale() === 'en' ? 'en' : 'ko'];

function GoButton({ source, onGo, label }: { source: string; onGo: () => void; label: string }) {
  const { user } = useAuth();
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer"
      onClick={() => { countPromo('banner_click', source); markReviewed(user?.id ?? null); onGo(); }}
      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffb020] to-[#ff8a1f] px-4 py-3 text-[14px] font-black text-[#1a1206] shadow-[inset_0_0_0_1px_rgba(255,255,255,.25),0_6px_20px_rgba(255,160,32,.35)] transition hover:brightness-105">
      <PenLine size={15} />{label}
    </a>
  );
}

const AppIcon = () => (
  // eslint-disable-next-line @next/next/no-img-element -- the app's own icon, a fixed small file
  <img src="/icons/maskable-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-[12px] ring-1 ring-white/25" />
);

/** After a finished game, once a day (mounted in the locale layout). */
export function AppReviewPopup() {
  const c = useCopy();
  const app = usePlayApp();
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const focus = useFocusState();
  const pathname = usePathname();
  // A game has ended and the ask is due. `result`: the page whose result is still up (null once the next game starts there).
  const [armed, setArmed] = useState<{ result: string | null } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef(focus);
  const pathRef = useRef(pathname);
  const playingRef = useRef(false); // `playing` as the result came up: some games keep it on under their result
  const asked = useRef(false);
  useEffect(() => { focusRef.current = focus; pathRef.current = pathname; });

  useEffect(() => { if (app && uid) void syncReviewed(uid); }, [app, uid]);

  useEffect(() => {
    if (!app) return;
    let timer: number | undefined;
    const arm = (tries: number) => {
      if (!popupDueToday()) return;
      // The result is not up yet: look again shortly, give up if it never settles.
      if (focusRef.current.stake) { if (tries > 0) timer = window.setTimeout(() => arm(tries - 1), 1500); return; }
      playingRef.current = focusRef.current.playing;
      asked.current = false;
      setArmed({ result: pathRef.current });
    };
    const onFinished = (e: Event) => {
      const delay = (e as CustomEvent<GameFinishedDetail>).detail?.delayMs ?? 0;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => arm(6), Math.max(2500, delay + 1800));
    };
    window.addEventListener(GAME_FINISHED_EVENT, onFinished);
    return () => { window.clearTimeout(timer); window.removeEventListener(GAME_FINISHED_EVENT, onFinished); };
  }, [app]);

  // On the result, or on the page the player goes to next: many results have an ad in the middle of the screen, or are a
  // dialog themselves, and leave no spot. Never on a game page past that result. Once seen, any move ends it.
  const onResult = !!armed && armed.result === pathname;
  useEffect(() => {
    if (!armed || armed.result === null) return;
    const moved = pathname !== armed.result || focus.stake || (focus.playing && !playingRef.current);
    if (moved) setArmed(asked.current ? null : { result: null });
    else playingRef.current = focus.playing;
  }, [armed, focus.stake, focus.playing, pathname]);
  const up = !!armed && !focus.stake && (onResult || (armed.result === null && !isGamePath(pathname)));

  const place = useAdClearSpot(up, cardRef, true);
  const seen = up && !!place.at;
  useEffect(() => {
    if (!seen || asked.current) return;
    asked.current = true;
    markAskedToday();
    countPromo('app_shown', 'app-review-popup');
  }, [seen]);

  if (!up) return null;
  const close = () => setArmed(null);
  const later = () => { countPromo('app_click', 'app-review-later'); close(); };
  return (
    <div ref={cardRef} role="dialog" aria-label={c.title} aria-hidden={!seen} data-app-review style={spotStyle(place)}
      className={`fixed inset-x-3 z-[60] mx-auto max-w-md rounded-[20px] bg-[#15110a] p-4 text-white shadow-[0_18px_50px_rgba(0,0,0,.5)] ring-1 ring-[#ffcf4a]/40 transition-opacity duration-200 ${seen ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}>
      <div className="flex items-start gap-3">
        <AppIcon />
        <div className="min-w-0 flex-1">
          <p className="break-keep text-[15px] font-black leading-5 tracking-[-0.02em]">{c.title}</p>
          <p className="mt-1 break-keep text-[12.5px] leading-[1.55] text-white/65">{c.body}</p>
        </div>
        <button type="button" onClick={later} aria-label={c.close} className="-mr-2 -mt-2 shrink-0 p-2 text-white/55 hover:text-white"><X size={18} /></button>
      </div>
      <div className="mt-3"><GoButton source="app-review-popup" onGo={close} label={c.go} /></div>
      <div className="mt-1 flex justify-center gap-3 text-[12px] font-bold text-white/55">
        <button type="button" onClick={later} className="px-3 py-2 hover:text-white">{c.later}</button>
        <button type="button" onClick={() => { countPromo('app_click', 'app-review-done'); markReviewed(uid); close(); }} className="px-3 py-2 hover:text-white">{c.done}</button>
      </div>
    </div>
  );
}

/** Under a result, in the app only (the web shows the support card in this spot). */
export function AppReviewCard({ className = '' }: { className?: string }) {
  const c = useCopy();
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  useEffect(() => {
    // Decided once as the result comes up, so it never drops in or out under a finger: on a day's first result the popup asks instead.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the app-mode flag and stored choices
    setShow(isPlayApp() && !reviewed() && !popupDueToday());
  }, []);
  if (!show) return null;
  return (
    <div className={`rounded-[20px] bg-gradient-to-br from-[#ffcf4a]/60 via-[#ff9f2a]/40 to-[#ff6b4a]/30 p-px ${className}`}>
      <div className="relative overflow-hidden rounded-[19px] bg-[#15110a] px-4 pb-3 pt-4 text-left text-white">
        <span className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#ffb020]/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <AppIcon />
          <div className="min-w-0"><p className="break-keep text-[15px] font-black leading-snug">{c.cardTitle}</p><p className="mt-0.5 break-keep text-[12px] leading-[1.6] text-white/60">{c.cardBody}</p></div>
        </div>
        <div className="relative mt-3"><GoButton source="app-review-result" onGo={() => setShow(false)} label={c.go} /></div>
        <button type="button" onClick={() => { countPromo('app_click', 'app-review-done'); markReviewed(user?.id ?? null); setShow(false); }} className="relative mt-1 w-full py-1.5 text-center text-[11.5px] font-bold text-white/45 hover:text-white/70">{c.done}</button>
      </div>
    </div>
  );
}
