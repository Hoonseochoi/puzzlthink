"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { BellOff, BellRing, Loader2, LogIn, X } from 'lucide-react';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import {
  INVITE_COOLDOWN_MS, INVITE_MAX, INVITE_MS, type Invite, checkInvite, dismissInvite, getInvite, getInvitesOffServer, getNoInvite, invitesOff,
  liarSentKey, sentTimes, setInvitesOff, subscribeInvite, subscribeInvitesOff, takeMadeTable, watchLiarLobby, watchRoomLobby,
} from '@/lib/aiLobby';
import { LIAR_PATH } from '@/lib/hiddenWordLiar';
import { useAuth } from './AuthProvider';
import { Stone } from './StoneAvatar';
import { openRoomHref } from './gameModes';
import { LiarStone } from './hiddenWordLiar/LiarArt';

/**
 * Open room, host only, while it waits for players: "홈·AI전 중인 N명에게 초대 보내기".
 * N is the invite lobby's presence count (people on the home page and in any AI game). By hand only, never by itself.
 * One send a minute, five per room; when the room fills, starts or closes, a still-showing invite is taken back.
 */
export function RoomInviteButton({ game, code, left }: { game: GameId; code: string; left: number }) {
  const t = useTranslations('OpenInvite');
  const { user, configured } = useAuth();
  const [count, setCount] = useState<number | null>(null);
  const [times, setTimes] = useState<number[]>(() => sentTimes(code));
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  const lobby = useRef<ReturnType<typeof watchRoomLobby> | null>(null);
  const signedIn = !!user || !configured;
  const open = left > 0;

  useEffect(() => {
    if (!signedIn) return;
    const watch = watchRoomLobby(game, setCount);
    lobby.current = watch;
    return () => { lobby.current = null; void watch.cancel(code).finally(watch.stop); };
  }, [signedIn, game, code]);
  // The room filled up: take the invite back.
  useEffect(() => { if (!open) void lobby.current?.cancel(code); }, [open, code]);
  // The waiting room is drawn twice (side panel and phone drawer): read the send log each second so both copies agree.
  useEffect(() => {
    const tick = window.setInterval(() => { setNow(Date.now()); setTimes(sentTimes(code)); }, 1000);
    return () => window.clearInterval(tick);
  }, [code]);

  if (!signedIn || !open) return null;
  const used = times.length;
  const wait = Math.max(0, Math.ceil((INVITE_COOLDOWN_MS - (now - (times.at(-1) ?? 0))) / 1000));
  const done = used >= INVITE_MAX;
  const disabled = sending || done || wait > 0 || !count;
  const label = done ? t('sendDone') : wait > 0 ? t('sendWait', { s: wait }) : count === null ? t('countingWide') : count === 0 ? t('nobodyWide') : t('sendWide', { n: count });

  const send = async () => {
    if (disabled || !lobby.current) return;
    setSending(true);
    await lobby.current.send(code);
    setTimes(sentTimes(code));
    setNow(Date.now());
    setSending(false);
  };

  return (
    <div>
      <button type="button" data-room-invite disabled={disabled} onClick={send}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-(--accent)/45 bg-(--accent)/10 py-2.5 text-xs font-black text-white transition hover:bg-(--accent)/20 disabled:border-white/10 disabled:bg-white/[.03] disabled:text-white/45">
        {sending ? <Loader2 size={14} className="animate-spin" /> : <BellRing size={14} className={disabled ? '' : 'text-(--accent)'} />}{label}
      </button>
      <p className="mt-1 text-center text-[10px] leading-4 text-white/35">{t('sendHint', { n: INVITE_MAX - used, max: INVITE_MAX })}</p>
    </div>
  );
}

/**
 * A 라이어 table's invites to the lobby (people on the home page and people playing any AI game).
 * `auto`: the browser that just opened the table sends the first invite by itself, once someone is there to get it.
 * `seats` = 0 or unmounting (the game started, the player left) takes a still-showing invite back.
 * The same limits as the open-room button: one send a minute, five per table.
 */
export function useLiarInvite(code: string, seats: number, auto: boolean) {
  const [count, setCount] = useState<number | null>(null);
  const [times, setTimes] = useState<number[]>(() => sentTimes(liarSentKey(code)));
  const lobby = useRef<ReturnType<typeof watchLiarLobby> | null>(null);
  const made = useRef(false);
  const autoDone = useRef(false);
  useEffect(() => { if (auto && takeMadeTable(code)) made.current = true; }, [auto, code]); // only sets: a dev double run must not undo it
  useEffect(() => {
    const watch = watchLiarLobby(setCount);
    lobby.current = watch;
    return () => { lobby.current = null; void watch.cancel(code).finally(watch.stop); };
  }, [code]);
  useEffect(() => { if (seats <= 0) void lobby.current?.cancel(code); }, [seats, code]);
  const send = useCallback(async () => {
    const ok = await (lobby.current?.send(code) ?? Promise.resolve(false));
    setTimes(sentTimes(liarSentKey(code)));
    return ok;
  }, [code]);
  // The first invite: as soon as the lobby has anyone in it (a table opened to an empty site waits for the first one).
  useEffect(() => {
    if (!made.current || autoDone.current || !count || seats <= 0 || sentTimes(liarSentKey(code)).length) return;
    autoDone.current = true;
    void send();
  }, [count, seats, code, send]);
  return { count, times, send };
}

/** 「홈·AI전 N명에게 초대 보내기」 on a 라이어 오픈 테이블: the first went out by itself, this sends again. */
export function LiarInviteButton({ code, seats, auto }: { code: string; seats: number; auto: boolean }) {
  const t = useTranslations('OpenInvite');
  const { count, times, send } = useLiarInvite(code, seats, auto);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  useEffect(() => { const tick = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(tick); }, []);
  if (seats <= 0) return null;
  const used = times.length;
  const wait = Math.max(0, Math.ceil((INVITE_COOLDOWN_MS - (now - (times.at(-1) ?? 0))) / 1000));
  const done = used >= INVITE_MAX;
  const disabled = sending || done || wait > 0 || !count;
  const label = done ? t('sendDone') : wait > 0 ? t('sendWait', { s: wait }) : count === null ? t('countingWide') : count === 0 ? t('nobodyWide') : t('sendWide', { n: count });
  const go = async () => { if (disabled) return; setSending(true); await send(); setNow(Date.now()); setSending(false); };
  return (
    <div className="mt-3">
      <button type="button" data-liar-invite disabled={disabled} onClick={() => { void go(); }}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#a98bff]/20 py-2.5 text-[13px] font-black text-[#e3d9ff] ring-1 ring-[#a98bff]/50 disabled:bg-white/[.04] disabled:text-white/45 disabled:ring-white/10">
        {sending ? <Loader2 size={14} className="animate-spin" /> : <BellRing size={14} className={disabled ? '' : 'text-[#ffd36e]'} />}{label}
      </button>
      <p className="mt-1 break-keep text-center text-[10.5px] font-bold text-white/45">{used > 0 ? t('sentWide', { n: INVITE_MAX - used, max: INVITE_MAX }) : t('sendHint', { n: INVITE_MAX - used, max: INVITE_MAX })}</p>
    </div>
  );
}

/** 초대 받기 on/off for this browser (kept until switched again). */
export function useInvitesOff() {
  return useSyncExternalStore(subscribeInvitesOff, invitesOff, getInvitesOffServer);
}

function Switch({ on, onChange, label, light = false }: { on: boolean; onChange: (on: boolean) => void; label: string; light?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} data-invite-switch={on ? 'on' : 'off'} onClick={() => onChange(!on)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#3ddc97]' : light ? 'bg-[#17201e]/20' : 'bg-white/20'}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

/** The home page (light), while invites are off: a small line with the switch to turn them back on. */
export function InvitesOffNote({ className = '' }: { className?: string }) {
  const t = useTranslations('OpenInvite');
  const off = useInvitesOff();
  if (!off) return null;
  return (
    <div data-invites-off-note className={`flex items-center gap-2 rounded-xl border border-[#17201e]/10 bg-white/70 px-3 py-1.5 text-[11.5px] font-bold text-[#17201e]/65 ${className}`}>
      <BellOff size={13} className="shrink-0 text-[#17201e]/45" />
      <span className="min-w-0 flex-1 break-keep">{t('offNote')}</span>
      <span className="shrink-0 text-[11px] font-black text-[#17201e]/50">{t('receive')}</span>
      <Switch on={false} onChange={() => setInvitesOff(false)} label={t('receive')} light />
    </div>
  );
}

type Note = 'gone' | 'full' | null;
const hrefOf = (invite: Invite, variant: number) => (invite.kind === 'table' ? `${LIAR_PATH}/room/${invite.code}` : openRoomHref(invite.game, invite.code, variant));

/**
 * Mounted once in the layout. Shows an invite to a player on the home page or in any AI game (see lib/aiLobby): an
 * open room of any room game (its host's stone ringed in the game's colour, and the game's name), or a 라이어 table. A small card at the top, away from the board: it slides in,
 * takes no focus, and its buttons wait a moment before they take taps so a tap meant for the game is not caught.
 * Its 초대 받기 switch turns invites off for this browser (the card closes a moment later; the home page has the switch
 * to turn them back on).
 */
export default function OpenInvitePopup() {
  const invite = useSyncExternalStore(subscribeInvite, getInvite, getNoInvite);
  const off = useInvitesOff();
  const t = useTranslations('OpenInvite');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const [armed, setArmed] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [joining, setJoining] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const key = invite ? `${invite.code}-${invite.until}` : null;

  // A new invite: fresh card, taps after the entry animation.
  useEffect(() => {
    if (!key) return;
    const reset = window.setTimeout(() => { setArmed(false); setNote(null); setJoining(false); setNow(Date.now()); }, 0);
    const arm = window.setTimeout(() => setArmed(true), 700);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { window.clearTimeout(reset); window.clearTimeout(arm); window.clearInterval(tick); };
  }, [key]);

  // Expired, or the room filled up / started / closed (checked against the list every 15 s).
  useEffect(() => {
    if (!invite) return;
    const left = invite.until - Date.now();
    const expire = window.setTimeout(dismissInvite, Math.max(0, left));
    const check = window.setInterval(() => { void checkInvite(invite).then((seats) => { if (!seats) dismissInvite(); }); }, 15_000);
    return () => { window.clearTimeout(expire); window.clearInterval(check); };
  }, [invite]);

  // Switched off: the card says so and closes after a moment (switching back on in time keeps it).
  useEffect(() => {
    if (!invite || !off) return;
    const close = window.setTimeout(dismissInvite, 3000);
    return () => window.clearTimeout(close);
  }, [invite, off]);

  if (!invite) return null;
  const close = dismissInvite;
  const join = async () => {
    setJoining(true);
    const seats = await checkInvite(invite);
    if (!seats) {
      setJoining(false);
      setNote(seats === 0 ? 'full' : 'gone');
      window.setTimeout(dismissInvite, 2500);
      return;
    }
    // A full page load, the same way the home card joins, so the game page reads the room from the URL.
    window.location.assign(new URL(`/${locale}${hrefOf(invite, invite.variant)}`, window.location.origin));
  };
  const progress = Math.max(0, Math.min(1, (invite.until - now) / INVITE_MS));
  const table = invite.kind === 'table';
  const color = GAMES.find((g) => g.id === invite.game)?.color ?? '#3ddc97';

  return (
    <div data-top-notice className="pointer-events-none fixed inset-x-0 top-[calc(0.5rem+env(safe-area-inset-top))] z-[70] flex justify-center px-3">
      <div key={key} data-open-invite={invite.kind} role="status" aria-live="polite"
        className={`invite-pop relative w-full max-w-[360px] overflow-hidden rounded-2xl border border-white/12 bg-[#15151b]/95 p-3 text-white shadow-[0_18px_44px_rgba(0,0,0,.5)] backdrop-blur ${armed ? 'pointer-events-auto' : ''}`}>
        <div className="flex items-start gap-2.5">
          {table ? <span className="-my-1 shrink-0"><LiarStone id="invite" name="" size={44} /></span>
            : <span className="shrink-0 rounded-full p-[2px]" style={{ background: color }}><Stone name={invite.host} size={38} /></span>}
          <div className="min-w-0 flex-1">
            <p className="break-keep text-[13px] font-black leading-5">{table ? t('tableTitle') : t('title', { name: invite.host, game: tc(invite.game) })}</p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-white/55">
              {!table && <span data-invite-game={invite.game} className="shrink-0 rounded px-1.5 py-px text-[10px] font-black text-[#101014]" style={{ background: color }}>{tc(invite.game)}</span>}
              <span className="truncate">{table ? `${t(invite.next ? 'tableNext' : 'tableHere', { n: invite.players })} · ` : invite.title ? `${invite.title} · ` : ''}{t('left', { n: invite.left })}</span>
            </p>
          </div>
          <button type="button" onClick={close} aria-label={t('close')} className="-mr-1 -mt-1 rounded-md p-1.5 text-white/40 hover:bg-white/10 hover:text-white"><X size={15} /></button>
        </div>
        {note ? (
          <p className="mt-2.5 rounded-md bg-[#ff6b5e]/12 px-3 py-2 text-center text-xs font-bold text-[#ffb3aa]">{t(note)}</p>
        ) : (
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" data-invite-join onClick={join} disabled={joining || off}
              className="flex items-center justify-center gap-1.5 rounded-md bg-[#3ddc97] py-2 text-sm font-black text-[#06231a] transition hover:brightness-110 disabled:opacity-60">
              {joining ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}{t('join')}
            </button>
            <button type="button" data-invite-close onClick={close} className="rounded-md border border-white/15 bg-white/5 py-2 text-sm font-bold text-white/75 hover:bg-white/10">{t('close')}</button>
          </div>
        )}
        <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-white/50">
          {off ? <BellOff size={12} className="shrink-0" /> : <BellRing size={12} className="shrink-0 text-[#3ddc97]" />}
          <span className="min-w-0 flex-1 break-keep">{off ? t('offDone') : t('receive')}</span>
          <span className={`shrink-0 font-black ${off ? 'text-white/45' : 'text-[#3ddc97]'}`}>{off ? 'OFF' : 'ON'}</span>
          <Switch on={!off} onChange={(on) => setInvitesOff(!on)} label={t('receive')} />
        </div>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[#3ddc97]/70 transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  );
}
