"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, Menu, NotebookPen, Skull, X } from 'lucide-react';
import { usePathname, Link } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { HELL_LIVE } from '@/lib/hell';
import { hasTitleScreen } from '@/lib/gameTheme';
import LanguageSwitcher from './LanguageSwitcher';
import AuthButton from './AuthButton';
import GamesMenu from './GamesMenu';
import { HeaderSupportButton } from './SupportLink';
import { HeaderTesterButton, useTesterHeader } from './AppTesterInvite';
import LabMark from './LabMark';

const HIDE_ON = ['/hidden-word', '/hidden-word-plus', '/equation-signal', '/equation-tower', '/card-janggi', '/point-omok', '/2048', '/magic-square', '/play', '/four-three', '/monorail', '/flip-omok', '/nine-mens-morris', '/hexagon', '/piggy-bank', '/wallgo', '/blind-gomoku', '/black-white', '/laser-janggi', '/nemo-count', '/slitherlink', '/janggi', '/heavy13', '/russian-roulette', '/russian-janggi', '/two-sided-poker', '/masyu', '/nonogram', '/star-battle', '/nurikabe', '/hitori', '/kenken', '/light-up', '/kakuro', '/hex-slitherlink', '/binairo', '/one-stroke', '/color-link'];
/** Game pages that open on a title screen (src/lib/gameTheme.ts) start with their key art, not the site header. */
const TITLE_PATHS: readonly string[] = GAMES.filter((g) => hasTitleScreen(g.id)).map((g) => g.href);
const NAV_LINK = 'whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold text-black/55 transition hover:bg-white/70 hover:text-black';
const MOBILE_LINK = 'rounded-xl px-4 py-3 text-sm font-extrabold hover:bg-white';
/** '매우 어려움 하러가기' (AI 헬모드), shown once a hell AI is live. */
/** PUZZLTHINK ORIGINAL (/originals, with 퍼즐 크라임): a dark violet chip with a gold wordmark, first in the nav. */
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

export default function GlobalHeader() {
  const pathname = usePathname();
  const t = useTranslations('Common');
  const [open, setOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(true);
  // The header's highlighted spot is the 개발 blog (owner, 12/02). 개발자 응원하기 moved to the top of the blog and
  // stays in the phone menu and the footer. Testers find "테스트 앱 설치" in the phone menu.
  const tester = useTesterHeader();
  const headerCta = <HeaderBlogButton label={t('devBlog')} onClick={() => setOpen(false)} />;
  if (HIDE_ON.some((segment) => pathname.includes(segment)) || TITLE_PATHS.includes(pathname)) return null;

  const links = [
    { href: '/game-list', label: t('gameList') },
    { href: '/records', label: t('records') },
    { href: '/icons', label: t('iconCollection') },
    { href: '/games', label: t('gamesIntro'), wide: true },
  ] as const;
  const closeMenu = () => setOpen(false);
  // 게임 연구소 (/lab): every article section in one place, after the record links (hidden in the Play app by its link rule).
  // On the desktop row it takes the 아이콘 컬렉션 spot (the row has no room for both): the icons are a sub-tab of 기록실
  // (RecordsNav), as in the phone tab bar. The phone menu keeps both.
  // The flask shows from xl on the desktop row (at lg the row is full) and always in the phone menu.
  const lab = (className: string, size: number, uid: string, markClass = '') => (
    <Link href="/lab" onClick={closeMenu} className={`${className} flex items-center gap-1.5`}><LabMark size={size} uid={uid} still className={markClass} />{t('gameLab')}</Link>
  );

  return (
    <header data-focus-hide className="sticky top-0 z-50 border-b border-black/[0.07] bg-[#f3f0e8]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" onClick={closeMenu}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand mark, a fixed small PNG */}
          <img src="/icons/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0" decoding="async" />
          <span className="text-sm font-black tracking-[-0.03em]">PUZZLTHINK</span>
        </Link>

        {/* No 게임 dropdown here: 바로 플레이 on the right already lists every game. */}
        <nav className="hidden items-center gap-1 lg:flex">
          <Link href="/originals" className={ORIGINAL_LINK}><span className="text-[#c9b6ff]">PUZZLTHINK</span>ORIGINAL</Link>
          {HELL_LIVE.length > 0 && <Link href="/hell" className={HELL_LINK}><Skull size={13} />{t('hellMode')}</Link>}
          {/* 게임소개 only once there is room (it stays in the phone menu and the footer). */}
          {links.slice(0, 2).map((item) => <Link key={item.href} href={item.href} className={NAV_LINK}>{item.label}</Link>)}
          {lab(NAV_LINK, 16, 'lab-nav', 'hidden xl:block')}
          {links.slice(3).map((item) => <Link key={item.href} href={item.href} className={`${NAV_LINK} hidden xl:block`}>{item.label}</Link>)}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {headerCta}
          <LanguageSwitcher compact />
          <AuthButton source="header" />
          <GamesMenu variant="cta" align="right" />
        </div>

        {/* Phones, foldables: 기록실 is in the bottom tab bar, so the header keeps 개발 blog beside the menu button. */}
        <div className="ml-auto mr-1 lg:hidden">{headerCta}</div>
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
            {HELL_LIVE.length > 0 && <Link href="/hell" onClick={closeMenu} className={`${HELL_LINK} my-1 w-fit !px-4 !py-3 !text-sm`}><Skull size={15} />{t('hellModeGo')}</Link>}
            {links.slice(0, 3).map((item) => <Link key={item.href} href={item.href} onClick={closeMenu} className={MOBILE_LINK}>{item.label}</Link>)}
            {lab(MOBILE_LINK, 20, 'lab-menu')}
            {links.slice(3).map((item) => <Link key={item.href} href={item.href} onClick={closeMenu} className={MOBILE_LINK}>{item.label}</Link>)}
            <div className="mt-2 flex flex-col gap-2 border-t border-black/[0.07] pt-3">{tester && <HeaderTesterButton full />}<HeaderSupportButton full /><AuthButton full source="header_menu" /><LanguageSwitcher /></div>
          </nav>
        </div>
      )}
    </header>
  );
}
