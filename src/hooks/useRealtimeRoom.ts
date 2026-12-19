"use client";

import { useFocusPlay } from '@/components/focus/focusStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import { type BaseRoom, type Peer, seatOf } from '@/lib/room';
import { cryptoReady, deriveKey, makeKeyPair, open, seal } from '@/lib/roomCrypto';
import { type RoomIdentity, idOf, openEnvelope, roomIdentity, roomKeyOwners, sealEnvelope, signedText, signingReady, verify } from '@/lib/roomIdentity';
import { setRoomOpen, setRoomOpponents } from '@/lib/stats';
import { isOpenRoom, pingLiveRoom } from '@/lib/openRooms';
import { gameOfChannel, setMatch } from '@/lib/matchStore';
import { type ChatBlock, cleanChat, closeChat, floodCheck, openChat, pushChat, setChatBase, setChatPeers, setRoomPlaying } from '@/lib/roomChat';
import { pushHostNotice } from '@/lib/roomHost';

/**
 * Host-authoritative room over Supabase Realtime (broadcast + presence).
 * The browser that created the room holds the state, applies every action through
 * `engine.reduce`, and broadcasts the result; guests only send actions.
 *
 * Every message and presence entry is signed with the sender's room key (src/lib/roomIdentity.ts), and a room id is
 * the hash of that key, so nobody can send under another player's id. The host applies an action for the seat of
 * the key that signed it, and host-only actions only for itself. A guest follows one host (the first it sees, by
 * term) and takes state, secrets and its heartbeat from that host's key alone.
 *
 * Host handoff: when the host has sent nothing for HANDOFF_MS, the seated guest in the lowest seat (anyone present
 * when nobody is seated) takes over with the last state it saw, under a higher `term`. The others follow the new host
 * only once their own clock says the old one is gone. Hidden information (other players' cards, the deck) left with
 * the old host, so such games use `engine.resume`, or go back to the lobby. A host that comes back after such a
 * takeover (a reload after a long gap, or a dropped connection) continues as a guest; a host that never left keeps the room.
 */
export type RoomEngine<S extends BaseRoom, A> = {
  channel: string; // channel prefix, e.g. "wallgo-room"
  storage: string; // localStorage prefix for host flag and saved state
  create: (hostValue: string, host: Peer) => S | null;
  restorable: (saved: S, hostValue: string) => boolean;
  /** `isHost`: the action comes from the host's own browser (its player, its clock or its AI seats), never from a guest. */
  reduce: (state: S, action: A, seat: number | null, isHost: boolean) => S | null;
  syncSeats: (state: S, peers: Peer[]) => S;
  running: (state: S) => boolean; // whether the turn clock applies
  timeoutAction: A;
  autoAction?: (state: S) => A | null; // host-run steps, e.g. AI seats (one per tick)
  autoDelay?: number; // minimum ms between a state change and the next auto step (slows AI tempo)
  redact?: (state: S) => S; // what guests may see (hide secret picks)
  // Per-seat secrets, delivered end-to-end encrypted to that seat's browser only.
  privateFor?: (state: S, seat: number) => unknown;
  withPrivate?: (state: S, secret: unknown, seat: number) => S;
  // Guest actions that only the host may read (e.g. a hidden bid), sent end-to-end encrypted to the host.
  sealed?: (action: A) => boolean;
  /**
   * Host handoff in a game with hidden information (`redact`): turn the new host's view (public state plus its own
   * secret) into a state it can run, e.g. the current hand dealt again with the bets given back. Return null to send
   * the room back to the lobby. Not called in the lobby or once the game is finished (nothing is hidden then).
   */
  resume?: (view: S, seat: number | null) => S | null;
  /**
   * Host: a change to keep without broadcasting it (or sending secrets), e.g. a hidden release in 시간 경매 whose timing
   * must not reach other browsers. The next ordinary change carries it.
   */
  quiet?: (prev: S, next: S) => boolean;
};

/** How long the host may send nothing (a refresh takes a few seconds) before a guest takes over. */
const HANDOFF_MS = 9000;
/** The host says it is still there at least this often (an empty signed beat when nothing else was sent). */
const BEAT_MS = 3500;
/** Slack between two browsers' clocks of the host's silence (the new host counted HANDOFF_MS on its own clock). */
const HANDOFF_SLACK = 2500;
/** A host that came back may hand the room to a newer host only this soon after it (re)connected. */
const RETURN_MS = 6000;
/** Two guests that took over at once settle on one host within this time. */
const RACE_MS = 15000;
const DAY = 86_400_000;

/** A presence entry as signed by its browser: `d` is the JSON of PresenceMeta. */
type SignedMeta = { pk: string; sig: string; d: string };
type PresenceMeta = { name: string; at: number; host: boolean; term?: number; hv?: string; ek?: string; uid?: string; emote?: string; emoteAt?: number };
/** The host that counts when two claim it: the higher term, then the one who joined first. */
const hostRank = (a: [string, PresenceMeta], b: [string, PresenceMeta]) => (b[1].term ?? 0) - (a[1].term ?? 0) || a[1].at - b[1].at || a[0].localeCompare(b[0]);

const NAME_KEY = 'puzzlthink_nickname';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ } };
export const hostKeyFor = (storage: string, code: string) => `${storage}_host_${code}`;
const stateKeyFor = (storage: string, code: string) => `${storage}_state_${code}`;
const aliveKeyFor = (storage: string, code: string) => `${storage}_alive_${code}`;
/**
 * The Realtime topic of a room. Signed rooms use their own topic, so a tab still running the old unsigned code
 * (open during a deploy) neither breaks nor joins a signed room: it keeps playing with other old tabs until reloaded.
 */
export const roomTopic = (channelPrefix: string, code: string) => `${channelPrefix}-${code}-s1`;
const seqKeyFor = (topic: string) => `puzzlthink_room_n_${topic}`;

/** A 4-digit invite code (1000–9999), easy to read out and type. */
const randomCode = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));

/**
 * Whether nobody is in the room channel right now. Listens without joining presence (so it is
 * invisible to others) and gives up after a short wait, treating an unreachable server as free.
 */
function roomIsFree(channelPrefix: string, code: string): Promise<boolean> {
  return probeRoom(channelPrefix, code);
}

/** Whether someone is in that room channel right now (e.g. to send a typed code to the right kind of room). */
export const roomIsBusy = async (channelPrefix: string, code: string) => !(await probeRoom(channelPrefix, code));

function probeRoom(channelPrefix: string, code: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return Promise.resolve(true);
  return new Promise((resolve) => {
    const channel = supabase.channel(roomTopic(channelPrefix, code), { config: { presence: { key: `probe-${crypto.randomUUID()}` } } });
    let settled = false;
    const finish = (free: boolean) => {
      if (settled) return;
      settled = true;
      supabase.removeChannel(channel);
      resolve(free);
    };
    channel.on('presence', { event: 'sync' }, () => { if (Object.keys(channel.presenceState()).length) finish(false); });
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') window.setTimeout(() => finish(Object.keys(channel.presenceState()).length === 0), 700);
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') finish(true);
    });
    window.setTimeout(() => finish(true), 2500);
  });
}

/**
 * Picks a free 4-digit room code and marks this browser as its host. Returns the code to navigate to.
 * Codes are short, so a code someone is still playing in is skipped; any old saved game this browser
 * kept under the same code is cleared so the new room starts fresh.
 */
export async function prepareRoom(channelPrefix: string, storage: string, hostValue: string): Promise<string> {
  let code = randomCode();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (await roomIsFree(channelPrefix, code)) break;
    code = randomCode();
  }
  try { localStorage.removeItem(stateKeyFor(storage, code)); localStorage.removeItem(aliveKeyFor(storage, code)); } catch { /* Storage is optional. */ }
  write(hostKeyFor(storage, code), hostValue);
  return code;
}


/** A match is under way: past the lobby and not over (every engine names its last phase 'finished' or 'over'). */
export const matchIsOn = (state: BaseRoom | null) => !!state && state.phase !== 'lobby' && state.phase !== 'finished' && state.phase !== 'over';

export type RoomStatus = 'connecting' | 'online' | 'unconfigured' | 'error';

/** A presence entry's fields, type-checked (anything else in it is dropped). */
function parseMeta(d: string): PresenceMeta | null {
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(d); } catch { return null; }
  if (!raw || typeof raw !== 'object' || typeof raw.name !== 'string' || typeof raw.at !== 'number') return null;
  const str = (v: unknown, max: number) => (typeof v === 'string' && v.length <= max ? v : undefined);
  return {
    name: raw.name.slice(0, 16), at: raw.at, host: raw.host === true,
    ...(typeof raw.term === 'number' ? { term: raw.term } : {}),
    ...(str(raw.hv, 200) !== undefined ? { hv: raw.hv as string } : {}),
    ...(str(raw.ek, 200) ? { ek: raw.ek as string } : {}),
    ...(str(raw.uid, 64) ? { uid: raw.uid as string } : {}),
    ...(str(raw.emote, 8) ? { emote: raw.emote as string } : {}),
    ...(typeof raw.emoteAt === 'number' ? { emoteAt: raw.emoteAt } : {}),
  };
}

export function useRealtimeRoom<S extends BaseRoom, A>(engine: RoomEngine<S, A>, code: string, defaultName: string) {
  const [status, setStatus] = useState<RoomStatus>('connecting');
  const [state, setState] = useState<S | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [hostOnline, setHostOnline] = useState(true);
  const [me, setMe] = useState<{ id: string; name: string; isHost: boolean } | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const stateRef = useRef<S | null>(null);
  const meRef = useRef(me);
  const joinedAt = useRef(0);
  const ekRef = useRef<string | undefined>(undefined); // my ECDH public key (secrets), shared through signed presence
  const termRef = useRef(0); // host: the term this browser runs the room under
  const hostValueRef = useRef<string | null>(null); // the room's host flag value (learned from the host's presence)
  const peersRef = useRef<Peer[]>([]);
  const hostSeenAt = useRef(0); // guest: when the followed host last sent a signed message
  const hostIdRef = useRef<string | null>(null); // guest: the host this browser follows; host: itself
  const hostTermRef = useRef(0); // guest: the term the followed host claims
  // Signed sending: one identity, one growing sequence number, messages signed and sent in order.
  const identityRef = useRef<RoomIdentity | null>(null);
  const sendRef = useRef<((event: string, body: unknown) => void) | null>(null);
  const trackRef = useRef<((meta: PresenceMeta) => void) | null>(null);
  const lastHostSend = useRef(0);
  const presenceMeta = useCallback((identity: { name: string; isHost: boolean }): PresenceMeta => ({
    name: identity.name, at: joinedAt.current, host: identity.isHost,
    ...(identity.isHost ? { term: termRef.current, ...(hostValueRef.current ? { hv: hostValueRef.current } : {}) } : {}),
    ...(ekRef.current ? { ek: ekRef.current } : {}), ...(identityRef.current?.uid ? { uid: identityRef.current.uid } : {}),
  }), []);

  const lastChange = useRef(0);
  const chatTokenRef = useRef(0); // the room chat this room feeds (its live status line)
  const emoteRef = useRef<((text: string) => void) | null>(null); // for the chat drawer's quick reactions
  // Encrypted per-seat secrets and sealed actions (only used when the engine defines privateFor or sealed).
  const keysRef = useRef<Promise<{ privateKey: CryptoKey; pub: string }> | null>(null);
  const peerEks = useRef(new Map<string, string>()); // peer id -> ECDH public key (from its signed presence)
  const sharedKeys = useRef(new Map<string, Promise<CryptoKey>>()); // public key -> AES key
  const publicRef = useRef<S | null>(null); // guest: last public state from the host
  const secretRef = useRef<{ sid: string; seat: number; value: unknown } | null>(null); // guest: my decrypted secret
  const takeOverRef = useRef<(() => void) | null>(null);

  const keyFor = useCallback(async (pub: string) => {
    const keys = await keysRef.current;
    if (!keys) throw new Error('no keys');
    let key = sharedKeys.current.get(pub);
    if (!key) { key = deriveKey(keys.privateKey, pub); sharedKeys.current.set(pub, key); }
    return key;
  }, []);

  const send = useCallback((event: string, body: unknown) => {
    sendRef.current?.(event, body);
    if (meRef.current?.isHost) lastHostSend.current = Date.now();
  }, []);

  const sendSecrets = useCallback((next: S) => {
    if (!engine.privateFor || !keysRef.current || !meRef.current?.isHost) return;
    const hostId = meRef.current.id;
    const ek = ekRef.current;
    next.seats.forEach((seat, index) => {
      if (!seat || seat.id === hostId || !ek) return;
      const pub = peerEks.current.get(seat.id);
      if (!pub) return;
      const value = engine.privateFor!(next, index);
      keyFor(pub).then((key) => seal(key, value)).then((box) => {
        send('secret', { to: seat.id, sid: next.sid, v: next.v, seat: index, ek, ...box });
      }).catch(() => { /* peer key not usable */ });
    });
  }, [engine, keyFor, send]);

  // Guest view = public state + my own secret (when it belongs to this game).
  const showGuestView = useCallback(() => {
    const pub = publicRef.current;
    if (!pub) return;
    const secret = secretRef.current;
    const view = engine.withPrivate && secret && secret.sid === pub.sid ? engine.withPrivate(pub, secret.value, secret.seat) : pub;
    stateRef.current = view;
    setState(view);
  }, [engine]);

  const commit = useCallback((raw: S) => {
    // Every state the host sends carries its term, so guests can drop a stale host's late broadcasts.
    const next = termRef.current && raw.term !== termRef.current ? { ...raw, term: termRef.current } : raw;
    stateRef.current = next;
    lastChange.current = Date.now();
    setState(next);
    write(stateKeyFor(engine.storage, code), JSON.stringify(next));
    send('state', engine.redact ? engine.redact(next) : next);
    sendSecrets(next);
  }, [engine, code, send, sendSecrets]);

  /** Host: one action. `fromHost` is true only for this browser's own player, clock and AI seats. */
  const apply = useCallback((action: A, fromId: string, fromHost: boolean) => {
    const current = stateRef.current;
    if (!current) return;
    const next = engine.reduce(current, action, seatOf(current, fromId), fromHost);
    if (!next) return;
    if (engine.quiet?.(current, next)) {
      stateRef.current = next;
      lastChange.current = Date.now();
      setState(next);
      write(stateKeyFor(engine.storage, code), JSON.stringify(next));
      return;
    }
    commit(next);
  }, [engine, commit, code]);

  useEffect(() => {
    const supabase = getSupabase();
    let cancelled = false;
    let stop: (() => void) | null = null;
    (async () => {
      if (!supabase) { setStatus('unconfigured'); return; }
      if (!signingReady()) throw new Error('no WebCrypto');
      const uid = (await supabase.auth.getSession()).data.session?.user.id;
      const identity = await roomIdentity(uid);
      if (!cancelled) stop = start(identity);
    })().catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; stop?.(); };

    function start(identityKey: RoomIdentity) {
      const sb = supabase!;
      const id = identityKey.id;
      const topic = roomTopic(engine.channel, code);
      identityRef.current = identityKey;
      joinedAt.current = Date.now();
      const hostValue = read(hostKeyFor(engine.storage, code));
      const savedName = read(NAME_KEY);
      if (!savedName) write(NAME_KEY, defaultName);
      const host = { id, name: savedName || defaultName, at: joinedAt.current };
      const created = hostValue ? engine.create(hostValue, host) : null;
      const identity = { id, name: host.name, isHost: !!created };
      hostValueRef.current = created ? hostValue : null;
      termRef.current = 0;
      hostSeenAt.current = Date.now();
      hostIdRef.current = created ? id : null;
      hostTermRef.current = 0;
      meRef.current = identity;
      setMe(identity);
      ekRef.current = undefined;
      peerEks.current = new Map();
      keysRef.current = (engine.privateFor || engine.sealed) && cryptoReady() ? makeKeyPair() : null;
      publicRef.current = null; secretRef.current = null;

      // When this browser last ran the room as host (written while hosting): after a short reload nobody can have
      // taken over, so another host claim then is not followed.
      const aliveAt = Number(read(aliveKeyFor(engine.storage, code)) || 0);
      let returningUntil = created && Date.now() - aliveAt >= HANDOFF_MS - HANDOFF_SLACK ? Date.now() + RETURN_MS : 0;
      let hostSince = 0; // when this browser took over (two guests taking over at once settle within RACE_MS)

      if (created && hostValue) {
        let saved: S | null = null;
        try { saved = JSON.parse(read(stateKeyFor(engine.storage, code)) || 'null'); } catch { saved = null; }
        // A saved game counts only if this browser is in it (a game saved before signed rooms has other ids).
        const initial = saved && engine.restorable(saved, hostValue) && seatOf(saved, id) !== null ? saved : created;
        termRef.current = initial.term ?? 0;
        stateRef.current = initial;
        setState(initial);
      }

      const channel = sb.channel(topic, { config: { presence: { key: id }, broadcast: { self: false } } });
      channelRef.current = channel;

      // Sending: every message is signed, numbered and sent in order.
      let seq = 0;
      let sendChain: Promise<unknown> = Promise.resolve();
      sendRef.current = (event, body) => {
        sendChain = sendChain.then(async () => {
          seq = Math.max(Date.now(), seq + 1);
          const envelope = await sealEnvelope(identityKey, topic, event, seq, body);
          if (channelRef.current === channel) await channel.send({ type: 'broadcast', event, payload: envelope });
        }).catch(() => { /* a lost message is like a dropped one */ });
      };
      trackRef.current = (meta) => {
        const d = JSON.stringify(meta);
        identityKey.sign(signedText(topic, 'presence', id, 0, d))
          .then((sig) => { if (channelRef.current === channel) return channel.track({ pk: identityKey.pk, sig, d } satisfies SignedMeta); })
          .catch(() => { /* tracked again on the next change */ });
      };

      // Receiving: only signed messages, each sender's numbers only going up (a replayed message is dropped).
      // The numbers are kept per room, so a reload does not reopen the door to old messages.
      const lastN = new Map<string, number>(Object.entries((() => { try { return JSON.parse(read(seqKeyFor(topic)) || '{}') as Record<string, number>; } catch { return {}; } })()));
      const saveN = () => write(seqKeyFor(topic), JSON.stringify(Object.fromEntries([...lastN].slice(-32))));
      let recvChain: Promise<unknown> = Promise.resolve();
      const listen = <T,>(event: string, handle: (from: string, body: T) => void) => {
        channel.on('broadcast', { event }, ({ payload }) => {
          recvChain = recvChain.then(async () => {
            const msg = await openEnvelope<T>(topic, event, payload);
            if (!msg || msg.from === id || channelRef.current !== channel) return;
            if (msg.n <= (lastN.get(msg.from) ?? 0) || msg.n < Date.now() - DAY) return;
            lastN.delete(msg.from); lastN.set(msg.from, msg.n); saveN();
            handle(msg.from, msg.body);
          }).catch(() => { /* a bad message is ignored */ });
        });
      };

      const track = (meta: PresenceMeta) => trackRef.current?.(meta);
      const setIdentity = (isHost: boolean) => {
        const self = meRef.current;
        if (!self) return;
        meRef.current = { ...self, isHost };
        setMe(meRef.current);
        track(presenceMeta(meRef.current));
      };

      // Verified presence: entries signed by the key their id comes from. The accounts behind them come from the server.
      const metaCache = new Map<string, PresenceMeta | null>(); // signature -> checked entry
      const owners = new Map<string, string | null>(); // room id -> account that bound it (null: none)
      const asking = new Set<string>();
      let verified: [string, PresenceMeta][] = []; // [id, the entry that counts]
      let hosts: [string, PresenceMeta][] = [];
      const pendingStates = new Map<string, S>(); // guest: state from a host it does not follow (yet)

      const peerList = (): Peer[] => verified.map(([key, meta]) => {
        const owner = meta.uid && owners.get(key) === meta.uid ? meta.uid : undefined;
        return { id: key, name: meta.name, at: meta.at, emote: meta.emote, emoteAt: meta.emoteAt, ...(owner ? { uid: owner } : {}) };
      });
      const publishPeers = () => {
        const list = peerList();
        peersRef.current = list;
        setPeers(list);
        setChatPeers(chatToken, list);
      };
      const askOwners = () => {
        const keys = verified.filter(([key, meta]) => meta.uid && !owners.has(key) && !asking.has(key)).map(([key]) => key);
        if (!keys.length) return;
        keys.forEach((key) => asking.add(key));
        roomKeyOwners(keys).then((found) => {
          keys.forEach((key) => { asking.delete(key); owners.set(key, found.get(key) ?? null); });
          if (channelRef.current === channel) publishPeers();
        }).catch(() => keys.forEach((key) => asking.delete(key)));
      };

      /** Guest: a state from the followed host (a newer one replaces the shown one). */
      const takeState = (incoming: S) => {
        const current = publicRef.current;
        const term = incoming.term ?? 0;
        const known = current?.term ?? 0;
        if (term < known) return; // a host that has since been replaced
        if (!current || term > known || incoming.sid !== current.sid || incoming.v >= current.v) { publicRef.current = incoming; showGuestView(); }
      };
      /** Guest: follow `hostId` from now on, and show what it already sent. */
      const follow = (hostId: string, term: number) => {
        const before = hostIdRef.current;
        hostIdRef.current = hostId;
        hostTermRef.current = term;
        hostSeenAt.current = Date.now();
        const meta = hosts.find(([key]) => key === hostId)?.[1];
        if (meta?.hv) hostValueRef.current = meta.hv;
        // Someone else took over from a host who left: tell everyone (the new host tells itself in takeOver).
        if (before && before !== hostId && term > 0 && meta) pushHostNotice(meta.name, false, false);
        const waiting = pendingStates.get(hostId);
        pendingStates.clear();
        if (waiting) takeState(waiting);
      };
      /** Guest: whether to follow another host that claims the room (a takeover after the followed host went quiet). */
      const considerHosts = () => {
        if (meRef.current?.isHost) return;
        const pinned = hostIdRef.current;
        if (!pinned) { if (hosts[0]) follow(hosts[0][0], hosts[0][1].term ?? 0); return; }
        const quiet = Date.now() - hostSeenAt.current >= HANDOFF_MS - HANDOFF_SLACK;
        const stillHost = hosts.some(([key]) => key === pinned);
        // The followed host itself says it is no longer host (it came back and found a newer one, or lost a takeover race).
        const steppedDown = !stillHost && verified.some(([key, meta]) => key === pinned && !meta.host);
        const next = hosts.find(([key, meta]) => key !== pinned && (stillHost ? (meta.term ?? 0) > hostTermRef.current : (meta.term ?? 0) >= hostTermRef.current));
        if (next && (quiet || steppedDown)) follow(next[0], next[1].term ?? 0);
      };

      /** This browser was the host, but another took over meanwhile: drop the old state and follow the new host. */
      const stepDown = () => {
        try { localStorage.removeItem(hostKeyFor(engine.storage, code)); localStorage.removeItem(stateKeyFor(engine.storage, code)); localStorage.removeItem(aliveKeyFor(engine.storage, code)); } catch { /* optional */ }
        termRef.current = 0;
        publicRef.current = null; secretRef.current = null;
        hostIdRef.current = null; hostTermRef.current = 0;
        returningUntil = 0;
        setIdentity(false);
        considerHosts();
        send('hello', {});
      };
      /** The host is gone: run the room from the last state this browser saw. */
      takeOverRef.current = () => {
        const view = stateRef.current;
        const self = meRef.current;
        if (!view || !self || self.isHost) return;
        const meAsPeer: Peer = { id: self.id, name: self.name, at: joinedAt.current };
        const others = peersRef.current;
        let next: S | null;
        let restarted = false;
        if (view.phase === 'lobby') {
          // The lobby keeps its settings; this browser takes the host seat and the others follow in join order.
          next = { ...view, seats: view.seats.map((seat, i) => (i === 0 ? { id: self.id, name: self.name } : seat?.id === self.id ? null : seat)) };
        } else if (!engine.redact || view.phase === 'finished') {
          next = view; // everyone already had the whole state
        } else {
          restarted = true;
          next = engine.resume?.(view, seatOf(view, self.id)) ?? null;
          if (!next && hostValueRef.current) next = engine.create(hostValueRef.current, meAsPeer);
          if (!next) { next = view; restarted = false; }
        }
        termRef.current = Math.max(view.term ?? 0, hostTermRef.current) + 1;
        if (hostValueRef.current) write(hostKeyFor(engine.storage, code), hostValueRef.current);
        publicRef.current = null; secretRef.current = null;
        hostIdRef.current = self.id;
        hostSince = Date.now();
        setIdentity(true);
        const synced = engine.syncSeats(next, others);
        commit({ ...synced, term: termRef.current, v: Math.max(view.v, synced.v) + 1 });
        pushHostNotice(self.name, true, restarted);
      };

      let syncNo = 0;
      channel.on('presence', { event: 'sync' }, () => {
        const no = ++syncNo;
        const presence = channel.presenceState<Partial<SignedMeta>>();
        void Promise.all(Object.entries(presence).map(async ([key, metas]) => {
          const checked: PresenceMeta[] = [];
          for (const raw of metas) {
            if (typeof raw?.pk !== 'string' || typeof raw.sig !== 'string' || typeof raw.d !== 'string') continue;
            let meta = metaCache.get(raw.sig);
            if (meta === undefined) {
              const ok = (await idOf(raw.pk).catch(() => '')) === key && (await verify(raw.pk, raw.sig, signedText(topic, 'presence', key, 0, raw.d)));
              meta = ok ? parseMeta(raw.d) : null;
              metaCache.set(raw.sig, meta);
              if (metaCache.size > 512) metaCache.delete(metaCache.keys().next().value!);
            }
            if (meta) checked.push(meta);
          }
          return checked.length ? [[key, checked.find((m) => m.host) ?? checked[0]] as [string, PresenceMeta]] : [];
        })).then((rows) => {
          if (no !== syncNo || channelRef.current !== channel) return; // a newer sync is on its way
          verified = rows.flat();
          for (const [key, meta] of verified) if (meta.ek) peerEks.current.set(key, meta.ek);
          hosts = verified.filter(([, meta]) => meta.host).sort(hostRank);
          publishPeers();
          askOwners();
          const self = meRef.current;
          if (self?.isHost) {
            // Another host claims the room. Hand over only when it may really have taken over: this browser has just
            // come back after a gap, or two guests took over at the same moment.
            const mine: [string, PresenceMeta] = [self.id, presenceMeta(self)];
            const now = Date.now();
            const newer = hosts.find(([key, meta]) => key !== self.id && (
              (now < returningUntil && (meta.term ?? 0) > termRef.current)
              || (now - hostSince < RACE_MS && (meta.term ?? 0) >= termRef.current && hostRank([key, meta], mine) < 0)));
            if (newer) { stepDown(); return; }
            setHostOnline(true);
            if (stateRef.current) {
              const next = engine.syncSeats(stateRef.current, peersRef.current);
              if (next !== stateRef.current) commit(next); else sendSecrets(next);
            }
            return;
          }
          considerHosts();
          const pinned = hostIdRef.current;
          setHostOnline(pinned ? hosts.some(([key]) => key === pinned) : hosts.length > 0);
        });
      });

      listen<S>('state', (from, incoming) => {
        if (meRef.current?.isHost || !incoming || typeof incoming !== 'object' || !Array.isArray(incoming.seats)) return;
        if (from !== hostIdRef.current) {
          // Not the host this browser follows: keep it in case that host turns out to be the new one.
          if (pendingStates.size < 4 || pendingStates.has(from)) pendingStates.set(from, incoming);
          considerHosts();
          return;
        }
        hostSeenAt.current = Date.now();
        takeState(incoming);
      });
      listen('beat', (from) => { if (!meRef.current?.isHost && from === hostIdRef.current) hostSeenAt.current = Date.now(); });
      listen<{ to?: string; sid?: string; seat?: number; ek?: string; iv: string; data: string }>('secret', (from, body) => {
        if (meRef.current?.isHost || from !== hostIdRef.current || body?.to !== meRef.current?.id || typeof body.ek !== 'string') return;
        hostSeenAt.current = Date.now();
        keyFor(body.ek).then((key) => open(key, body)).then((value) => {
          secretRef.current = { sid: String(body.sid), seat: Number(body.seat), value };
          showGuestView();
        }).catch(() => { /* not for this key */ });
      });
      listen<{ action?: A }>('action', (from, body) => {
        if (meRef.current?.isHost && body && 'action' in body) apply(body.action as A, from, false);
      });
      listen<{ ek?: string; iv: string; data: string }>('sealed', (from, body) => {
        if (!meRef.current?.isHost || typeof body?.ek !== 'string') return;
        keyFor(body.ek).then((key) => open<A>(key, body)).then((action) => apply(action, from, false)).catch(() => { /* not readable */ });
      });
      // A newcomer asks for the state. The host answers, at most once a second per browser.
      const helloAt = new Map<string, number>();
      listen('hello', (from) => {
        if (!meRef.current?.isHost || !stateRef.current) return;
        const now = Date.now();
        if (now - (helloAt.get(from) ?? 0) < 1000) return;
        helloAt.set(from, now);
        send('state', engine.redact ? engine.redact(stateRef.current) : stateRef.current);
        sendSecrets(stateRef.current);
      });

      // Chat: broadcast only, never stored. Each sender is flood-checked on both ends.
      const chatLogs = new Map<string, { at: number; text: string }[]>();
      const logChat = (from: string, at: number, text: string) => chatLogs.set(from, [...(chatLogs.get(from) ?? []), { at, text }].slice(-8));
      const chatToken = openChat(id, (raw): ChatBlock | null => {
        const text = cleanChat(raw);
        const self = meRef.current;
        if (!text || !self) return null;
        const at = Date.now();
        const block = floodCheck(chatLogs.get(self.id) ?? [], at, text);
        if (block) return block;
        logChat(self.id, at, text);
        send('chat', { name: self.name, text });
        pushChat(chatToken, { from: self.id, uid: identityKey.uid, name: self.name, text, key: `${self.id}-${at}`, at, mine: true });
        return null;
      }, (text) => emoteRef.current?.(text));
      chatTokenRef.current = chatToken;
      if (stateRef.current) setChatBase(chatToken, baseChatStatus(engine, stateRef.current));
      listen<{ name?: string; text?: string }>('chat', (from, body) => {
        const text = typeof body?.text === 'string' ? cleanChat(body.text) : '';
        if (!text) return;
        const at = Date.now();
        // Received 'repeat' is let through (the sender already blocks it); speed limits are not.
        const block = floodCheck(chatLogs.get(from) ?? [], at, text, true);
        if (block === 'fast' || block === 'burst') return;
        logChat(from, at, text);
        const name = typeof body.name === 'string' ? body.name.slice(0, 16) : '';
        const uid = peersRef.current.find((p) => p.id === from)?.uid;
        pushChat(chatToken, { key: `${from}-${at}`, from, ...(uid ? { uid } : {}), name, text, at, mine: false });
      });

      let subscribedOnce = false;
      channel.subscribe(async (result) => {
        if (result === 'SUBSCRIBED') {
          setStatus('online');
          // A host whose connection dropped may have been replaced meanwhile: it may follow a newer host for a moment.
          if (subscribedOnce && meRef.current?.isHost) returningUntil = Date.now() + RETURN_MS;
          subscribedOnce = true;
          const keys = keysRef.current ? await keysRef.current.catch(() => null) : null;
          ekRef.current = keys?.pub;
          if (meRef.current) track(presenceMeta(meRef.current));
          if (!meRef.current?.isHost) send('hello', {});
        } else if (result === 'CHANNEL_ERROR' || result === 'TIMED_OUT') setStatus('error');
      });

      return () => {
        channelRef.current = null; takeOverRef.current = null; sendRef.current = null; trackRef.current = null;
        closeChat(chatToken); sb.removeChannel(channel);
      };
    }
  }, [engine, code, defaultName, apply, commit, send, sendSecrets, showGuestView, keyFor, presenceMeta]);

  // Guests: if the host has been quiet long enough, the seated guest in the lowest seat takes over (anyone present
  // when nobody is seated, earliest first). Seats come from the host's signed state, so nobody can jump the queue.
  useEffect(() => {
    if (!me || me.isHost) return;
    const timer = window.setInterval(() => {
      const view = stateRef.current;
      if (!view || !channelRef.current || Date.now() - hostSeenAt.current < HANDOFF_MS) return;
      const present = peersRef.current.filter((p) => p.id !== hostIdRef.current);
      const seated = present.flatMap((p) => { const seat = seatOf(view, p.id); return seat === null ? [] : [{ p, seat }]; }).sort((a, b) => a.seat - b.seat);
      const next = seated.length ? seated[0].p : [...present].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))[0];
      if (next?.id === me.id) takeOverRef.current?.();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [me]);

  // The host enforces the turn limit for everyone, says it is still there, and notes when it last ran the room.
  useEffect(() => {
    if (!me?.isHost) return;
    let lastAliveWrite = 0;
    const timer = window.setInterval(() => {
      const current = stateRef.current;
      if (!current) return;
      const now = Date.now();
      if (now - lastAliveWrite > 2500) { lastAliveWrite = now; write(aliveKeyFor(engine.storage, code), String(now)); }
      if (now - lastHostSend.current >= BEAT_MS && channelRef.current) send('beat', { sid: current.sid, v: current.v, term: current.term ?? 0 });
      const auto = engine.autoAction?.(current);
      if (auto) { if (now - lastChange.current >= (engine.autoDelay ?? 0)) apply(auto, me.id, true); return; }
      if (engine.running(current) && now >= current.deadline) apply(engine.timeoutAction, me.id, true);
    }, 900);
    return () => window.clearInterval(timer);
  }, [engine, me, apply, send, code]);

  const dispatch = useCallback((action: A) => {
    const identity = meRef.current;
    if (!identity) return;
    if (identity.isHost) { apply(action, identity.id, true); return; }
    const hostEk = hostIdRef.current ? peerEks.current.get(hostIdRef.current) : undefined;
    const ek = ekRef.current;
    if (engine.sealed?.(action) && keysRef.current && hostEk && ek) {
      keyFor(hostEk).then((key) => seal(key, action)).then((box) => send('sealed', { ek, ...box }))
        .catch(() => { /* key not usable: the host's clock settles it */ });
      return;
    }
    send('action', { action });
  }, [apply, engine, keyFor, send]);


  /** A quick reaction shown over this player's name for a few seconds (sent through presence, no chat log). */
  const lastEmote = useRef(0);
  const emote = useCallback((text: string) => {
    const identity = meRef.current;
    const now = Date.now();
    if (!identity || now - lastEmote.current < 1500) return; // light rate limit keeps Realtime traffic small
    lastEmote.current = now;
    trackRef.current?.({ ...presenceMeta(identity), emote: text.slice(0, 4), emoteAt: now });
  }, [presenceMeta]);

  useEffect(() => { emoteRef.current = emote; }, [emote]);

  const rename = useCallback((name: string) => {
    const identity = meRef.current;
    const trimmed = name.trim().slice(0, 16);
    if (!identity || !trimmed) return;
    write(NAME_KEY, trimmed);
    meRef.current = { ...identity, name: trimmed };
    setMe(meRef.current);
    trackRef.current?.(presenceMeta(meRef.current));
  }, [presenceMeta]);

  // Signed-in players seated with me this game, remembered even if they drop out before it ends.
  const met = useRef<{ sid: string; ids: Map<string, { uid: string; name: string }> }>({ sid: '', ids: new Map() });
  useEffect(() => {
    if (!state || !me) return;
    if (met.current.sid !== state.sid) met.current = { sid: state.sid, ids: new Map() };
    const seated = new Set(state.seats.flatMap((seat) => (seat && seat.id !== me.id ? [seat.id] : [])));
    for (const peer of peers) if (peer.uid && seated.has(peer.id)) met.current.ids.set(peer.id, { uid: peer.uid, name: peer.name });
    setRoomOpponents([...met.current.ids.values()]);
  }, [state, peers, me]);
  useEffect(() => {
    setRoomOpen(isOpenRoom(code));
    return () => { setRoomOpponents([]); setRoomOpen(false); };
  }, [code]);

  // "지금 플레이 중" on the home card: the host pings once a minute while a match is on — a friend room with two or more
  // people, or an open room once it has started (waiting open rooms are listed on their own).
  const openRoom = isOpenRoom(code);
  const started = !!state && state.phase !== 'lobby';
  // The room chat's status line: in play or not and the turn clock, for every game (games add the rest with useChatStatus).
  useEffect(() => {
    if (state && chatTokenRef.current) setChatBase(chatTokenRef.current, baseChatStatus(engine, state));
  }, [state, engine]);
  // The site-wide lounge hides while the match is on (it shows again in the lobby, next to the room chat).
  useEffect(() => {
    setRoomPlaying(started);
    return () => setRoomPlaying(false);
  }, [started]);
  // The shared match pieces (VS intro, winner on the result screen): who is seated, once the match has begun.
  // Whether this client saw the match begin: it saw the lobby, or the match is a later one than the first it saw.
  const firstSeen = useRef<{ lobby: boolean; key: string }>({ lobby: false, key: '' });
  useEffect(() => { firstSeen.current = { lobby: false, key: '' }; return () => setMatch(null); }, [code]);
  useEffect(() => {
    if (!state || !me) return;
    if (state.phase === 'lobby') { firstSeen.current.lobby = true; setMatch(null); return; }
    const ai = Array.isArray((state as { ai?: unknown }).ai) ? ((state as { ai?: unknown[] }).ai as unknown[]) : [];
    const byId = new Map(peers.map((peer) => [peer.id, peer]));
    const players = state.seats.flatMap((seat, index) => (seat && !ai[index] ? [{
      seat: index, name: seat.name, me: seat.id === me.id, ...(byId.get(seat.id)?.uid ? { uid: byId.get(seat.id)!.uid } : {}),
    }] : []));
    if (!players.some((p) => p.me) || players.length < 2) { setMatch(null); return; }
    const key = `${engine.channel}-${code}-${state.sid}`;
    if (!firstSeen.current.key) firstSeen.current.key = key;
    setMatch({ key, game: gameOfChannel(engine.channel), players, clock: engine.running(state), sawLobby: firstSeen.current.lobby || key !== firstSeen.current.key });
  }, [state, peers, me, engine, code]);

  const live = !!me?.isHost && status === 'online' && peers.length >= 2 && (!openRoom || started);
  useEffect(() => {
    if (!live) return;
    const room = `${engine.channel}-${code}`;
    pingLiveRoom(room, openRoom);
    const timer = window.setInterval(() => pingLiveRoom(room, openRoom), 60_000);
    return () => window.clearInterval(timer);
  }, [live, openRoom, engine.channel, code]);

  const mySeat = state && me ? seatOf(state, me.id) : null;
  // 전체 모드 and the exit guard (src/components/focus): a match that is on; leaving it with a seat drops me out.
  const matchOn = matchIsOn(state);
  useFocusPlay(matchOn, matchOn && mySeat !== null ? 'room' : false);
  return { status, state, peers, hostOnline, me, mySeat, dispatch, rename, emote };
}

/** What the room chat can say about any game: in play or not (lobby, finished), and when the turn clock runs out. */
function baseChatStatus<S extends BaseRoom, A>(engine: RoomEngine<S, A>, state: S) {
  const idle = state.phase === 'lobby' || state.phase === 'finished' || state.phase === 'over';
  return { idle, deadline: !idle && engine.running(state) && state.deadline > 0 ? state.deadline : null };
}

/** Same engine, played entirely in this browser (solo vs AI). Seat 0 is the local player. */
export function useLocalRoom<S extends BaseRoom, A>(engine: RoomEngine<S, A>, create: () => S) {
  const [state, setState] = useState<S | null>(null);
  const stateRef = useRef<S | null>(null);
  const lastChange = useRef(0);
  const apply = useCallback((action: A, seat: number | null, isHost = true) => {
    const current = stateRef.current;
    if (!current) return;
    const next = engine.reduce(current, action, seat, isHost);
    if (next) { stateRef.current = next; lastChange.current = Date.now(); setState(next); }
  }, [engine]);
  const reset = useCallback(() => { const s = create(); stateRef.current = s; setState(s); }, [create]);
  useEffect(() => {
    const timer = window.setTimeout(reset, 0);
    return () => window.clearTimeout(timer);
  }, [reset]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = stateRef.current;
      if (!current) return;
      const auto = engine.autoAction?.(current);
      if (auto) { if (Date.now() - lastChange.current >= (engine.autoDelay ?? 0)) apply(auto, null); }
      else if (engine.running(current) && Date.now() >= current.deadline) apply(engine.timeoutAction, null);
    }, 750);
    return () => window.clearInterval(timer);
  }, [engine, apply]);
  const dispatch = useCallback((action: A) => apply(action, 0), [apply]);
  // 전체 모드 and the exit guard (src/components/focus): a game against the AI that is on is lost by leaving.
  const gameOn = matchIsOn(state);
  useFocusPlay(gameOn, gameOn ? 'game' : false);
  return { state, dispatch, reset, mySeat: 0 };
}
