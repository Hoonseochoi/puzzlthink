"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Crown, DoorOpen, Loader2, Lock, Pencil, Play, Swords, Users, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import type { GameId } from '@/lib/gameCatalog';
import { EMOTES, EMOTE_MS, closeOpenRoom, isAppOnlyOpen, markOpenRoom, listOpenRooms, putOpenRoom, saveTitle, savedTitle } from '@/lib/openRooms';
import { type GameResult, type Tally, fetchHeadToHeadAll, fetchVersusRecord, lastResultAgainst } from '@/lib/stats';
import AuthButton from './AuthButton';
import { useAuth } from './AuthProvider';
import type { Peer } from '@/lib/room';
import { leaveGame } from './focus/focusStore';
import { RoomInviteButton } from './OpenInvite';
import { GAME_MODES, type RoomHook, openVariants, roomHref } from './gameModes';
import { usePlayApp } from './playApp/usePlayApp';

/** A quick reaction bubble over a name, for a few seconds after it was sent. */
export function EmoteBubble({ peer, now }: { peer?: Peer; now: number }) {
  if (!peer?.emote || !peer.emoteAt || now - peer.emoteAt > EMOTE_MS) return null;
  return (
    <span key={peer.emoteAt} className="bw-result pointer-events-none absolute -top-3.5 left-2 z-10 rounded-full bg-(--accent) px-2 py-0.5 text-[11px] font-black text-(--accent-ink) shadow-[0_4px_14px_rgba(0,0,0,.5)]">
      {peer.emote}
    </span>
  );
}

/** Row of quick reactions (ㅎㅇ, ㄱㄷ, ㅇㅋ, ㅈㅈ, ㅂㅂ). */
export function EmoteButtons({ onEmote, className = '' }: { onEmote: (text: string) => void; className?: string }) {
  return (
    <div className={`grid grid-cols-5 gap-1.5 ${className}`}>
      {EMOTES.map((text) => (
        <button key={text} type="button" onClick={() => onEmote(text)} className="rounded-md border border-white/15 bg-white/5 py-2 text-sm font-black text-white/85 transition hover:border-(--accent)/60 hover:bg-(--accent)/15 active:scale-95">{text}</button>
      ))}
    </div>
  );
}

/**
 * The waiting room for an open room, shown beside the solo game while players gather.
 * Desktop: a fixed column on the left. Phone: a tab on the left edge that slides the panel in.
 * The host's browser lists the room publicly until it starts; when the host presses start, everyone
 * moves to the room page and empty seats go to the AI (in games that have AI seats).
 */
export default function OpenRoomPanel({ game, code, variant }: { game: GameId; code: string; variant: number }) {
  const modes = GAME_MODES[game];
  const { user, ready, configured } = useAuth();
  const app = usePlayApp();
  const useRoom = modes.rooms[variant]?.useRoom ?? modes.useRoom;
  if (!useRoom || !ready) return null;
  // Open rooms are for signed-in players, so every game is recorded against each opponent.
  if (configured && !user) return <SignInPanel />;
  // App-only hosting (히든 워드): anyone joins, but outside the Play app this browser never lists a room as its host
  // (a guest who took over from a host who left keeps the match going unlisted).
  return <Panel key={variant} game={game} code={code} variant={variant} useRoom={useRoom} hostLocked={isAppOnlyOpen(game) && !app} />;
}

/**
 * The waiting room: a side panel on wide screens, a drawer behind the 대기실 tab on phones. `attention` (the host can
 * start now) opens the phone drawer once, so the start button is not left hidden behind the tab.
 */
function Shell({ body, tab, attention = false }: { body: React.ReactNode; tab: React.ReactNode; attention?: boolean }) {
  const [open, setOpen] = useState(false);
  const [noticed, setNoticed] = useState(false);
  if (attention !== noticed) { setNoticed(attention); if (attention) setOpen(true); }
  // A host practising while waiting may not be looking at the panel: a short buzz on phones that can.
  useEffect(() => { if (attention) navigator.vibrate?.(150); }, [attention]);
  return (
    <>
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-[272px] border-r border-white/10 bg-[#0d0d11]/95 text-[#e6e9f0] backdrop-blur lg:block">{body}</aside>
      <button type="button" onClick={() => setOpen(true)} data-room-tab className="fixed left-0 top-[34%] z-40 flex flex-col items-center gap-1 rounded-r-xl border border-l-0 border-(--accent)/50 bg-[#0d0d11]/95 px-2 py-3 text-[10px] font-black text-white shadow-[0_0_18px_var(--accent-glow)] lg:hidden">
        {tab}
        {attention && <span aria-hidden className="absolute -right-1 -top-1 flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-(--accent) opacity-75" /><span className="relative inline-flex h-3 w-3 rounded-full bg-(--accent)" /></span>}
      </button>
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? '' : 'pointer-events-none'}`}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
        <aside className={`absolute bottom-0 left-0 top-0 w-[84vw] max-w-[300px] border-r border-white/10 bg-[#0d0d11] text-[#e6e9f0] shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-white/40 hover:bg-white/10 hover:text-white" aria-label="close"><X size={16} /></button>
          {body}
        </aside>
      </div>
    </>
  );
}

function SignInPanel() {
  const t = useTranslations('OpenRoom');
  const body = (
    <div className="flex h-full flex-col justify-center gap-4 p-5 text-center">
      <Lock size={26} className="mx-auto text-(--accent)" />
      <p className="text-base font-black text-white">{t('loginTitle')}</p>
      <p className="break-keep text-xs leading-5 text-white/55">{t('loginDesc')}</p>
      <div className="flex justify-center"><AuthButton source="open_room" /></div>
      <button type="button" onClick={() => { window.location.href = window.location.pathname; }} className="text-xs font-bold text-white/45 underline-offset-4 hover:underline">{t('leave')}</button>
    </div>
  );
  return <Shell body={body} tab={<><Lock size={14} className="text-(--accent)" /><span className="[writing-mode:vertical-rl]">{t('tab')}</span></>} />;
}

const fmt = (t: ReturnType<typeof useTranslations>, r: Tally | null | undefined) => (r ? t('tally', { w: r.win, l: r.loss, d: r.draw }) : '…');

/** Each seated player's record against people (every game), and mine against them. */
function useRecords(uids: string[], myUid: string | undefined) {
  const [records, setRecords] = useState<Record<string, { all: Tally | null; vsMe: Tally | null; last: GameResult | null }>>({});
  const key = uids.join(',');
  useEffect(() => {
    let alive = true;
    for (const uid of key ? key.split(',') : []) {
      const mine = uid === myUid;
      Promise.all([fetchVersusRecord(uid), mine ? Promise.resolve(null) : fetchHeadToHeadAll(uid), mine ? Promise.resolve(null) : lastResultAgainst(uid)])
        .then(([all, vsMe, last]) => { if (alive) setRecords((prev) => ({ ...prev, [uid]: { all, vsMe, last } })); });
    }
    return () => { alive = false; };
  }, [key, myUid]);
  return records;
}

/** How long the in-app move to the room page may take before the room page is loaded outright. */
const MOVE_GRACE_MS = 3500;
/** Auto-start: from this many people (or the game's own minimum, if higher); the countdown while seats are still open
 *  (time for invites), at most this much once every seat is taken; how long the 'stopped' note stays. */
const AUTO_MIN = 2;
const AUTO_KEY = 'puzzlthink_open_autostart'; // '0' = the host switched auto-start off
const AUTO_OPEN_MS = 20_000;
const AUTO_FULL_MS = 10_000;
const STOPPED_NOTE_MS = 3500;

/** The host's 「자동 시작」 switch (label beside it). */
function AutoSwitch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} data-auto-switch={on ? 'on' : 'off'} onClick={() => onChange(!on)} className="flex items-center gap-1.5 text-[11px] font-bold text-white/70">
      <span>{label}</span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#3ddc97]' : 'bg-white/20'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

const played = (r: Tally | null | undefined) => !!r && r.win + r.loss + r.draw > 0;

function Panel({ game, code, variant, useRoom, hostLocked = false }: { game: GameId; code: string; variant: number; useRoom: RoomHook; hostLocked?: boolean }) {
  const t = useTranslations('OpenRoom');
  const tc = useTranslations('Common');
  const tg = useTranslations('GameGate');
  const router = useRouter();
  const modes = GAME_MODES[game];
  const option = modes.rooms[variant] ?? modes.rooms[0];
  const [defaultName] = useState(() => `${t('guest')} ${Math.floor(1000 + Math.random() * 9000)}`);
  const { status, state, peers, hostOnline, hostId, hostAuto, hostAutoOff, setAuto, me, dispatch, emote } = useRoom(code, defaultName);
  const locale = useLocale();
  useEffect(() => { markOpenRoom(code); }, [code]);
  const [now, setNow] = useState(() => Date.now());
  const leaving = useRef(false);
  const [title, setTitle] = useState(() => savedTitle(code));
  const [editing, setEditing] = useState(false);
  const [listedTitle, setListedTitle] = useState('');
  const [refused, setRefused] = useState<'title' | 'limit' | null>(null); // why the server would not list the room

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(tick);
  }, []);

  const seats = state?.seats ?? [];
  const capacity = state ? Math.min(seats.length, state.playerCount ?? seats.length) : 0;
  const humans = seats.filter((seat, i) => seat && !state?.ai?.[i]).length;
  const need = option.openMin ?? capacity;
  const canStart = !!me?.isHost && state?.phase === 'lobby' && humans >= need;
  const isHost = !!me?.isHost;

  // Auto-start: once at least 2 people are in (or the game's own minimum), a countdown runs on every screen and the
  // host's page starts the match when it ends (the host can still start at once). Not full: 20 s, so invites still have
  // time; once full: at most 10 s more. A join never restarts it; dropping below the minimum stops it. Each page times it
  // from what it saw, so a guest who takes over as host meanwhile already has it running and finishes it; the engines
  // refuse a second start. Empty seats then go to AI where the game does that on a manual start too.
  // The host can switch it off to wait for more people (remembered on this device for the next room). Everyone follows the
  // host's switch, carried in its presence; a guest who takes over as host keeps the room's last choice.
  const [autoMine, setAutoMine] = useState(() => { try { return localStorage.getItem(AUTO_KEY) !== '0'; } catch { return true; } });
  const [roomAutoOff, setRoomAutoOff] = useState<boolean | null>(null); // as last seen from another host
  if (!isHost && me && hostId && hostId !== me.id && roomAutoOff !== !!hostAutoOff) setRoomAutoOff(!!hostAutoOff);
  const [wasHost, setWasHost] = useState(isHost);
  if (isHost !== wasHost) {
    setWasHost(isHost);
    if (isHost && roomAutoOff !== null) setAutoMine(!roomAutoOff);
  }
  const autoOn = isHost ? autoMine : !hostAutoOff;
  const switchAuto = (on: boolean) => { setAutoMine(on); try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch { /* optional */ } };
  const enough = status === 'online' && state?.phase === 'lobby' && capacity > 0 && humans >= Math.max(AUTO_MIN, need);
  const armed = enough && autoOn;
  const full = armed && humans >= capacity;
  const [armedAt, setArmedAt] = useState<number | null>(null);
  const [startsAt, setStartsAt] = useState(0);
  const [wasFull, setWasFull] = useState(false);
  const [stoppedAt, setStoppedAt] = useState(0);
  // A guest follows the time the host announces (a latecomer would otherwise count from its own arrival), within reason.
  const announced = !isHost && hostAuto && hostAuto > now - 5000 && hostAuto <= now + AUTO_OPEN_MS ? hostAuto : null;
  if (armed !== (armedAt !== null)) {
    if (!armed && state?.phase === 'lobby' && autoOn) setStoppedAt(now); // someone left (not the switch)
    setArmedAt(armed ? now : null);
    setStartsAt(armed ? announced ?? now + (full ? AUTO_FULL_MS : AUTO_OPEN_MS) : 0);
    setWasFull(full);
  } else if (armed && full !== wasFull) {
    setWasFull(full);
    if (full) setStartsAt(Math.min(startsAt, now + AUTO_FULL_MS));
  } else if (armed && announced && announced !== startsAt) setStartsAt(announced); // kept if this page takes over as host
  useEffect(() => { if (isHost) setAuto?.(armedAt !== null ? startsAt : null, !autoOn); }, [isHost, armedAt, startsAt, autoOn, setAuto]);
  const countdown = armedAt !== null ? Math.max(1, Math.ceil((startsAt - now) / 1000)) : null;
  const autoDue = isHost && armedAt !== null && now >= startsAt;
  const autoFired = useRef<number | null>(null);
  useEffect(() => {
    if (!autoDue || autoFired.current === armedAt) return;
    autoFired.current = armedAt;
    dispatch({ t: 'start' });
  }, [autoDue, armedAt, dispatch]);

  // The host keeps the room in the public list while it waits, and takes it off when it starts or closes.
  useEffect(() => {
    if (!isHost || hostLocked || state?.phase !== 'lobby' || !me) return;
    // A guest who took over as host keeps the title the room was listed under.
    const put = () => putOpenRoom(game, code, { variant, host: me.name, players: humans, capacity, title: title.trim() || listedTitle || t('defaultTitle', { name: me.name }) })
      .then((why) => {
        setRefused(why);
        if (why === 'title' && title.trim()) { setTitle(''); saveTitle(code, ''); } // listed again under the default title
      });
    put();
    const timer = window.setInterval(put, 20_000);
    return () => window.clearInterval(timer);
  }, [isHost, hostLocked, state?.phase, me, game, code, variant, humans, capacity, title, listedTitle, t]);
  // Guests read the room title from the public list.
  useEffect(() => {
    if (isHost) return;
    listOpenRooms(game).then((rows) => setListedTitle(rows.find((row) => row.code === code)?.title ?? ''));
  }, [isHost, game, code]);
  useEffect(() => {
    if (!isHost) return;
    const close = () => { closeOpenRoom(game, code); };
    window.addEventListener('pagehide', close);
    return () => { window.removeEventListener('pagehide', close); };
  }, [isHost, game, code]);

  // Once the host starts, everyone moves to the room page (the host's room state carries over).
  // The quick in-app move can be dropped: a history write while the room page is still loading (the exit guard arms
  // the moment the match is on) or a phone that had the page in the background. A player left behind here never saw the
  // game, and with the host gone quiet took the room over from this page, so nobody could play (12/19). So if this page
  // is still up a moment later, load the room page outright; the 「게임 방으로 가기」 button does the same at once.
  const roomUrl = `/${locale}${roomHref(game, variant, code)}`;
  const hardMove = useRef<number | null>(null);
  const goRoom = () => { leaving.current = true; leaveGame(() => window.location.assign(new URL(roomUrl, window.location.origin))); };
  const goRoomRef = useRef(goRoom);
  useEffect(() => { goRoomRef.current = goRoom; });
  const moving = !!state && state.phase !== 'lobby';
  useEffect(() => {
    if (!moving || leaving.current) return;
    leaving.current = true;
    if (isHost) closeOpenRoom(game, code);
    router.push(roomHref(game, variant, code));
    hardMove.current = window.setTimeout(() => goRoomRef.current(), MOVE_GRACE_MS);
  }, [moving, isHost, game, code, variant, router]);
  useEffect(() => () => { if (hardMove.current) window.clearTimeout(hardMove.current); }, []);

  const leave = () => {
    leaving.current = true;
    if (isHost) closeOpenRoom(game, code);
    window.location.href = window.location.pathname; // back to the entry screen, closing the room channel
  };

  const peerOf = (id: string) => peers.find((peer) => peer.id === id);
  const { user } = useAuth();
  const uids = seats.flatMap((seat) => { const uid = seat ? peerOf(seat.id)?.uid : undefined; return uid ? [uid] : []; }).sort();
  const records = useRecords(uids, user?.id);
  const shownTitle = isHost ? (title.trim() || listedTitle || (me ? t('defaultTitle', { name: me.name }) : '')) : listedTitle;
  const aiFills = option.fillAi !== false && humans < capacity && need < capacity; // empty seats go to AI on start
  const startLabel = aiFills ? t('startWithAi', { n: humans, cap: capacity }) : t('start');

  const body = (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-black tracking-[0.2em] text-(--accent)">OPEN ROOM · {code}</p>
          {isHost && editing ? (
            <form onSubmit={(event) => { event.preventDefault(); saveTitle(code, title); setEditing(false); }} className="mt-1 flex gap-1.5">
              <input autoFocus value={title} maxLength={30} onChange={(event) => setTitle(event.target.value)} onBlur={() => { saveTitle(code, title); setEditing(false); }}
                placeholder={me ? t('defaultTitle', { name: me.name }) : ''} className="min-w-0 flex-1 rounded-md border border-white/15 bg-black/40 px-2 py-1.5 text-sm font-bold text-white outline-none focus:border-(--accent)" />
            </form>
          ) : (
            <button type="button" disabled={!isHost} onClick={() => setEditing(true)} className="mt-1 flex max-w-full items-center gap-1.5 text-left disabled:cursor-default">
              <span className="truncate text-base font-black text-white">{shownTitle || tc(game)}</span>
              {isHost && <Pencil size={12} className="shrink-0 text-white/40" />}
            </button>
          )}
          {isHost && refused && <p className="mt-0.5 break-keep text-[11px] font-bold text-[#ff9b7a]">{t(refused === 'title' ? 'titleRefused' : 'roomLimit')}</p>}
          <p className="mt-0.5 truncate text-[11px] font-bold text-white/55">{tc(game)}{openVariants(game).length > 1 ? ` · ${tg(`short_${option.label}`)}` : ''}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-white/45"><Users size={12} />{t('players', { n: humans, cap: capacity || '–' })}</p>
        </div>
      </div>

      {status !== 'online' || !state ? (
        <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 size={14} className="animate-spin" />{status === 'error' ? t('error') : t('connecting')}</p>
      ) : (
        <>
          <ul className="space-y-2.5">
            {seats.slice(0, capacity).map((seat, i) => {
              const ai = state.ai?.[i];
              return (
                <li key={i} data-chat-seat={seat?.id} className={`relative flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-[10px] border px-3 py-2.5 ${seat ? 'border-white/10 bg-white/[.04]' : 'border-dashed border-white/10 text-white/30'}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${seat && !ai ? 'bg-[#3ddc97]' : 'bg-white/15'}`} />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{seat ? seat.name : t('emptySeat')}{seat?.id === me?.id ? ` (${t('me')})` : ''}</span>
                  {seat && seat.id !== me?.id && (() => {
                    const rec = records[peerOf(seat.id)?.uid ?? ''];
                    if (!played(rec?.vsMe)) return null;
                    // Revenge when my last game against them was a loss; otherwise just a rematch.
                    return rec?.last === 'loss'
                      ? <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#ff4d5e] px-1.5 py-0.5 text-[9px] font-black text-white shadow-[0_0_10px_rgba(255,77,94,.5)]"><Swords size={9} />{t('revenge')}</span>
                      : <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-black text-white/70">{t('rematch')}</span>;
                  })()}
                  {seat && seat.id === (hostId ?? seats[0]?.id) && <Crown size={13} className="shrink-0 text-[#f2c14e]" aria-label={t('host')} />}
                  {seat && (() => {
                    const uid = peerOf(seat.id)?.uid;
                    const rec = uid ? records[uid] : undefined;
                    if (!uid) return null;
                    return (
                      <span className="basis-full pl-4 text-[10px] leading-4 text-white/45">
                        {t('recordAll', { r: fmt(t, rec?.all) })}{seat.id !== me?.id && played(rec?.vsMe) ? <b className="text-[#ff9aa4]"> · {t('recordVs', { r: fmt(t, rec?.vsMe) })}</b> : null}
                      </span>
                    );
                  })()}
                </li>
              );
            })}
          </ul>
          {!isHost && !hostOnline && <p className="rounded-md bg-[#ff6b5e]/10 px-3 py-2 text-[11px] font-bold text-[#ffb3aa]">{t('hostAway')}</p>}

          <div>
            <p className="mb-2 text-[10px] font-black tracking-[0.16em] text-white/40">{t('emotesTitle')}</p>
            <EmoteButtons onEmote={emote} />
          </div>

          <div className="mt-auto space-y-2">
            {moving ? (
              <>
                <p className="flex items-center justify-center gap-2 break-keep text-center text-[11px] font-bold leading-5 text-white/70"><Loader2 size={13} className="shrink-0 animate-spin" />{t('moving')}</p>
                <button type="button" onClick={goRoom} data-go-room className="flex w-full items-center justify-center gap-2 rounded-md bg-(--accent) py-3 text-sm font-extrabold text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] transition hover:brightness-110">
                  <Play size={15} fill="currentColor" />{t('goRoom')}
                </button>
              </>
            ) : isHost ? (
              <>
                <button type="button" disabled={!canStart} onClick={() => dispatch({ t: 'start' })} className="flex w-full items-center justify-center gap-2 rounded-md bg-(--accent) py-3 text-sm font-extrabold text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] transition hover:brightness-110 disabled:opacity-40 disabled:shadow-none">
                  <Play size={15} fill="currentColor" />{startLabel}
                </button>
                <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-white/60"><AutoSwitch on={autoOn} onChange={switchAuto} label={t('autoSwitch')} /></div>
                <p className="break-keep text-center text-[10px] leading-4 text-white/40">{countdown !== null ? t(aiFills ? 'autoHintAi' : 'autoHint', { n: countdown }) : canStart ? t('startHint') : t('needMore', { n: need })}</p>
                {/* Invite the people on the home page and in any AI game right now (a popup on their screen), by hand only. */}
                {state.phase === 'lobby' && capacity > 0 && <RoomInviteButton game={game} code={code} left={capacity - humans} />}
              </>
            ) : <p className="break-keep text-center text-[11px] leading-5 text-white/50">{t(enough && !autoOn ? 'autoOffGuest' : 'waitHost')}</p>}
            <p className="break-keep text-center text-[10px] leading-4 text-white/35">{t('soloHint')}</p>
            <button type="button" onClick={leave} className="flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white/60 hover:bg-white/10"><DoorOpen size={13} />{t('leave')}</button>
          </div>
        </>
      )}
    </div>
  );

  // Over everything, the practice game included (the waiting room is folded away on phones): the countdown, and once the
  // match is on, the way into it.
  const banner = moving ? (
    <div data-enter-game className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-(--accent)/60 bg-[#0d0d11]/95 p-3 shadow-[0_0_28px_var(--accent-glow)] backdrop-blur">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-white">{t('started')}</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] font-bold text-white/55"><Loader2 size={11} className="shrink-0 animate-spin" />{t('moving')}</p>
      </div>
      <button type="button" onClick={goRoom} className="flex shrink-0 animate-pulse items-center gap-1.5 rounded-xl bg-(--accent) px-4 py-3 text-sm font-extrabold text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] hover:animate-none hover:brightness-110">
        <Play size={14} fill="currentColor" />{t('enterGame')}
      </button>
    </div>
  ) : countdown !== null ? (
    <div data-auto-start className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-(--accent)/60 bg-[#0d0d11]/95 p-3 shadow-[0_0_28px_var(--accent-glow)] backdrop-blur">
      <span key={countdown} className="bw-result flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--accent) font-mono text-xl font-black text-(--accent-ink)">{countdown}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-white">{t('autoSoon', { n: countdown })}</p>
        <p className="mt-0.5 break-keep text-[11px] font-bold leading-4 text-white/55">{full ? t('autoFull', { n: humans }) : t(aiFills ? 'autoOpenAi' : 'autoOpen', { n: humans, cap: capacity })}</p>
      </div>
      {isHost && <div className="flex shrink-0 flex-col items-end gap-1.5">
        <button type="button" onClick={() => dispatch({ t: 'start' })} className="rounded-xl bg-(--accent) px-3.5 py-2 text-xs font-extrabold text-(--accent-ink) hover:brightness-110">{t('startNow')}</button>
        <AutoSwitch on={autoOn} onChange={switchAuto} label={t('autoSwitch')} />
      </div>}
    </div>
  ) : enough && !autoOn ? (
    <div data-auto-held className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0d0d11]/95 p-3 backdrop-blur">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-white">{t(isHost ? 'autoOffHost' : 'autoOffGuest')}</p>
        <p className="mt-0.5 break-keep text-[11px] font-bold leading-4 text-white/55">{isHost ? t('autoOffHostHint') : t('players', { n: humans, cap: capacity })}</p>
      </div>
      {isHost && <div className="flex shrink-0 flex-col items-end gap-1.5">
        <button type="button" onClick={() => dispatch({ t: 'start' })} className="rounded-xl bg-(--accent) px-3.5 py-2 text-xs font-extrabold text-(--accent-ink) hover:brightness-110">{t('startNow')}</button>
        <AutoSwitch on={autoOn} onChange={switchAuto} label={t('autoSwitch')} />
      </div>}
    </div>
  ) : status === 'online' && state?.phase === 'lobby' && now - stoppedAt < STOPPED_NOTE_MS ? (
    <div data-auto-stopped className="pointer-events-auto rounded-2xl border border-white/15 bg-[#0d0d11]/95 px-4 py-3 text-center text-xs font-bold text-white/70 backdrop-blur">{t('autoStopped')}</div>
  ) : null;

  const latest = peers.filter((peer) => peer.emote && peer.emoteAt && now - peer.emoteAt < EMOTE_MS).sort((a, b) => (b.emoteAt ?? 0) - (a.emoteAt ?? 0))[0];
  return (
    <>
    {banner && <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] mx-auto max-w-md lg:left-[288px]">{banner}</div>}
    <Shell attention={canStart} body={body} tab={<>
      <Users size={14} className="text-(--accent)" />
      <span className="[writing-mode:vertical-rl]">{t('tab')}</span>
      <span className="font-mono text-(--accent)">{humans}/{capacity || '–'}</span>
      {latest && <span key={latest.emoteAt} className="bw-result absolute -right-9 top-1 rounded-full bg-(--accent) px-1.5 py-0.5 text-[10px] text-(--accent-ink)">{latest.emote}</span>}
    </>} />
    </>
  );
}
