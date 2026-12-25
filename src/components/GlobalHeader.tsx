"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, Download, Menu, NotebookPen, Search, Skull, X } from 'lucide-react';
import { usePathname, Link } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { INSTALLED_EVENT, hasPlayApp, isStandalone, isStoreVisitor, markedInstalled } from '@/lib/appPitch';
import { HELL_LIVE } from '@/lib/hell';
import { PLAY_STORE_URL } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { hasTitleScreen } from '@/lib/gameTheme';
import { HOME_TODAY, openHomeSearch } from '@/lib/homeToday';
import { useAuth } from './AuthProvider';
import LanguageSwitcher from './LanguageSwitcher';
import AuthButton from './AuthButton';
import GamesMenu from './GamesMenu';
import { HeaderSupportButton } from './SupportLink';
import { HeaderTesterButton, useTesterHeader } from './AppTesterInvite';
import LabMark from './LabMark';
import ShowMark from './ShowMark';
import { Stone } from './StoneAvatar';

const HIDE_ON = ['/hidden-word', '/hidden-word-plus', '/equation-signal', '/equation-tower', '/card-janggi', '/point-omok', '/2048', '/magic-square', '/play', '/four-three', '/monorail', '/flip-omok', '/nine-mens-morris', '/hexagon', '/piggy-bank', '/wallgo', '/blind-gomoku', '/black-white', '/laser-janggi', '/nemo-count', '/slitherlink', '/janggi', '/heavy13', '/russian-roulette', '/russian-janggi', '/two-sided-poker', '/masyu', '/nonogram', '/star-battle', '/nurikabe', '/hitori', '/kenken', '/light-up', '/kakuro', '/hex-slitherlink', '/binairo', '/one-stroke', '/color-link'];
/** Game pages that open on a title screen (src/lib/gameTheme.ts) start with their key art, not the site header. */
const TITLE_PATHS: readonly string[] = GAMES.filter((g) => hasTitleScreen(g.id)).map((g) => g.href);
const MOBILE_LINK = 'rounded-xl px-4 py-3 text-sm font-extrabold hover:bg-white';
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
/** '매우 어려움 하러가기' (AI 헬모드), shown once a hell AI is live. */
/** PUZZLTHINK ORIGINAL (/originals, with 퍼즐 크라임): a dark violet chip with a gold wordmark (phone menu). */
const ORIGINAL_LINK = 'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#1a0f3a,#2c1470)] px-3.5 py-2 text-xs font-black tracking-[0.08em] text-[#ffe29a] ring-1 ring-[#c9b6ff]/60 transition hover:shadow-[0_0_16px_rgba(155,123,255,.5)]';
const HELL_LINK = 'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#07060a] px-3.5 py-2 text-xs font-black text-[#ff3355] shadow-[0_0_12px_rgba(255,51,85,.35)] ring-1 ring-[#ff3355]/50 transition hover:shadow-[0_0_20px_rgba(255,51,85,.6)]';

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

/** The same link on the home, where the header also holds the search and the profile: small, and it goes in beside the logo. */
function HomeAppButton({ label }: { label: string }) {
  return (
    <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" data-header-app onClick={() => countPromo('app_click', 'app-header', false)}
      className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#ff6a5e,#e92c3c)] px-2.5 text-[11.5px] font-black leading-none tracking-[-0.03em] text-white transition active:scale-[.98]">
      <Download size={13} className="shrink-0" />{label}
    </a>
  );
}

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
 * version), until "이미 설치했어요" or Chrome says the app is there. The popup's 3-day rest does not touch it. False on the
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

export default function GlobalHeader() {
  const pathname = usePathname();
  const t = useTranslations('Common');
  const [open, setOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(true);
  // The header's highlighted spot is the 개발 blog (owner, 12/02), or 앱 설치 on Android phones that can get the app
  // (owner, 12/24); the blog is in the phone menu for them. 개발자 응원하기 moved to the top of the blog and stays in the
  // phone menu and the footer.
  const tester = useTesterHeader();
  const appShortcut = useAppShortcut();
  const home = HOME_TODAY && pathname === '/';
  const headerCta = appShortcut ? <HeaderAppButton label={t('getApp')} blog={t('devBlog')} /> : <HeaderBlogButton label={t('devBlog')} onClick={() => setOpen(false)} />;
  if (HIDE_ON.some((segment) => pathname.includes(segment)) || TITLE_PATHS.includes(pathname)) return null;

  const links = [
    { href: '/game-list', label: t('gameList') },
    { href: '/records', label: t('records') },
    { href: '/icons', label: t('iconCollection') },
    { href: '/games', label: t('gamesIntro'), wide: true },
  ] as const;
  const closeMenu = () => setOpen(false);
  // 게임 연구소 (/lab): every article section in one place, after the record links (hidden in the Play app by its link rule).
  // The desktop link row skips 아이콘 컬렉션: the icons are a sub-tab of 기록실 (RecordsNav), as in the phone tab bar.
  // The phone menu keeps both.
  const lab = (className: string, size: number, uid: string) => (
    <Link href="/lab" onClick={closeMenu} className={`${className} flex items-center gap-1.5`}><LabMark size={size} uid={uid} still />{t('gameLab')}</Link>
  );
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const rowLink = (href: string, extra = '') => `${ROW_LINK} ${isActive(href) ? ROW_ACTIVE : ROW_PLAIN} ${extra}`;
  const current = (href: string) => (isActive(href) ? 'page' as const : undefined);

  return (
    <>
    <header data-focus-hide className="sticky top-0 z-50 border-b border-black/[0.07] bg-[#f3f0e8]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link href="/" aria-label="PUZZLTHINK" className="flex shrink-0 items-center gap-2.5" onClick={closeMenu}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand mark, a fixed small PNG */}
          <img src="/icons/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0" decoding="async" />
          <span className={`whitespace-nowrap text-sm font-black tracking-[-0.03em] ${home ? appShortcut ? 'max-[399px]:hidden' : 'max-[339px]:hidden' : ''}`}>PUZZLTHINK</span>
        </Link>

        {/* No 게임 dropdown in the link row: 바로 플레이 already lists every game. */}
        <div className="hidden items-center gap-2 lg:flex">
          <LanguageSwitcher compact />
          <AuthButton source="header" />
          {home ? (
            <button type="button" onClick={openHomeSearch} className="order-first mr-1 flex h-10 w-[260px] items-center gap-2 rounded-full bg-white px-4 text-left text-[13px] font-bold text-black/55 ring-1 ring-black/10 transition hover:text-black hover:ring-black/30"><Search size={15} />{t('gameSearchHint')}</button>
          ) : <GamesMenu variant="cta" align="right" />}
        </div>

        {/* Phones, foldables: 기록실 is in the bottom tab bar, so the header keeps 개발 blog (or 앱 설치) beside the menu button. */}
        {home ? (
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            {appShortcut && <HomeAppButton label={t('getApp')} />}
            <button type="button" aria-label={t('gameSearch')} onClick={openHomeSearch} className="flex h-11 w-11 items-center justify-center active:scale-95"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-black/10"><Search size={17} strokeWidth={2.6} /></span></button>
            <HomeProfile />
          </div>
        ) : <div className="ml-auto mr-1 lg:hidden">{headerCta}</div>}
        <button type="button" aria-label={t('menu')} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="rounded-xl p-2 transition hover:bg-white lg:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-black/[0.07] bg-[#f8f6ef] px-5 py-4 lg:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col gap-1">
            <button type="button" aria-expanded={gamesOpen} aria-controls="mobile-games" onClick={() => setGamesOpen((value) => !value)} className={`${MOBILE_LINK} flex items-center justify-between text-left`}>
              {t('games')}<ChevronDown size={16} className={`text-black/45 transition ${gamesOpen ? 'rotate-180' : ''}`} />
            </button>
            {gamesOpen && (
              <ul id="mobile-games" className="mb-1 ml-4 flex flex-col gap-0.5 border-l border-black/[0.08] pl-2">
                {GAMES.map((game) => (
                  <li key={game.id}>
                    <Link href={game.href} onClick={closeMenu} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-black/75 hover:bg-white hover:text-black">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: game.color }} />{t(game.id)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/originals" onClick={closeMenu} className={`${ORIGINAL_LINK} my-1 w-fit !px-4 !py-3 !text-sm`}><span className="text-[#c9b6ff]">PUZZLTHINK</span>ORIGINAL</Link>
            <Link href="/shows" onClick={closeMenu} className={`${MOBILE_LINK} flex items-center gap-1.5`}><ShowMark size={20} />{t('showGames')}</Link>
            {HELL_LIVE.length > 0 && <Link href="/hell" onClick={closeMenu} className={`${HELL_LINK} my-1 w-fit !px-4 !py-3 !text-sm`}><Skull size={15} />{t('hellModeGo')}</Link>}
            {links.slice(0, 3).map((item) => <Link key={item.href} href={item.href} onClick={closeMenu} className={MOBILE_LINK}>{item.label}</Link>)}
            {lab(MOBILE_LINK, 20, 'lab-menu')}
            {links.slice(3).map((item) => <Link key={item.href} href={item.href} onClick={closeMenu} className={MOBILE_LINK}>{item.label}</Link>)}
            <Link href="/devlog" onClick={closeMenu} className={`${MOBILE_LINK} flex items-center gap-1.5`}><NotebookPen size={17} className="text-[#c99a1e]" />{t('devBlog')}</Link>
            <div className="mt-2 flex flex-col gap-2 border-t border-black/[0.07] pt-3">{tester && <HeaderTesterButton />}<HeaderSupportButton full /><AuthButton full source="header_menu" /><LanguageSwitcher /></div>
          </nav>
        </div>
      )}
    </header>

    {/* Desktop link row (not sticky): every link fits from lg (1024px) in Korean and English. */}
    <nav data-focus-hide aria-label={t('siteNav')} className="hidden border-b border-black/[0.07] bg-[#f3f0e8] lg:block">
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
        <Link href="/devlog" aria-current={current('/devlog')} className={rowLink('/devlog', 'ml-auto')}><NotebookPen size={14} className="text-[#c99a1e]" />{t('devBlog')}</Link>
      </div>
    </nav>
    </>
  );
}
