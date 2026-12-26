"use client";

import { useTranslations } from 'next-intl';
import { Home, Trophy } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { inJob } from '@/content/job/tabs';
import { isGamePath } from '@/lib/siteBus';
import JobTabBar from './job/JobTabBar';
import LabMark from './LabMark';
import OriginalFace from './OriginalFace';
import ShowMark from './ShowMark';

/**
 * Phones, foldables and tablets (under 1024px): the bottom tab bar on every page outside a game — 홈, 방송 게임 (/shows: the
 * games by the TV show they come from; also lit on /survival-games, the shows' rule archive), ORIGINAL (the raised middle
 * button, /originals: the site's own games and 퍼즐 크라임), 기록실 (also lit on /icons: the 아이콘 컬렉션 is a sub-tab of the
 * records, RecordsNav), 연구소 (/lab, 게임 연구소: every article section in one place). Inside a game the bar is gone (boards
 * and their buttons reach the bottom edge). 취업띵크 (/job) has a bar of its own, JobTabBar.
 */
export default function MobileTabBar() {
  const t = useTranslations('TabBar');
  const pathname = usePathname();
  if (isGamePath(pathname)) return null;
  if (inJob(pathname)) return <JobTabBar path={pathname} />;

  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const shows = under('/shows') || under('/survival-games');
  const lab = under('/lab');
  const tab = (href: '/' | '/shows' | '/records' | '/lab', label: string, icon: React.ReactNode, on: boolean, aria?: string) => {
    return (
      <Link href={href} aria-current={on ? 'page' : undefined} aria-label={aria} className={`relative flex flex-col items-center gap-0.5 pt-2 text-[10px] font-black transition active:scale-95 ${on ? 'text-[#17201e]' : 'text-black/35'}`}>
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
        {tab('/shows', t('shows'), <ShowMark size={22} className={`-my-px ${shows ? '' : 'opacity-45'}`} />, shows, t('showsLabel'))}
        <OriginalTab on={pathname.startsWith('/originals') || pathname.startsWith('/puzzle-crime')} label={t('original')} aria={t('originalLabel')} />
        {tab('/records', t('records'), <Trophy size={20} />, under('/records') || under('/icons'))}
        {tab('/lab', t('lab'), <LabMark size={22} uid="lab-tab" className={`-my-px ${lab ? '' : 'opacity-75'}`} />, lab)}
      </nav>
    </>
  );
}

/**
 * The raised middle button: a violet holo coin that stands out of the bar, with the PUZZLTHINK mark in gold-to-violet holo,
 * a holo rim, and a glint that crosses it every few seconds; the condensed ORIGINAL wordmark sits under it in deep violet.
 * Selected, the rim turns gold, the coin glows and a short holo bar underlines the word. The glint stops under
 * prefers-reduced-motion (globals.css).
 */
function OriginalTab({ on, label, aria }: { on: boolean; label: string; aria: string }) {
  return (
    <Link href="/originals" aria-current={on ? 'page' : undefined} aria-label={aria} className="group relative flex flex-col items-center gap-[5px]">
      <span className={`tab-orig relative -mt-6 block h-[56px] w-[56px] rounded-full p-[2.5px] ring-4 ring-[#fbfaf5] transition duration-200 group-active:scale-95 ${on
        ? 'bg-[linear-gradient(135deg,#fff0bf,#e0a83a_45%,#ffe9a6_70%,#b8801f)] shadow-[0_8px_26px_rgba(124,92,255,.75)]'
        : 'bg-[conic-gradient(from_210deg,#e8c77a,#ff9ed8,#8fd0ff,#9b7bff,#e8c77a)] shadow-[0_8px_20px_rgba(44,20,112,.42)]'}`}>
        <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[radial-gradient(90%_90%_at_32%_18%,#5b37c9_0%,#2c1470_48%,#120a2c_100%)]">
          <OriginalFace size={51} uid="tab-orig-g" />
          <i className="tab-glint pointer-events-none absolute inset-y-0 -left-5 w-3.5 bg-white/45 blur-[2px]" />
        </span>
      </span>
      <span aria-hidden="true" className={`relative inline-block origin-center scale-x-[.92] text-[10.5px] font-black leading-none tracking-[0.05em] ${on ? 'text-[#1a0f3a]' : 'text-[#3b2393]'}`}>
        {label}
        {on && <i className="tab-holo absolute -bottom-[5px] left-1/2 h-[2.5px] w-8 -translate-x-1/2 rounded-full" />}
      </span>
    </Link>
  );
}
