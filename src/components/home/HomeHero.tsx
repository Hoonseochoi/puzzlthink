"use client";

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, ChevronLeft, ChevronRight, Music, Scissors, Search, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type Glance, NY27_END, NY27_FROM, teamName, teamOf, teamShort } from '@/lib/regionWar';
import { type HalfTop, halfTop3 } from '@/lib/halfApi';
import { accOf } from '@/lib/half/share';
import { useAuth } from '../AuthProvider';
import { Stone } from '../StoneAvatar';
import SkinDecor, { SkinPattern, useHeroSkin } from '../BannerSkin';
import RegionArt, { RegionArtStyle } from '../slitherlink/region/RegionArt';
import TowerArt from '../puzzleTower/TowerArt';
import { HalfHeroArt } from '../puzzleHalf/HalfArt';
import { useNow } from '@/lib/useNow';
import type { Races } from './homeData';
import { useHomeEvents } from './homeData';
import { homeClick } from './homeClick';
import HomeMansionSlides from './HomeMansionSlides';
import { useTimeLeft } from './dailyEntries';
import StageHero, { STAGE_BANNER, STAGE_BG, STAGE_CTA, STAGE_HREF, stageHeroText } from './StageHero';

type Href = typeof STAGE_HREF | '/puzzle-half' | '/region-war' | '/puzzle-tower' | '/puzzle-mansion' | '/proposition-go' | '/hell' | '/records';
type Card = { key: string; href: Href; hash?: string; icon: ReactNode; tag: string; title: string; sub: string; subLong?: string; leader?: ReactNode; cta: string; bg: string; accent: string; ink: string; decor: ReactNode; art: ReactNode; ctaBg?: string; titleClass?: string };

const STONES = ['#ff5c77', null, '#5ff0ff', null, '#ffd36e', null, '#9b7bff', '#5ff0ff', null];
/** 명제 바둑's board: a few coloured stones with their eyes. */
const PropBoard = () => (
  <span className="absolute -bottom-3 -right-3 grid h-[158px] w-[158px] rotate-[7deg] grid-cols-3 gap-1.5 rounded-[26px] bg-[#1b1240] p-3 shadow-[0_18px_40px_rgba(0,0,0,.45)] ring-1 ring-[#c9b6ff]/40 sm:right-8 sm:h-[212px] sm:w-[212px] lg:-bottom-6 lg:right-6 lg:h-[250px] lg:w-[250px] xl:right-10 xl:h-[290px] xl:w-[290px] lg:gap-3 lg:rounded-[42px] lg:p-6">
    {STONES.map((c, i) => (
      <span key={i} className="flex aspect-square items-center justify-center rounded-[9px] bg-white/[.07] lg:rounded-2xl">
        {c && <span className="relative h-[78%] w-[78%] rounded-full shadow-[inset_0_-3px_0_rgba(0,0,0,.22)]" style={{ background: c }}><i className="absolute left-[30%] top-[30%] h-[26%] w-[11%] rounded-full bg-[#140a33]" /><i className="absolute right-[30%] top-[30%] h-[26%] w-[11%] rounded-full bg-[#140a33]" /></span>}
      </span>
    ))}
  </span>
);

/**
 * The one hero: today's picks as cards to swipe: 퍼즐하프, 퍼즐 크라임 EP.2, then the events the home already knows (region
 * war while a season runs, then useHomeEvents). The row never turns by itself, and only the first card's picture is in the
 * server HTML.
 */
export default function HomeHero({ races, glance, region }: { races: Races; glance: Glance | null; region: string | null | undefined }) {
  const t = useTranslations('HomeToday');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const left = useTimeLeft();
  const { user } = useAuth();
  const war = useHeroSkin('region');
  const today = useNow();
  const events = useHomeEvents(races);
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState(false);
  // 퍼즐스테이지's card before its opening: only for a browser that asks (?stage-banner=1)
  const [stagePeek, setStagePeek] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = window.setTimeout(() => { setReady(true); setStagePeek(new URLSearchParams(window.location.search).has('stage-banner')); }, 0); return () => window.clearTimeout(id); }, []);
  // 퍼즐하프's card: today's first three (owner 12/27), once somebody has finished the day
  const [halfTop, setHalfTop] = useState<HalfTop[]>([]);
  useEffect(() => { let alive = true; halfTop3().then((rows) => { if (alive) setHalfTop(rows); }); return () => { alive = false; }; }, []);

  const top = glance?.top ?? (glance?.leader ? [glance.leader] : []);
  const ends = left(region);
  const cards: Card[] = [];
  // 퍼즐하프 (owner 12/27; second since the region war card moved in front of it): 오늘의 하프, with the cut playing on a loop. Fixed colours: this card is in the stored HTML.
  cards.push({
    key: 'half', href: '/puzzle-half', icon: <Scissors size={13} />, tag: t('halfTag'), title: t('halfTitle'), sub: t('halfSub'), subLong: t('halfSubLong'), cta: t('halfCta'),
    leader: halfTop.length ? (
      <span className="flex w-full min-w-0 flex-col gap-[3px]">
        {halfTop.map((r) => (
          <span key={r.rank} className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-black leading-4 tracking-[-0.02em] lg:text-[13px]">
            <i className={`w-2.5 shrink-0 text-center font-mono not-italic ${r.rank === 1 ? 'text-[#ffd15c]' : 'text-white/55'}`}>{r.rank}</i>
            <Stone name={r.name ?? '?'} size={16} stone={r.stone} />
            <span className="min-w-0 max-w-[92px] truncate lg:max-w-[180px]">{r.name ?? '—'}</span>
            <span className="shrink-0 font-mono text-[10.5px] text-[#ffd15c] lg:text-[12px]">{accOf(r.acc)}</span>
          </span>
        ))}
        {/* while the day's list is short the line of what the game is stays under it */}
        {halfTop.length < 3 && <span className={`mt-1 break-keep text-[12px] font-bold leading-4 text-white/75 lg:text-[13.5px] lg:leading-5 ${halfTop.length === 1 ? 'line-clamp-2' : 'line-clamp-1'}`}>{t('halfSub')}</span>}
      </span>
    ) : undefined,
    bg: 'radial-gradient(75% 90% at 62% 50%, rgba(255,107,87,.3), transparent 70%), radial-gradient(70% 95% at 100% 55%, rgba(63,140,255,.42), transparent 72%), #150e1f', accent: '#ffd15c', ink: '#1d1024', decor: null,
    art: <HalfHeroArt className="absolute -bottom-3 -right-5 h-[186px] w-[186px] sm:right-6 sm:h-[240px] sm:w-[240px] lg:bottom-auto lg:right-10 lg:top-1/2 lg:h-[320px] lg:w-[320px] lg:-translate-y-1/2 xl:right-24 xl:h-[350px] xl:w-[350px]" />,
  });
  // 퍼즐 크라임 EP.2 next (first until 12/27), with its slideshow, on both homes: the game is in Korean and in English.
  // It opens at the game's own door (#enter), where a guest signs in.
  cards.push({
    key: 'ep2-slides', href: '/puzzle-mansion', hash: 'enter', icon: <Search size={13} />, tag: t('mansionTag'), title: t('crimeTitle'), sub: t('mansionSub'), subLong: t('mansionSubLong'), cta: user ? t('crimeCta') : t('mansionCta'),
    bg: '#120f12', accent: '#f0c46a', ink: '#1b1206', decor: null, art: <HomeMansionSlides />,
  });
  // 지역대전: the eight games on the lit map; the 2027 New Year season's sky from the evening before it until it ends (the
  // stored HTML can be days old, so the dates are read only once the browser has the card)
  const ny = ready && today > NY27_FROM - 86_400_000 && today < NY27_END, soon = ny && today < NY27_FROM;
  // 지역대전 goes to the very front (owner 12/27, the New Year season), before 퍼즐하프.
  if (region !== null) cards.unshift({
    key: 'region', href: '/region-war', icon: <Swords size={13} />, tag: soon ? t('regionNySoon') : ends ?? t('picks'), title: t(ny ? 'regionNyTitle' : 'regionTitle'), sub: t(ny ? 'regionNySub' : 'regionSub'), subLong: t('regionSubLong'), cta: t('regionCta'),
    bg: ny ? 'radial-gradient(80% 120% at 78% 55%, rgba(255,150,50,.5), transparent 68%), linear-gradient(180deg, #14062c 0%, #4a0c34 52%, #8f1424 100%)' : war.bg, accent: '#ffd36e', ink: '#17201e', decor: ny ? null : <SkinPattern look={war.look} />,
    // the regions in first and second right now (owner 12/27)
    leader: top.length ? (
      <span className="flex w-full min-w-0 flex-col gap-0.5 lg:gap-1">
        {top.map((r, i) => (
          <span key={r.team} data-region-top={i + 1} className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-black leading-[15px] tracking-[-0.02em] [text-shadow:0_1px_6px_rgba(0,0,0,.45)] lg:text-[14px] lg:leading-5">
            <i className={`shrink-0 not-italic ${i ? 'text-white/75' : 'text-[#ffd36e]'}`}>{t('regionRank', { n: i + 1 })}</i>
            <i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: teamOf(r.team)?.color }} />
            {/* a phone's half of the card is narrow: 「충청」 there, 「대전·세종·충청」 on a wide one (the English codes say little) */}
            <span className="min-w-0 truncate">{locale === 'en' ? teamName(r.team, locale) : <><span className="lg:hidden">{teamShort(r.team, locale)}</span><span className="hidden lg:inline">{teamName(r.team, locale)}</span></>}</span>
            <span className="shrink-0 tabular-nums text-[#ffd36e]">{t('regionScore', { score: r.score })}</span>
          </span>
        ))}
      </span>
    ) : !ny && glance ? <span className="truncate text-[12px] font-black text-white/80">{t('regionEmpty')}</span> : undefined,
    art: <><RegionArtStyle /><RegionArt id="rwhero" shape="square" newYear={ny} className="absolute -bottom-4 -right-[30px] h-[196px] w-[196px] overflow-visible sm:-right-1 sm:h-[256px] sm:w-[256px] lg:-bottom-3 lg:right-3 lg:h-[350px] lg:w-[350px] xl:right-16 xl:h-[356px] xl:w-[356px]" /></>,
  });
  // 퍼즐스테이지 (owner 12/28): in front of everything once it opens
  if (STAGE_BANNER || stagePeek) {
    const s = stageHeroText(locale === 'en');
    cards.unshift({ key: 'stage', href: STAGE_HREF, icon: <Music size={13} strokeWidth={3} />, ...s, bg: STAGE_BG, accent: '#ffe45c', ink: '#2a0850', ctaBg: STAGE_CTA, titleClass: 'sth-title', decor: null, art: <StageHero /> });
  }
  const PODIUM = 'absolute right-3 top-1/2 -translate-y-1/2 sm:right-8 sm:[zoom:1.25] lg:right-6 xl:right-10 xl:[zoom:1.75]';
  // The stored HTML can be days old, and these cards change by the week and the day: they come with the browser.
  for (const e of ready ? events : []) {
    const base = { key: e.key, icon: e.icon, tag: e.eyebrow, title: e.title, bg: e.bg, accent: e.accent, ink: e.skin.ink, decor: <SkinDecor skin={e.skin} />, leader: 'leader' in e ? e.leader : undefined };
    if (e.key === 'tower') cards.push({ ...base, href: '/puzzle-tower', tag: 'ORIGINAL', sub: ('subShort' in e && e.subShort) || e.sub, subLong: e.sub, cta: t('towerCta'),
      art: <span className="absolute -bottom-4 -right-5 block h-[200px] w-[200px] [mask-image:radial-gradient(closest-side,#000_72%,transparent)] sm:right-2 sm:h-[270px] sm:w-[270px] lg:-bottom-6 lg:right-0 lg:h-[310px] lg:w-[310px] xl:right-4 xl:h-[380px] xl:w-[380px]"><TowerArt still id="hero" /></span> });
    if (e.key === 'propgo') cards.push({ ...base, href: '/proposition-go', tag: e.eyebrow.split(' · ').pop() ?? e.eyebrow, title: tc('propositionGo'), sub: t('propSub'), cta: t('propCta'), art: <PropBoard /> });
    if (e.key === 'hell') cards.push({ ...base, href: '/hell', sub: ('subShort' in e && e.subShort) || e.sub, subLong: e.sub, cta: e.cta, art: <span className={PODIUM}>{e.side}</span> });
    if (e.key === 'piece') cards.push({ ...base, href: '/records', hash: 'competition', sub: ('subShort' in e && e.subShort) || e.sub, subLong: e.sub, cta: e.cta, art: <span className={PODIUM}>{e.side}</span> });
  }

  const step = () => { const el = row.current; const c = el?.children; return c && c.length > 1 ? (c[1] as HTMLElement).offsetLeft - (c[0] as HTMLElement).offsetLeft : 1; };
  const to = (i: number) => row.current?.scrollTo({ left: Math.max(0, Math.min(cards.length - 1, i)) * step(), behavior: 'smooth' });
  const now = Math.min(at, cards.length - 1);
  const arrow = 'hidden h-10 w-10 items-center justify-center rounded-full bg-white text-[#17201e] ring-1 ring-black/10 transition hover:ring-black/30 disabled:opacity-35 lg:flex';
  return (
    <div className="lg:relative" role="group" aria-roledescription="carousel" aria-label={t('picks')}>
      <div ref={row} onScroll={() => { const el = row.current; if (el) setAt(Math.round(el.scrollLeft / step())); }}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 lg:scroll-px-0 lg:gap-4 lg:rounded-[30px] lg:px-0">
        {cards.map((c, i) => (
          <Link key={c.key} href={c.hash ? { pathname: c.href, hash: c.hash } : c.href} onClick={() => homeClick('hero', c.key)}
            className={`group relative h-[212px] shrink-0 snap-start overflow-hidden rounded-[26px] text-white transition active:scale-[.99] sm:h-[248px] lg:h-[344px] lg:rounded-[30px] ${cards.length > 1 ? 'w-[calc(100%-14px)] lg:w-full' : 'w-full'}`} style={{ background: '#17201e' }}>
            {/* the week's colours: a stored page may carry last week's, so the layer is made anew once the browser knows */}
            <span key={ready ? 'now' : 'html'} suppressHydrationWarning className="absolute inset-0" style={{ background: c.bg }}>{ready && c.decor}</span>
            {(i === 0 || ready) && c.art}
            <span className="absolute inset-y-0 left-0 flex w-[60%] flex-col items-start p-[18px] lg:w-[58%] lg:p-9">
              <span className="flex max-w-full items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-[5px] text-[10.5px] font-black leading-none tracking-[0.02em] lg:text-[12px]" style={{ color: c.accent }}><span className="shrink-0">{c.icon}</span><span className="truncate">{c.tag}</span></span>
              <b className={`mt-2.5 line-clamp-2 break-keep text-[24px] font-black leading-[1.12] tracking-[-0.06em] ${c.titleClass ?? '[text-shadow:0_2px_14px_rgba(0,0,0,.35)]'} lg:mt-4 sm:text-[30px] lg:text-[36px] ${locale === 'ko' ? 'xl:text-[44px]' : ''}`}>{c.title}</b>
              {c.leader ? <span className="mt-1.5 flex w-full min-w-0 lg:mt-3 lg:[zoom:1.2]">{c.leader}</span>
                : <span className="mt-1.5 line-clamp-2 break-keep text-[12.5px] font-bold leading-[17px] text-white/80 xl:hidden lg:text-[14px] lg:leading-5">{c.sub}</span>}
              <span className="mt-3 hidden max-w-[440px] break-keep text-[15px] font-bold leading-[23px] text-white/80 xl:line-clamp-2">{c.subLong ?? c.sub}</span>
              <span className="mt-auto inline-flex h-[42px] max-w-full items-center max-[359px]:max-w-none gap-1.5 rounded-full px-[18px] text-[14px] font-black tracking-[-0.03em] shadow-[0_8px_20px_rgba(0,0,0,.28)] transition group-hover:gap-2.5 lg:h-[52px] lg:px-7 lg:text-[16.5px]" style={{ background: c.ctaBg ?? c.accent, color: c.ink }}><span className="truncate">{c.cta}</span><ArrowRight size={16} strokeWidth={2.8} className="shrink-0" /></span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-center gap-3 lg:absolute lg:-bottom-[50px] lg:right-0 lg:mt-0">
        <button type="button" aria-label={t('prev')} disabled={now === 0} onClick={() => to(now - 1)} className={arrow}><ChevronLeft size={19} /></button>
        <span aria-hidden className="flex gap-[5px]">{cards.map((c, i) => <i key={c.key} className={`h-1.5 rounded-full transition-all ${i === now ? 'w-[18px] bg-[#17201e]' : 'w-1.5 bg-black/20'}`} />)}</span>
        <button type="button" aria-label={t('next')} disabled={now === cards.length - 1} onClick={() => to(now + 1)} className={arrow}><ChevronRight size={19} /></button>
      </div>
    </div>
  );
}
