"use client";

// Google Play app only (src/lib/playApp.ts): ask testers for a Play Store review.
//  - AppReviewPopup: once per app session on opening the app. Not on game pages (never mid-match); waits while another
//    dialog is up. Stops for good after 「이미 남겼어요」.
//  - AppReviewCard: under the result after a game, where the web shows the support card (hidden in the app).
// Taps are counted with count_promo (event banner_click, source app-review-popup / app-review-result).
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Star, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { PLAY_APP_PACKAGE, isPlayApp } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';

/** Opens the Play Store app on the app's page (Android hands this link to the store). */
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_APP_PACKAGE}`;
const DONE_KEY = 'ptk_app_review_done';
const SESSION_KEY = 'ptk_app_review_asked';

const COPY = {
  ko: {
    kicker: 'PUZZLTHINK 앱 테스트',
    title: '테스터분들의 리뷰가 필요해요',
    body: '앱을 써 보신 소감을 Play 스토어에 남겨 주세요. 한 줄이면 충분해요. 남겨 주신 리뷰로 앱을 더 다듬을게요!',
    cardTitle: '오늘 판 어떠셨어요? 리뷰 한 줄 부탁해요',
    go: '리뷰 남기러 가기',
    done: '이미 남겼어요',
    later: '나중에 할게요',
    close: '닫기',
  },
  en: {
    kicker: 'PUZZLTHINK APP TEST',
    title: 'We need your tester review',
    body: 'Tell us how the app feels on the Play Store. One line is plenty, and every review helps us polish the app!',
    cardTitle: 'How was that game? A one-line review helps',
    go: 'Write a review',
    done: 'Already did',
    later: 'Later',
    close: 'Close',
  },
} as const;

const useCopy = () => COPY[useLocale() === 'en' ? 'en' : 'ko'];
const reviewed = () => { try { return localStorage.getItem(DONE_KEY) === '1'; } catch { return false; } };
const markReviewed = () => { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* optional */ } };

const Stars = ({ size = 15 }: { size?: number }) => (
  <span className="flex items-center gap-0.5 text-[#ffcf4a]">
    {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} fill="currentColor" className="drop-shadow-[0_0_4px_rgba(255,207,74,.55)]" />)}
  </span>
);

function GoButton({ source, onGo, label }: { source: string; onGo?: () => void; label: string }) {
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer"
      onClick={() => { countPromo('banner_click', source); markReviewed(); onGo?.(); }}
      className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffb020] to-[#ff8a1f] px-4 py-3 text-[14px] font-black text-[#1a1206] shadow-[inset_0_0_0_1px_rgba(255,255,255,.25),0_6px_20px_rgba(255,160,32,.35)] transition hover:brightness-105">
      <Star size={15} fill="currentColor" />{label} →
    </a>
  );
}

/** Once per app session, on opening the app (mounted in the locale layout). */
export function AppReviewPopup() {
  const pathname = usePathname();
  const c = useCopy();
  const [show, setShow] = useState(false);
  const skip = isGamePath(pathname);

  useEffect(() => {
    if (skip || !isPlayApp() || reviewed()) return;
    try { if (sessionStorage.getItem(SESSION_KEY)) return; } catch { return; }
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      // another card is open: try again shortly, give up after ~40 s
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) { if (tries > 20) window.clearInterval(id); return; }
      window.clearInterval(id);
      try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* optional */ }
      setShow(true);
    }, 1500);
    return () => window.clearInterval(id);
  }, [skip]);

  if (!show) return null;
  const close = () => setShow(false);
  return (
    <div className="fixed inset-0 z-[116] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="app-review-title" onClick={close}>
      <div className="hall-pop relative w-full max-w-sm overflow-hidden rounded-[26px] bg-[#14110a] px-6 pb-5 pt-7 text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-[#ffcf4a]/35" onClick={(e) => e.stopPropagation()}>
        <span className="pointer-events-none absolute -top-16 left-1/2 h-40 w-56 -translate-x-1/2 rounded-full bg-[#ffb020]/25 blur-3xl" />
        <button type="button" onClick={close} aria-label={c.close} className="absolute right-3 top-3 rounded-full p-1.5 text-white/55 hover:text-white"><X size={18} /></button>
        <div className="relative flex justify-center"><Stars size={22} /></div>
        <p className="relative mt-3 font-mono text-[10.5px] font-black tracking-[0.18em] text-[#ffcf4a]/75">{c.kicker}</p>
        <h2 id="app-review-title" className="relative mt-1 break-keep text-[22px] font-black leading-tight tracking-[-0.03em]">{c.title}</h2>
        <p className="relative mt-2 break-keep text-[13px] leading-[1.65] text-white/65">{c.body}</p>
        <div className="relative mt-5"><GoButton source="app-review-popup" onGo={close} label={c.go} /></div>
        <div className="relative mt-3 flex justify-center gap-5 text-[12px] font-bold text-white/45">
          <button type="button" onClick={() => { markReviewed(); close(); }} className="hover:text-white/75">{c.done}</button>
          <button type="button" onClick={close} className="hover:text-white/75">{c.later}</button>
        </div>
      </div>
    </div>
  );
}

/** After a game, in the app only (the web shows the support card in this spot). Gone after 「이미 남겼어요」. */
export function AppReviewCard({ className = '' }: { className?: string }) {
  const c = useCopy();
  const [show, setShow] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the app-mode flag and a stored choice
    setShow(isPlayApp() && !reviewed());
  }, []);
  if (!show) return null;
  return (
    <div className={`rounded-[20px] bg-gradient-to-br from-[#ffcf4a]/60 via-[#ff9f2a]/40 to-[#ff6b4a]/30 p-px ${className}`}>
      <div className="relative overflow-hidden rounded-[19px] bg-[#15110a] px-4 pb-3 pt-4 text-left">
        <span className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#ffb020]/20 blur-3xl" />
        <div className="relative flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[#ffcf4a]/70">{c.kicker}</p>
          <Stars size={13} />
        </div>
        <p className="relative mt-1.5 break-keep text-[15px] font-black leading-snug text-white">{c.title}</p>
        <p className="relative mt-1 break-keep text-[12px] leading-[1.6] text-white/60">{c.cardTitle}</p>
        <div className="relative mt-3"><GoButton source="app-review-result" onGo={() => setShow(false)} label={c.go} /></div>
        <button type="button" onClick={() => { markReviewed(); setShow(false); }} className="relative mt-2 w-full text-center text-[11px] font-bold text-white/40 hover:text-white/65">{c.done}</button>
      </div>
    </div>
  );
}
