// Open-room invites to people playing the AI, and (히든 워드: 라이어) to people on the home page.
//
// Two kinds of Realtime presence channels, both with a random per-tab key (never a user id) and an empty payload, so
// they only show how many are there:
// - `ai-lobby-<X>`: tabs playing an AI (or solo) game of X (GameGate). An open room of X invites them: just the room code.
// - `open-invite`: tabs on the home page and tabs playing any AI game. A 라이어 오픈 테이블 invites them: the game and
//   the table code. (라이어 has no AI match and its tables are not the open-room table, so it needs its own audience.)
// An open room's host listens without tracking, so the host never counts. Receivers check the code against the public
// list (listOpenRooms / hwl_lobby_stats) before showing anything, and take the host's name, the seats left and the
// room's variant from that list, not from the message. No database writes, nothing on the Worker.
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { GameId } from './gameCatalog';
import { isRoomCode } from './room';
import { listOpenRooms } from './openRooms';
import { isLiarCode, liarLobbyStats } from './hiddenWordLiar';
import { getSupabase } from './supabase';

export const lobbyTopic = (game: string) => `ai-lobby-${game}`;
const WIDE_TOPIC = 'open-invite';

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
  players: number; left: number; until: number; wide: boolean; next?: boolean;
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
  for (const h of hubs.values()) if (off) untrack(h); else track(h);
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

// ---- one channel per topic, shared by the player and host sides of this tab ----
// supabase-js hands back the old channel for a topic until it has finished leaving, so a quick remount (a page
// change, React's dev double mount) must reuse the channel instead of making a new one: count users, leave late.
type Verify = (payload: unknown) => Promise<Omit<Invite, 'until' | 'wide'> | null>;
type Hub = {
  topic: string; wide: boolean; verify: Verify; channel: RealtimeChannel; refs: number; subscribed: boolean;
  players: number; tracked: boolean; counts: Set<(n: number) => void>; drop: number;
};
const hubs = new Map<string, Hub>();
// Made on first use, never at module load: Cloudflare Workers refuse random values in global scope, and this module is
// also loaded while pages render on the server (2026-11-30: every ranking and certificate page answered 500).
let tabKeyMade: string | null = null;
const tabKey = () => (tabKeyMade ??= typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()).slice(2));
const seen = new Map<string, { n: number; last: number }>(); // per room: invites shown here
let lastCheck = 0;
let lastShown = 0;

/** An open room of `game`: payload { code }. */
const verifyRoom = (game: GameId): Verify => async (payload) => {
  const code = (payload as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || !isRoomCode(code)) return null;
  const row = (await listOpenRooms(game)).find((r) => r.code === code);
  if (!row || row.players >= row.capacity) return null;
  return { kind: 'room', game, code, variant: row.variant, host: row.host, title: row.title ?? '', players: row.players, left: row.capacity - row.players };
};
/** The wide lobby: payload { game: 'hiddenWordLiar', code } for a 라이어 table that hwl_lobby_stats lists with a free seat. */
const verifyWide: Verify = async (payload) => {
  const p = payload as { game?: unknown; code?: unknown } | null;
  if (p?.game !== 'hiddenWordLiar' || typeof p.code !== 'string' || !isLiarCode(p.code)) return null;
  const row = (await liarLobbyStats())?.open?.find((r) => r.code === p.code);
  if (!row || row.seats <= 0) return null;
  return { kind: 'table', game: 'hiddenWordLiar', code: row.code, variant: 0, host: '', title: '', players: row.players, left: row.seats, next: row.phase === 'done' };
};
const codeOf = (payload: unknown) => {
  const code = (payload as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : null;
};

function track(h: Hub) {
  if (!h.subscribed || h.tracked || h.players === 0 || invitesOff() || document.visibilityState !== 'visible') return;
  h.tracked = true;
  void h.channel.track({});
}
function untrack(h: Hub) { if (h.tracked) { h.tracked = false; void h.channel.untrack(); } }

function hub(topic: string, verify: Verify, wide = false): Hub | null {
  const supabase = getSupabase();
  if (!supabase) return null;
  let h = hubs.get(topic);
  if (!h) {
    const channel = supabase.channel(topic, { config: { presence: { key: tabKey() } } });
    const made: Hub = { topic, wide, verify, channel, refs: 0, subscribed: false, players: 0, tracked: false, counts: new Set(), drop: 0 };
    channel.on('presence', { event: 'sync' }, () => { const n = Object.keys(channel.presenceState()).length; made.counts.forEach((fn) => fn(n)); });
    channel.on('broadcast', { event: 'invite' }, ({ payload }) => { if (made.tracked) void receive(made, payload); });
    channel.on('broadcast', { event: 'cancel' }, ({ payload }) => {
      if (invite && invite.wide === made.wide && invite.code === codeOf(payload)) setInvite(null);
    });
    channel.subscribe((status) => { if (status === 'SUBSCRIBED') { made.subscribed = true; track(made); } });
    hubs.set(topic, made);
    h = made;
  }
  window.clearTimeout(h.drop);
  h.refs += 1;
  return h;
}
function release(h: Hub) {
  h.refs -= 1;
  if (h.refs > 0) return;
  h.drop = window.setTimeout(() => {
    if (h.refs > 0) return;
    hubs.delete(h.topic);
    void getSupabase()?.removeChannel(h.channel);
  }, 2000);
}
const gameHub = (game: GameId) => hub(lobbyTopic(game), verifyRoom(game));
const wideHub = () => hub(WIDE_TOPIC, verifyWide, true);

async function receive(h: Hub, payload: unknown) {
  const code = codeOf(payload);
  if (!code || invite || invitesOff()) return;
  const now = Date.now();
  const key = `${h.topic}:${code}`;
  const mine = seen.get(key);
  if (mine && (mine.n >= INVITE_MAX || now - mine.last < INVITE_COOLDOWN_MS)) return; // the same limits as the sender's
  if (now - lastShown < SHOW_GAP_MS || now - lastCheck < CHECK_GAP_MS) return;
  lastCheck = now;
  // Only a real open room / table that still has a seat; its name and seats come from the list.
  const found = await h.verify(payload);
  if (!found || !hubs.get(h.topic)?.tracked || invite || invitesOff()) return;
  seen.set(key, { n: (mine?.n ?? 0) + 1, last: now });
  lastShown = now;
  setInvite({ ...found, until: now + INVITE_MS, wide: h.wide });
}

/** Be in a lobby while this page is open: leaves while the tab is hidden for 30 s, comes back when it is visible. */
function join(h: Hub) {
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

/** GameGate: I am playing `game` against the AI (or solo): its own lobby and the wide one. Returns the leave function. */
export function joinAiLobby(game: GameId) {
  const own = gameHub(game);
  const wide = wideHub();
  if (invite && !invite.wide && invite.game !== game) setInvite(null);
  const leaveOwn = own ? join(own) : () => {};
  const leaveWide = wide ? join(wide) : () => {};
  return () => {
    leaveOwn();
    leaveWide();
    // an open room's invite is for players of that game; a wide one may follow the player around until it runs out
    if (invite && !invite.wide && invite.game === game && !own?.tracked) setInvite(null);
  };
}

/** The home page: I am here, so a 라이어 table may invite me. Returns the leave function. */
export function joinHomeLobby() {
  const wide = wideHub();
  return wide ? join(wide) : () => {};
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

/** How many are in a lobby now, and a way to invite them. Listens without tracking. */
function watch(h: Hub | null, onCount: (n: number) => void, keyOf: (code: string) => string, payloadOf: (code: string) => Record<string, string>): LobbyWatch {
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

/** The open-room host's view of a game's AI lobby. */
export const watchAiLobby = (game: GameId, onCount: (n: number) => void) => watch(gameHub(game), onCount, (code) => code, (code) => ({ code }));

/** A 라이어 table's view of the wide lobby (home page + AI games). */
export const liarSentKey = (code: string) => `hwl-${code}`;
export const watchLiarLobby = (onCount: (n: number) => void) =>
  watch(wideHub(), onCount, liarSentKey, (code) => ({ game: 'hiddenWordLiar', code }));

// ---- "I just opened this 라이어 table" (so the first invite goes out by itself, from that browser only) ----
const MADE_KEY = 'hwl_made_table';
export function markMadeTable(code: string) { try { sessionStorage.setItem(MADE_KEY, code); } catch { /* optional */ } }
/** True once, for the browser that made the table. */
export function takeMadeTable(code: string) {
  try { if (sessionStorage.getItem(MADE_KEY) !== code) return false; sessionStorage.removeItem(MADE_KEY); return true; } catch { return false; }
}
