"use client";

// "퍼즐띵크, 앱으로 더 편하게!": the Google Play app, for Android visitors on the website in a country it is released in (the
// home-screen version included), signed in or not. Who and how often: src/lib/appPitch.ts. Never inside the app, on a game page or on
// a reading page (devlog, guides, policies: a card over an article is what a search visitor sees first).
// A card, not a full-screen dialog: the home page always has an ad within 150px of a phone's screen, so a dialog over the
// whole screen would cover one. It takes the bottom or the top of the screen, whichever is clear of ads, and steps aside
// while another dialog is open or no spot is clear (useAdClearSpot, shared with the after-game card).
// The button is a plain way to the store: no gift, icon or reward is promised here (Google Play policy).
// Counted with count_promo: app_shown / app_click, sources app-launch, app-launch-later, app-launch-installed.
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Download, X } from 'lucide-react';
import { stakeNow } from '@/components/focus/focusStore';
import { modalOpen, spotStyle, useAdClearSpot } from '@/components/useAdClearSpot';
import { usePathname } from '@/i18n/routing';
import { hasPlayApp, isStoreVisitor, markInstalled, pitchDue, restPitch } from '@/lib/appPitch';
import { PLAY_STORE_URL } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { isGamePath } from '@/lib/siteBus';

const SKIP = ['/recap', '/hell', '/missing-study', '/puzzle-crime', '/puzzle-mansion', '/sleepless', '/puzzle-contest', '/puzzle-tower', '/region-war',
  '/devlog', '/guides', '/game-theory', '/lab', '/job', '/board-games', '/survival-games', '/about', '/contact', '/privacy-policy', '/terms', '/account-deletion', '/notifications'];
const FIRST_CHECK_MS = 2500;
const RETRY_MS = 1000;
/** On screen this long, it counts as told: it rests even if it is never closed (a page change, a game opened). */
const TOLD_MS = 4000;

const COPY = {
  ko: {
    title: '퍼즐띵크, 앱으로 더 편하게!',
    body: '홈 화면에서 바로 열고, 주소창 없이 넓게 해요.',
    points: '무료 · 쓰던 계정과 기록 그대로',
    go: 'Play 스토어에서 받기',
    later: '나중에',
    done: '이미 설치했어요',
    close: '닫기',
  },
  en: {
    title: 'PUZZLTHINK is better in the app',
    body: 'Open it from your home screen, with no address bar.',
    points: 'Free · same account and records',
    go: 'Get it on the Play Store',
    later: 'Later',
    done: 'Already installed',
    close: 'Close',
  },
} as const;

/** Not the moment: a game at stake, typing, another dialog, or the notification ask (push/PushAsk). */
const busy = () => !!stakeNow() || modalOpen() || !!document.querySelector('[data-push-ask]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');

export default function AppLaunchPopup() {
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const skip = isGamePath(pathname) || pathname.endsWith('/guide') || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const up = open && !skip;

  useEffect(() => {
    if (skip || open || !isStoreVisitor() || !pitchDue()) return;
    let alive = true;
    let timer = 0;
    const tryShow = () => {
      if (!alive || !pitchDue()) return; // another place said it meanwhile
      if (document.visibilityState !== 'visible' || busy()) { timer = window.setTimeout(tryShow, RETRY_MS); return; }
      setOpen(true);
    };
    // The app is here already: nothing to tell, and the announcements that wait for this popup may go on the next load.
    hasPlayApp().then((has) => { if (has) restPitch('long'); else if (alive) timer = window.setTimeout(tryShow, FIRST_CHECK_MS); });
    return () => { alive = false; window.clearTimeout(timer); };
  }, [skip, open]);

  // Opened, then a game or a reading page: gone. It comes back on a later page if it was not told yet.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page changed under it
    if (open && skip) setOpen(false);
  }, [open, skip]);

  const place = useAdClearSpot(up, cardRef, true);
  const seen = up && !!place.at;
  useEffect(() => {
    if (!seen) return;
    countPromo('app_shown', 'app-launch');
    const timer = window.setTimeout(() => restPitch(), TOLD_MS);
    return () => window.clearTimeout(timer);
  }, [seen]);

  if (!up) return null;
  const close = (why: 'closed' | 'long') => { restPitch(why); setOpen(false); };
  const later = () => { countPromo('app_click', 'app-launch-later'); close('closed'); };
  return (
    <div ref={cardRef} role="dialog" aria-labelledby="app-launch-title" aria-hidden={!seen} data-app-launch style={spotStyle(place)}
      className={`fixed inset-x-3 z-[60] mx-auto max-w-md overflow-hidden rounded-[24px] bg-[radial-gradient(120%_110%_at_88%_0%,#ff4a55_0%,#a5142a_38%,#2b0d16_72%,#15181a_100%)] text-white shadow-[0_20px_60px_rgba(0,0,0,.5)] ring-1 ring-[#ff8d86]/45 ${seen ? 'hall-pop' : 'pointer-events-none invisible opacity-0'}`}>
      {/* a go board's lines, fading out */}
      <span aria-hidden="true" className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,.35)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.35)_1px,transparent_1px)] [background-size:30px_30px] [mask-image:linear-gradient(225deg,#000,transparent_65%)]" />
      <div className="relative h-[128px] overflow-hidden">
        <PhonePreview />
        <div className="flex h-full flex-col justify-center pl-4 pr-[146px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- the app's own icon, a fixed small file */}
          <img src="/icons/maskable-192.png" alt="" width={38} height={38} className="h-[38px] w-[38px] rounded-[11px] shadow-[0_6px_14px_rgba(0,0,0,.4)] ring-1 ring-white/80" />
          <h2 id="app-launch-title" className="mt-2 break-keep text-[18px] font-black leading-[22px] tracking-[-0.04em]">{c.title}</h2>
        </div>
      </div>
      <div className="relative bg-[#15181a]/70 px-4 pb-1 pt-2.5">
        <p className="break-keep text-[13px] font-bold leading-[18px]">{c.body}<span className="block text-[12px] font-medium text-white/65">{c.points}</span></p>
        <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => { countPromo('app_click', 'app-launch'); close('long'); }}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ff7a6b,#f0303f)] py-3 text-[14.5px] font-black text-white shadow-[0_8px_22px_rgba(240,48,63,.4)] transition hover:brightness-105 active:scale-[.99]">
          <Download size={16} />{c.go}
        </a>
        <div className="flex justify-center gap-2 text-[12px] font-bold text-white/60">
          <button type="button" onClick={later} className="px-4 py-2.5 hover:text-white">{c.later}</button>
          <button type="button" onClick={() => { countPromo('app_click', 'app-launch-installed'); markInstalled(); close('long'); }} className="px-4 py-2.5 hover:text-white">{c.done}</button>
        </div>
      </div>
      <button type="button" onClick={later} aria-label={c.close} className="absolute right-1.5 top-1.5 rounded-full bg-black/45 p-1.5 text-white/85 hover:text-white"><X size={16} /></button>
    </div>
  );
}

/** What the app looks like: the home screen on a phone, full screen with no address bar. Drawn, so it never goes stale. */
function PhonePreview() {
  const stone = (x: number, y: number, r: number, fill: string) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={fill} />;
  return (
    <svg viewBox="0 0 190 220" width="190" height="220" aria-hidden="true" className="absolute right-9 top-4 h-auto w-[100px] rotate-[5deg] overflow-visible drop-shadow-[0_12px_20px_rgba(0,0,0,.45)]">
      <rect x="0" y="0" width="190" height="260" rx="26" fill="#0a0d0e" />
      <rect x="1.5" y="1.5" width="187" height="257" rx="24.5" fill="none" stroke="#ffffff" strokeOpacity=".28" strokeWidth="1.5" />
      <rect x="7" y="7" width="176" height="246" rx="20" fill="#f3f0e8" />
      <circle cx="95" cy="16" r="3.4" fill="#0a0d0e" />
      {/* header */}
      <rect x="18" y="26" width="18" height="18" rx="5" fill="#17201e" />
      {stone(24, 32, 2.6, '#ff5b45')}{stone(30.2, 32, 2.6, '#ffffff')}{stone(24, 38.2, 2.6, '#ffffff')}{stone(30.2, 38.2, 2.6, '#ffc857')}
      <text x="42" y="39.4" fontSize="11" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="-.3" fill="#17201e">PUZZLTHINK</text>
      <path d="M160 31 h12 M160 35 h12 M160 39 h12" stroke="#17201e" strokeWidth="1.6" strokeLinecap="round" />
      {/* the day's banner */}
      <rect x="16" y="52" width="158" height="50" rx="11" fill="#6a4cff" />
      <circle cx="146" cy="78" r="30" fill="#ffffff" opacity=".12" />
      <circle cx="146" cy="77" r="16" fill="#f0303f" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1.4" />
      <rect x="143" y="68.5" width="4.4" height="8.6" rx="2.2" fill="#ffffff" transform="rotate(-17 145 73)" /><rect x="151" y="67" width="4.4" height="8.6" rx="2.2" fill="#ffffff" transform="rotate(-17 153 71)" />
      <rect x="26" y="62" width="58" height="7" rx="3.5" fill="#ffffff" /><rect x="26" y="74" width="80" height="5" rx="2.5" fill="#ffffff" opacity=".55" /><rect x="26" y="85" width="34" height="9" rx="4.5" fill="#17201e" />
      {/* two games: a wall board and a loop puzzle */}
      <rect x="16" y="110" width="75" height="76" rx="11" fill="#17201e" />
      <path d="M29 122 h49 M29 134 h49 M29 146 h49 M29 158 h49 M29 122 v36 M45.3 122 v36 M61.6 122 v36 M78 122 v36" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1" />
      <path d="M45.3 122 V146 H61.6" stroke="#ffc857" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {stone(37, 128, 4.6, '#ff5b45')}{stone(70, 152, 4.6, '#5aa9ff')}
      <rect x="28" y="169" width="36" height="6" rx="3" fill="#ffffff" opacity=".8" />
      <rect x="99" y="110" width="75" height="76" rx="11" fill="#ffffff" />
      {[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].map((j) => stone(115 + i * 14.4, 121 + j * 12.4, 1.3, '#17201e')))}
      <path d="M115 121 H143.8 V133.4 H158.2 V158.2 H129.4 V145.8 H115 Z" fill="none" stroke="#1fb98a" strokeWidth="3" strokeLinejoin="round" />
      <rect x="111" y="169" width="36" height="6" rx="3" fill="#17201e" opacity=".75" />
    </svg>
  );
}
