"use client";

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Share, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { useFocusState } from '@/components/focus/focusStore';
import { GAME_FINISHED_EVENT, type GameFinishedDetail } from '@/lib/gameFinished';
import { hasPlayApp, isStoreVisitor, markInstalled, pitchDue, restPitch } from '@/lib/appPitch';
import { isPlayApp, PLAY_APP_HIDE, PLAY_STORE_URL } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { isGamePath } from '@/lib/siteBus';
import { getSupabase } from '@/lib/supabase';
import { spotStyle, useAdClearSpot } from './useAdClearSpot';

/**
 * "Add PUZZLTHINK to your home screen" (the web app), or on Android in Korea "get the app", for phones in the browser.
 * Never in the Play app, never once installed (standalone).
 *
 * Install routes (mode):
 *  - store: Android visitors in Korea, where the Google Play app is out: the after-game card leads to the Play Store and
 *    the browser's own install prompt stays quiet. There is no top bar: the launch popup (playApp/AppLaunchPopup) has
 *    that job, and the two share one 3-day rest (src/lib/appPitch.ts), so nobody gets both.
 *  - prompt: Android Chrome / Samsung Internet elsewhere. The browser's own `beforeinstallprompt` is kept and the install button
 *    opens it (one tap). Android browsers that can't install (in-app browsers: Naver, Instagram, …) never send it,
 *    so nothing shows there.
 *  - ios: iPhone/iPad Safari, which has no prompt: the Share → 홈 화면에 추가 steps.
 *  - kakao: KakaoTalk's in-app browser (Android and iOS) can't install; the button hands the page to the real browser.
 *
 * Where:
 *  - top: a slim bar above the header, once (first visit), never on a game page.
 *  - game: a card at the bottom after a finished game, any result (GAME_FINISHED_EVENT, src/lib/gameFinished.ts), at
 *    most once every 6 hours. It comes up only once the result screen has landed (nothing at stake in focusStore),
 *    sits above any fixed bar at the bottom (a game's dock, the 축소 bar, the tab bar), goes away when the next game
 *    starts or the page changes, and keeps out of the way of ads (AdSense's 150px accidental-click spacing; it never
 *    sits on an ad): with an ad within 150px of the bottom spot it moves to the top of the screen, and with ads near
 *    both it is not shown until the page scrolls clear.
 * Closing it rests it for 6 hours; from the second close on, for 3 days.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Mode = 'store' | 'prompt' | 'ios' | 'kakao' | null;
type Spot = 'top' | 'game';

const HOUR = 3600_000;
const REST_MS = 6 * HOUR; // after a close, and between two after-game cards
const LONG_REST_MS = 72 * HOUR; // after the second close
const DISMISS_KEY = 'puzzlthink:install-dismissed'; // when it was last closed
const CLOSES_KEY = 'puzzlthink:install-closes'; // how many times it was closed
const SHOWN_KEY = 'puzzlthink:install-shown'; // spots shown once for good (the top bar)
const GAME_AT_KEY = 'puzzlthink:install-game-at'; // when the after-game card last showed
// Pages the global header hides on (besides every game page): the top bar never pushes a board down.
const HIDE_ON = ['/play', '/wallgo', '/janggi', '/heavy13', '/russian-roulette', '/russian-janggi'];

const num = (key: string) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };
const shownSpots = (): Spot[] => { try { return JSON.parse(localStorage.getItem(SHOWN_KEY) || '[]'); } catch { return []; } };
function markShown(spot: Spot) {
  try {
    if (spot === 'game') localStorage.setItem(GAME_AT_KEY, String(Date.now()));
    else localStorage.setItem(SHOWN_KEY, JSON.stringify([...new Set([...shownSpots(), spot])]));
  } catch { /* private mode */ }
}
function dismissedRecently() {
  const at = num(DISMISS_KEY);
  return at > 0 && Date.now() - at < (num(CLOSES_KEY) >= 2 ? LONG_REST_MS : REST_MS);
}
const gameCardRested = () => Date.now() - num(GAME_AT_KEY) >= REST_MS;

type AppEvent = 'shown_top' | 'shown_game' | 'click' | 'accepted' | 'installed' | 'open';
const platform = () => (/Android/i.test(navigator.userAgent) ? 'android' : /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) ? 'ios' : 'desktop');
/** Daily counts for the install funnel and for opens of the installed app (no personal data). */
function trackApp(event: AppEvent) {
  try { getSupabase()?.rpc('count_app_event', { p_event: event, p_platform: platform() }).then(() => {}); } catch { /* optional */ }
}
const OPEN_DAY_KEY = 'puzzlthink:app-open-day';

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** The "add to home screen" bar and after-game card on phones; registers the service worker everywhere. */
export default function InstallBanner() {
  const t = useTranslations('Install');
  const pathname = usePathname();
  const focus = useFocusState();
  const [mode, setMode] = useState<Mode>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null); // where it is showing now
  const cardRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef(focus);
  const gameRef = useRef<{ path: string; playing: boolean; counted: boolean } | null>(null); // the card now up
  useEffect(() => { focusRef.current = focus; });
  const pathRef = useRef(pathname);
  useEffect(() => { pathRef.current = pathname; }, [pathname]);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

    // Installed-app opens, once per device per day (iOS has no install event, so this is how we see its installs).
    const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    try { if (isStandalone() && localStorage.getItem(OPEN_DAY_KEY) !== day) { localStorage.setItem(OPEN_DAY_KEY, day); trackApp('open'); } } catch { /* private mode */ }
    const onAnyInstall = () => trackApp('installed');
    window.addEventListener('appinstalled', onAnyInstall);

    const ua = navigator.userAgent;
    const mobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
    // Inside the Google Play app the user already has the app: no install prompt.
    if (!mobile || isStandalone() || (PLAY_APP_HIDE.install && isPlayApp())) return () => window.removeEventListener('appinstalled', onAnyInstall);

    // Android in Korea: the Play app instead of the home-screen install (never once Chrome sees it installed).
    const store = isStoreVisitor();
    if (store) hasPlayApp().then((has) => { if (!has) setMode('store'); });

    // Android Chrome / Samsung Internet: keep the browser's install prompt for our own button (one tap to install).
    const onPrompt = (e: Event) => {
      e.preventDefault();
      if (store || isPlayApp()) return;
      setDeferred(e as BeforeInstallPromptEvent); setMode('prompt');
    };
    const onInstalled = () => { if (!store) { setMode(null); setSpot(null); } };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    // In-app browsers can't install; KakaoTalk (Android and iOS) can hand the page to the phone's real browser.
    // iOS has no install prompt: Safari users add it from the Share sheet.
    const ios = /iPhone|iPad|iPod|Macintosh/.test(ua);
    const iosSafari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV|Line|NAVER|KAKAOTALK|DaumApps|everytimeApp|BAND/i.test(ua);
    const fallback: Mode = store ? null : /KAKAOTALK/i.test(ua) ? 'kakao' : iosSafari ? 'ios' : null;
    // Shown a beat after load so the page paints first (and Android's own prompt event can win).
    const timer = fallback ? window.setTimeout(() => setMode((m) => m ?? fallback), 800) : undefined;
    // First visit: the top bar, once.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- whether it was shown before lives in this browser
    if (!store && !shownSpots().includes('top') && !dismissedRecently()) setSpot('top');

    // After a finished game (any result): the card, once the result has landed. The rest is checked at that moment,
    // so a long session gets it again six hours later.
    let later: number | undefined;
    const tryShow = (tries: number) => {
      if (isStandalone() || (store ? !pitchDue() : dismissedRecently() || !gameCardRested())) return;
      // Still at stake (the result screen is not up yet): look again shortly; give up if it never settles.
      if (focusRef.current.stake) { if (tries > 0) later = window.setTimeout(() => tryShow(tries - 1), 1500); return; }
      gameRef.current = { path: pathRef.current, playing: focusRef.current.playing, counted: false };
      setSpot('game');
    };
    const onFinished = (e: Event) => {
      const delay = (e as CustomEvent<GameFinishedDetail>).detail?.delayMs ?? 0;
      window.clearTimeout(later);
      later = window.setTimeout(() => tryShow(6), Math.max(2500, delay + 1800));
    };
    window.addEventListener(GAME_FINISHED_EVENT, onFinished);

    return () => {
      window.clearTimeout(timer); window.clearTimeout(later);
      window.removeEventListener(GAME_FINISHED_EVENT, onFinished);
      window.removeEventListener('appinstalled', onAnyInstall);
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // The after-game card leaves when the next game starts (something at stake again, or play resumes) or the page
  // changes. Not a close: it doesn't count toward the longer rest.
  const gameUp = spot === 'game';
  useEffect(() => {
    const g = gameRef.current;
    if (!gameUp || !g) return;
    if (focus.stake || pathname !== g.path || (focus.playing && !g.playing)) { gameRef.current = null; setSpot(null); return; }
    g.playing = focus.playing;
  }, [gameUp, focus.stake, focus.playing, pathname]);

  // Above the fixed bars, and only while no ad is near it.
  const place = useAdClearSpot(gameUp && !!mode, cardRef, mode === 'store');

  const onGamePage = isGamePath(pathname) || HIDE_ON.some((segment) => pathname.includes(segment));
  const topUp = !!mode && spot === 'top' && !onGamePage;
  const cardUp = !!mode && gameUp;
  const cardSeen = cardUp && !!place.at;

  // Count it as shown the moment it is really on screen (a reload doesn't bring it back).
  useEffect(() => { if (topUp) { markShown('top'); trackApp('shown_top'); } }, [topUp]);
  useEffect(() => {
    const g = gameRef.current;
    if (!cardSeen || !g || g.counted) return;
    g.counted = true;
    if (mode === 'store') { restPitch(); countPromo('app_shown', 'app-launch-card'); return; }
    markShown('game'); trackApp('shown_game');
  }, [cardSeen, mode]);

  if (!topUp && !cardUp) return null;

  const android = mode === 'prompt';
  const dismiss = () => {
    if (mode === 'store') { restPitch(); gameRef.current = null; setSpot(null); return; }
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
      localStorage.setItem(CLOSES_KEY, String(num(CLOSES_KEY) + 1));
    } catch { /* private mode */ }
    gameRef.current = null;
    setSpot(null); // the install route (mode) stays, so it can come back after the rest
  };

  const install = async () => {
    trackApp('click');
    if (mode === 'prompt' && deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      setDeferred(null);
      if (outcome === 'accepted') { trackApp('accepted'); setSpot(null); } else dismiss();
      setMode(null); // a used prompt can't be reused; the browser sends a fresh one when it can be asked again
    } else if (mode === 'kakao') {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
    } else if (mode === 'ios') {
      setShowIosHelp((v) => !v);
    }
  };

  const iosSteps = (
    <>
      <p className="flex flex-wrap items-center gap-1">{t('iosStep1a')}<Share size={13} className="inline text-[#7fb4ff]" />{t('iosStep1b')}</p>
      <p>{t('iosStep2')}</p>
    </>
  );

  if (cardUp) {
    return (
      <div
        ref={cardRef} data-play-hide="install" role="dialog" aria-label={mode === 'store' ? t('storeTitle') : t('title')} aria-hidden={!cardSeen}
        style={spotStyle(place)}
        className={`fixed inset-x-3 z-[60] mx-auto max-w-md rounded-[18px] border border-white/10 bg-[#17201e]/95 p-3.5 text-white shadow-[0_18px_50px_rgba(0,0,0,.45)] backdrop-blur transition-opacity duration-200 ${cardSeen ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}
      >
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-[11px] bg-white/10 p-1" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-black">{mode === 'store' ? t('storeTitle') : t('gameTitle')}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-white/65">{mode === 'store' ? t('storeDesc') : mode === 'kakao' ? t('kakaoDesc') : android ? t('gameDescAndroid') : t('gameDescIos')}</p>
          </div>
          <button onClick={dismiss} aria-label={t('close')} className="-mr-1 -mt-1 shrink-0 p-1 text-white/45 hover:text-white"><X size={16} /></button>
        </div>
        {mode !== 'kakao' && mode !== 'store' && (
          <ul className="mt-2.5 flex flex-wrap gap-1.5 text-[10.5px] font-bold text-white/80">
            {([android ? 'pointTap' : 'pointFull', 'pointSize', 'pointFree'] as const).map((k) => <li key={k} className="rounded-full bg-white/10 px-2 py-1">{t(k)}</li>)}
          </ul>
        )}
        {mode === 'store' ? (
          <>
            <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => { countPromo('app_click', 'app-launch-card'); dismiss(); }}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ff6b4a] px-4 py-2.5 text-[13px] font-black text-white"><Download size={14} />{t('storeGo')}</a>
            <button type="button" onClick={() => { countPromo('app_click', 'app-launch-card-installed'); markInstalled(); dismiss(); }} className="mx-auto mt-2 block text-[11.5px] font-bold text-white/50 hover:text-white">{t('storeDone')}</button>
          </>
        ) : mode === 'ios' ? (
          // iOS has no install button: the two steps are the whole install, so they are shown straight away.
          <div className="mt-2.5 rounded-[12px] bg-white/[0.07] px-3 py-2 text-[12px] leading-5 text-white/85">{iosSteps}</div>
        ) : (
          <button onClick={install} className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ff6b4a] px-4 py-2.5 text-[13px] font-black text-white"><Download size={14} />{mode === 'kakao' ? t('openBrowser') : t('gameInstall')}</button>
        )}
      </div>
    );
  }

  return (
    <div data-play-hide="install" data-focus-hide className="relative z-40 border-b border-black/[0.07] bg-[#17201e] text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-[10px] bg-white/10 p-1" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-black">{t('title')}</p>
          <p className="truncate text-[11px] text-white/55">{mode === 'kakao' ? t('kakaoDesc') : android ? t('descAndroid') : t('descIos')}</p>
        </div>
        <button onClick={install} className="flex shrink-0 items-center gap-1 rounded-full bg-[#ff6b4a] px-3.5 py-2 text-xs font-black text-white">
          <Download size={13} />{mode === 'kakao' ? t('openBrowser') : t('install')}
        </button>
        <button onClick={dismiss} aria-label={t('close')} className="-mr-1 shrink-0 p-1.5 text-white/45 hover:text-white"><X size={16} /></button>
      </div>
      {showIosHelp && <div className="mx-auto max-w-6xl px-4 pb-3 text-[12px] leading-5 text-white/75">{iosSteps}</div>}
    </div>
  );
}
