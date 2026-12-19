// Open-room invites to people on the home page and people playing an AI game.
//
// One Realtime presence channel, `open-invite`, with a random per-tab key (never a user id) and an empty payload, so it
// only shows how many are there. Tabs on the home page (HomeClient) and tabs playing an AI (or solo) game of any room
// game (GameGate) are members. A host listens without tracking, so it never counts, and invites with the game and the
// room code only: an open room of any room game (manual button), or a 라이어 오픈 테이블 (its first invite goes out by
// itself). Receivers check the code against that game's public list (listOpenRooms / hwl_lobby_stats) before showing
// anything, and take the host's name, the seats left and the room's variant from that list, not from the message.
// No database writes, nothing on the Worker.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { GAMES, type GameId } from './gameCatalog';
import { isRoomCode } from './room';
import { listOpenRooms } from './openRooms';
import { isLiarCode, liarLobbyStats } from './hiddenWordLiar';
import { getSupabase } from './supabase';

const TOPIC = 'open-invite';

export const INVITE_MS = 60_000; // an invite lasts this long
export const INVITE_COOLDOWN_MS = 60_000; // one send per room per minute
export const INVITE_MAX = 5; // sends per room
const HIDDEN_MS = 30_000; // a tab hidden this long leaves presence until it is visible again
const CHECK_GAP_MS = 4_000; // receivers check the open-room list at most this often
const SHOW_GAP_MS = 60_000; // a tab shows at most one new invite a minute, whichever room it is for

/**
 * A verified invite, as shown in the popup. `room`: an open room of `game` (host = its host's name). `table`: a 라이어
 * table (no host; `players` sit there now; `next` = between games, a newcomer plays the next one). `left` = seats left.
 */
export type Invite = {
  kind: 'room' | 'table'; game: GameId; code: string; variant: number; host: string; title: string;
  players: number; left: number; until: number; next?: boolean;
};

// ---- 초대 받기 on/off (this browser, until switched back) ----
const OFF_KEY = 'puzzlthink_invites_off';
const offListeners = new Set<() => void>();
export function invitesOff() { try { return localStorage.getItem(OFF_KEY) === '1'; } catch { return false; } }
/** Off also leaves every lobby, so hosts stop counting this tab; on joins them again. */
export function setInvitesOff(off: boolean) {
  try { if (off) localStorage.setItem(OFF_KEY, '1'); else localStorage.removeItem(OFF_KEY); } catch { /* optional */ }
  applyOff();
}
function applyOff() {
  const off = invitesOff();
  if (lobby) { if (off) untrack(lobby); else track(lobby); }
  offListeners.forEach((fn) => fn());
}
export const subscribeInvitesOff = (fn: () => void) => {
  offListeners.add(fn);
  // another tab switched it
  const onStorage = (e: StorageEvent) => { if (e.key === OFF_KEY) applyOff(); };
  window.addEventListener('storage', onStorage);
  return () => { offListeners.delete(fn); window.removeEventListener('storage', onStorage); };
};
export const getInvitesOffServer = () => false;

// ---- the invite being shown (one at a time) ----
let invite: Invite | null = null;
const listeners = new Set<() => void>();
function setInvite(next: Invite | null) { invite = next; listeners.forEach((fn) => fn()); }
export const subscribeInvite = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getInvite = () => invite;
export const getNoInvite = () => null;
export const dismissInvite = () => setInvite(null);

/** Is the invited room still there with a free seat? `left` = seats left now (0 = full), null = gone. */
export async function checkInvite(inv: Invite): Promise<number | null> {
  if (inv.kind === 'table') {
    const row = (await liarLobbyStats())?.open?.find((r) => r.code === inv.code);
    return row ? Math.max(0, row.seats) : null;
  }
  const row = (await listOpenRooms(inv.game)).find((r) => r.code === inv.code);
  return row ? Math.max(0, row.capacity - row.players) : null;
}

// ---- one channel, shared by the player and host sides of this tab ----
// supabase-js hands back the old channel for a topic until it has finished leaving, so a quick remount (a page
// change, React's dev double mount) must reuse the channel instead of making a new one: count users, leave late.
type Found = Omit<Invite, 'until'>;
type Hub = { channel: RealtimeChannel; refs: number; subscribed: boolean; players: number; tracked: boolean; counts: Set<(n: number) => void>; drop: number };
let lobby: Hub | null = null;
// Made on first use, never at module load: Cloudflare Workers refuse random values in global scope, and this module is
// also loaded while pages render on the server (2026-11-30: every ranking and certificate page answered 500).
let tabKeyMade: string | null = null;
const tabKey = () => (tabKeyMade ??= typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()).slice(2));
const seen = new Map<string, { n: number; last: number }>(); // per game + room: invites shown here
let lastCheck = 0;
let lastShown = 0;
const GAME_IDS = new Set<string>(GAMES.map((g) => g.id));

/** The message's game and code, if they look right (nothing is trusted until the list confirms it). */
function parse(payload: unknown): { game: GameId; code: string } | null {
  const p = payload as { game?: unknown; code?: unknown } | null;
  if (typeof p?.game !== 'string' || typeof p.code !== 'string' || !GAME_IDS.has(p.game)) return null;
  const game = p.game as GameId;
  if (game === 'hiddenWordLiar' ? !isLiarCode(p.code) : !isRoomCode(p.code)) return null;
  return { game, code: p.code };
}
/** A 라이어 table that hwl_lobby_stats lists with a free seat, or an open room that its game's list has with a free seat. */
async function verify({ game, code }: { game: GameId; code: string }): Promise<Found | null> {
  if (game === 'hiddenWordLiar') {
    const row = (await liarLobbyStats())?.open?.find((r) => r.code === code);
    if (!row || row.seats <= 0) return null;
    return { kind: 'table', game, code, variant: 0, host: '', title: '', players: row.players, left: row.seats, next: row.phase === 'done' };
  }
  const row = (await listOpenRooms(game)).find((r) => r.code === code);
  if (!row || row.players >= row.capacity) return null;
  return { kind: 'room', game, code, variant: row.variant, host: row.host, title: row.title ?? '', players: row.players, left: row.capacity - row.players };
}

function track(h: Hub) {
  if (!h.subscribed || h.tracked || h.players === 0 || invitesOff() || document.visibilityState !== 'visible') return;
  h.tracked = true;
  void h.channel.track({});
}
function untrack(h: Hub) { if (h.tracked) { h.tracked = false; void h.channel.untrack(); } }

function hub(): Hub | null {
  const supabase = getSupabase();
  if (!supabase) return null;
  if (!lobby) {
    const channel = supabase.channel(TOPIC, { config: { presence: { key: tabKey() } } });
    const made: Hub = { channel, refs: 0, subscribed: false, players: 0, tracked: false, counts: new Set(), drop: 0 };
    channel.on('presence', { event: 'sync' }, () => { const n = Object.keys(channel.presenceState()).length; made.counts.forEach((fn) => fn(n)); });
    channel.on('broadcast', { event: 'invite' }, ({ payload }) => { if (made.tracked) void receive(made, payload); });
    channel.on('broadcast', { event: 'cancel' }, ({ payload }) => {
      const p = parse(payload);
      if (p && invite?.game === p.game && invite.code === p.code) setInvite(null);
    });
    channel.subscribe((status) => { if (status === 'SUBSCRIBED') { made.subscribed = true; track(made); } });
    lobby = made;
  }
  window.clearTimeout(lobby.drop);
  lobby.refs += 1;
  return lobby;
}
function release(h: Hub) {
  h.refs -= 1;
  if (h.refs > 0) return;
  h.drop = window.setTimeout(() => {
    if (h.refs > 0 || lobby !== h) return;
    lobby = null;
    void getSupabase()?.removeChannel(h.channel);
  }, 2000);
}

async function receive(h: Hub, payload: unknown) {
  const p = parse(payload);
  if (!p || invite || invitesOff()) return;
  const now = Date.now();
  const key = `${p.game}:${p.code}`;
  const mine = seen.get(key);
  if (mine && (mine.n >= INVITE_MAX || now - mine.last < INVITE_COOLDOWN_MS)) return; // the same limits as the sender's
  if (now - lastShown < SHOW_GAP_MS || now - lastCheck < CHECK_GAP_MS) return;
  lastCheck = now;
  // Only a real open room / table that still has a seat; its name and seats come from the list.
  const found = await verify(p);
  if (!found || !h.tracked || lobby !== h || invite || invitesOff()) return;
  seen.set(key, { n: (mine?.n ?? 0) + 1, last: now });
  lastShown = now;
  setInvite({ ...found, until: now + INVITE_MS });
}

/** Be in the lobby while this page is open: leaves while the tab is hidden for 30 s, comes back when it is visible.
 *  Home page (HomeClient) and AI games (GameGate). Returns the leave function. */
export function joinLobby() {
  const h = hub();
  if (!h) return () => {};
  let hiddenTimer = 0;
  const onVisibility = () => {
    window.clearTimeout(hiddenTimer);
    if (document.visibilityState === 'visible') track(h);
    else hiddenTimer = window.setTimeout(() => untrack(h), HIDDEN_MS);
  };
  h.players += 1;
  track(h);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearTimeout(hiddenTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    h.players -= 1;
    if (h.players === 0) untrack(h);
    release(h);
  };
}

// ---- host side ----
const sentKey = (key: string) => `puzzlthink_invite_sent_${key}`;
/** When this browser sent invites for a room (kept across reloads). 라이어 tables are keyed `hwl-<code>`. */
export function sentTimes(key: string): number[] {
  try { const list = JSON.parse(localStorage.getItem(sentKey(key)) || '[]'); return Array.isArray(list) ? list.filter((n) => typeof n === 'number') : []; } catch { return []; }
}
function markSent(key: string) { try { localStorage.setItem(sentKey(key), JSON.stringify([...sentTimes(key), Date.now()].slice(-INVITE_MAX))); } catch { /* optional */ } }
export const canSend = (key: string, now = Date.now()) => {
  const times = sentTimes(key);
  return times.length < INVITE_MAX && now - (times.at(-1) ?? 0) >= INVITE_COOLDOWN_MS;
};

export type LobbyWatch = { send: (code: string) => Promise<boolean>; cancel: (code: string) => Promise<void>; stop: () => void };

/**
 * A host's view of the lobby: how many are on home or in an AI game now, and a way to invite them to `game`'s room.
 * Listens without tracking. `keyOf` names the room in this browser's send log.
 */
function watch(game: GameId, onCount: (n: number) => void, keyOf: (code: string) => string): LobbyWatch {
  const h = hub();
  const payloadOf = (code: string) => ({ game, code });
  if (!h) return { send: async () => false, cancel: async () => {}, stop: () => {} };
  const listen = (n: number) => onCount(n); // its own function: a late stop() of an earlier watch must not remove it
  h.counts.add(listen);
  if (h.subscribed) listen(Object.keys(h.channel.presenceState()).length);
  let stopped = false;
  return {
    /** Broadcast an invite for `code` (the caller checks the limits; they are kept here too). */
    send: async (code: string) => {
      if (!h.subscribed || !canSend(keyOf(code))) return false;
      markSent(keyOf(code));
      await h.channel.send({ type: 'broadcast', event: 'invite', payload: payloadOf(code) });
      return true;
    },
    /** The room filled up, started or closed: take back an invite that may still be showing. */
    cancel: async (code: string) => {
      if (Date.now() - (sentTimes(keyOf(code)).at(-1) ?? 0) > INVITE_MS) return;
      await h.channel.send({ type: 'broadcast', event: 'cancel', payload: payloadOf(code) });
    },
    stop: () => { if (stopped) return; stopped = true; h.counts.delete(listen); release(h); },
  };
}

/** An open room's host (OpenRoomPanel): invites by hand only. */
export const watchRoomLobby = (game: GameId, onCount: (n: number) => void) => watch(game, onCount, (code) => code);

/** A 라이어 table. */
export const liarSentKey = (code: string) => `hwl-${code}`;
export const watchLiarLobby = (onCount: (n: number) => void) => watch('hiddenWordLiar', onCount, liarSentKey);

// ---- "I just opened this 라이어 table" (so the first invite goes out by itself, from that browser only) ----
const MADE_KEY = 'hwl_made_table';
export function markMadeTable(code: string) { try { sessionStorage.setItem(MADE_KEY, code); } catch { /* optional */ } }
/** True once, for the browser that made the table. */
export function takeMadeTable(code: string) {
  try { if (sessionStorage.getItem(MADE_KEY) !== code) return false; sessionStorage.removeItem(MADE_KEY); return true; } catch { return false; }
}
