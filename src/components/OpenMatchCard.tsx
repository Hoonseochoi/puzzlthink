"use client";

import { OPEN_DIALOG_EVENT } from './OpenBar';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { DoorOpen, Loader2, Lock, LogIn, MessageCircle, Plus, RefreshCw, Sparkles, Swords, UsersRound, X } from 'lucide-react';
import { useAppGames, usePlayApp } from '@/components/playApp/usePlayApp';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { type LiveRoomRow, type OpenRoomAnyRow, isAppOnlyOpen, listAllOpenRooms, listLiveRooms, saveTitle } from '@/lib/openRooms';
import AuthButton from './AuthButton';
import { useAuth } from './AuthProvider';
import { GAME_MODES, openRoomHref, openVariants } from './gameModes';

/** Games that have friend rooms, in home-page order. */
const ROOM_GAMES = GAMES.filter((game) => GAME_MODES[game.id].useRoom);
/** Pictures on the card itself: only the top games, so the card stays short. */
const WALL_GAMES = 10;
const colorOf = (id: string) => GAMES.find((game) => game.id === id)?.color ?? '#17201e';

/**
 * A square tile that shows a home-card picture at whatever size the tile has: the picture is laid out
 * in a 300px box, measured, then scaled so it fills about 90% of the tile, centred.
 * The picture is drawn only once the tile comes near the screen. It could not show before the page's script ran anyway
 * (scale 0 until measured), so the server HTML leaves it out: the home and game list carry ~150 drawn pictures otherwise.
 */
export function FitTile({ title, children, className = 'rounded-lg bg-white/[.06] ring-1 ring-white/10 sm:rounded-xl' }: { title: string; children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const o = outer.current;
    if (!o) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; } // eslint-disable-line react-hooks/set-state-in-effect -- no observer (very old browsers): draw at once
    // Within ~1.5 screens below (or beside, in a sideways row), so the picture is ready before it scrolls in.
    // A tile in a hidden block (display: none) never intersects: it draws when the block is shown.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); }
    }, { rootMargin: '150% 50%', scrollMargin: '50%' } as IntersectionObserverInit);
    io.observe(o);
    return () => io.disconnect();
  }, []);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!near || !o || !i) return;
    const fit = () => {
      const art = i.firstElementChild as HTMLElement | null;
      if (!art || !art.offsetWidth || !art.offsetHeight) return;
      setScale(Math.min((o.clientWidth * 0.9) / art.offsetWidth, (o.clientHeight * 0.9) / art.offsetHeight));
    };
    fit();
    // Re-fit when the card or the art changes size: art that lays out late (a card painted only once it scrolls into
    // view, fonts, images) would otherwise keep scale 0 and stay invisible.
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    const art = i.firstElementChild;
    if (art) ro.observe(art);
    return () => ro.disconnect();
  }, [near]);
  return (
    <div ref={outer} className={`relative aspect-square overflow-hidden ${className}`} title={title}>
      <div ref={inner} className="absolute left-1/2 top-1/2 flex w-[300px] items-center justify-center" style={{ transform: `translate(-50%, -50%) scale(${scale})`, opacity: scale ? 1 : 0 }}>
        {near && children}
      </div>
    </div>
  );
}

/**
 * The first home card: open rooms across every game. Shows how many rooms are open now,
 * lets a signed-in player create one (pick a game) or join one from the list.
 */
export default function OpenMatchCard({ previews }: { previews: Partial<Record<GameId, ReactNode>> }) {
  const appGames = useAppGames(); // without the games hidden in the Google Play app
  const app = usePlayApp(); // 히든 워드's open rooms are hosted only in the app (APP_ONLY_OPEN); anyone joins
  const roomGames = ROOM_GAMES.filter((game) => appGames.includes(game));
  const t = useTranslations('OpenMatch');
  const tc = useTranslations('Common');
  const tg = useTranslations('GameGate');
  const locale = useLocale();
  const { user, configured } = useAuth();
  const signedIn = !!user || !configured;
  const [rooms, setRooms] = useState<OpenRoomAnyRow[] | null>(null);
  const [live, setLive] = useState<LiveRoomRow[] | null>(null); // matches in progress
  const [dialog, setDialog] = useState<'join' | 'create' | 'patch' | null>(null);
  const [creating, setCreating] = useState<string | null>(null);
  const [title, setTitle] = useState(''); // room title, set before picking the game
  const [tick, setTick] = useState(0);

  // The home's thin 오픈 대전 bar (OpenBar) opens these dialogs.
  useEffect(() => {
    const on = (e: Event) => { const d = (e as CustomEvent).detail; if (d === 'create' || d === 'join') setDialog(d); };
    window.addEventListener(OPEN_DIALOG_EVENT, on);
    return () => window.removeEventListener(OPEN_DIALOG_EVENT, on);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      listAllOpenRooms().then((rows) => { if (alive) setRooms(rows ?? []); });
      listLiveRooms().then((rows) => { if (alive) setLive(rows); });
    };
    load();
    const timer = window.setInterval(load, dialog === 'join' ? 15_000 : 60_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [dialog, tick]);

  // A full page load, so the game page reads #play and the open room from the URL as it mounts.
  const go = (game: GameId, code: string, variant: number) => { window.location.assign(new URL(`/${locale}${openRoomHref(game, code, variant)}`, window.location.origin)); };
  const create = async (game: GameId, variant: number) => {
    // Website: hosting is for app testers; the game's entry screen has the card with the member's next step.
    if (isAppOnlyOpen(game) && !app) { window.location.assign(new URL(`/${locale}${GAME_MODES[game].path}#open-host`, window.location.origin)); return; }
    setCreating(`${game}-${variant}`);
    try {
      const code = await GAME_MODES[game].rooms[variant].create();
      if (title.trim()) saveTitle(code, title.trim());
      go(game, code, variant);
    } catch { setCreating(null); }
  };

  const open = (rooms ?? []).filter((room) => room.game in GAME_MODES && room.players < room.capacity);
  const count = rooms === null ? null : open.length;
  // 지금 열린 방 = rooms waiting for players; 지금 플레이 중 = matches under way (open and friend), per game.
  // Every game with rooms counts here, friend rooms included (히든 워드 has the most of them).
  const playingByGame = appGames.flatMap((game) => {
    const roomCount = (live ?? []).filter((row) => row.game === game.id).reduce((sum, row) => sum + row.open + row.friend, 0);
    return roomCount > 0 ? [{ ...game, roomCount }] : [];
  }).sort((a, b) => b.roomCount - a.roomCount);
  const liveOpen = (live ?? []).reduce((sum, row) => sum + row.open, 0);
  const liveFriend = (live ?? []).reduce((sum, row) => sum + row.friend, 0);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-[24px] border border-black/10 bg-[#17201e] p-4 text-white shadow-[0_18px_50px_rgba(30,38,36,0.18)] sm:rounded-[32px] sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#ffd36e]/20 blur-3xl" />
      <div className="relative flex items-center justify-between">
        <span className="flex items-center gap-1.5 rounded-full bg-[#ff4d5e] px-3 py-1 text-[10px] font-black tracking-[0.12em]"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />LIVE</span>
        <span className="text-[10px] font-black tracking-[0.16em] text-white/35">OPEN MATCH</span>
      </div>

      {/* The top ten games you can open a room for (catalog order = most played), two rows of five. Every game is still in the room maker. */}
      <div className="relative mt-4 grid grid-cols-5 gap-1.5 sm:mt-6 sm:gap-2">
        {roomGames.slice(0, WALL_GAMES).map((game) => <div key={game.id} data-play-game={game.id} className="contents"><FitTile title={tc(game.id)}>{previews[game.id]}</FitTile></div>)}
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-3 sm:mt-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-black tracking-[-0.04em] sm:text-3xl">{t('title')}</h2>
            {/* Latest update: tap for the patch notes. */}
            <button type="button" onClick={() => setDialog('patch')} className="relative inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#3ddc97] to-[#2bb8ff] px-2.5 py-1 text-[10px] font-black tracking-[0.12em] text-[#06231a] shadow-[0_0_16px_rgba(61,220,151,.45)] transition hover:brightness-110 active:scale-95">
              <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff4d5e] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4d5e]" /></span>
              <Sparkles size={11} />PATCH
            </button>
          </div>
          <p className="mt-1 max-w-sm break-keep text-[13px] leading-5 text-white/60 sm:mt-2 sm:text-sm sm:leading-6">{t('desc')}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-3xl font-black text-[#ffd36e] sm:text-4xl">{count ?? '–'}</p>
          <p className="text-[10px] font-bold text-white/45">{t('openNow')}</p>
        </div>
      </div>

      <div className="relative mt-3 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-2.5" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black tracking-[0.14em] text-white/40">{t('playingNow')}</p>
          {liveOpen + liveFriend > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white/60"><Swords size={12} className="text-[#ffd36e]" />{t('liveSplit', { open: liveOpen, friend: liveFriend })}</span>
          )}
        </div>
        <div className="mt-1.5 flex min-h-6 flex-wrap items-center gap-1.5">
          {live === null ? <span className="text-xs font-bold text-white/35">{t('playingLoading')}</span>
            : playingByGame.length === 0 ? <span className="text-xs font-bold text-white/35">{t('playingEmpty')}</span>
              : playingByGame.map((game) => (
                <span key={game.id} data-play-game={game.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/[.08] px-2.5 py-1 text-[11px] font-bold text-white/80">
                  <i className="h-1.5 w-1.5 rounded-full" style={{ background: game.color }} />
                  {tc(game.id)} <strong className="font-black text-[#ffd36e]">{t('gameCount', { n: game.roomCount })}</strong>
                </span>
              ))}
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 sm:mt-5 sm:pt-4">
        <button type="button" onClick={() => setDialog('create')} className="flex flex-col items-center gap-0.5 rounded-2xl border border-white/15 bg-white/[.06] px-2 py-2.5 transition hover:-translate-y-0.5 hover:bg-white/10 sm:py-3">
          <Plus size={15} className="text-[#ffd36e]" /><span className="text-sm font-black">{t('create')}</span><span className="text-[10px] font-bold text-white/45">{t('createDesc')}</span>
        </button>
        <button type="button" onClick={() => setDialog('join')} className="flex flex-col items-center gap-0.5 rounded-2xl bg-[#ffd36e] px-2 py-2.5 text-[#17201e] transition hover:-translate-y-0.5 hover:brightness-105 sm:py-3">
          <DoorOpen size={15} /><span className="text-sm font-black">{t('join')}</span><span className="text-[10px] font-bold text-black/55">{count === null ? t('joinDesc') : t('joinCount', { n: count })}</span>
        </button>
      </div>

      {dialog && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setDialog(null)}>
          <section onClick={(event) => event.stopPropagation()} className="max-h-[86svh] w-full max-w-lg overflow-y-auto rounded-t-[24px] bg-[#f9f7f1] p-5 text-[#17201e] shadow-2xl sm:rounded-[24px] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-black">{dialog === 'join' ? <DoorOpen size={18} /> : dialog === 'patch' ? <Sparkles size={18} /> : <Swords size={18} />}{dialog === 'join' ? t('joinTitle') : dialog === 'patch' ? t('patchTitle') : t('createTitle')}</h3>
              <div className="flex items-center gap-1">
                {dialog === 'join' && <button type="button" onClick={() => setTick((n) => n + 1)} className="rounded-md p-2 text-black/40 hover:text-black" aria-label={tg('openRefresh')}><RefreshCw size={15} /></button>}
                <button type="button" onClick={() => setDialog(null)} className="rounded-md p-2 text-black/40 hover:text-black" aria-label={t('close')}><X size={16} /></button>
              </div>
            </div>

            {dialog === 'patch' ? (
              <>
                <p className="mt-1 text-[11px] font-bold text-black/40">{t('patchDate')}</p>
                <ul className="mt-4 space-y-2.5">
                  {(['chat', 'bubble', 'safe', 'title'] as const).map((key, i) => (
                    <li key={key} className="flex gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#17201e] text-white">{i === 0 ? <MessageCircle size={14} /> : <span className="font-mono text-[11px] font-black">{i + 1}</span>}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-black">{t(`patch_${key}`)}</p>
                        <p className="mt-0.5 break-keep text-xs leading-5 text-black/55">{t(`patch_${key}Desc`)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => setDialog('create')} className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#17201e] py-3 text-sm font-black text-white"><Plus size={15} />{t('patchTry')}</button>
              </>
            ) : <>
            {!signedIn && (
              <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-3 text-center sm:flex-row sm:justify-between sm:text-left">
                <p className="flex items-center gap-1.5 break-keep text-xs font-bold text-black/60"><LogIn size={14} className="shrink-0" />{tg('openLogin')}</p>
                <AuthButton source="home_open" />
              </div>
            )}

            {dialog === 'join' ? (
              <div className="mt-4 space-y-2">
                {rooms === null ? <p className="flex items-center gap-2 text-xs text-black/50"><Loader2 size={13} className="animate-spin" />{tg('openLoading')}</p>
                  : open.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-black/15 px-4 py-6 text-center">
                      <p className="text-sm font-bold text-black/55">{tg('openEmpty')}</p>
                      <button type="button" onClick={() => setDialog('create')} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#17201e] px-4 py-2 text-xs font-black text-white"><Plus size={13} />{t('create')}</button>
                    </div>
                  ) : open.map((room) => {
                    const game = room.game as GameId;
                    const variants = GAME_MODES[game].rooms;
                    return (
                      <div key={`${room.game}-${room.code}`} data-play-game={room.game} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-3 py-2.5">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#17201e] ring-2" style={{ ['--tw-ring-color' as string]: colorOf(room.game) }}>
                          <span className="absolute left-0 top-0 flex h-[300px] w-[300px] origin-top-left scale-[.16] items-center justify-center">{previews[game]}</span>
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-black" style={{ color: colorOf(room.game) }}>{tc(game)}{variants.length > 1 && variants[room.variant] ? ` · ${tg(`short_${variants[room.variant].label}`)}` : ''}</p>
                          <p className="truncate text-sm font-black">{room.title || tg('openHost', { name: room.host })}</p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1 font-mono text-xs font-black text-black/55" title={tg('openSeats')}><UsersRound size={13} />{room.players}/{room.capacity}</span>
                        <button type="button" disabled={!signedIn} onClick={() => go(game, room.code, room.variant)} className="rounded-full bg-[#17201e] px-3.5 py-2 text-xs font-black text-white disabled:opacity-35">{tg('openJoin')}</button>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <>
              {/* Name the room first, then pick the game: picking it opens the room. */}
              <label className="mt-4 block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-black/50"><b className="flex h-4 w-4 items-center justify-center rounded-full bg-[#17201e] text-[9px] text-white">1</b>{t('stepTitle')}</span>
                <input value={title} maxLength={30} onChange={(event) => setTitle(event.target.value)} disabled={!signedIn || creating !== null}
                  placeholder={tg('openTitlePlaceholder')} className="w-full rounded-2xl border border-black/15 bg-white px-3.5 py-3 text-sm font-bold outline-none placeholder:text-black/35 focus:border-[#17201e] disabled:opacity-40" />
              </label>
              <p className="mb-1.5 mt-4 flex items-center gap-1.5 text-[11px] font-black text-black/50"><b className="flex h-4 w-4 items-center justify-center rounded-full bg-[#17201e] text-[9px] text-white">2</b>{t('stepGame')}</p>
              <div className="grid grid-cols-2 gap-2">
                {roomGames.flatMap((game) => openVariants(game.id).map(({ room, variant }, _i, all) => {
                  const key = `${game.id}-${variant}`;
                  const many = all.length > 1;
                  const appOnly = isAppOnlyOpen(game.id);
                  const locked = appOnly && !app;
                  return (
                    <button key={key} type="button" disabled={(!signedIn && !locked) || creating !== null} onClick={() => create(game.id, variant)}
                      className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-3 text-left transition hover:border-black/30 disabled:opacity-40">
                      <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ background: game.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-black">{tc(game.id)}</span>
                        {locked ? <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#5b45c9]/10 px-1.5 py-0.5 text-[9.5px] font-black text-[#5b45c9]"><Lock size={9} />{t('hostTag')}</span>
                          : many && <span className="block truncate text-[10px] font-bold text-black/45">{tg(`short_${room.label}`)}</span>}
                      </span>
                      {!locked && appOnly && <span className="shrink-0 rounded-full bg-[#5b45c9] px-1.5 py-0.5 text-[9px] font-black text-white">{tg('openAppBadge')}</span>}
                      {creating === key && <Loader2 size={14} className="shrink-0 animate-spin" />}
                    </button>
                  );
                }))}
              </div>
              </>
            )}
            <p className="mt-4 break-keep text-center text-[11px] leading-5 text-black/45">{t('note')}</p>
            </>}
          </section>
        </div>
      )}
    </div>
  );
}
