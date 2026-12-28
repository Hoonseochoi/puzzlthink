"use client";

/**
 * The home page ("오늘 판", 12/25): what is on today → today's challenges → a game in one tap → what others play → the
 * shows → new games → PUZZLTHINK ORIGINAL → two shelves → 지금 → every game. One tree for phones and desktop: below 1024px
 * a single column (`order` puts the rail's 지금 in its place), from 1024px a main column with a rail beside it and
 * full-width rows under both. src/lib/homeToday.ts has the switch back to the old home (HomeClient).
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Play, Plus } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { joinLobby } from '@/lib/aiLobby';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { GENRE, GENRE_LABEL } from '@/lib/gameGenre';
import { PUZZLE } from '@/lib/gameGroups';
import { HOME_SEARCH_EVENT, ICE_SEASON_END, QUICK, byChart, isNewGame, newGames, releaseDay, topsByGame } from '@/lib/homeToday';
import { PUZZLE_CRIME_ART } from '@/lib/puzzleCrime';
import { type Glance, fetchGlance } from '@/lib/regionWar';
import { useNow } from '@/lib/useNow';
import { useAppGames } from '@/components/playApp/usePlayApp';
import AdSlot from '../AdSlot';
import { AppTesterStrip } from '../AppTesterInvite';
import { useAuth } from '../AuthProvider';
import { Piece } from '../CompetitionBoard';
import { FitTile } from '../FitTile';
import IconCollectionLink from '../IconCollectionLink';
import LabLink from '../LabLink';
import JobBanner from '../job/JobBanner';
import JobLink from '../job/JobLink';
import OpenMatchCard from '../OpenMatchCard';
import { ShareEventStrip } from '../ShareEvent';
import { STICKY_AD_SIZE } from '../SideStickyAd';
import { Stone } from '../StoneAvatar';
import { BlackPiece } from '../hell/BlackPiece';
import { MiniMark } from '../showHub/MiniMark';
import TowerArt from '../puzzleTower/TowerArt';
import { TOWER_SKIN } from '../puzzleTower/TowerBanner';
import { type Races, pushRecent, useMe, useRaces } from './homeData';
import { homeClick } from './homeClick';
import HomeCatalogue, { type Pick } from './HomeCatalogue';
import HomeDaily from './HomeDaily';
import HomeLab, { type LabPick } from './HomeLab';
import HomeHero from './HomeHero';
import HomeNow, { useRooms } from './HomeNow';
import HomeProof from './HomeProof';
import HomeSeasonSlot from './HomeSeasonSlot';
import StageBanner from './StageBanner';
import { ChartTile, GameArt, GameTile, MORE, PAD, SectionHead, Shelf } from './HomeTiles';
import { useHomeBoard } from './useHomeBoard';

// both load with the first tap
const FriendSheet = lazy(() => import('./FriendSheet'));
const GameSearch = lazy(() => import('./GameSearch'));
/** Pictures for the open-match dialogs' room list. */
const PREVIEWS: Partial<Record<GameId, ReactNode>> = Object.fromEntries(GAMES.map((g) => [g.id, <GameArt key={g.id} id={g.id} />]));

const DOORS = [
  { world: 'devil', hash: 'devils-plan', key: 'showDevil', skin: 'bg-[linear-gradient(160deg,#5a0f12,#1a0507)] text-white', sub: 'text-white/75' },
  { world: 'genius', hash: 'the-genius', key: 'showGenius', skin: 'bg-[linear-gradient(160deg,#1f4a3d,#0b1714)] text-white', sub: 'text-white/75' },
  { world: 'society', hash: 'society-game', key: 'showSociety', skin: 'bg-[linear-gradient(160deg,#ffcf5e,#f2a02a)] text-[#16130f]', sub: 'text-[#16130f]/75' },
] as const;
export type ShowCounts = Record<'devil' | 'genius' | 'society', number>;

const SEC = 'mt-7 lg:mt-10';
/** Phones and tablets, below the first screens: not painted until it comes near. (Not on desktop: it would clip the shelves' arrows.) */
const LATER = 'max-lg:[content-visibility:auto] max-lg:[contain-intrinsic-size:auto_300px]';

/** 12월 25일 금요일. The server HTML is stored for days, so the date comes with the browser; its line is there from the start. */
function DateLine() {
  const locale = useLocale();
  const now = useNow();
  const text = !now ? ' ' : locale === 'ko' ? new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'Asia/Seoul' }).format(now)
    : new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(now);
  return <p className="h-[18px] text-[12.5px] font-extrabold leading-[18px] tracking-[-0.02em] text-black/55 lg:text-[13.5px]">{text}</p>;
}

/** My icon, name and this week's pieces, and the games played last; signed out, the way in. On the desktop rail always;
 *  on phones and tablets for a signed-in member only (above 지금): the header already has the way in. */
function MyCard({ races, className = '' }: { races: Races; className?: string }) {
  const th = useTranslations('HomeApp');
  const tc = useTranslations('Common');
  const { user, ready, nickname } = useAuth();
  const games = useAppGames();
  const recent = useMe(null).recent.map((href) => games.find((g) => g.href === href)).filter((g) => !!g).slice(0, 5); // this browser's own list: no request
  const name = nickname?.trim() || '';
  const piece = races.piece.find((r) => r.is_me), black = races.black.find((r) => r.is_me);
  return (
    <section className={`min-h-[98px] rounded-[24px] bg-white p-4 ring-1 ring-black/[.07] ${ready && user ? '' : 'max-lg:hidden'} ${className}`}>
      {!ready ? null : user ? (
        <Link href={{ pathname: '/records', hash: 'my-icon' }} onClick={() => homeClick('me', 'records')} className="flex items-center gap-3 transition hover:opacity-85">
          <Stone name={name || 'me'} size={54} />
          <span className="min-w-0 flex-1">
            <b className="block truncate text-[17px] font-black tracking-[-0.04em]">{name || th('noName')}</b>
            <span className="mt-1 flex items-center gap-3 text-[12px] font-extrabold text-black/60">
              <span className="flex items-center gap-1" title={th('pieces')}><Piece size={13} />{piece ? `${piece.pieces} · ${th('rankN', { n: piece.rank })}` : 0}</span>
              <span className="flex items-center gap-1" title={th('blackPieces')}><BlackPiece size={13} glow={false} />{black ? `${black.pieces} · ${th('rankN', { n: black.rank })}` : 0}</span>
            </span>
          </span>
          <ChevronRight size={17} className="shrink-0 text-black/35" />
        </Link>
      ) : (
        <Link href="/records" onClick={() => homeClick('me', 'sign-in')} className="flex min-h-[66px] items-center gap-3 transition hover:opacity-85">
          <span className="min-w-0 flex-1 break-keep text-[13px] font-black leading-[18px] tracking-[-0.03em]">{th('signInPitch')}</span>
          <span className="shrink-0 rounded-full bg-[#17201e] px-4 py-2.5 text-[12.5px] font-black text-white">{th('signIn')}</span>
        </Link>
      )}
      {recent.length > 0 && (
        <div className="mt-3.5 flex items-center gap-2 border-t border-black/[.07] pt-3">
          <span className="mr-auto text-[11.5px] font-black text-black/55">{th('recentTitle')}</span>
          {recent.map((g) => <Link key={g.id} href={g.href} title={tc(g.id)} aria-label={tc(g.id)} onClick={() => homeClick('me', g.href)} className="h-10 w-10 overflow-hidden rounded-full bg-[#17201e] ring-2 ring-[#f3f0e8] transition hover:-translate-y-0.5"><FitTile title={tc(g.id)} className="h-full w-full"><GameArt id={g.id} /></FitTile></Link>)}
        </div>
      )}
    </section>
  );
}

/** Desktop: the game's board peeking in from the corner of its 바로 한 판 card. */
const QuickArt = ({ id }: { id: GameId }) => <span aria-hidden className="absolute -bottom-6 right-4 hidden h-[104px] w-[104px] rotate-[8deg] overflow-hidden rounded-[22px] bg-[#17201e] shadow-[0_8px_20px_rgba(23,32,30,.18)] transition duration-300 group-hover:-translate-y-1.5 xl:block"><FitTile title="" className="h-full w-full"><GameArt id={id} /></FitTile></span>;

/** 퍼즐 크라임: the series card with a door to each episode. */
function CrimeCard({ className = '' }: { className?: string }) {
  const t = useTranslations('HomeToday');
  const ep = 'flex h-10 items-center rounded-full px-3.5 text-[12px] font-black tracking-[-0.03em] transition active:scale-[.97]';
  return (
    <div className={`group relative overflow-hidden rounded-[22px] bg-[#0b0a0e] p-4 text-white ring-1 ring-[#e8c77a]/30 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
      <img src={`${PUZZLE_CRIME_ART}/study.webp`} alt="" width={720} height={1080} loading="lazy" decoding="async" className="absolute inset-y-0 right-0 h-full w-[62%] object-cover object-[50%_42%] opacity-80 [mask-image:linear-gradient(90deg,transparent,#000_65%)]" />
      <Link href="/puzzle-crime" onClick={() => homeClick('original', 'puzzle-crime')} className="relative block max-w-[74%]">
        <span className="text-[10.5px] font-black tracking-[0.18em] text-[#e8c77a]">{t('crimeEyebrow')}</span>
        <b className="mt-1 block break-keep text-[19px] font-black leading-[1.2] tracking-[-0.05em]">{t('crimeBand')}</b>
        <span className="mt-1 block break-keep text-[12px] font-bold leading-[17px] text-white/75">{t('crimeBandSub')}</span>
      </Link>
      <div className="relative mt-3 flex flex-wrap gap-2">
        <Link href="/missing-study" onClick={() => homeClick('original', 'ep1')} className={`${ep} bg-white/15 text-white backdrop-blur-sm`}>{t('ep1')}</Link>
        <Link href="/puzzle-mansion" onClick={() => homeClick('original', 'ep2')} className={`${ep} bg-[#e8c77a] text-[#1b1206]`}>{t('ep2')}</Link>
      </div>
    </div>
  );
}

export default function HomeToday({ shows, lab }: { shows: ShowCounts; lab: LabPick[] }) {
  const t = useTranslations('HomeToday');
  const th = useTranslations('HomeApp');
  const tc = useTranslations('Common');
  const home = useTranslations('Home');
  const locale = useLocale();
  const lang = locale === 'en' ? 'en' : 'ko';
  const { user } = useAuth();
  const now = useNow();
  const races = useRaces(user?.id ?? null);
  const board = useHomeBoard();
  const rooms = useRooms();
  const [glance, setGlance] = useState<Glance | null | undefined>(undefined);
  const [friends, setFriends] = useState(false);
  const [searching, setSearching] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const closeFriends = useCallback(() => setFriends(false), []);
  const closeSearch = useCallback(() => setSearching(false), []);
  useEffect(() => {
    const on = () => { setSearching(true); homeClick('search', 'open'); };
    window.addEventListener(HOME_SEARCH_EVENT, on);
    return () => window.removeEventListener(HOME_SEARCH_EVENT, on);
  }, []);
  // On the home page: an open room of any game or a 라이어 table may invite me (OpenInvitePopup shows it; lib/aiLobby).
  useEffect(() => joinLobby(), []);
  useEffect(() => {
    let alive = true;
    fetchGlance().then(({ data }) => { if (alive) setGlance(data ?? null); }, () => { if (alive) setGlance(null); });
    return () => { alive = false; };
  }, []);

  // The season's end: the board's word, or the map's when the board is not there. undefined = not known yet; null = no season.
  const ends = board ? board.region?.ends ?? null : glance ? glance.ends_at : board === null && glance === null ? null : undefined;
  const region = ends && now && Date.parse(ends) <= now ? null : ends;

  // 퍼즐 크라임's first episode is in the catalogue but has its own card; 산타's game leaves the rows with its season
  const all = useAppGames().filter((g) => g.id !== 'missingStudy' && (g.id !== 'iceDelivery' || now < ICE_SEASON_END));
  const chart = byChart(all, board?.chart);
  const tops = useMemo(() => topsByGame(board?.tops), [board?.tops]);
  const fresh = newGames(all, now);
  const originals = chart.filter((g) => g.original);
  // the shelves leave out what stands right above them: the chart's first three and the ORIGINAL band
  const top = new Set(chart.slice(0, 3));
  const shelf = (puzzle: boolean) => chart.filter((g) => PUZZLE.includes(g.id) === puzzle && !g.original && !top.has(g)).slice(0, 12);
  const genre = (id: GameId) => GENRE_LABEL[GENRE[id]][lang];
  const openAll = (cat: Pick['cat'], from: 'puzzle' | 'versus' | 'new') => {
    homeClick(from, 'more');
    setPick((v) => ({ cat, n: (v?.n ?? 0) + 1 }));
    requestAnimationFrame(() => document.getElementById('all-games')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const more = (cat: Pick['cat'], from: 'puzzle' | 'versus' | 'new') => <button type="button" onClick={() => openAll(cat, from)} className={`${MORE} text-black/60 hover:text-black`}>{t('more')}<ChevronRight size={14} /></button>;
  const quick = 'group relative flex h-[86px] overflow-hidden min-w-0 flex-col items-start rounded-[20px] p-3 text-left transition active:scale-[.97] lg:h-[92px] lg:p-4 lg:hover:-translate-y-0.5';
  const quickTitle = 'block max-w-full truncate text-[14.5px] font-black leading-5 tracking-[-0.05em] lg:text-[18px] lg:leading-6';
  const quickSub = 'mt-0.5 line-clamp-2 break-keep text-[11px] font-bold leading-[14px] tracking-[-0.03em] lg:text-[13px] lg:leading-[18px] xl:max-w-[138px]';

  return (
    <main className="overflow-x-clip bg-[#f3f0e8] pb-8 text-[#17201e]">
      <div className="mx-auto flex max-w-7xl flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_324px] lg:gap-x-7 lg:px-8">
        <div className="contents lg:col-start-1 lg:row-start-1 lg:block lg:min-w-0">
          {/* today */}
          <section className="pt-3 lg:pt-6">
            <div className={PAD}>
              <DateLine />
              <h1 className="mb-3 mt-0.5 break-keep text-[27px] font-black leading-[1.18] tracking-[-0.06em] lg:mb-4 lg:text-[34px]">{t('h1')}</h1>
            </div>
            <HomeHero races={races} glance={glance ?? null} region={region} />
            <div className={`mt-2.5 lg:mt-3 lg:pr-[260px] ${PAD}`}><HomeProof live={rooms.live} /></div>
            <HomeSeasonSlot className="mx-4 mt-3 sm:mx-6 lg:mx-0 lg:mt-6" />
          </section>

          <section className="mt-6 lg:mt-9"><HomeDaily board={board} region={region} owners={glance?.owners ?? null} /></section>

          {/* one tap to a game */}
          <section className={SEC}>
            <SectionHead title={t('quick')} />
            <div className={`mt-3 grid grid-cols-3 gap-2 lg:gap-3.5 ${PAD}`}>
              <Link href={QUICK.solo.href} onClick={() => { pushRecent(QUICK.solo.href); homeClick('quick', 'solo'); }} className={`${quick} bg-white ring-1 ring-black/[.08]`}>
                <b className={quickTitle}>{t('solo')}</b><span className={`${quickSub} text-black/60`}>{t('soloSub', { game: tc(QUICK.solo.id) })}</span>
                <QuickArt id={QUICK.solo.id} />
                <span className="absolute bottom-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd36e] lg:h-8 lg:w-8"><Play size={11} className="ml-px fill-current" /></span>
              </Link>
              <Link href={QUICK.ai.href} onClick={() => { pushRecent(QUICK.ai.href); homeClick('quick', 'ai'); }} className={`${quick} bg-white ring-1 ring-black/[.08]`}>
                <b className={quickTitle}>{t('ai')}</b><span className={`${quickSub} text-black/60`}>{t('aiSub', { game: tc(QUICK.ai.id) })}</span>
                <QuickArt id={QUICK.ai.id} />
                <span className="absolute bottom-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd36e] lg:h-8 lg:w-8"><Play size={11} className="ml-px fill-current" /></span>
              </Link>
              <button type="button" onClick={() => { setFriends(true); homeClick('quick', 'friends'); }} className={`${quick} bg-[#17201e] text-white`}>
                <b className={quickTitle}>{t('friends')}</b><span className={`${quickSub} text-white/70`}>{t('friendsSub')}</span>
                <span aria-hidden className="absolute -bottom-5 right-12 hidden transition duration-300 group-hover:-translate-y-1.5 xl:flex">{['#ff5c77', '#5ff0ff'].map((c, i) => <i key={c} className={`relative h-[64px] w-[64px] rounded-full shadow-[inset_0_-8px_0_rgba(0,0,0,.18)] ${i ? '-ml-4 mt-1.5' : ''}`} style={{ background: c }}><i className="absolute left-[32%] top-[30%] h-[22%] w-[9%] rounded-full bg-[#17201e]" /><i className="absolute right-[32%] top-[30%] h-[22%] w-[9%] rounded-full bg-[#17201e]" /></i>)}</span>
                <span className="absolute bottom-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd36e] text-[#17201e] lg:h-8 lg:w-8"><Plus size={14} strokeWidth={3} /></span>
              </button>
            </div>
          </section>

        </div>

        {/* between 1024 and 1280px the rail has no ad and is short: these rows go full width under both */}
        <div className="contents lg:col-span-2 lg:row-start-2 lg:block lg:min-w-0 xl:col-span-1 xl:col-start-1">
          {/* what others play: an order, never a number */}
          <section className={SEC}>
            <SectionHead title={t('chart')} note={t('chartNote')} />
            <Shelf label={t('chart')} className="mt-2.5 [&>ul]:pb-0">{chart.slice(0, 10).map((g, i) => <ChartTile key={g.id} game={g} place={i + 1} sub={genre(g.id)} top={tops.get(g.id)} />)}</Shelf>
          </section>

          {/* 퍼띵 연구소: the day's HYPE articles and the newest columns (owner 12/27, between the chart and the shows) */}
          <HomeLab latest={lab} className={`${SEC} ${LATER}`} />

          {/* the shows */}
          <section className={`${SEC} ${LATER}`}>
            <SectionHead title={t('shows')} action={<Link href="/shows" onClick={() => homeClick('shows', 'all')} className={`${MORE} text-black/60 hover:text-black`}>{t('all')}<ChevronRight size={14} /></Link>} />
            <ul className={`mt-3 grid grid-cols-3 gap-2 lg:gap-3.5 ${PAD}`}>
              {DOORS.map((d) => (
                <li key={d.hash}>
                  <Link href={{ pathname: '/shows', hash: d.hash }} onClick={() => homeClick('shows', d.world)} className={`group relative flex h-[124px] flex-col justify-end overflow-hidden rounded-[20px] p-3 transition active:scale-[.98] lg:h-[156px] lg:rounded-[24px] lg:p-5 lg:hover:-translate-y-0.5 ${d.skin}`}>
                    <span className="absolute -right-2 -top-1.5 transition duration-300 group-hover:rotate-6 lg:hidden"><MiniMark world={d.world} size={74} /></span>
                    <span className="absolute right-3 top-2.5 hidden transition duration-300 group-hover:rotate-6 lg:block"><MiniMark world={d.world} size={96} /></span>
                    <b className="relative break-keep text-[14.5px] font-black leading-[17px] tracking-[-0.05em] lg:text-[20px] lg:leading-6">{th(d.key)}</b>
                    <span className={`relative mt-0.5 text-[11px] font-extrabold tracking-[-0.02em] lg:text-[13px] ${d.sub}`}>{t('showCount', { n: shows[d.world] })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className={`mt-6 lg:mt-8 ${PAD}`}><AdSlot placement="top" card="h-[100px] lg:h-[90px]" /></div>

          {/* 취업띵크: our own banner, set apart from the ad above by a full gap */}
          <JobBanner uid="job-home-banner" className="mx-4 mt-6 sm:mx-6 lg:mx-0 lg:mt-8" />

          {fresh.length > 0 && (
            <section className={`${SEC} ${LATER}`}>
              <SectionHead title={t('fresh')} note={t('freshNote')} action={more('new', 'new')} />
              <Shelf label={t('fresh')} className="mt-2.5">{fresh.map((g) => <GameTile key={g.id} game={g} section="new" isNew={isNewGame(g.id, now)} sub={t('opened', { day: releaseDay(g.id) })} />)}</Shelf>
            </section>
          )}
        </div>

        {/* the rail; on phones only 지금 is left of it, further down */}
        <aside className="contents lg:col-start-2 lg:row-start-1 lg:flex xl:row-span-2 lg:min-w-0 lg:flex-col lg:gap-6 lg:pt-6">
          <MyCard races={races} className="order-6 mx-4 mt-7 sm:mx-6 lg:order-none lg:mx-0 lg:mt-0" />
          <section className="order-6 mt-7 lg:order-none lg:mt-0"><HomeNow rooms={rooms} /></section>
          <CrimeCard className="hidden lg:block" />
          {/* Sticky ads must be 300px wide or less and desktop-only (AdSense), so a fixed size and .ad-sticky-xl, which
              also hides it where it would not stick. */}
          <div className="ad-sticky-xl mx-auto"><AdSlot placement="rail" size={STICKY_AD_SIZE} /></div>
        </aside>

        {/* PUZZLTHINK ORIGINAL */}
        <section className={`order-1 mt-8 bg-[linear-gradient(180deg,#22124f,#130a2e)] pb-6 pt-5 text-white lg:order-none lg:col-span-2 lg:mt-12 lg:rounded-[30px] lg:px-7 lg:pb-7 lg:pt-6 ${LATER}`}>
          <SectionHead dark title={<span className="tracking-[-0.03em]">{t('originals')}</span>} note={<span className="max-sm:hidden">{t('originalsLead')}</span>} action={<Link href="/originals" onClick={() => homeClick('original', 'all')} className={`${MORE} text-[#c9b6ff] hover:text-white`}>{t('originalsAll')}<ChevronRight size={14} /></Link>} />
          <StageBanner from="original" className="mx-4 mt-3 sm:mx-6 lg:mx-0" />
          <Shelf label={t('originals')} className="mt-3">
            {/* 퍼즐스테이지 first (owner 12/28) */}
            {originals.filter((g) => g.id === 'puzzleStage').map((g) => <GameTile key={g.id} game={g} section="original" dark isNew={isNewGame(g.id, now)} sub={genre(g.id)} />)}
            <li className="w-[112px] shrink-0 snap-start sm:w-[136px] lg:w-[168px]">
              <Link href="/puzzle-tower" onClick={() => homeClick('original', 'puzzle-tower')} className="group block transition active:scale-[.97]">
                <span className="relative block aspect-square overflow-hidden rounded-[24px] ring-1 ring-[#f5c451]/40 transition duration-300 group-hover:-translate-y-1" style={{ background: TOWER_SKIN.bg }}><TowerThumb /></span>
                <b className="mt-2 block truncate text-[13px] font-black leading-[18px] tracking-[-0.04em] lg:text-[15px] lg:leading-5">{th('evTowerTitle')}</b>
                <span className="block truncate text-[11px] font-bold leading-4 text-white/60 lg:text-[12.5px]">{t('towerHook')}</span>
              </Link>
            </li>
            {originals.filter((g) => g.id !== 'puzzleStage').map((g) => <GameTile key={g.id} game={g} section="original" dark isNew={isNewGame(g.id, now)} sub={genre(g.id)} />)}
          </Shelf>
          <CrimeCard className="mx-4 mt-5 sm:mx-6 lg:hidden" />
        </section>

        <section className={`order-2 lg:order-none lg:col-span-2 ${SEC} ${LATER}`}>
          <SectionHead title={t('puzzles')} note={t('count', { n: all.filter((g) => PUZZLE.includes(g.id)).length })} action={more('puzzle', 'puzzle')} />
          <Shelf label={t('puzzles')} className="mt-2.5">{shelf(true).map((g) => <GameTile key={g.id} game={g} section="puzzle" isNew={isNewGame(g.id, now)} sub={genre(g.id)} />)}</Shelf>
        </section>

        <div className={`order-3 mt-6 lg:order-none lg:col-span-2 lg:mt-8 ${PAD}`}><AdSlot placement="feed" card="h-[250px]" /></div>

        <section className={`order-4 lg:order-none lg:col-span-2 ${SEC} ${LATER}`}>
          <SectionHead title={t('versus')} note={t('count', { n: all.filter((g) => !PUZZLE.includes(g.id)).length })} action={more('versus', 'versus')} />
          <Shelf label={t('versus')} className="mt-2.5">{shelf(false).map((g) => <GameTile key={g.id} game={g} section="versus" isNew={isNewGame(g.id, now)} sub={genre(g.id)} />)}</Shelf>
        </section>

        <section className="order-7 mt-8 lg:order-none lg:col-span-2 lg:mt-12"><HomeCatalogue games={all} pick={pick} /></section>

        <section className="order-8 mx-4 mt-4 grid gap-3 sm:mx-6 sm:grid-cols-2 lg:order-none lg:col-span-2 lg:mx-0 lg:mt-6 lg:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] lg:gap-4">
          <IconCollectionLink />
          <LabLink uid="lab-home-today" />
          <JobLink uid="job-home-today" />
          <ShareEventStrip />
          <AppTesterStrip />
        </section>

        <section className="order-9 mx-4 mt-6 sm:mx-6 lg:order-none lg:col-span-2 lg:mx-0 lg:mt-8 lg:text-center">
          <h2 className="text-[13px] font-black tracking-[-0.03em] text-black/65">{home('title1')} {home('title2')}</h2>
          <p className="mt-1 break-keep text-[12px] font-bold leading-[18px] text-black/55">{home('description1')} {home('description2')}</p>
        </section>
      </div>

      <OpenMatchCard previews={PREVIEWS} dialogsOnly />
      {friends && <Suspense fallback={null}><FriendSheet games={chart} onClose={closeFriends} /></Suspense>}
      {searching && <Suspense fallback={null}><GameSearch onClose={closeSearch} /></Suspense>}
    </main>
  );
}

/** The tower's own picture, drawn in the browser only (its drawing is long, and this tile is far down). */
function TowerThumb() {
  const now = useNow();
  return now ? <span className="absolute left-1/2 top-1/2 block h-[118%] w-[118%] -translate-x-1/2 -translate-y-1/2"><TowerArt still id="shelf" /></span> : null;
}
