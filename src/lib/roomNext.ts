// 「다른 게임 고르기」: a friend room whose match is over moves on to another game together, without a new link, and the
// wins are counted across the games. One controller per room, run by useRealtimeRoom; the buttons (RoomAgain,
// ResultActions), the waiting list (RoomArrivals) and the pop-ups (RoomNextLayer) read the store at the bottom.
//
// The move: the host makes a room of the new game (prepareRoom), then broadcasts `next` in the old one: a game id, a room
// kind and a 4-digit code, signed. Every browser looks the game up in its own list (roomNextGames.ts), builds the address
// itself, shows 「○○(으)로 넘어가요」 for a moment and goes. Only the host's browser holds the new room's host flag, so a
// guest who arrives first just waits.
//
// Who is believed: every browser shares a signing key through presence. The first host seen is pinned with its key, and
// another one is believed only once the pinned one has left or has been silent for QUIET_MS (the real handoff). A message
// that is not signed by the pinned host is dropped. What this cannot stop: Realtime has no idea who the host is, so a
// hand-written client that takes the whole room over (a higher `term`) is the host for every purpose, moving included.
//
// Who missed it: everyone who moved answers for a while on a side channel (`<room>-moved`). A browser in a room without a
// host asks there and gets 「친구들이 ○○(으)로 갔어요 · 따라가기」: an offer to tap, never an automatic move.
//
// The score: each browser sends its own result to the host, who keeps the list and broadcasts it signed. Nothing is stored
// outside this tab (sessionStorage), and it ends with the room. Open matches (strangers) have none of this.
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { GameId } from './gameCatalog';
import { type BaseRoom, type Peer } from './room';
import { cryptoReady, makeSignKey, sign, verify } from './roomCrypto';
import { type NextRoomKind, isNextCode, nextHref, nextRoomKind } from './roomNextGames';
import { getSupabase } from './supabase';

/** A new host is believed this long after the pinned one went silent (a handoff takes 9 s, a heartbeat comes every 3 s). */
const QUIET_MS = 7000;
/** How long 「○○(으)로 넘어가요」 shows; the host repeats the message meanwhile. */
export const NOTICE_MS = 2200;
const REPEAT_MS = [0, 600, 1400];
/** A new room whose host never came: after this a friend who is waiting there may take it. */
export const CLAIM_MS = 20_000;
const ASK_AFTER_MS = 2000;
const ASK_EVERY_MS = 3000;
const ANSWER_FOR_MS = 10 * 60_000;
const MAX_ROUNDS = 30;

export type RoundResult = 'w' | 'l' | 'd';
/** One match: what each player's own browser reported. */
export type Round = { id: string; r: Record<string, RoundResult> };
export type NextTarget = { game: GameId; kind: NextRoomKind; code: string };
type Member = { id: string; name: string };
type Signed = { g: string; v: number; c: string; at: number; s: string };
export type NextMeta = { sk?: string; op?: 1 };
type Top = { id: string; term?: number; sk?: string };

/** This tab's room: how it was reached and the score so far. Kept over a refresh. */
type Party = { room: string; moved: boolean; host: string | null; game?: GameId; v?: number; members: Member[]; rounds: Round[]; names: Record<string, string>; at: number };
type Moved = { room: string; msg: Signed; mine: boolean };

export type RoomNext = {
  room: string;
  channel: string;
  isHost: boolean;
  /** Moving and the score are on: a friend room, connected, in a browser that can sign. */
  on: boolean;
  phase: 'none' | 'lobby' | 'playing' | 'over';
  hostOnline: boolean;
  people: Member[];
  seated: number;
  signedOut: number; // people here who are not signed in (for members-only games)
  hostOut: boolean; // ... the host among them
  rounds: Round[];
  names: Record<string, string>;
  /** Reached by moving: who set out together and has not been seen here yet, and since when this browser has been here. */
  arrived: { missing: Member[]; at: number } | null;
  picking: boolean;
  moving: { target: NextTarget | null; stage: 'making' | 'notice' | 'go' } | null;
  left: NextTarget | null; // the others went on without this browser
};
export type RoomNextActions = {
  pick: (target: { game: GameId; kind: NextRoomKind }, create: () => Promise<string>) => Promise<void>;
  setPicking: (open: boolean) => void;
  follow: () => void;
  stay: () => void;
  claim: () => void;
  result: (result: RoundResult) => void;
};

const PARTY_KEY = 'puzzlthink_room_party';
const MOVED_KEY = 'puzzlthink_room_moved';
const load = <T,>(key: string): T | null => { try { return JSON.parse(sessionStorage.getItem(key) || 'null') as T | null; } catch { return null; } };
const save = (key: string, value: unknown) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is optional */ } };
const movedList = () => { const list = load<Moved[]>(MOVED_KEY); return Array.isArray(list) ? list : []; };
const partyOf = (room: string) => { const party = load<Party>(PARTY_KEY); return party?.room === room && Array.isArray(party.rounds) && Array.isArray(party.members) ? party : null; };

/** This browser came here behind a host: a host flag an old room of its own left under the same code must not count. */
export const cameAsGuest = (room: string, me: string) => { const party = partyOf(room); return !!party?.moved && party.host !== me; };

const moveText = (room: string, m: Omit<Signed, 's'>) => `ptk-next|${room}|${m.g}|${m.v}|${m.c}|${m.at}`;
const scoreText = (room: string, json: string) => `ptk-score|${room}|${json}`;

/** Only a game on our list, one of its room kinds and a 4-digit code get through; anything else is null. */
function readMove(payload: unknown): { msg: Signed; target: NextTarget } | null {
  const p = payload as Partial<Signed> | null;
  const found = nextRoomKind(p?.g, p?.v);
  if (!p || !found || !isNextCode(p.c) || typeof p.at !== 'number' || typeof p.s !== 'string') return null;
  return { msg: { g: found.game, v: found.kind.v, c: p.c, at: p.at, s: p.s }, target: { game: found.game, kind: found.kind, code: p.c } };
}

// ---- Answering for a room we left ----

const beacons = new Map<string, () => void>();
function answerFor(room: string, msg: Signed) {
  const supabase = getSupabase();
  if (!supabase || beacons.has(room) || beacons.size >= 3) return;
  let channel: RealtimeChannel | null = null;
  let pending = 0;
  // A moment later: a question this browser itself asked on that channel has to be gone first.
  const begin = window.setTimeout(() => {
    channel = supabase.channel(`${room}-moved`, { config: { broadcast: { self: false } } });
    channel.on('broadcast', { event: 'where' }, () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => channel?.send({ type: 'broadcast', event: 'moved', payload: msg }), 60 + Math.random() * 500);
    });
    channel.on('broadcast', { event: 'moved' }, () => window.clearTimeout(pending)); // a friend answered
    channel.subscribe((status) => { if (status === 'SUBSCRIBED') channel?.send({ type: 'broadcast', event: 'moved', payload: msg }); });
  }, 1500);
  const stop = () => { window.clearTimeout(begin); window.clearTimeout(end); window.clearTimeout(pending); beacons.delete(room); if (channel) supabase.removeChannel(channel); };
  const end = window.setTimeout(stop, ANSWER_FOR_MS);
  beacons.set(room, stop);
}

// ---- The controller ----

/** The latest result of this page, for a controller that opens again in the same room. */
let noted: { room: string; r: RoundResult } | null = null;

export type RoomNextController = ReturnType<typeof openRoomNext>;

export function openRoomNext(opts: {
  prefix: string; code: string; channel: RealtimeChannel; meId: string;
  isHost: () => boolean;
  /** Entered from the open-match list: strangers, so no moving and no score. */
  isOpen: () => boolean;
  /** Take the new room over (its host never came) with this host value. */
  claim: (hostValue: string) => void;
}) {
  const { channel, meId, isHost } = opts;
  const room = `${opts.prefix}-${opts.code}`;
  const openedAt = Date.now();
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let closed = false;
  let online = false;
  let keys: { privateKey: CryptoKey; pub: string } | null = null;
  let strangers = false; // someone here came from the open-match list (sticky)
  let pin: { id: string; sk: string; term: number } | null = null;
  let heardAt = 0;
  let people: Peer[] = [];
  let state: BaseRoom | null = null;
  let phase: RoomNext['phase'] | null = null;
  let mine: RoundResult | null = noted?.room === room ? noted.r : null; // my result in the match that is on or has just ended
  let scoreSeq = 0;
  let asking: RealtimeChannel | null = null;
  let askTimer = 0;

  const kept = partyOf(room);
  const party: Party = kept ?? { room, moved: false, host: null, members: [], rounds: [], names: {}, at: openedAt };
  const before = movedList().find((m) => m.room === room);

  const ready = (async () => { try { keys = cryptoReady() ? await makeSignKey() : null; } catch { keys = null; } })();
  const isOn = () => online && !!keys && !strangers && !opts.isOpen();

  let snap: RoomNext = {
    room, channel: opts.prefix, isHost: isHost(), on: false, phase: 'none', hostOnline: false, people: [], seated: 0, signedOut: 0, hostOut: false,
    rounds: party.rounds, names: party.names,
    arrived: party.moved ? { missing: party.members, at: openedAt } : null,
    picking: false, moving: null, left: before ? readMove(before.msg)?.target ?? null : null,
  };
  const patch = (next: Partial<RoomNext>) => {
    if (closed) return;
    const merged = { ...snap, ...next, isHost: isHost(), on: isOn() };
    if (!merged.isHost || !merged.on || merged.phase !== 'over') merged.picking = false;
    if (JSON.stringify(merged) === JSON.stringify(snap)) return;
    snap = merged;
    publish(api, snap);
  };
  const keep = () => save(PARTY_KEY, party);
  /** Players with a seat (no AI) who are still here. */
  const seatedNow = () => {
    const ai = (state as { ai?: unknown[] } | null)?.ai;
    return state?.seats.filter((seat, i) => seat && !ai?.[i] && people.some((p) => p.id === seat.id)).length ?? 0;
  };

  // ---- Score ----
  const filled = (rounds: Round[]) => rounds.filter((round) => Object.keys(round.r).length);
  const showScore = () => { keep(); patch({ rounds: party.rounds, names: party.names }); };
  let scoreTimer = 0;
  const sendScore = () => {
    window.clearTimeout(scoreTimer);
    scoreTimer = later(async () => {
      if (!isHost() || !isOn() || !keys || !party.rounds.length) return;
      const json = JSON.stringify({ n: Date.now(), rounds: party.rounds, names: party.names });
      const s = await sign(keys.privateKey, scoreText(room, json));
      if (!closed) channel.send({ type: 'broadcast', event: 'score', payload: { json, s } });
    }, 120);
  };
  /** Host: a player's result goes on the match that is on (or just ended); a second one from the same player does not count. */
  const put = (id: string, result: RoundResult) => {
    if (!party.rounds.length) party.rounds = [{ id: `${openedAt}`, r: {} }];
    const last = party.rounds[party.rounds.length - 1];
    if (last.r[id]) return;
    party.rounds = [...party.rounds.slice(0, -1), { ...last, r: { ...last.r, [id]: result } }];
    const name = people.find((p) => p.id === id)?.name;
    party.names = { ...party.names, ...(name ? { [id]: name } : {}) };
    showScore();
    sendScore();
  };
  /** My result goes out once the match is over for everyone (a player who is out early reports before that). */
  const tell = () => {
    if (!mine || phase !== 'over' || !isOn()) return;
    if (isHost()) { put(meId, mine); return; }
    if (!party.rounds[party.rounds.length - 1]?.r[meId]) channel.send({ type: 'broadcast', event: 'result', payload: { from: meId, r: mine } });
  };
  const result = (value: RoundResult) => { mine = value; noted = { room, r: value }; tell(); later(tell, 1500); later(tell, 5000); };
  channel.on('broadcast', { event: 'result' }, ({ payload }) => {
    if (!isHost() || !isOn() || phase !== 'over' || !['w', 'l', 'd'].includes(payload?.r) || !people.some((p) => p.id === payload?.from)) return;
    put(payload.from, payload.r);
  });
  channel.on('broadcast', { event: 'score' }, async ({ payload }) => {
    if (isHost() || !pin || typeof payload?.json !== 'string' || payload.json.length > 20_000 || typeof payload.s !== 'string') return;
    if (!await verify(pin.sk, scoreText(room, payload.json), payload.s) || isHost()) return;
    try {
      const { n, rounds, names } = JSON.parse(payload.json) as { n: number; rounds: Round[]; names: Record<string, string> };
      if (!(n > scoreSeq) || !Array.isArray(rounds) || !names || typeof names !== 'object') return;
      scoreSeq = n;
      party.rounds = rounds.filter((round) => round && typeof round.r === 'object' && round.r).slice(-MAX_ROUNDS);
      party.names = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, String(name).slice(0, 16)]));
      showScore();
    } catch { /* not a score */ }
  });

  // ---- Moving ----
  const setOut = (msg: Signed, target: NextTarget, host: string, now = false) => {
    if (snap.moving?.stage === 'go') return;
    if (snap.moving?.stage === 'notice' && snap.moving.target?.code === target.code) return;
    stopAsking();
    save(MOVED_KEY, [...movedList().filter((m) => m.room !== room), { room, msg, mine: true }].slice(-5));
    const next = `${target.kind.channel}-${target.code}`;
    // Going back to a room this tab was in (back, then 따라가기) keeps what it knew there.
    if (!partyOf(next)) {
      save(PARTY_KEY, {
        room: next, moved: true, host, game: target.game, v: target.kind.v, at: Date.now(),
        members: people.map(({ id, name }) => ({ id, name })), rounds: filled(party.rounds), names: party.names,
      } satisfies Party);
    }
    answerFor(room, msg);
    patch({ moving: { target, stage: now ? 'go' : 'notice' }, picking: false, left: target });
    if (!now) later(() => { if (snap.moving?.target?.code === target.code) patch({ moving: { target, stage: 'go' } }); }, NOTICE_MS);
  };
  channel.on('broadcast', { event: 'next' }, async ({ payload }) => {
    const move = readMove(payload);
    const from = pin;
    if (!move || !from || from.id === meId || isHost() || !isOn()) return;
    if (!await verify(from.sk, moveText(room, move.msg), move.msg.s) || closed || isHost()) return;
    setOut(move.msg, move.target, from.id);
  });
  const pick: RoomNextActions['pick'] = async (choice, create) => {
    if (!isHost() || !isOn() || !keys || phase !== 'over' || snap.moving) return;
    const { privateKey } = keys;
    patch({ moving: { target: null, stage: 'making' }, picking: false });
    try {
      const code = await create();
      // The match was started again, or another browser took the room over, while the new room was being made.
      if (closed || !isHost() || phase !== 'over' || !isNextCode(code)) { patch({ moving: null }); return; }
      const plain = { g: choice.game, v: choice.kind.v, c: code, at: Date.now() };
      const msg: Signed = { ...plain, s: await sign(privateKey, moveText(room, plain)) };
      for (const ms of REPEAT_MS) later(() => channel.send({ type: 'broadcast', event: 'next', payload: msg }), ms);
      setOut(msg, { ...choice, code }, meId);
    } catch { patch({ moving: null }); }
  };

  // ---- Left behind ----
  function stopAsking() {
    window.clearTimeout(askTimer); askTimer = 0;
    if (asking) { getSupabase()?.removeChannel(asking); asking = null; }
  }
  /** Nobody runs this room (or only I am left after a match): the others may have moved on while I was away. */
  const lost = () => online && !snap.left && !snap.moving && !strangers && !opts.isOpen()
    && ((!isHost() && !snap.hostOnline) || (people.length <= 1 && phase === 'over'));
  const ask = () => {
    const supabase = getSupabase();
    if (closed || asking || beacons.has(room) || !supabase || !lost()) return;
    const side = supabase.channel(`${room}-moved`, { config: { broadcast: { self: false } } });
    asking = side;
    let unsure = 0;
    side.on('broadcast', { event: 'moved' }, async ({ payload }) => {
      const move = readMove(payload);
      if (!move || asking !== side || !lost()) return;
      const show = () => {
        if (closed || !lost()) return;
        save(MOVED_KEY, [...movedList().filter((m) => m.room !== room), { room, msg: move.msg, mine: false }].slice(-5));
        patch({ left: move.target });
        stopAsking();
      };
      if (pin && await verify(pin.sk, moveText(room, move.msg), move.msg.s)) show();
      // No host known here (the page was reloaded, or the old link opened late): still only an offer into one of our own rooms.
      else if (!unsure) unsure = later(show, 1500);
    });
    const question = () => { side.send({ type: 'broadcast', event: 'where', payload: {} }); };
    side.subscribe((status) => { if (status === 'SUBSCRIBED') question(); });
    let tries = 0;
    const again = () => { if (asking !== side) return; if (!lost() || ++tries > 10) { stopAsking(); return; } question(); later(again, ASK_EVERY_MS); };
    later(again, ASK_EVERY_MS);
  };
  const watch = () => {
    if (!lost()) { window.clearTimeout(askTimer); askTimer = 0; return; }
    if (!askTimer && !asking) askTimer = later(() => { askTimer = 0; ask(); }, ASK_AFTER_MS);
  };

  const actions: RoomNextActions = {
    pick, result,
    setPicking: (open) => patch({ picking: open && !snap.moving }),
    follow: () => {
      const moved = movedList().find((m) => m.room === room);
      const move = moved && readMove(moved.msg);
      if (move) setOut(move.msg, move.target, pin && pin.id !== meId ? pin.id : '', true);
    },
    stay: () => { save(MOVED_KEY, movedList().filter((m) => m.room !== room)); patch({ left: null }); },
    claim: () => {
      const kind = nextRoomKind(party.game, party.v)?.kind;
      if (kind && party.moved && phase === null && !snap.hostOnline && Date.now() - openedAt >= CLAIM_MS) opts.claim(kind.host);
    },
  };
  const api = actions;
  publish(api, snap);
  // After a full page load in the new room: keep answering for the rooms this tab came from.
  for (const moved of movedList()) if (moved.mine && moved.room !== room && Date.now() - moved.msg.at < ANSWER_FOR_MS) answerFor(moved.room, moved.msg);

  return {
    ready,
    /** What this browser adds to its presence. */
    meta: (): NextMeta => ({ ...(keys ? { sk: keys.pub } : {}), ...(opts.isOpen() ? { op: 1 } : {}) }),
    online: (value: boolean) => { online = value; patch({}); watch(); },
    /** A state or heartbeat of the host running this term arrived (or, as the host, was sent). */
    heard: (term: number) => { if (pin && term === pin.term) heardAt = Date.now(); },
    presence: (list: Peer[], top: Top | null, metas: Record<string, NextMeta[]>) => {
      people = list;
      strangers ||= Object.values(metas).some((all) => all.some((meta) => meta.op === 1));
      if (top?.sk) {
        const now = Date.now();
        if (pin && pin.id === top.id && pin.sk === top.sk) pin.term = top.term ?? 0;
        else if (!pin || !metas[pin.id]?.some((meta) => meta.sk === pin!.sk) || now - heardAt >= QUIET_MS) { pin = { id: top.id, sk: top.sk, term: top.term ?? 0 }; heardAt = now; }
      }
      const missing = party.members.filter((member) => !list.some((p) => p.id === member.id));
      if ((top && party.host !== top.id) || missing.length !== party.members.length) { party.host = top?.id ?? party.host; party.members = missing; keep(); }
      patch({
        people: list.map(({ id, name }) => ({ id, name })), hostOnline: !!top, signedOut: list.filter((p) => !p.uid).length, hostOut: !!top && list.some((p) => p.id === top.id && !p.uid),
        seated: seatedNow(), arrived: snap.arrived && { ...snap.arrived, missing },
      });
      watch();
    },
    state: (next: BaseRoom) => {
      state = next;
      const was = phase;
      phase = next.phase === 'lobby' ? 'lobby' : next.phase === 'finished' || next.phase === 'over' ? 'over' : 'playing';
      if (phase === 'playing' && was !== 'playing') {
        // A match begins: a new line in the score, and whoever is here is not waiting to follow anyone.
        mine = null; noted = null;
        if (isHost() && (was !== null || !party.rounds.length)) {
          party.rounds = [...filled(party.rounds), { id: `${Date.now()}`, r: {} }].slice(-MAX_ROUNDS);
          showScore(); sendScore();
        }
        if (was !== null && snap.left && !snap.moving) actions.stay();
      }
      patch({ phase, seated: seatedNow() });
      if (phase === 'over' && was !== 'over') tell();
      watch();
    },
    /** Someone just came in: give them the score. */
    hello: sendScore,
    close: () => {
      closed = true;
      stopAsking();
      for (const id of timers) window.clearTimeout(id);
      if (current?.api === api) { current = null; emit(); }
    },
  };
}

// ---- Store ----

let current: { api: RoomNextActions; snap: RoomNext } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
function publish(api: RoomNextActions, snap: RoomNext) { current = { api, snap }; emit(); }

export const subscribeRoomNext = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const roomNextSnapshot = () => current?.snap ?? null;
export const roomNextServer = () => null;
export const roomNextActions = () => current?.api ?? null;
export const targetHref = (target: NextTarget) => nextHref(target.game, target.kind, target.code);

/** Called by reportGame for a friend match that has just ended for this player. */
export const noteRoomResult = (result: 'win' | 'loss' | 'draw') => current?.api.result(result === 'win' ? 'w' : result === 'draw' ? 'd' : 'l');

/** Wins per player, most first, and matches nobody won. Counted from the third match on; null before. */
export type Score = { games: number; draws: number; rows: { id: string; name: string; wins: number }[] };
export function scoreOf({ rounds, names, people }: Pick<RoomNext, 'rounds' | 'names' | 'people'>): Score | null {
  const played = rounds.filter((round) => Object.keys(round.r).length);
  if (played.length < 3) return null;
  const wins = new Map<string, number>();
  let draws = 0;
  for (const { r } of played) {
    const winners = Object.keys(r).filter((id) => r[id] === 'w');
    for (const id of Object.keys(r)) wins.set(id, (wins.get(id) ?? 0) + (r[id] === 'w' ? 1 : 0));
    // Games with places call the middle ones a draw: a match is drawn only when nobody won it.
    if (!winners.length && Object.values(r).includes('d')) draws += 1;
  }
  const rows = [...wins].map(([id, n]) => ({ id, name: people.find((p) => p.id === id)?.name ?? names[id] ?? '?', wins: n }));
  return { games: played.length, draws, rows: rows.sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name)) };
}
