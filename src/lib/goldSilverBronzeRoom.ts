// 금은동 rooms: one engine for the AI match (useLocalRoom), the same-device table (`local`: every seat is a person on
// this phone, the acting seat is whoever's turn it is) and friend/open rooms (useRealtimeRoom).
//
// Friend and open rooms keep the stones on the server (20271218400000_gold_silver_bronze_rooms.sql): the room's game is
// a blind one (no pouch, no hand in it, in any browser, the host's included). Each player puts stones with their own
// seat key straight to the server; the host relays only what the server says is public: the weight ('srvPlace', with
// the kill-weight check), and at a showdown the hands their owners showed ('srvReveal'; a seat that does not show in
// time is mucked). Rooms are people only (2–4): an AI seat would put its hidden stones in the host's browser. A seat
// whose clock runs out gets the lightest legal hand from the server, and a bet it misses is a stay (or a die).
import { type PersonaId, PERSONAS, drawPersonas } from './aiPersona';
import { type BaseRoom, type Peer, type Seat, bump, newSid, syncSeats } from './room';
import { type AwayFields, clearMiss, giveBack, humansBack, resetAway, seatDueForAway, takeOver, trackPresence } from './roomAway';
import {
  type GameState, type GsbAction, type Stones, GSB_MAX_PLAYERS, GSB_MIN_PLAYERS, RuleError, ZERO, actor, apply, legalBet, newGame,
} from './goldSilverBronze';
import { type GsbLevel, chooseGsbAction, gsbConfidence, gsbFallback, gsbThinkMs } from './goldSilverBronzeAi';

/** A person in a room has this long for stones or a bet; the last GSB_WARN_SEC warn, then the AI takes the seat. */
export const GSB_TURN_SEC = 30;
export const GSB_WARN_SEC = 10;
/** Pauses so everyone can follow: a weight going up, the ante, a bet, the showdown, the end. */
export const GSB_HOLD = { place: 1600, ante: 1500, bet: 950, showdown: 7200, fold: 3200, end: 2600 } as const;

export type GsbBetKind = 'check' | 'call' | 'fold' | 'bet' | 'raise';
/** The latest move, for stamps, sounds and talk (n goes up with every move). */
export type GsbLast = { n: number; seat: number; kind: 'place' | GsbBetKind | 'ante' | 'showdown' | 'kill'; amount?: number; weight?: number };

export type GsbRoom = BaseRoom & AwayFields & {
  phase: 'lobby' | 'playing' | 'finished';
  gid: string;
  game: GameState | null;
  level: GsbLevel;
  /** Players at the table: AI match and rooms that fill seats with AI. */
  size: number;
  fillAi: boolean;
  persona: (PersonaId | null)[];
  solo?: boolean;
  /** Same-device table: every seat is a person holding this phone in turn. */
  local?: boolean;
  turnSec: number;
  holdUntil: number;
  /** An AI seat thinking before its move (its tell): the move lands at `until`. */
  think: { key: string; seat: number; until: number } | null;
  last: GsbLast | null;
  /** Rooms: the server match holding the stones (null until the host has made it), and when the reveal began. */
  srv?: { match: string | null; revealAt?: number };
};

export type GsbRoomAction =
  | { t: 'start' }
  | { t: 'size'; n: number } // host, lobby
  | { t: 'fillAi'; on: boolean } // host, lobby
  | { t: 'level'; level: GsbLevel } // host, lobby
  | { t: 'place'; hand: Stones }
  | { t: 'bet'; kind: GsbBetKind; amount?: number }
  | { t: 'ai' }
  | { t: 'next' }
  | { t: 'timeout' }
  | { t: 'away'; seat: number }
  | { t: 'rejoin' }
  | { t: 'deal'; match: string } // host, rooms: the server match is ready
  | { t: 'srvPlace'; seat: number; weight: number; stuck: number | null } // host, rooms: a weight the server holds
  | { t: 'srvReveal'; hands: Record<number, Stones>; muck: number[] }; // host, rooms: the hands their owners showed

export function createGsbRoom(host: Peer, opts: { solo?: boolean; local?: boolean; level?: GsbLevel; size?: number; names?: string[] } = {}): GsbRoom {
  const size = Math.min(GSB_MAX_PLAYERS, Math.max(GSB_MIN_PLAYERS, opts.size ?? 2));
  const seats: Seat[] = Array(GSB_MAX_PLAYERS).fill(null);
  seats[0] = { id: host.id, name: host.name };
  const room: GsbRoom = {
    sid: newSid(), v: 1, gid: newSid(), seats, phase: 'lobby', deadline: 0, holdUntil: 0, game: null,
    ai: Array(GSB_MAX_PLAYERS).fill(false), persona: Array(GSB_MAX_PLAYERS).fill(null),
    level: opts.level ?? 'hard', size, fillAi: !!(opts.solo || opts.local), solo: opts.solo, local: opts.local,
    turnSec: opts.solo || opts.local ? 0 : GSB_TURN_SEC, think: null, last: null,
  };
  if (opts.local) {
    const names = opts.names ?? [];
    return startRoom({ ...room, seats: Array.from({ length: size }, (_, i) => ({ id: `local-${i}`, name: names[i] || `${i + 1}P` })), ai: Array(size).fill(false) }, false);
  }
  return opts.solo ? startRoom(room, false) : room;
}

export const syncGsbSeats = (state: GsbRoom, peers: Peer[]) => (state.local ? state : trackPresence(syncSeats(state, peers), peers));

/** People in the room's seats (AI seats of a finished game do not count). */
export const gsbPeople = (state: GsbRoom) => state.seats.filter((seat, i) => seat && !state.ai[i]).length;

/** Friend and open rooms: the stones live on the server. */
export const gsbServerRoom = (state: GsbRoom) => !state.solo && !state.local;

function startRoom(state: GsbRoom, shuffle = true): GsbRoom {
  if (gsbServerRoom(state)) {
    const people = state.seats.filter((seat): seat is NonNullable<Seat> => !!seat).sort(() => Math.random() - 0.5).slice(0, GSB_MAX_PLAYERS);
    const n = people.length;
    // The game starts once the host has made the server match ('deal').
    return { ...state, seats: people, ai: Array(n).fill(false), persona: Array(n).fill(null), gid: newSid(), phase: 'playing', game: null, think: null, last: null,
      srv: { match: null }, holdUntil: 0, deadline: Number.MAX_SAFE_INTEGER, ...resetAway(n) };
  }
  let people = state.seats.map((seat, i) => ({ seat, ai: state.ai[i] })).filter((e) => e.seat && !e.ai).map((e) => e.seat as NonNullable<Seat>);
  if (shuffle) people = people.sort(() => Math.random() - 0.5);
  const want = state.local ? people.length : state.solo || state.fillAi ? Math.max(state.size, people.length) : people.length;
  const n = Math.min(GSB_MAX_PLAYERS, Math.max(GSB_MIN_PLAYERS, want));
  const cast = drawPersonas(n);
  const seats: Seat[] = [];
  const ai: boolean[] = [];
  const persona: (PersonaId | null)[] = [];
  for (let i = 0; i < n; i++) {
    const human = people[i];
    if (human) { seats.push(human); ai.push(false); persona.push(cast[i]); continue; }
    seats.push({ id: `ai-${cast[i]}`, name: PERSONAS[cast[i]].name }); ai.push(true); persona.push(cast[i]);
  }
  // The AI match: the person is seat 0; who opens round 1 is drawn.
  const first = Math.floor(Math.random() * n);
  const game = newGame(seats.map((s) => s?.name ?? '?'), undefined, first);
  return withGame({ ...state, seats, ai, persona, gid: newSid(), phase: 'playing', think: null, last: null, ...resetAway(n) }, game, GSB_HOLD.ante);
}

/** Puts a new game state in and sets the clocks. */
function withGame(state: GsbRoom, game: GameState, hold: number): GsbRoom {
  const now = Date.now();
  const done = game.phase === 'gameOver';
  const who = actor(game);
  const human = who !== null && !state.ai[who];
  const srv = state.srv && game.phase === 'reveal' && state.game?.phase !== 'reveal' ? { ...state.srv, revealAt: now } : state.srv;
  return {
    ...state, game, srv, phase: done ? 'finished' : 'playing', think: null,
    holdUntil: now + hold,
    deadline: !done && human && state.turnSec ? now + hold + state.turnSec * 1000 : Number.MAX_SAFE_INTEGER,
  };
}

/** What a move did, for the stamp/sound/talk layer. */
function lastOf(state: GsbRoom, before: GameState, after: GameState, seat: number, a: GsbAction): GsbLast {
  const n = (state.last?.n ?? 0) + 1;
  if (after.phase === 'gameOver' && after.endReason === 'followerWeight') return { n, seat, kind: 'kill', weight: after.history[after.history.length - 1]?.weights[seat] };
  if (a.type === 'place' || a.type === 'placeW') return { n, seat, kind: after.phase === 'betting' && before.phase === 'place' ? 'ante' : 'place', weight: after.players[seat].placedWeight ?? 0 };
  if (after.phase === 'roundEnd' && (before.phase === 'betting' || before.phase === 'reveal') && after.history[after.history.length - 1]?.outcome === 'showdown') return { n, seat, kind: 'showdown' };
  if (a.type === 'reveal') return { n, seat, kind: 'showdown' };
  const kind = a.type as GsbBetKind;
  const amount = a.type === 'bet' || a.type === 'raise' ? a.amount : kind === 'call' ? (after.bet?.put[seat] ?? before.bet?.put[seat] ?? 0) : undefined;
  return { n, seat, kind, amount };
}

function holdAfter(before: GameState, after: GameState, a: GsbAction) {
  if (after.phase === 'gameOver') return GSB_HOLD.end;
  if (after.phase === 'roundEnd') return after.history[after.history.length - 1]?.outcome === 'fold' ? GSB_HOLD.fold : GSB_HOLD.showdown;
  if (after.phase === 'reveal') return 0;
  if (a.type === 'place' || a.type === 'placeW') return after.phase === 'betting' ? GSB_HOLD.place + GSB_HOLD.ante : GSB_HOLD.place;
  return before.round === after.round ? GSB_HOLD.bet : GSB_HOLD.ante;
}

function toEngine(action: GsbRoomAction, seat: number): GsbAction | null {
  if (action.t === 'place') return { type: 'place', player: seat, hand: action.hand };
  if (action.t !== 'bet') return null;
  if (action.kind === 'bet' || action.kind === 'raise') return { type: action.kind, player: seat, amount: action.amount ?? 0 };
  return { type: action.kind, player: seat };
}

function play(state: GsbRoom, seat: number, a: GsbAction): GsbRoom | null {
  const g = state.game;
  if (!g) return null;
  try {
    const next = apply(g, a);
    return { ...withGame(state, next, holdAfter(g, next, a)), last: lastOf(state, g, next, seat, a) };
  } catch (e) {
    if (e instanceof RuleError) return null;
    throw e;
  }
}

const turnKey = (g: GameState) => `${g.round}-${g.phase}-${g.placeIdx}-${g.betLog.length}`;

export function reduceGsbRoom(state: GsbRoom, action: GsbRoomAction, seat: number | null, isHost: boolean): GsbRoom | null {
  let next: GsbRoom | null = null;
  const g = state.game;
  const now = Date.now();
  switch (action.t) {
    case 'size':
      if (!isHost || state.phase === 'playing' || action.n < GSB_MIN_PLAYERS || action.n > GSB_MAX_PLAYERS) break;
      next = { ...state, size: action.n };
      break;
    case 'fillAi':
      if (!isHost || state.phase === 'playing') break;
      next = { ...state, fillAi: action.on };
      break;
    case 'level':
      if (!isHost || state.phase === 'playing' || (action.level !== 'normal' && action.level !== 'hard')) break;
      next = { ...state, level: action.level };
      break;
    case 'start': {
      if (!isHost || state.phase === 'playing') break;
      const base = humansBack(state);
      if (state.phase === 'finished' && (state.solo || state.local)) { next = startRoom(state, false); break; }
      // A rematch keeps the people; AI seats are drawn again.
      const lobby: GsbRoom = state.phase === 'finished'
        ? { ...base, seats: [...base.seats.map((v, i) => (base.ai[i] ? null : v)), ...Array(GSB_MAX_PLAYERS).fill(null)].slice(0, GSB_MAX_PLAYERS), ai: Array(GSB_MAX_PLAYERS).fill(false) }
        : base;
      if ((!lobby.fillAi || gsbServerRoom(lobby)) && gsbPeople(lobby) < GSB_MIN_PLAYERS) break;
      next = startRoom(lobby, !!state.turnSec);
      break;
    }
    case 'place':
    case 'bet': {
      if (!g || state.phase !== 'playing') break;
      // Rooms: stones go to the server with the player's key, never through the room.
      if (action.t === 'place' && gsbServerRoom(state)) break;
      const who = actor(g);
      // Same device: whoever holds the phone acts for the seat whose turn it is.
      const s = state.local ? who : seat;
      if (s === null || s !== who || state.ai[s]) break;
      const a = toEngine(action, s);
      if (a) { const played = play(clearMiss(state, s), s, a); if (played) next = played; }
      break;
    }
    case 'ai': {
      if (!isHost || !g || state.phase !== 'playing' || now < state.holdUntil) break;
      const who = actor(g);
      if (who === null || !state.ai[who]) break;
      const persona = state.persona[who] ?? 'calc';
      const key = turnKey(g);
      if (state.think?.key !== key) {
        const ms = gsbThinkMs(persona, g.phase, gsbConfidence(g, who, state.level), state.v * 31 + who);
        next = { ...state, think: { key, seat: who, until: now + ms } };
        break;
      }
      if (now < state.think.until) break;
      const move = chooseGsbAction(g, who, state.level, persona, Math.random, !!state.solo);
      next = play(state, who, move) ?? play(state, who, gsbFallback(g, who));
      break;
    }
    case 'next': {
      if (!g || state.phase !== 'playing' || g.phase !== 'roundEnd') break;
      // The host moves on when the showdown has been seen; at this table (AI match, same device) the player may skip.
      const early = (state.solo || state.local) && now >= state.holdUntil - GSB_HOLD.showdown + 1800;
      if (!(isHost && (now >= state.holdUntil || early))) break;
      const game = apply(g, { type: 'next' });
      next = { ...withGame(state, game, GSB_HOLD.ante), last: state.last };
      break;
    }
    case 'timeout': {
      if (!isHost || !g || state.phase !== 'playing' || !state.turnSec || now < state.deadline) break;
      const who = actor(g);
      if (who === null || state.ai[who]) break;
      if (gsbServerRoom(state)) {
        // Rooms have no AI to take a seat. A late bet is a stay (a die when there is something to call); late stones
        // are put by the server (the host's relay asks for them), so nothing happens here in the place phase.
        if (g.phase !== 'betting') break;
        const lb = legalBet(g, who);
        next = play(state, who, lb?.canCheck ? { type: 'check', player: who } : { type: 'fold', player: who });
        break;
      }
      // Sitting out a turn hands the seat to the AI until the player says "rejoin".
      const taken = takeOver(state, who);
      const persona = state.persona[who] ?? 'calc';
      next = play(taken, who, chooseGsbAction(g, who, state.level, persona)) ?? play(taken, who, gsbFallback(g, who));
      break;
    }
    case 'deal': {
      if (!isHost || !gsbServerRoom(state) || state.phase !== 'playing' || state.game || state.srv?.match) break;
      const n = state.seats.length;
      const game = newGame(state.seats.map((x) => x?.name ?? '?'), undefined, Math.floor(Math.random() * n), true);
      next = withGame({ ...state, srv: { match: action.match } }, game, GSB_HOLD.ante);
      break;
    }
    case 'srvPlace': {
      if (!isHost || !g || !g.blind || state.phase !== 'playing' || actor(g) !== action.seat) break;
      next = play(clearMiss(state, action.seat), action.seat, { type: 'placeW', player: action.seat, weight: action.weight, stuck: action.stuck });
      break;
    }
    case 'srvReveal': {
      if (!isHost || !g || !g.blind || state.phase !== 'playing' || g.phase !== 'reveal') break;
      next = play(state, g.leader, { type: 'reveal', hands: action.hands, muck: action.muck });
      break;
    }
    case 'away':
      if (!isHost || gsbServerRoom(state) || state.phase !== 'playing' || seatDueForAway(state) !== action.seat) break;
      next = takeOver(state, action.seat);
      break;
    case 'rejoin':
      if (seat === null || gsbServerRoom(state) || state.phase !== 'playing') break;
      next = giveBack(state, seat);
      break;
  }
  return next ? bump(next) : null;
}

/** Host-run steps: away seats to the AI, AI moves (after their think time), the next round after a showdown. */
export function gsbAutoAction(state: GsbRoom): GsbRoomAction | null {
  if (state.phase !== 'playing' || !state.game) return null;
  if (!state.local && !gsbServerRoom(state)) { const gone = seatDueForAway(state); if (gone !== null) return { t: 'away', seat: gone }; }
  if (Date.now() < state.holdUntil) return null;
  if (state.game.phase === 'roundEnd') return { t: 'next' };
  const who = actor(state.game);
  return who !== null && state.ai[who] ? { t: 'ai' } : null;
}

/** Whose move it is, as seats. */
export const gsbWaitingOn = (state: GsbRoom): number[] => { const who = state.game ? actor(state.game) : null; return who === null ? [] : [who]; };

/** Guests see no pouch and no unshown hand (the game is opened up once it is over). */
export function redactGsbRoom(state: GsbRoom): GsbRoom {
  const g = state.game;
  // A blind game has nothing to hide (the stones are on the server).
  if (!g || g.blind || state.phase === 'finished' || g.phase === 'gameOver') return state;
  return { ...state, game: { ...g, players: g.players.map((p) => ({ ...p, stones: { ...ZERO }, placed: null })), handLog: g.handLog.map((row) => row.map(() => null)) } };
}

type GsbSecret = { stones: Stones; placed: Stones | null; log: (Stones | null)[] };
export const gsbRoomSecret = (state: GsbRoom, seat: number): GsbSecret | null => {
  const g = state.game;
  const p = g?.players[seat];
  // A blind game has no secret in it: the seat reads its own stones from the server.
  return g && p && !g.blind ? { stones: p.stones, placed: p.placed, log: g.handLog.map((row) => row[seat] ?? null) } : null;
};
export function withGsbRoomSecret(state: GsbRoom, secret: unknown, seat: number): GsbRoom {
  const g = state.game;
  const s = secret as GsbSecret | null;
  if (!g || !s || !g.players[seat] || state.phase === 'finished') return state;
  return {
    ...state,
    game: {
      ...g,
      players: g.players.map((p, i) => (i === seat ? { ...p, stones: s.stones, placed: s.placed } : p)),
      handLog: g.handLog.map((row, r) => row.map((h, i) => (i === seat ? s.log[r] ?? null : h))),
    },
  };
}
