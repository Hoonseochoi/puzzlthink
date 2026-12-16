"use client";

// Google Play app 정식 출시 (owner 12/13): every web visitor is asked, again and again, to move to the app. A card
// a moment after the page opens, coming back after a rest: Android every 6 hours (the store opens right in Play),
// a computer every day (the listing can install to the phone), iPhone once a week (there is no iPhone app: it says
// so). "이미 앱이 있어요" rests it for a week. Never inside the app (data-play-hide="install"), never over a game,
// never over a reading page (an ad reviewer or a search visitor must see the article first), and it waits while
// another dialog is up.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, Download, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { isPlayApp, playStoreUrl } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';

const AT_KEY = 'puzzlthink:app-launch-at';
const HAVE_KEY = 'puzzlthink:app-launch-have';
const HOUR = 3600_000;
const REST = { android: 6 * HOUR, desktop: 24 * HOUR, ios: 7 * 24 * HOUR } as const;
const HAVE_REST = 7 * 24 * HOUR;
const SKIP = ['/devlog', '/guides', '/game-theory', '/lab', '/board-games', '/survival-games', '/about', '/contact',
  '/privacy-policy', '/terms', '/account-deletion', '/web-only'];

type Device = keyof typeof REST;
const deviceOf = (): Device => {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return 'desktop';
};
const num = (k: string) => { try { return Number(localStorage.getItem(k) || 0); } catch { return Date.now(); } };
const save = (k: string) => { try { localStorage.setItem(k, String(Date.now())); } catch { /* private mode */ } };

const COPY = {
  ko: {
    eyebrow: 'GOOGLE PLAY · 정식 출시', title: '퍼즐띵크 앱이 나왔어요!',
    lead: { android: '홈 화면에서 한 번에, 광고 없이 더 빠르게. 같은 계정이라 기록과 아이콘도 그대로예요.', desktop: 'Android 휴대폰이라면 Google Play에서 받아요. 같은 계정이라 기록과 아이콘이 그대로 이어져요.', ios: '지금은 Android 앱이에요. iPhone에서는 Safari 공유 버튼 → 「홈 화면에 추가」로 앱처럼 쓸 수 있어요.' },
    points: ['광고 없음', '한 번 탭으로 실행', '같은 계정 · 같은 기록'],
    get: 'Google Play에서 받기', view: 'Google Play에서 보기', later: '나중에', have: '이미 앱이 있어요', close: '닫기',
  },
  en: {
    eyebrow: 'GOOGLE PLAY · NOW AVAILABLE', title: 'The PUZZLTHINK app is here!',
    lead: { android: 'One tap from your home screen, faster and with no ads. Same account, so your records and icons come along.', desktop: 'On an Android phone, get it on Google Play. Same account, so your records and icons come along.', ios: 'It is an Android app for now. On iPhone, Safari’s Share button → “Add to Home Screen” makes the site work like an app.' },
    points: ['No ads', 'One tap to open', 'Same account, same records'],
    get: 'Get it on Google Play', view: 'View on Google Play', later: 'Later', have: 'I have the app', close: 'Close',
  },
} as const;

export default function AppLaunchPopup() {
  const pathname = usePathname();
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const [device, setDevice] = useState<Device | null>(null);
  const skip = isGamePath(pathname) || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.endsWith('/guide');

  useEffect(() => {
    if (skip || isPlayApp()) return;
    const d = deviceOf();
    if (Date.now() - num(AT_KEY) < REST[d] || Date.now() - num(HAVE_KEY) < HAVE_REST) return;
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      // another card is open (a launch notice, a thank-you, a nickname): wait, give up after ~40 s
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) { if (tries > 20) window.clearInterval(id); return; }
      window.clearInterval(id);
      save(AT_KEY);
      countPromo('app_shown', `popup-${d}`);
      setDevice(d);
    }, 2500);
    return () => window.clearInterval(id);
  }, [skip]);

  if (!device || skip) return null;
  const close = () => setDevice(null);
  return (
    <div data-play-hide="install" role="dialog" aria-modal="true" aria-labelledby="app-launch-title" onClick={close}
      className="fixed inset-0 z-[66] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4">
      <section onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md overflow-hidden rounded-t-[26px] bg-[#f9f7f1] text-[#17201e] shadow-2xl sm:rounded-[26px]">
        <div className="relative flex items-center gap-4 bg-[linear-gradient(135deg,#17201e,#24403a)] px-5 pb-5 pt-6 text-white">
          <span className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#3ddc84]/25 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element -- the app icon */}
          <img src="/icons/icon-192.png" alt="" width={72} height={72} className="relative h-[72px] w-[72px] shrink-0 rounded-[20px] bg-white p-1.5 shadow-[0_10px_26px_rgba(0,0,0,.35)]" />
          <div className="relative min-w-0">
            <p className="text-[10px] font-black tracking-[0.16em] text-[#7dffc0]">{c.eyebrow}</p>
            <h2 id="app-launch-title" className="mt-1 break-keep text-[22px] font-black leading-tight tracking-[-0.04em]">{c.title}</h2>
          </div>
          <button type="button" onClick={close} aria-label={c.close} className="absolute right-2.5 top-2.5 rounded-full p-1.5 text-white/55 hover:text-white"><X size={18} /></button>
        </div>
        <div className="px-5 pb-5 pt-4">
          <p className="break-keep text-[13.5px] leading-[21px] text-black/65">{c.lead[device]}</p>
          {device !== 'ios' && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {c.points.map((p) => <li key={p} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-black text-[#17201e] ring-1 ring-black/[0.08]"><Check size={12} className="text-[#1f9d5c]" />{p}</li>)}
            </ul>
          )}
          {device !== 'ios' ? (
            <a href={playStoreUrl(`popup-${device}`)} target="_blank" rel="noopener noreferrer" onClick={() => { countPromo('app_click', `popup-${device}`); close(); }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#17201e] py-3.5 text-[15px] font-black text-white shadow-[0_8px_22px_rgba(23,32,30,.35)] active:scale-[.985]">
              <Download size={17} />{device === 'android' ? c.get : c.view}
            </a>
          ) : null}
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={close} className="flex-1 rounded-full py-2.5 text-[12.5px] font-bold text-black/45 hover:text-black">{c.later}</button>
            {device !== 'ios' && <button type="button" onClick={() => { save(HAVE_KEY); close(); }} className="flex-1 rounded-full py-2.5 text-[12.5px] font-bold text-black/45 underline underline-offset-2 hover:text-black">{c.have}</button>}
          </div>
        </div>
      </section>
    </div>
  );
}
