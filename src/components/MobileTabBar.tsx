"use client";

import { useTranslations } from 'next-intl';
import { Home, MessageCircle, Sparkles, Trophy } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath, openLounge, useLoungeUnread, useOnlineCount } from '@/lib/siteBus';
import { usePlayApp } from '@/components/playApp/usePlayApp';
import LabMark from './LabMark';

/**
 * Phones, foldables and tablets (under 1024px): the bottom tab bar on every page outside a game — 홈, ORIGINAL (/originals: the site's own
 * games and 퍼즐 크라임; the old 게임 tab's /games page is reached from the header menu, the footer and the home page), 라운지 (the raised
 * middle button: it opens the lounge drawer and shows how many are online), 기록실 (also lit on /icons: the 아이콘 컬렉션 is a sub-tab
 * of the records, RecordsNav), 연구소 (/lab, 게임 연구소: every article section in one place). Inside a game the bar is gone
 * (boards and their buttons reach the bottom edge) and the lounge is a handle on the right edge instead (LoungeChat).
 *
 * In the Play app /lab is an article section (hidden, src/lib/playApp.ts), so its tab is hidden by the link rule and the
 * old 아이콘 tab (.play-only) takes the slot; 기록실 then lights on /records only.
 */
export default function MobileTabBar() {
  const t = useTranslations('TabBar');
  const pathname = usePathname();
  const online = useOnlineCount();
  const unread = useLoungeUnread();
  const app = usePlayApp();
  if (isGamePath(pathname)) return null;

  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const tab = (href: '/' | '/records' | '/icons' | '/lab', label: string, icon: React.ReactNode, on: boolean, className = '') => {
    return (
      <Link href={href} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center gap-0.5 pt-2 text-[10px] font-black transition active:scale-95 ${on ? 'text-[#17201e]' : 'text-black/35'} ${className}`}>
        {on && <i className="absolute top-0 h-[3px] w-6 rounded-full bg-[#17201e]" />}
        {icon}{label}
      </Link>
    );
  };

  return (
    <>
      {/* keeps the page's last lines clear of the bar */}
      <div data-focus-hide className="h-[calc(62px+env(safe-area-inset-bottom))] bg-[#f3f0e8] lg:hidden" aria-hidden="true" />
      <nav data-focus-hide data-install-avoid aria-label={t('label')} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-end border-t border-black/10 bg-[#fbfaf5]/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] backdrop-blur sm:px-[max(4px,calc(50%-300px))] lg:hidden">
        {tab('/', t('home'), <Home size={20} />, pathname === '/')}
        <OriginalTab on={pathname.startsWith('/originals') || pathname.startsWith('/puzzle-crime')} label={t('original')} aria={t('originalLabel')} />
        <button type="button" onClick={openLounge} aria-label={t('lounge')} className="relative flex flex-col items-center gap-0.5 text-[10px] font-black text-[#17201e] active:scale-95">
          <span className="relative -mt-5 flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#17201e] text-[#ffd36e] shadow-[0_8px_20px_rgba(23,32,30,.35)] ring-4 ring-[#fbfaf5]">
            <MessageCircle size={22} />
            {unread > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#ff3b4f] px-1 text-center font-mono text-[10px] font-black leading-[17px] text-white ring-2 ring-[#fbfaf5]">{unread > 99 ? '99+' : unread}</span>}
          </span>
          <span className="flex items-center gap-1">
            {online != null ? <><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34c47c] opacity-70" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34c47c]" /></span>{t('online', { n: online.toLocaleString() })}</> : t('lounge')}
          </span>
        </button>
        {tab('/records', t('records'), <Trophy size={20} />, under('/records') || (!app && under('/icons')))}
        {tab('/lab', t('lab'), <LabMark size={22} uid="lab-tab" className={`-my-px ${under('/lab') ? '' : 'opacity-75'}`} />, under('/lab'))}
        {tab('/icons', t('icons'), <Sparkles size={20} />, under('/icons'), 'play-only')}
      </nav>
    </>
  );
}

/**
 * The ORIGINAL tab: a small dark holo card (the PUZZLTHINK mark in gold-to-violet holo) that a glint crosses every few seconds, and a condensed
 * ORIGINAL wordmark under it in deep violet (readable on the cream bar). Selected, the card lifts and glows and a holo bar sits on top.
 * The glint stops under prefers-reduced-motion (globals.css).
 */
function OriginalTab({ on, label, aria }: { on: boolean; label: string; aria: string }) {
  return (
    <Link href="/originals" aria-current={on ? 'page' : undefined} aria-label={aria} className="relative flex flex-col items-center gap-[3px] pt-2 active:scale-95">
      {on && <i className="tab-holo absolute top-0 h-[3px] w-8 rounded-full" />}
      <span className={`tab-orig relative flex h-[21px] w-[30px] items-center justify-center overflow-hidden rounded-[7px] bg-[linear-gradient(140deg,#2c1470,#120a2c)] transition duration-200 ${on ? '-translate-y-px scale-110 shadow-[0_3px_12px_rgba(124,92,255,.55)] ring-[1.5px] ring-[#e8c77a]' : 'ring-1 ring-[#b49cff]/60'}`}>
        <svg viewBox="0 0 30 21" width={30} height={21} aria-hidden="true">
          <defs>
            <linearGradient id="tab-orig-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe29a" /><stop offset=".45" stopColor="#ffb3dc" /><stop offset=".75" stopColor="#a9d8ff" /><stop offset="1" stopColor="#b49cff" /></linearGradient>
          </defs>
          {/* the PUZZLTHINK mark (a round face with two tilted eyes, as in /icons/icon-192.png) in the holo colours */}
          <circle cx="15" cy="10.5" r="7.4" fill="url(#tab-orig-g)" />
          <rect x="14.6" y="6.4" width="2.1" height="4.1" rx="1.05" transform="rotate(-24 15.65 8.45)" fill="#1a0f3a" />
          <rect x="18.35" y="5.95" width="2.1" height="4.1" rx="1.05" transform="rotate(-24 19.4 8)" fill="#1a0f3a" />
        </svg>
        <i className="tab-glint pointer-events-none absolute inset-y-0 -left-4 w-3 bg-white/70 blur-[1px]" />
      </span>
      <span aria-hidden="true" className={`inline-block origin-center scale-x-[.9] text-[10.5px] font-black leading-none tracking-[0.05em] ${on ? 'text-[#1a0f3a]' : 'text-[#3b2393]'}`}>{label}</span>
    </Link>
  );
}
