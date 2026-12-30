"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, Bot, ChevronRight, ChevronUp, DoorOpen, Flame, House, KeyRound, LayoutGrid, Link2, Loader2, Play, RefreshCw, Shapes, UserRound, UsersRound } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { GAMES, isOriginal, type GameId } from '@/lib/gameCatalog';
import { hellRetired } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import { isRoomCode } from '@/lib/room';
import { type OpenRoomRow, isAppOnlyOpen, listOpenRooms, saveTitle, statsId } from '@/lib/openRooms';
import { joinLobby } from '@/lib/aiLobby';
import { AppHostBanner, AppOnlyOpenCard } from './AppTesterInvite';
import { usePlayApp } from './playApp/usePlayApp';
import OpenRoomPanel from './OpenRoomPanel';
import OpenPracticeShell from './OpenPractice';
import AuthButton from './AuthButton';
import { useAuth } from './AuthProvider';
import { GAME_MODES, openVariants, type StartHook } from './gameModes';
import { accentVars } from './ui/gameUi';
import { GameExitContext } from './ui/GameBackLink';
import { leaveGame, requestGameFullscreen, useFocusSession } from './focus/focusStore';
import { focusKindFor, focusFullscreen } from './focus/focusGames';
import Island from './Island';
import HellMood from './hell/HellMood';
import SideStickyAd from './SideStickyAd';
import { showsAds } from '@/lib/adFree';
import GameReviews from './reviews/GameReviews';
import { useBlockMode } from './logic/blockStackMode';
import { useOverAd } from '@/lib/useOverAd';
import { hasTitleScreen, gameTheme } from '@/lib/gameTheme';
import { GENRE, GENRE_LABEL, moreGames } from '@/lib/gameGenre';
import { TitleGateContext, type TitleGate } from './titleScreen/TitleActions';

const PLAY_HASH = '#play';
const noStart = (): ReturnType<StartHook> | null => null; // games without a mode switch on the entry screen

/**
 * A game's entry screen: how to start (against the AI, or with friends by room link or 4-digit code)
 * sits at the top, then the tutorial and the guide. The game opens only when the player starts it.
 * Starting adds #play to the URL, so the back button returns here and a reload keeps you in the game.
 * The guide stays in the server HTML for search engines.
 */
export default function GameGate({ game, hero, tutorial, guide, children, accent, ink = '#ffffff', tone = 'dark', tutorialKey, lock }: {
  game: GameId;
  hero: ReactNode; // name, tagline, key facts and rules (server-rendered)
  tutorial?: ReactNode; // the game's tutorial steps, laid out on the page
  guide?: ReactNode; // the long-form guide and tips
  children: ReactNode; // the game itself
  accent: string;
  ink?: string;
  tone?: 'dark' | 'light';
  tutorialKey?: string; // localStorage key the game uses to auto-open its tutorial popup
  /** Not open to this player yet (퍼즐 크라임's supporters-first release): `card` replaces the ways to start, `bar` the
   *  start button, and #play does not open the game. The page itself stays readable. */
  lock?: { card: ReactNode; bar: ReactNode } | null;
}) {
  const t = useTranslations('GameGate');
  const tc = useTranslations('Common');
  const router = useRouter();
  const modes = GAME_MODES[game];
  // A game with a mode switch (블록쌓기): the picked mode's ways to start, and one start button in the bottom bar.
  const useStart = modes.useStart ?? noStart;
  const picked = useStart();
  // A game that left 헬 모드 (컬러 링크, from 7W) no longer offers its 매우 어려움.
  const noHell = hellRetired(game, useNow() || undefined);
  const ai = useMemo(() => {
    const all = picked?.ai ?? modes.ai;
    return noHell ? all.filter((option) => !option.query?.split('&').includes('difficulty=hell')) : all;
  }, [picked, modes, noHell]);
  const [started, setStarted] = useState(false);
  const [creating, setCreating] = useState<string | null>(null); // label of the room being created
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [openRoom, setOpenRoom] = useState<{ code: string; variant: number } | null>(null);
  const [openRooms, setOpenRooms] = useState<OpenRoomRow[] | null>(null);
  const [listTick, setListTick] = useState(0);
  const [roomTitle, setRoomTitle] = useState(''); // title for the open room about to be created
  const [menuOpen, setMenuOpen] = useState(false); // the bottom bar's start menu
  const menuRef = useRef<HTMLDivElement>(null);
  // The start bar is fixed over the bottom of the screen while the entry screen's ad and the guide's units scroll
  // past under it: it fades and takes no taps while one is under it (opacity only, so its box stays put for the check),
  // so a tap meant for 시작 never lands on an ad and the bar never covers one. Not while its menu is open.
  const gateBarRef = useRef<HTMLDivElement>(null);
  const gateBarOverAd = useOverAd(gateBarRef, !menuOpen);
  const { user, configured, ready } = useAuth();
  const signedIn = !!user || !configured; // open rooms need an account so results are kept for both sides
  const locale = useLocale();
  // 히든 워드's open rooms are opened (hosted) only inside the Play app; anyone joins. Outside the app the create row is
  // the app card (AppOnlyOpenCard), and a banner under the title leads with it.
  const app = usePlayApp();
  const appOnly = isAppOnlyOpen(game);
  const locked = appOnly && !app;
  const variants = openVariants(game);
  const blockMode = useBlockMode(); // 유리 블록 is reviewed apart from 블록쌓기

  // Open rooms waiting for players: refreshed every 10 s while the entry screen is showing.
  useEffect(() => {
    if (started || !modes.useRoom) return;
    let alive = true;
    const load = () => { if (document.visibilityState === 'visible') listOpenRooms(game).then((rows) => { if (alive) setOpenRooms(rows); }); };
    load();
    const timer = window.setInterval(load, 10_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [started, game, modes.useRoom, listTick]);

  // Playing the AI (or solo) in a game with open rooms: count me in the invite lobby, so any game's open-room host (or
  // a 라이어 table) can invite me (OpenInvitePopup shows it). Not while I am in an open room's waiting room.
  const inAiGame = started && !openRoom && !!modes.useRoom;
  useEffect(() => (inAiGame ? joinLobby() : undefined), [inAiGame]);

  // True while the #play entry on top of the history is one this page pushed, so leaving the game can pop it.
  const pushed = useRef(false);
  useEffect(() => {
    const sync = () => {
      if (window.location.hash !== PLAY_HASH) pushed.current = false;
      setStarted(window.location.hash === PLAY_HASH);
      const params = new URLSearchParams(window.location.search);
      const code = params.get('open');
      setOpenRoom(code && isRoomCode(code) && window.location.hash === PLAY_HASH ? { code, variant: Number(params.get('v')) || 0 } : null);
    };
    sync();
    window.addEventListener('popstate', sync);
    // The Google sign-in round trip puts #play back once it has landed (AuthProvider).
    window.addEventListener('puzzlthink:url', sync);
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('puzzlthink:url', sync); };
  }, []);

  /**
   * Leave the game for this entry screen (the header's back arrow). Started here: pop the #play entry, as the system back does.
   * Opened straight into #play (a reload, a shared or saved link, the app resuming): there is nothing to pop, so swap the
   * entry for the entry screen instead of pushing another one.
   */
  const exit = useCallback(() => leaveGame(() => {
    if (pushed.current) { window.history.back(); return; }
    const params = new URLSearchParams(window.location.search);
    if (params.has('open')) params.delete('v'); // an open room's variant (블록쌓기 keeps ?v=glass, its mode)
    params.delete('open');
    const query = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    setStarted(false); setOpenRoom(null);
    window.scrollTo({ top: 0 });
  }), []);

  // 전체 모드 and the exit guard while the game is open (src/components/focus). What leaving would cost depends on how
  // it was started: a 기록 도전 run, a puzzle, a match against the AI; nothing while practising in an open room's wait.
  const [focusQuery, setFocusQuery] = useState('');
  useEffect(() => { if (started) setFocusQuery(window.location.search); }, [started]); // eslint-disable-line react-hooks/set-state-in-effect -- read from the URL once the game opens
  useFocusSession(game, started && !lock, openRoom ? false : focusKindFor(game, focusQuery), focusFullscreen(game));

  /** Solo play query for an open room's variant (e.g. WallGo 1:1 vs 1:1:1). */
  const playQuery = (variant: number) => modes.rooms[variant]?.play ?? ai[0]?.query;
  const enterOpenRoom = (code: string, variant: number) => {
    const base = playQuery(variant);
    start(`${base ? `${base}&` : ''}open=${code}&v=${variant}`);
    setOpenRoom({ code, variant });
  };
  const createOpenRoom = async (variant: number) => {
    if (locked) return;
    const label = `open-${variant}`;
    setCreating(label);
    try {
      const code = await modes.rooms[variant].create();
      if (roomTitle.trim()) saveTitle(code, roomTitle.trim());
      setCreating(null);
      enterOpenRoom(code, variant);
    } catch { setCreating(null); }
  };

  const start = (query?: string) => {
    // The tutorial was just shown on this page, so the game should not pop it up again.
    if (tutorialKey) { try { localStorage.setItem(tutorialKey, '1'); } catch { /* Optional. */ } }
    const search = query ? `?${query}` : window.location.search;
    requestGameFullscreen(focusFullscreen(game)); // the start tap: Android may go real fullscreen with 전체 모드
    window.history.pushState(null, '', `${window.location.pathname}${search}${PLAY_HASH}`);
    pushed.current = true;
    setStarted(true);
    window.scrollTo({ top: 0 });
  };

  const createRoom = async (label: string, create: () => Promise<string>, path?: string) => {
    setCreating(label);
    try { router.push(`${path ?? `${modes.path}/room`}/${await create()}`); } catch { setCreating(null); }
  };

  const join = (event: React.FormEvent) => {
    event.preventDefault();
    const value = code.trim().toLowerCase();
    if (!isRoomCode(value)) { setCodeError(true); return; }
    router.push(`${modes.path}/room/${value}`);
  };

  // The start menu closes on a tap outside it or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  // Title screen (src/lib/gameTheme.ts): its big start button and chips replace the solo/AI card, and the bottom bar
  // stays out of the way while that button is on screen.
  const title = hasTitleScreen(game) && !lock;
  const [ctaShown, setCtaShown] = useState(title);
  const ctaObserver = useRef<IntersectionObserver | null>(null);
  const watchCta = useCallback((el: HTMLElement | null) => {
    ctaObserver.current?.disconnect();
    if (!el || typeof IntersectionObserver === 'undefined') { setCtaShown(false); return; }
    ctaObserver.current = new IntersectionObserver(([e]) => setCtaShown(e.isIntersecting));
    ctaObserver.current.observe(el);
  }, []);
  // English visitors who are not signed in (mostly first-timers from search) start on Practice: the claim-a-map
  // challenge listed first in the logic puzzles needs an account. Korean pages keep the challenge first.
  const guestPractice = locale === 'en' && ready && !user && (ai[0]?.label === 'logicNew' || ai[0]?.label === 'slitherNew')
    ? Math.max(ai.findIndex((option) => option.query === 'mode=practice'), 0) : 0;
  const titleGate = useMemo<TitleGate>(() => ({
    solo: !!modes.solo,
    options: ai.map((option) => ({ label: t(option.label), query: option.query })),
    initial: guestPractice,
    start: (query?: string) => start(query),
    friends: modes.rooms.length > 0,
    openRooms: modes.useRoom ? openRooms?.length ?? null : null,
    tutorial: !!tutorial,
    watchCta,
  // eslint-disable-next-line react-hooks/exhaustive-deps -- start() reads only refs and the URL
  }), [ai, modes, openRooms, tutorial, watchCta, t, guestPractice]);

  if (started && !lock) {
    if (!openRoom) return <GameExitContext.Provider value={exit}>{children}<HellMood /></GameExitContext.Provider>;
    return <GameExitContext.Provider value={exit}><div style={accentVars(accent, ink)}><div className="lg:pl-[272px]"><OpenPracticeShell game={game}>{children}</OpenPracticeShell></div><OpenRoomPanel game={game} code={openRoom.code} variant={openRoom.variant} /></div></GameExitContext.Provider>;
  }

  const dark = tone === 'dark';
  const card = `rounded-2xl border p-4 sm:p-5 ${dark ? 'border-white/10 bg-[#121217]/85' : 'border-black/10 bg-white/70'}`;
  const muted = dark ? 'text-white/55' : 'text-black/55';
  const secondary = `inline-flex items-center justify-center gap-2 rounded-md border px-4 py-3 text-sm font-bold transition disabled:opacity-50 ${dark ? 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10' : 'border-black/15 bg-white text-black/75 hover:bg-white/70'}`;
  const primary = 'inline-flex items-center justify-center gap-2 rounded-md bg-(--accent) px-5 py-3 text-sm font-extrabold text-(--accent-ink) shadow-[0_0_24px_var(--accent-glow)] transition hover:brightness-110';
  const hasRooms = modes.rooms.length > 0;

  return (
    <div className={`relative min-h-screen pb-24 ${dark ? 'bg-[#0b0b0e] text-[#e6e9f0]' : 'bg-[#f3f0e8] text-[#17201e]'}`}
      style={{ ...accentVars(accent, ink), ...(title ? { '--title-bg': gameTheme(game).bg ?? (dark ? '#0b0b0e' : '#f3f0e8'), background: `linear-gradient(180deg, var(--title-bg) 0, ${dark ? '#0b0b0e' : '#f3f0e8'} 1200px)` } : {}) } as React.CSSProperties}>
      <TitleGateContext.Provider value={title ? titleGate : null}>
      {/* A soft wash of the game's colour behind the title. */}
      {gameTheme(game).stage !== 'transparent' && <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_70%)] ${dark ? '' : 'opacity-60'}`} />}
      <section className="relative px-4 pb-10 pt-4 sm:px-5 sm:pt-6">
        <div className="relative mx-auto max-w-4xl">
          {/* Desktop: an ad in the empty right margin, 150px clear of the entry screen's buttons. It ends with this
              section, before the guide and its own units, and is gone once the game opens. */}
          {showsAds(game) && <SideStickyAd clear top={24} tone={tone} />}
          {/* Shared game links land here with the site header hidden: one tap back to every other game. */}
          <Link href="/" aria-label={tc('home')} title={tc('home')} className={`${title ? 'relative z-10 mb-3' : 'mb-6'} inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-3.5 text-xs font-black tracking-[-0.02em] transition sm:mb-8 ${dark ? 'border-white/12 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white' : 'border-black/10 bg-white/70 text-black/75 hover:bg-white hover:text-black'}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full ${dark ? 'bg-white/10' : 'bg-black/[0.06]'}`}><House size={13} /></span>
            PUZZLTHINK
          </Link>
          {/* 히든 워드: who can open open-match rooms, first thing on the page (in the app, a one-time welcome). */}
          {appOnly && <AppHostBanner tone={tone} target="open-host" className="-mt-2 mb-5 sm:-mt-4" />}
          {/* Server-rendered parts with client components of their own (key art, title buttons, previews): one that
              fails to load or throws keeps to itself (src/components/Island.tsx). */}
          <Island name="hero">{hero}</Island>

          {/* How to start: AI (or solo) and, for multiplayer games, friends by link or 4-digit code. */}
          {lock ? <div id="play-modes" className="mt-6 scroll-mt-20">{lock.card}</div> : <>
          <div id="play-modes" className={`mt-6 grid scroll-mt-20 gap-3 ${hasRooms && !title ? 'md:grid-cols-2' : ''} ${title && !hasRooms ? 'hidden' : ''}`}>
            {!title && <section className={card}>
              <h3 className="flex items-center gap-2 text-base font-black">{modes.solo ? <UserRound size={17} className="text-(--accent)" /> : <Bot size={17} className="text-(--accent)" />}{t(modes.solo ? 'soloTitle' : 'aiTitle')}</h3>
              <p className={`mt-1 text-xs leading-5 ${muted}`}>{t(modes.solo ? 'soloDesc' : 'aiDesc')}</p>
              <div className="mt-4 flex flex-col gap-2">
                {ai.map((option, i) => (
                  <button key={option.label} type="button" onClick={() => start(option.query)} className={i === 0 ? primary : secondary}>
                    <Play size={15} fill="currentColor" />{t(option.label)}
                  </button>
                ))}
              </div>
            </section>}

            {hasRooms && (
              <section id="friends" className={`${card} scroll-mt-20`}>
                <h3 className="flex items-center gap-2 text-base font-black"><UsersRound size={17} className="text-(--accent)" />{t('friendTitle')}</h3>
                <p className={`mt-1 text-xs leading-5 ${muted}`}>{t('friendDesc')}</p>
                <div className="mt-4 flex flex-col gap-2">
                  {modes.rooms.map((room) => (
                    <button key={room.label} type="button" disabled={creating !== null} onClick={() => createRoom(room.label, room.create, room.path)} className={secondary}>
                      {creating === room.label ? <Loader2 size={15} className="animate-spin" /> : <Link2 size={15} />}{creating === room.label ? t('creating') : t(room.label)}
                    </button>
                  ))}
                </div>
                <form onSubmit={join} className={`mt-4 border-t pt-4 ${dark ? 'border-white/10' : 'border-black/10'}`}>
                  <label htmlFor={`join-${game}`} className="flex items-center gap-1.5 text-xs font-black"><KeyRound size={13} className="text-(--accent)" />{t('joinTitle')}</label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id={`join-${game}`} value={code} inputMode="numeric" autoComplete="off" maxLength={6} placeholder={t('codePlaceholder')}
                      onChange={(event) => { setCode(event.target.value.replace(/\s/g, '')); setCodeError(false); }}
                      className={`min-w-0 flex-1 rounded-md border px-3 py-2.5 text-center font-mono text-lg font-black tracking-[0.4em] outline-none focus:border-(--accent) ${dark ? 'border-white/15 bg-black/40 text-white placeholder:text-white/25' : 'border-black/15 bg-white placeholder:text-black/25'}`}
                    />
                    <button type="submit" className={primary}>{t('join')}</button>
                  </div>
                  {codeError && <p className="mt-2 text-xs font-bold text-[#ff6b5e]">{t('codeInvalid')}</p>}
                </form>
              </section>
            )}
          </div>
          </>}

          {/* Open rooms: anyone can join; play solo while it fills, the host starts whenever ready. */}
          {modes.useRoom && (
            <section id="open-rooms" className={`${card} mt-3 scroll-mt-20`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-black"><DoorOpen size={17} className="text-(--accent)" />{t('openTitle')}
                    {appOnly && app && <span className="rounded-full bg-(--accent)/15 px-2 py-0.5 text-[10px] font-black tracking-normal text-(--accent)">{t('openAppBadge')}</span>}</h3>
                  <p className={`mt-1 text-xs leading-5 ${muted}`}>{t('openDesc')}</p>
                </div>
                <button type="button" onClick={() => setListTick((n) => n + 1)} className={`shrink-0 rounded-md p-2 ${muted} hover:text-(--accent)`} aria-label={t('openRefresh')}><RefreshCw size={15} /></button>
              </div>
              <div className="mt-4 space-y-2">
                {openRooms === null ? <p className={`flex items-center gap-2 text-xs ${muted}`}><Loader2 size={13} className="animate-spin" />{t('openLoading')}</p>
                  : openRooms.length === 0 ? <p className={`rounded-md border border-dashed px-3 py-3 text-center text-xs ${dark ? 'border-white/15' : 'border-black/15'} ${muted}`}>{t('openEmpty')}</p>
                    : openRooms.map((room) => {
                      const full = room.players >= room.capacity;
                      return (
                        <div key={room.code} className={`flex items-center gap-3 rounded-md border px-3 py-2.5 ${dark ? 'border-white/10 bg-black/30' : 'border-black/10 bg-white'}`}>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold">{room.title || t('openHost', { name: room.host })}{variants.length > 1 && modes.rooms[room.variant] ? <span className={`ml-1.5 text-xs ${muted}`}>{t(`short_${modes.rooms[room.variant].label}`)}</span> : null}</span>
                          <span className={`flex shrink-0 items-center gap-1 font-mono text-xs font-black ${full ? muted : 'text-(--accent)'}`} title={t('openSeats')}><UsersRound size={13} />{room.players}/{room.capacity}</span>
                          <button type="button" disabled={full || !signedIn} onClick={() => enterOpenRoom(room.code, room.variant)} className={`${primary} !px-3 !py-1.5 text-xs disabled:opacity-40`}>{full ? t('openFull') : t('openJoin')}</button>
                        </div>
                      );
                    })}
              </div>
              {!signedIn && (
                <div className={`mt-4 flex flex-col items-center gap-2 rounded-md border px-3 py-3 text-center sm:flex-row sm:justify-between sm:text-left ${dark ? 'border-(--accent)/30 bg-(--accent)/[.06]' : 'border-black/10 bg-white'}`}>
                  <p className={`break-keep text-xs font-bold leading-5 ${muted}`}>{t('openLogin')}</p>
                  <AuthButton source="game_open" />
                </div>
              )}
              {/* Name the room and create it on one line (games with several room types get one button each). */}
              {locked ? <AppOnlyOpenCard id="open-host" tone={tone} className="mt-4" /> : <div className={`mt-4 flex flex-col gap-2 ${variants.length > 1 ? '' : 'sm:flex-row'}`}>
                <input
                  value={roomTitle} maxLength={30} onChange={(event) => setRoomTitle(event.target.value)} disabled={!signedIn}
                  onKeyDown={(event) => { if (event.key === 'Enter' && variants.length === 1 && creating === null && signedIn) createOpenRoom(variants[0].variant); }}
                  placeholder={t('openTitlePlaceholder')} aria-label={t('openTitleLabel')}
                  className={`min-w-0 flex-1 rounded-md border px-3 py-2.5 text-sm font-bold outline-none focus:border-(--accent) disabled:opacity-40 ${dark ? 'border-white/15 bg-black/30 text-white placeholder:text-white/35' : 'border-black/15 bg-white placeholder:text-black/35'}`}
                />
                <div className={`grid gap-2 ${variants.length > 1 ? 'grid-cols-2' : 'sm:shrink-0'}`}>
                  {variants.map(({ room, variant }) => (
                    <button key={room.label} type="button" disabled={creating !== null || !signedIn} onClick={() => createOpenRoom(variant)} className={`${secondary} whitespace-nowrap`}>
                      {creating === `open-${variant}` ? <Loader2 size={15} className="animate-spin" /> : <DoorOpen size={15} />}
                      {creating === `open-${variant}` ? t('creating') : variants.length > 1 ? t('openCreateFor', { label: t(`short_${room.label}`) }) : t('openCreate')}
                    </button>
                  ))}
                </div>
              </div>}
            </section>
          )}

          {tutorial && <a href="#how-to-play" className={`mt-4 inline-flex items-center gap-2 text-sm font-bold underline-offset-4 hover:underline ${muted}`}><BookOpen size={15} />{t('howToPlay')}</a>}

          {/* 게임 리뷰: what players say, with their records (the picked mode's in 블록쌓기) */}
          {game !== 'missingStudy' && <GameReviews game={game === 'blockstack' ? blockMode : statsId(game)} place="page" tone={tone} className="mt-4" />}
        </div>
      </section>

      {tutorial && (
        <section id="how-to-play" className={`scroll-mt-20 border-t px-4 py-12 sm:px-5 ${dark ? 'border-white/10' : 'border-black/10'}`}>
          <div className="mx-auto max-w-4xl">
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">TUTORIAL</p>
            <h2 className="mt-2 text-2xl font-black tracking-[-0.03em] sm:text-3xl">{t('howToPlayTitle')}</h2>
            {/* No ad here (12/21): a unit under the steps was almost never seen. Readers jump here from the entry card,
                read the steps and go back up to start; the guide below has its own units. */}
            <div className="mt-6"><Island name="tutorial">{tutorial}</Island></div>
          </div>
        </section>
      )}

      <Island name="guide">{guide}</Island>

      {/* Two more games, in the server HTML: the most played of the same kind (an ORIGINAL → another ORIGINAL) and a
          popular one (src/lib/gameGenre.ts), then the whole list. Game pages hide the site header; the game list, home
          and sitemap link every game. */}
      <MoreGames game={game} dark={dark} />


      {/* Always-visible start while reading. */}
      <div ref={gateBarRef} data-gate-bar aria-hidden={title && ctaShown ? true : undefined} inert={title && ctaShown ? true : undefined}
        className={`fixed inset-x-0 bottom-0 ${menuOpen ? 'z-[60]' : 'z-30'} border-t px-4 py-3 backdrop-blur transition duration-300 ${title && ctaShown ? 'pointer-events-none translate-y-full opacity-0' : gateBarOverAd ? 'pointer-events-none opacity-0' : ''} ${dark ? 'border-white/10 bg-black/75' : 'border-black/10 bg-[#f3f0e8]/90'}`}>
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <p className={`hidden text-xs font-bold sm:block ${muted}`}>{t('startHint')}</p>
          <div className="flex w-full gap-2 sm:w-auto">
            {lock ? lock.bar : <>
            {hasRooms && <a href="#play-modes" className={`flex-1 sm:flex-none ${secondary} !py-2.5`}><UsersRound size={15} />{t('friendTitle')}</a>}
            {/* Every way to start, in one menu (a game with a single way just starts; a game with a mode switch starts the
                picked mode's new map, the other ways sit in the cards above). */}
            {picked ? (
              <button type="button" onClick={() => start(ai[0].query)} className={`flex-1 sm:flex-none ${primary} !py-2.5`}><Play size={15} fill="currentColor" />{t(picked.bar)}</button>
            ) : ai.length + modes.rooms.length <= 1 ? (
              <button type="button" onClick={() => start(ai[0].query)} className={`flex-1 sm:flex-none ${primary} !py-2.5`}><Play size={15} fill="currentColor" />{t(modes.solo ? 'soloPlay' : 'aiPlay')}</button>
            ) : (
              <div ref={menuRef} className="relative flex flex-1 sm:flex-none">
                <button type="button" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} className={`w-full ${primary} !py-2.5`}>
                  <Play size={15} fill="currentColor" />{t('startGame')}<ChevronUp size={15} className={`transition ${menuOpen ? '' : 'rotate-180'}`} />
                </button>
                {menuOpen && (
                  <div role="menu" className={`absolute bottom-full right-0 mb-2 w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-[14px] border p-2 shadow-[0_18px_50px_rgba(0,0,0,.45)] ${dark ? 'border-white/12 bg-[#16161c]' : 'border-black/10 bg-white'}`}>
                    <p className={`flex items-center gap-1.5 px-2 pb-1 pt-1 text-[10px] font-black tracking-[0.14em] ${muted}`}>{modes.solo ? <UserRound size={12} /> : <Bot size={12} />}{t(modes.solo ? 'soloTitle' : 'aiTitle')}</p>
                    {ai.map((option, i) => (
                      <button key={option.label} type="button" role="menuitem" onClick={() => { setMenuOpen(false); start(option.query); }}
                        className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-3 text-left text-sm font-black transition ${i === 0 ? 'bg-(--accent) text-(--accent-ink)' : dark ? 'text-white/85 hover:bg-white/8' : 'text-black/75 hover:bg-black/5'}`}>
                        <Play size={14} fill="currentColor" className="shrink-0" />{t(option.label)}
                      </button>
                    ))}
                    {hasRooms && <>
                      <p className={`mt-2 flex items-center gap-1.5 border-t px-2 pb-1 pt-3 text-[10px] font-black tracking-[0.14em] ${dark ? 'border-white/10' : 'border-black/10'} ${muted}`}><UsersRound size={12} />{t('friendTitle')}</p>
                      {modes.rooms.map((room) => (
                        <button key={room.label} type="button" role="menuitem" disabled={creating !== null} onClick={() => createRoom(room.label, room.create, room.path)}
                          className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-3 text-left text-sm font-black transition disabled:opacity-50 ${dark ? 'text-white/85 hover:bg-white/8' : 'text-black/75 hover:bg-black/5'}`}>
                          {creating === room.label ? <Loader2 size={14} className="shrink-0 animate-spin" /> : <Link2 size={14} className="shrink-0" />}{creating === room.label ? t('creating') : t(room.label)}
                        </button>
                      ))}
                      <a href="#play-modes" role="menuitem" onClick={() => setMenuOpen(false)}
                        className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-3 text-sm font-bold transition ${dark ? 'text-white/60 hover:bg-white/8' : 'text-black/55 hover:bg-black/5'}`}>
                        <KeyRound size={14} className="shrink-0" />{t('joinTitle')}
                      </a>
                    </>}
                  </div>
                )}
              </div>
            )}
            </>}
          </div>
        </div>
      </div>
      </TitleGateContext.Provider>
    </div>
  );
}

/** "다른 게임도 해 보세요": one game of the same kind, one popular game, and a link to every game. */
function MoreGames({ game, dark }: { game: GameId; dark: boolean }) {
  const t = useTranslations('GameGate');
  const tc = useTranslations('Common');
  const en = useLocale() === 'en';
  const { same, popular } = moreGames(game);
  const picks = [same && { g: same, Icon: Shapes, note: same.original && isOriginal(game) ? 'PUZZLTHINK ORIGINAL' : t('moreSame', { genre: GENRE_LABEL[GENRE[same.id]][en ? 'en' : 'ko'] }) },
    popular && { g: popular, Icon: Flame, note: t('morePopular') }].filter((x) => !!x);
  return (
    <nav aria-label={t('moreGames')} className={`border-t px-4 pb-28 pt-10 sm:px-5 ${dark ? 'border-white/10' : 'border-black/10'}`}>
      <div className="mx-auto max-w-4xl">
        <h2 className="text-lg font-black tracking-[-0.03em] sm:text-xl">{t('moreGames')}</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {picks.map(({ g, Icon, note }) => (
            <li key={g.id}>
              <Link href={g.href} className={`group flex items-center gap-3 rounded-2xl border p-3 transition ${dark ? 'border-white/10 bg-white/[0.035] hover:border-white/25' : 'border-black/10 bg-white/70 hover:border-black/25'}`}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px]" style={{ background: `radial-gradient(circle at 35% 30%, ${g.color}, color-mix(in srgb, ${g.color} 45%, #000))` }}>
                  <Play size={18} fill="#fff" className="text-white drop-shadow" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`flex items-center gap-1 text-[11px] font-black ${dark ? 'text-white/50' : 'text-black/50'}`}><Icon size={12} style={{ color: g.color }} />{note}</span>
                  <span className="mt-0.5 block truncate text-[16px] font-black tracking-[-0.02em]">{tc(g.id)}</span>
                </span>
                <ChevronRight size={18} className={`shrink-0 transition group-hover:translate-x-0.5 ${dark ? 'text-white/40' : 'text-black/35'}`} />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/game-list" className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-black transition ${dark ? 'border-white/12 text-white/70 hover:border-white/30 hover:text-white' : 'border-black/10 text-black/65 hover:border-black/30 hover:text-black'}`}>
          <LayoutGrid size={13} />{t('moreAll', { n: GAMES.length })}<ChevronRight size={13} />
        </Link>
      </div>
    </nav>
  );
}
