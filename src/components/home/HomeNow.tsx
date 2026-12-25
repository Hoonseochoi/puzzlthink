"use client";

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { DoorOpen, Plus } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { hiddenGameOfPath } from '@/lib/playApp';
import { GAMES, type CatalogGame, type GameId } from '@/lib/gameCatalog';
import { type LiveRoomRow, type OpenRoomAnyRow, listAllOpenRooms, listLiveRooms } from '@/lib/openRooms';
import { useAppGames, usePlayApp } from '@/components/playApp/usePlayApp';
import { useAuth } from '../AuthProvider';
import { FitTile } from '../FitTile';
import MastersBanner from '../MastersBanner';
import { openDialog } from '../OpenBar';
import { InvitesOffNote } from '../OpenInvite';
import StoneAvatar from '../StoneAvatar';
import { GAME_MODES, openRoomHref } from '../gameModes';
import { useFeed } from './homeData';
import { homeClick } from './homeClick';
import { GameArt, SectionHead } from './HomeTiles';

export type Rooms = { open: OpenRoomAnyRow[] | null; live: LiveRoomRow[] | null };

/** The open rooms and the matches under way, once for the whole page (the proof line and 지금), every minute while visible. */
export function useRooms(): Rooms {
  const [rooms, setRooms] = useState<Rooms>({ open: null, live: null });
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      listAllOpenRooms().then((open) => { if (alive) setRooms((v) => ({ ...v, open: open ?? v.open ?? [] })); });
      listLiveRooms().then((live) => { if (alive) setRooms((v) => ({ ...v, live: live ?? v.live ?? [] })); });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);
  return rooms;
}

const ROWS = 4;
const ROW = 'flex h-[52px] w-full items-center gap-2.5 text-left text-[12.5px] font-bold leading-[17px] tracking-[-0.02em] text-white';
const PILL = 'ml-auto shrink-0 rounded-full px-3 py-[7px] text-[11.5px] font-black leading-none';
const QUIET = `${PILL} bg-white/[.12] text-white/85`;

/**
 * 지금: one card for what used to be the open bar, the big open-match card, the news line and 고수들의 비법. Always four
 * rows high: rooms waiting for a player first, then a match under way, then the news, whose last row turns every few
 * seconds (it holds still while touched or pointed at).
 */
export default function HomeNow({ rooms }: { rooms: Rooms }) {
  const t = useTranslations('HomeToday');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const { user, configured } = useAuth();
  const app = usePlayApp();
  const games = useAppGames();
  const all = useFeed();
  const news = useMemo(() => all.filter((item) => !(app && hiddenGameOfPath(item.href, GAMES))), [all, app]);
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const find = (id: string) => games.find((g) => g.id === id);

  const waiting = (rooms.open ?? []).flatMap((r) => { const game = r.game in GAME_MODES && r.players < r.capacity ? find(r.game) : undefined; return game ? [{ ...r, game }] : []; });
  const playing = (rooms.live ?? []).flatMap((r) => { const game = find(r.game); return game && r.open + r.friend > 0 ? [{ game, n: r.open + r.friend }] : []; }).sort((a, b) => b.n - a.n);
  const thumb = (game: CatalogGame) => <span className="h-9 w-9 shrink-0 overflow-hidden rounded-[11px] bg-black/40 ring-1 ring-white/15"><FitTile title={tc(game.id)} className="h-full w-full"><GameArt id={game.id} /></FitTile></span>;
  const enter = (game: GameId, code: string, variant: number) => {
    homeClick('now', `room-${GAME_MODES[game].path}`);
    if (!user && configured) { openDialog('join'); return; } // the list there has the sign-in
    window.location.assign(new URL(`/${locale}${openRoomHref(game, code, variant)}`, window.location.origin)); // a full load: the game reads the room from the URL
  };
  const rows: ReactNode[] = [];
  waiting.slice(0, 2).forEach((r) => rows.push(
    <button key={`r-${r.game.id}-${r.code}`} data-play-game={r.game.id} type="button" onClick={() => enter(r.game.id, r.code, r.variant)} className={ROW}>
      {thumb(r.game)}<span className="line-clamp-2 min-w-0 break-keep">{t('nowRoom', { game: tc(r.game.id), n: r.players })}</span><span className={`${PILL} bg-[#ffd36e] text-[#17201e]`}>{t('enter')}</span>
    </button>));
  playing.slice(0, waiting.length ? 1 : 2).forEach((r) => rows.push(
    <Link key={`l-${r.game.id}`} data-play-game={r.game.id} href={r.game.href} onClick={() => homeClick('now', r.game.href)} className={ROW}>
      {thumb(r.game)}<span className="line-clamp-2 min-w-0 break-keep">{t('nowLive', { game: tc(r.game.id), n: r.n })}</span><span className={QUIET}>{t('join')}</span>
    </Link>));
  const free = ROWS - rows.length;
  const spin = news.length > free;
  useEffect(() => {
    if (!spin || held) return;
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') setTurn((v) => v + 1); }, 4500);
    return () => window.clearInterval(id);
  }, [spin, held]);
  const still = Math.max(0, free - 1);
  const shown = spin ? [...news.slice(0, still), news[still + (turn % (news.length - still))]] : news.slice(0, free);
  shown.forEach((item, i) => rows.push(
    <Link key={i === still ? `n-last-${item.key}` : `n-${item.key}`} href={item.href as CatalogGame['href']} onClick={() => homeClick('now', `news-${item.kind}`)} className={`${ROW} ${spin && i === still ? 'home-feed' : ''}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center"><StoneAvatar name={item.name} size={30} /></span><span className="line-clamp-2 min-w-0 break-keep text-white/85">{item.text}</span><span className={QUIET}>{t('see')}</span>
    </Link>));
  const known = rooms.open !== null && rooms.live !== null;

  return (
    <div id="open-match" className="scroll-mt-20">
      <SectionHead title={<span className="inline-flex items-center gap-2">{t('now')}<span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#19c37d] opacity-60 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#19c37d]" /></span></span>} note={t('nowNote')} />
      <div className="mx-4 mt-3 rounded-[24px] bg-[#17201e] p-3.5 text-white sm:mx-6 lg:mx-0"
        onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        <div className="divide-y divide-white/[.09]">
          {rows}
          {Array.from({ length: Math.max(0, ROWS - rows.length) }, (_, i) => (
            <div key={`e${i}`} className={ROW}>{known && !rows.length && i === 0 ? <span className="text-white/60">{t('nowQuiet')}</span> : !known && <><span className="h-9 w-9 rounded-[11px] bg-white/[.07]" /><span className="h-3 w-1/2 rounded-full bg-white/[.07]" /></>}</div>
          ))}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { homeClick('now', 'create'); openDialog('create'); }} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-white/[.12] text-[13px] font-black tracking-[-0.03em] transition hover:bg-white/20 active:scale-[.98]"><Plus size={15} strokeWidth={3} className="text-[#ffd36e]" />{t('create')}</button>
          <button type="button" onClick={() => { homeClick('now', 'rooms'); openDialog('join'); }} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#ffd36e] text-[13px] font-black tracking-[-0.03em] text-[#17201e] transition hover:brightness-105 active:scale-[.98]"><DoorOpen size={15} />{waiting.length ? t('roomsN', { n: waiting.length }) : t('rooms')}</button>
        </div>
        <InvitesOffNote className="mt-2.5 !bg-white/90" />
        <MastersBanner className="mt-2.5" />
      </div>
    </div>
  );
}
