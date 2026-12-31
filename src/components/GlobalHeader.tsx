"use client";

import { Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Menu, NotebookPen, Search, Skull } from 'lucide-react';
import { usePathname, Link } from '@/i18n/routing';
import { inJob } from '@/content/job/tabs';
import { GAMES } from '@/lib/gameCatalog';
import { INSTALLED_EVENT, hasPlayApp, inStoreCountry, isStandalone, isStoreVisitor, markedInstalled } from '@/lib/appPitch';
import { isAndroid, isIOS } from '@/lib/appTester';
import { HELL_LIVE } from '@/lib/hell';
import { PLAY_STORE_URL, isPlayApp } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { hasTitleScreen } from '@/lib/gameTheme';
import { HOME_TODAY, openHomeSearch } from '@/lib/homeToday';
import { rememberVisit } from '@/lib/recentGames';
import { useAuth } from './AuthProvider';
import LanguageSwitcher from './LanguageSwitcher';
import AuthButton from './AuthButton';
import GamesMenu from './GamesMenu';
import { useTesterHeader } from './AppTesterInvite';
import LabMark from './LabMark';
import { menuClick } from './home/homeClick';
import PhoneMenu from './menu/PhoneMenu';
import ShowMark from './ShowMark';
import { Stone } from './StoneAvatar';
import JobMark from './job/JobMark';
import { JobLinkRow } from './job/JobTabBar';

/** Loads with the first tap. If its code cannot load, it closes again and the button still works. */
const GameSearch = lazy<(p: { onClose: () => void }) => ReactNode>(() => import('./home/GameSearch').catch(() => ({ default: SearchGone })));
function SearchGone({ onClose }: { onClose: () => void }) {
  useEffect(() => onClose(), [onClose]);
  return null;
}

const HIDE_ON = ['/puzzle-stage', '/hidden-word', '/hidden-word-plus', '/equation-signal', '/equation-tower', '/card-janggi', '/point-omok', '/2048', '/magic-square', '/play', '/four-three', '/monorail', '/flip-omok', '/nine-mens-morris', '/hexagon', '/piggy-bank', '/wallgo', '/blind-gomoku', '/black-white', '/laser-janggi', '/nemo-count', '/slitherlink', '/janggi', '/heavy13', '/russian-roulette', '/russian-janggi', '/two-sided-poker', '/masyu', '/nonogram', '/star-battle', '/nurikabe', '/hitori', '/kenken', '/light-up', '/kakuro', '/hex-slitherlink', '/binairo', '/one-stroke', '/color-link'];
/** Game pages that open on a title screen (src/lib/gameTheme.ts) start with their key art, not the site header. */
const TITLE_PATHS: readonly string[] = GAMES.filter((g) => hasTitleScreen(g.id)).map((g) => g.href);
/**
 * Desktop (lg+) is two rows. Row 1 is the sticky h-16 bar: logo on the left, 언어 / 로그인 / 바로 플레이 on the right.
 * Row 2 holds the site links as plain text and scrolls away with the page, so the sticky height stays 4rem and every
 * offset that depends on it (scroll-mt-20, top-20 toasts, top-24 / 6rem sticky ads) is unchanged.
 * Only two links carry colour: ORIGINAL (a small flat chip) and 매우 어려움 (red text). The current page is marked.
 */
const ROW_LINK = 'relative flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[13px] font-bold transition after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full';
const ROW_PLAIN = 'text-black/55 hover:text-black';
const ROW_ACTIVE = 'text-black after:bg-black';
/** PUZZLTHINK ORIGINAL on the desktop link row: the brand colours, flat (no glow, no ring). */
const ORIGINAL_CHIP = 'rounded-full bg-[#1f1250] px-2.5 py-1 text-[11px] font-black tracking-[0.08em] text-[#ffe29a] transition group-hover:bg-[#2c1470]';
/** 개발 blog: a dark chip with a gold glow, in the spot 개발자 응원하기 had (desktop row and phones). */
function HeaderBlogButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <Link href="/devlog" onClick={onClick}
      className="group relative flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl bg-[#0a0a0f] pl-2.5 pr-3 text-white shadow-[0_0_14px_rgba(255,204,77,.35),inset_0_0_10px_rgba(255,204,77,.14)] ring-1 ring-[#ffcc4d]/60 transition hover:shadow-[0_0_22px_rgba(255,204,77,.6),inset_0_0_12px_rgba(255,204,77,.25)]">
      <span className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-[#ffe29a] to-transparent" />
      <NotebookPen size={15} className="shrink-0 text-[#ffcc4d] drop-shadow-[0_0_6px_#ffcc4d] transition group-hover:scale-110" />
      <span className="text-[12.5px] font-black leading-none tracking-[-0.02em] [text-shadow:0_0_8px_rgba(255,204,77,.7)]">{label}</span>
    </Link>
  );
}

/**
 * 앱 설치: the Play Store page, in the blog button's spot on phones that can get the app. Same height and width as the blog
 * button, so the swap after mount moves nothing. A plain link: no gift or reward is promised here (Google Play policy).
 */
function HeaderAppButton({ label, blog }: { label: string; blog: string }) {
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" data-header-app onClick={() => countPromo('app_click', 'app-header', false)}
      className="relative flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[linear-gradient(135deg,#ff6a5e,#e92c3c)] pl-2.5 pr-3 text-[12.5px] font-black leading-none tracking-[-0.02em] text-white shadow-[0_4px_14px_rgba(233,44,60,.3)] transition active:scale-[.98]">
      {/* the blog button's own content, unseen: it sets the width in every language */}
      <span aria-hidden className="invisible flex items-center gap-2"><NotebookPen size={15} className="shrink-0" />{blog}</span>
      <span className="absolute inset-0 flex items-center justify-center gap-1.5"><Download size={15} className="shrink-0" />{label}</span>
    </a>
  );
}

/** The same link on the home, in the search button's spot (owner, 12/31): the search is at the top of the phone menu for them. */
function HomeAppButton({ label }: { label: string }) {
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" data-header-app onClick={() => countPromo('app_click', 'app-header', false)}
      className="mr-1 flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#ff6a5e,#e92c3c)] px-3 text-[12px] font-black leading-none tracking-[-0.03em] text-white transition active:scale-[.98]">
      <Download size={14} className="shrink-0" />{label}
    </a>
  );
}

/** And on the desktop link row, in the blog link's spot (owner, 12/31): Google Play on a computer installs to the visitor's phone. */
function RowAppButton({ label }: { label: string }) {
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" data-header-app onClick={() => countPromo('app_click', 'app-header-pc', false)}
      className="ml-auto mr-3 flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#ff6a5e,#e92c3c)] px-3.5 text-[12.5px] font-black tracking-[-0.02em] text-white transition hover:brightness-105 active:scale-[.98]">
      <Download size={14} className="shrink-0" />{label}
    </a>
  );
}

/** 취업띵크 pages: the way to the section's own front, in the header's highlighted spot (the tab bar's 홈 leaves for the site's home). */
const JobWord = () => <Link href="/job" className="flex h-9 items-center gap-1 rounded-full bg-white/12 pl-1.5 pr-3 text-[14px] font-black tracking-[-0.04em] text-white"><JobMark size={24} uid="job-word" tone="dark" />취업띵크</Link>;

/** The home's profile spot on phones: my stone, or 로그인. One fixed width, so nothing beside it moves when the account is known. */
function HomeProfile() {
  const t = useTranslations('Common');
  const { user, ready, nickname } = useAuth();
  return (
    <span className="flex h-11 w-[52px] shrink-0 items-center justify-center">
      {ready && (user ? <Link href={{ pathname: '/records', hash: 'my-icon' }} aria-label={t('records')} className="flex h-11 w-11 items-center justify-center active:scale-95"><Stone name={nickname?.trim() || 'me'} size={34} /></Link>
        : <Link href="/records" className="flex h-9 w-full items-center justify-center rounded-full bg-[#17201e] text-[11.5px] font-black tracking-[-0.03em] text-white active:scale-95">{t('signInShort')}</Link>)}
    </span>
  );
}

/**
 * Whether the phone header offers 앱 설치: visitors the app is out for, in the browser (not the app, not the home-screen
 * version), until "이미 설치했어요" or Chrome says the app is there. The popup's rest does not touch it. False on the
 * server and the first render.
 */
function useAppShortcut() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!isStoreVisitor() || isStandalone() || markedInstalled()) return;
    let alive = true;
    hasPlayApp().then((has) => { if (alive && !has && !markedInstalled()) setOn(true); });
    const off = () => setOn(false);
    window.addEventListener(INSTALLED_EVENT, off);
    return () => { alive = false; window.removeEventListener(INSTALLED_EVENT, off); };
  }, []);
  return on;
}

/** Whether the desktop link row offers it: a computer in a country the app is out in. False on the server, so the blog link is in the page. */
function useRowApp() {
  const [on, setOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the device is known only in the browser
  useEffect(() => { setOn(!isAndroid() && !isIOS() && !isPlayApp() && inStoreCountry()); }, []);
  return on;
}

export default function GlobalHeader() {
  const pathname = usePathname();
  const t = useTranslations('Common');
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => { setOpen(false); opener.current?.focus({ preventScroll: true }); }, []);
  const openSearch = useCallback(() => { setOpen(false); setSearching(true); }, []);
  const closeSearch = useCallback(() => { setSearching(false); opener.current?.focus({ preventScroll: true }); }, []);
  // 이어서 하기 / 최근 플레이: every game page counts, however it was reached
  useEffect(() => { rememberVisit(pathname); }, [pathname]);
  // The header's highlighted spot is the 개발 blog (owner, 12/02), or 앱 설치 on Android phones that can get the app
  // (owner, 12/24); the blog is in the phone menu for them, and in 게임 연구소 for everyone. 개발자 응원하기 moved to the top of the blog and stays in the
  // phone menu and the footer.
  const tester = useTesterHeader();
  const appShortcut = useAppShortcut();
  const rowApp = useRowApp();
  const home = HOME_TODAY && pathname === '/';
  const headerCta = appShortcut ? <HeaderAppButton label={t('getApp')} blog={t('devBlog')} /> : <HeaderBlogButton label={t('devBlog')} onClick={() => setOpen(false)} />;
  if (HIDE_ON.some((segment) => pathname.includes(segment)) || TITLE_PATHS.includes(pathname)) return null;

  const links = [
    { href: '/game-list', label: t('gameList') },
    { href: '/records', label: t('records') },
    { href: '/icons', label: t('iconCollection') },
    { href: '/games', label: t('gamesIntro'), wide: true },
  ] as const;
  // 게임 연구소 (/lab): every article section in one place, after the record links (hidden in the Play app by its link rule).
  // The desktop link row skips 아이콘 컬렉션: the icons are a sub-tab of 기록실 (RecordsNav), as in the phone tab bar.
  // The phone menu has both.
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const job = inJob(pathname); // 취업띵크 wears blue, and its own links in the desktop row
  const rowLink = (href: string, extra = '') => `${ROW_LINK} ${isActive(href) ? ROW_ACTIVE : ROW_PLAIN} ${extra}`;
  const current = (href: string) => (isActive(href) ? 'page' as const : undefined);

  return (
    <>
    <header data-focus-hide className={`sticky top-0 z-50 border-b backdrop-blur-xl ${job ? 'border-white/10 bg-[#17306f]/95 text-white' : 'border-black/[0.07] bg-[#f3f0e8]/90'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link href="/" aria-label="PUZZLTHINK" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand mark, a fixed small PNG */}
          <img src="/icons/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0" decoding="async" />
          <span className={`whitespace-nowrap text-sm font-black tracking-[-0.03em] ${home ? appShortcut ? 'max-[374px]:hidden' : 'max-[339px]:hidden' : ''}`}>PUZZLTHINK</span>
        </Link>

        {/* No 게임 dropdown in the link row: 바로 플레이 already lists every game. */}
        <div className="hidden items-center gap-2 lg:flex">
          {/* 취업띵크 is Korean only: the switch would only bounce back. */}
          {!job && <LanguageSwitcher compact />}
          <AuthButton source="header" />
          {home ? (
            <button type="button" onClick={openHomeSearch} className="order-first mr-1 flex h-10 w-[260px] items-center gap-2 rounded-full bg-white px-4 text-left text-[13px] font-bold text-black/55 ring-1 ring-black/10 transition hover:text-black hover:ring-black/30"><Search size={15} />{t('gameSearchHint')}</button>
          ) : <GamesMenu variant="cta" align="right" />}
        </div>

        {/* Phones, foldables: 기록실 is in the bottom tab bar, so the header keeps 개발 blog (or 앱 설치) beside the menu button. */}
        {home ? (
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            {appShortcut ? <HomeAppButton label={t('getApp')} />
              : <button type="button" aria-label={t('gameSearch')} onClick={openHomeSearch} className="flex h-11 w-11 items-center justify-center active:scale-95"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-black/10"><Search size={17} strokeWidth={2.6} /></span></button>}
            <HomeProfile />
          </div>
        ) : <div className="ml-auto mr-1 lg:hidden">{job ? <JobWord /> : headerCta}</div>}
        <button ref={opener} type="button" aria-label={t('menu')} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? 'phone-menu' : undefined} onClick={() => { setOpen(true); menuClick('open', 'menu'); }} className="-mr-3 flex h-11 w-11 items-center justify-center rounded-xl transition hover:bg-white/20 lg:hidden"><Menu size={20} /></button>
      </div>

    </header>

    {/* Outside the header: its backdrop blur would hold a fixed layer inside its own box. */}
    {open && <PhoneMenu app={appShortcut} tester={tester} onClose={closeMenu} onSearch={openSearch} />}
    {searching && <Suspense fallback={null}><GameSearch onClose={closeSearch} /></Suspense>}

    {job && <JobLinkRow path={pathname} />}
    {/* Desktop link row (not sticky): every link fits from lg (1024px) in Korean and English. */}
    <nav data-focus-hide aria-label={t('siteNav')} className={`hidden border-b border-black/[0.07] bg-[#f3f0e8] ${job ? '' : 'lg:block'}`}>
      <div className="mx-auto flex max-w-7xl items-center px-5">
        <Link href="/originals" aria-current={current('/originals')} className={`${rowLink('/originals')} group`}>
          <span className={ORIGINAL_CHIP}><span className="text-[#c9b6ff]">PUZZLTHINK</span> ORIGINAL</span>
        </Link>
        <Link href="/shows" aria-current={current('/shows')} className={rowLink('/shows')}><ShowMark size={16} />{t('showGames')}</Link>
        {HELL_LIVE.length > 0 && (
          <Link href="/hell" aria-current={current('/hell')} className={`${ROW_LINK} ${isActive('/hell') ? 'text-[#d61f3c] after:bg-[#d61f3c]' : 'text-[#d61f3c]/85 hover:text-[#d61f3c]'}`}>
            <Skull size={14} />{t('hellMode')}
          </Link>
        )}
        <span aria-hidden className="mx-2 h-4 w-px bg-black/10" />
        {links.slice(0, 2).map((item) => <Link key={item.href} href={item.href} aria-current={current(item.href)} className={rowLink(item.href)}>{item.label}</Link>)}
        <Link href="/lab" aria-current={current('/lab')} className={rowLink('/lab')}><LabMark size={15} uid="lab-nav" still />{t('gameLab')}</Link>
        {links.slice(3).map((item) => <Link key={item.href} href={item.href} aria-current={current(item.href)} className={rowLink(item.href)}>{item.label}</Link>)}
        {rowApp ? <RowAppButton label={t('getApp')} />
          : <Link href="/devlog" aria-current={current('/devlog')} className={rowLink('/devlog', 'ml-auto')}><NotebookPen size={14} className="text-[#c99a1e]" />{t('devBlog')}</Link>}
      </div>
    </nav>
    </>
  );
}
