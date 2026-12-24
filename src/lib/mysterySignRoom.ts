// 미스터리 사인 friend / open room, 2–6 players. Seat 0 is the host, whose browser runs this reducer (useRealtimeRoom).
// The problems, hints and answer checks come from the server (msn_match_*, src/lib/mysterySign.ts): the host deals the
// match when it starts and asks for each hint; a buzzing player checks their own answer with the server and only says
// "I answered" here, which the host confirms against the server's list of checks. Nobody's browser ever sees a rule.
//
// A round: items (DOUBLE / SECRET / 무감점, each once a game) → steps of [pick → hint → buzz] until someone answers right
// or 16 hints are out. In a step every calling pair gives one hint: each of the two picks a number, one goes in front,
// the other behind. Pairs: an even count splits into pairs (round-robin over the rounds); three take turns two at a
// time (A·B → B·C → C·A); five are a pair and such a three. Front/back swap every step.
// Buzz: first press answers. Right +1 (DOUBLE +2), round over. Wrong −1 (무감점: 0) and out until the next hint.
import type { MsnLevel, MsnProblem } from './mysterySign';
import { MSN_MAX_HINTS, isProblemNumber, validNumber } from './mysterySign';
import { type BaseRoom, type Peer, type Seat, bump, newSid, syncSeats } from './room';

export const MSN_MAX_PLAYERS = 6;
export const MSN_MIN_PLAYERS = 2;
export const MSN_ROUND_OPTIONS = [3, 5, 7, 11] as const;
export const MSN_BUZZ_OPTIONS = [20, 40, 60] as const; // seconds of buzz time after each hint (the original: 60)
export const PICK_SEC = 20;
export const ANSWER_SEC = 20;
export const ITEMS_SEC = 12;
export const JUDGE_MS = 8_000;
export const REVEAL_MS = 5_000;
/** After a wrong answer the others get at least this long to buzz. */
export const BUZZ_RESUME_MS = 10_000;

export type MsnItem = 'double' | 'secret' | 'safe';
export const MSN_ITEMS: MsnItem[] = ['double', 'secret', 'safe'];
export type MsnItems = Record<MsnItem, boolean>;
const noItems = (): MsnItems => ({ double: false, secret: false, safe: false });

/** A hint of the room: x ★ y = c, called by `by` = [front seat, back seat]. `hide`: the side SECRET hides from the others. */
export type MsnRoomHint = { x: number | null; y: number | null; c: string; by: [number, number]; step: number; hide?: ('x' | 'y')[] };
export type MsnRoundLog = {
  a: number; b: number; level: MsnLevel; hints: MsnRoomHint[]; solvedBy: number | null;
  wrong: number[]; on: MsnItems[]; points: number[];
};
export type MsnFlash = { t: 'right' | 'wrong'; seat: number; delta: number; at: number } | null;

export type MsnRoom = BaseRoom & {
  phase: 'lobby' | 'deal' | 'items' | 'pick' | 'fetch' | 'buzz' | 'answer' | 'judge' | 'reveal' | 'finished';
  rounds: (typeof MSN_ROUND_OPTIONS)[number];
  buzzSec: (typeof MSN_BUZZ_OPTIONS)[number];
  players: number[];
  match: string;
  problems: MsnProblem[];
  index: number; // round, 0-based
  step: number; // hint step in this round, 0-based
  hints: MsnRoomHint[]; // this round
  at?: number; // the server's own count of this round's hints: more than hints.length when a reply got lost on the way
  callers: [number, number][]; // this step's [front, back] pairs
  picks: (number | null)[]; // by seat, this step (0 = picked, for guests)
  buzzer: number | null;
  out: number[]; // wrong on this step: no more buzzing until the next hint
  passed: number[]; // asked for the next hint
  buzzLeft: number; // ms of buzz time left when an answer interrupted it
  phaseEnd: number;
  scores: number[];
  base: number[]; // scores when this round began
  used: MsnItems[]; // by seat, this game
  on: MsnItems[]; // by seat, this round
  ready: number[];
  secretDone: number[]; // seats whose SECRET already hid a number this round
  solvedBy: number | null;
  wrong: number[]; // this round, in order
  log: MsnRoundLog[];
  answers: (string | null)[];
  flash: MsnFlash;
  notice: 'not_ready' | 'offline' | null; // why the last start went back to the lobby
};

export type MsnRoomAction =
  | { t: 'config'; rounds?: number; buzzSec?: number }
  | { t: 'start' }
  | { t: 'dealt'; match: string; problems: MsnProblem[] }
  | { t: 'abort'; reason: 'not_ready' | 'offline' }
  | { t: 'item'; item: MsnItem; on: boolean }
  | { t: 'ready' }
  | { t: 'pick'; n: number }
  | { t: 'hints'; list: { x: number; y: number; c: string; by: [number, number] }[]; at?: number }
  | { t: 'settle'; seat: number | null }
  | { t: 'buzz' }
  | { t: 'pass' }
  | { t: 'answered' }
  | { t: 'verdict'; ok: boolean }
  | { t: 'answers'; list: (string | null)[] }
  | { t: 'timeout' };

const blank = <T,>(make: () => T) => Array.from({ length: MSN_MAX_PLAYERS }, make);

export function createMsnRoom(host: Peer): MsnRoom {
  return {
    sid: newSid(), v: 1, seats: [{ id: host.id, name: host.name }, ...Array(MSN_MAX_PLAYERS - 1).fill(null)] as Seat[],
    phase: 'lobby', deadline: 0, rounds: 5, buzzSec: 60, players: [], match: '', problems: [], index: 0, step: 0, hints: [],
    callers: [], picks: blank(() => null), buzzer: null, out: [], passed: [], buzzLeft: 0, phaseEnd: 0,
    scores: blank(() => 0), base: blank(() => 0), used: blank(noItems), on: blank(noItems), ready: [], secretDone: [], solvedBy: null, wrong: [],
    log: [], answers: [], flash: null, notice: null,
  };
}

export const syncMsnSeats = (state: MsnRoom, peers: Peer[]) => syncSeats(state, peers);

/** The groups that call hints in round `round`: pairs, and for an odd count one group of three. */
export function groupsFor(players: number[], round: number): number[][] {
  const n = players.length;
  if (n < 2) return [];
  if (n % 2 === 0) {   // round-robin (circle method): a different pairing every round
    const [fixed, ...rest] = players;
    const r = round % (n - 1);
    const rot = [fixed, ...rest.slice(r), ...rest.slice(0, r)];
    return Array.from({ length: n / 2 }, (_, i) => [rot[i], rot[n - 1 - i]]);
  }
  const r = round % n;
  const rot = [...players.slice(r), ...players.slice(0, r)];
  return n === 3 ? [rot] : [[rot[0], rot[1]], rot.slice(2)];
}

/** This step's [front, back] callers: pairs swap sides every step; a three goes A·B → B·C → C·A. */
export function callersFor(players: number[], round: number, step: number): [number, number][] {
  return groupsFor(players, round).map((g) => {
    if (g.length === 2) return ((step + round) % 2 === 0 ? [g[0], g[1]] : [g[1], g[0]]) as [number, number];
    const k = (step + round) % 3;
    return [g[k], g[(k + 1) % 3]] as [number, number];
  });
}

/** Final order by points (ties keep seat order). */
export const msnRanking = (state: MsnRoom) => [...state.players].sort((a, b) => state.scores[b] - state.scores[a] || a - b);
export const problemOf = (state: MsnRoom) => state.problems[state.index] ?? null;
export const isCaller = (state: MsnRoom, seat: number | null) => seat !== null && state.callers.some((p) => p.includes(seat));
/** Whether this seat may buzz now. */
export const canBuzz = (state: MsnRoom, seat: number | null) =>
  seat !== null && state.phase === 'buzz' && state.players.includes(seat) && !state.out.includes(seat);
/** The seat's partner in this step and whether the seat is in front. */
export function pairOf(state: MsnRoom, seat: number | null): { partner: number; front: boolean } | null {
  if (seat === null) return null;
  const pair = state.callers.find((p) => p.includes(seat));
  return pair ? { partner: pair[0] === seat ? pair[1] : pair[0], front: pair[0] === seat } : null;
}
const anyItemsLeft = (state: MsnRoom) => state.players.some((s) => MSN_ITEMS.some((k) => !state.used[s][k]));

const timed = (state: MsnRoom, phase: MsnRoom['phase'], ms: number): MsnRoom => {
  const end = Date.now() + ms;
  return { ...state, phase, phaseEnd: end, deadline: end };
};

function beginStep(state: MsnRoom): MsnRoom {
  const left = MSN_MAX_HINTS - state.hints.length;
  const callers = callersFor(state.players, state.index, state.step).slice(0, Math.max(1, left));
  return timed({ ...state, callers, picks: blank(() => null), buzzer: null, out: [], passed: [] }, 'pick', PICK_SEC * 1000);
}

function beginRound(state: MsnRoom, index: number): MsnRoom {
  const next: MsnRoom = {
    ...state, index, step: 0, hints: [], at: 0, callers: [], picks: blank(() => null), buzzer: null, out: [], passed: [],
    on: blank(noItems), ready: [], secretDone: [], solvedBy: null, wrong: [], flash: null, base: [...state.scores],
  };
  return anyItemsLeft(next) ? timed(next, 'items', ITEMS_SEC * 1000) : beginStep(next);
}

function endRound(state: MsnRoom, solvedBy: number | null): MsnRoom {
  const p = problemOf(state)!;
  const entry: MsnRoundLog = {
    a: p.a, b: p.b, level: p.level, hints: state.hints, solvedBy, wrong: state.wrong, on: state.on,
    points: state.scores.map((n, i) => n - (state.base[i] ?? 0)),
  };
  return timed({ ...state, solvedBy, buzzer: null, log: [...state.log, entry] }, 'reveal', REVEAL_MS);
}

/** The buzz time is over (or everyone passed or is out): the next hint step, or the end of the round. */
const endBuzz = (state: MsnRoom): MsnRoom =>
  state.hints.length >= MSN_MAX_HINTS ? endRound(state, null) : beginStep({ ...state, step: state.step + 1 });

/** A random 1–99 number for a seat that did not pick: never one of the problem's own numbers. */
const randomPick = (p: MsnProblem) => {
  for (;;) {
    const n = 1 + Math.floor(Math.random() * 99);
    if (!isProblemNumber(p, n)) return n;
  }
};

function judge(state: MsnRoom, seat: number, ok: boolean): MsnRoom {
  const on = state.on[seat];
  const delta = ok ? (on.double ? 2 : 1) : on.safe ? 0 : -1;
  const scores = state.scores.map((n, i) => (i === seat ? n + delta : n));
  const flash: MsnFlash = { t: ok ? 'right' : 'wrong', seat, delta, at: Date.now() };
  if (ok) return endRound({ ...state, scores, flash }, seat);
  const after: MsnRoom = { ...state, scores, flash, buzzer: null, out: [...state.out, seat], wrong: [...state.wrong, seat] };
  const waiting = after.players.filter((s) => !after.out.includes(s) && !after.passed.includes(s));
  if (!waiting.length) return endBuzz(after);
  return timed(after, 'buzz', Math.max(state.buzzLeft, BUZZ_RESUME_MS));
}

/** The server gives no more hints for this round (it is closed, or 16 are out there) while the room still waits for one.
 *  Closed by a right answer: that player's answer got there, but the room timed it out as wrong. They get the round, and
 *  the points the timeout took are given back. Otherwise the round ends with nobody. */
function settle(state: MsnRoom, seat: number | null): MsnRoom {
  if (seat === null || !state.players.includes(seat)) return endRound(state, null);
  const i = state.wrong.lastIndexOf(seat);
  if (i < 0) return judge(state, seat, true);
  const back = state.on[seat].safe ? 0 : 1;
  return judge({ ...state, wrong: state.wrong.filter((_, k) => k !== i), scores: state.scores.map((n, k) => (k === seat ? n + back : n)) }, seat, true);
}

export function reduceMsnRoom(state: MsnRoom, action: MsnRoomAction, seat: number | null, isHost: boolean): MsnRoom | null {
  let next: MsnRoom | null = null;
  const now = Date.now();
  const playing = seat !== null && state.players.includes(seat);
  const busy = state.phase !== 'lobby' && state.phase !== 'finished';
  switch (action.t) {
    case 'config':
      if (!isHost || busy) break;
      next = {
        ...state,
        rounds: (MSN_ROUND_OPTIONS as readonly number[]).includes(action.rounds ?? -1) ? action.rounds as MsnRoom['rounds'] : state.rounds,
        buzzSec: (MSN_BUZZ_OPTIONS as readonly number[]).includes(action.buzzSec ?? -1) ? action.buzzSec as MsnRoom['buzzSec'] : state.buzzSec,
      };
      break;
    case 'start': {   // the host's browser then asks the server for the problems (msn_match_new) and sends 'dealt'
      const players = state.seats.flatMap((s, i) => (s ? [i] : []));
      if (!isHost || busy || players.length < MSN_MIN_PLAYERS) break;
      next = timed({
        ...state, sid: newSid(), players, match: '', problems: [], scores: blank(() => 0), base: blank(() => 0), used: blank(noItems),
        log: [], answers: [], flash: null, notice: null,
      }, 'deal', 20_000);
      break;
    }
    case 'dealt':
      if (!isHost || state.phase !== 'deal' || !action.match || !Array.isArray(action.problems) || action.problems.length !== state.rounds) break;
      next = beginRound({ ...state, match: action.match, problems: action.problems }, 0);
      break;
    case 'abort':
      if (!isHost || state.phase !== 'deal') break;
      next = { ...state, phase: 'lobby', deadline: 0, notice: action.reason === 'not_ready' ? 'not_ready' : 'offline' };
      break;
    case 'item': {
      if (!playing || state.phase !== 'items' || state.ready.includes(seat) || !MSN_ITEMS.includes(action.item) || state.used[seat][action.item]) break;
      next = { ...state, on: state.on.map((o, i) => (i === seat ? { ...o, [action.item]: !!action.on } : o)) };
      break;
    }
    case 'ready': {
      if (!playing || state.phase !== 'items' || state.ready.includes(seat)) break;
      const ready = [...state.ready, seat];
      next = { ...state, ready };
      if (state.players.every((s) => ready.includes(s))) next = startItems(next);
      break;
    }
    case 'pick': {
      const pair = pairOf(state, seat);
      const p = problemOf(state);
      if (!playing || state.phase !== 'pick' || !pair || !p || state.picks[seat] !== null) break;
      const n = Math.floor(Number(action.n));
      if (!validNumber(String(n)) || isProblemNumber(p, n)) break; // a number shown in the problem cannot be called
      const picks = state.picks.map((v, i) => (i === seat ? n : v));
      next = { ...state, picks };
      if (state.callers.every(([f, b]) => picks[f] !== null && picks[b] !== null)) next = timed(next, 'fetch', 15_000);
      break;
    }
    case 'hints': {
      if (!isHost || state.phase !== 'fetch' || !Array.isArray(action.list) || !action.list.length) break;
      const secretDone = [...state.secretDone];
      const added: MsnRoomHint[] = action.list.map((h) => {
        const hide: ('x' | 'y')[] = [];
        h.by.forEach((s, side) => {
          if (state.on[s]?.secret && !secretDone.includes(s)) { secretDone.push(s); hide.push(side === 0 ? 'x' : 'y'); }
        });
        return { x: h.x, y: h.y, c: String(h.c), by: h.by, step: state.step, ...(hide.length ? { hide } : {}) };
      });
      next = timed({ ...state, hints: [...state.hints, ...added].slice(0, MSN_MAX_HINTS), at: Math.max(action.at ?? 0, state.hints.length + added.length), secretDone, out: [], passed: [], flash: null }, 'buzz', state.buzzSec * 1000);
      break;
    }
    case 'settle':
      if (!isHost || state.phase !== 'fetch' || !problemOf(state)) break;
      next = settle(state, action.seat);
      break;
    case 'buzz':
      if (!canBuzz(state, seat)) break;
      next = { ...timed(state, 'answer', ANSWER_SEC * 1000), buzzer: seat, buzzLeft: Math.max(0, state.phaseEnd - now) };
      break;
    case 'pass': {
      if (!playing || state.phase !== 'buzz' || state.passed.includes(seat) || state.out.includes(seat)) break;
      const after = { ...state, passed: [...state.passed, seat] };
      next = state.players.every((s) => after.passed.includes(s) || after.out.includes(s)) ? endBuzz(after) : after;
      break;
    }
    case 'answered':
      if (state.phase !== 'answer' || seat !== state.buzzer) break;
      next = timed(state, 'judge', JUDGE_MS);
      break;
    case 'verdict':
      if (!isHost || state.phase !== 'judge' || state.buzzer === null) break;
      next = judge(state, state.buzzer, !!action.ok);
      break;
    case 'answers':
      if (!isHost || state.phase !== 'finished' || !Array.isArray(action.list)) break;
      next = { ...state, answers: action.list.map((a) => (a === null ? null : String(a))) };
      break;
    case 'timeout':
      if (!isHost || now < state.deadline) break;
      if (state.phase === 'deal') next = { ...state, phase: 'lobby', deadline: 0, notice: 'offline' };
      else if (state.phase === 'items') next = startItems(state);
      else if (state.phase === 'pick') {
        const p = problemOf(state)!;
        const picks = [...state.picks];
        for (const [f, b] of state.callers) {
          if (picks[f] === null) picks[f] = randomPick(p);
          if (picks[b] === null) picks[b] = randomPick(p);
        }
        next = timed({ ...state, picks }, 'fetch', 15_000);
      } else if (state.phase === 'buzz') next = endBuzz(state);
      // Out of time to answer: an answer sent at the last moment may already be with the server, so the host asks it first.
      else if (state.phase === 'answer' && state.buzzer !== null) next = timed(state, 'judge', JUDGE_MS);
      else if (state.phase === 'answer' || state.phase === 'judge') next = state.buzzer === null ? endBuzz(state) : judge(state, state.buzzer, false);
      else if (state.phase === 'reveal') next = state.index + 1 >= state.rounds ? { ...state, phase: 'finished', deadline: 0, flash: null } : beginRound(state, state.index + 1);
      else if (state.phase === 'fetch') next = { ...state, deadline: now + 15_000, phaseEnd: now + 15_000 }; // the host is still asking: wait on
      break;
  }
  return next ? bump(next) : null;
}

/** Items chosen: they count as used for the game, and the hint steps begin. */
function startItems(state: MsnRoom): MsnRoom {
  const used = state.used.map((u, i) => ({ double: u.double || state.on[i].double, secret: u.secret || state.on[i].secret, safe: u.safe || state.on[i].safe }));
  return beginStep({ ...state, used });
}

/** Guests see who picked, not what, and not the numbers SECRET hides (the host's copy holds them; the game end shows all). */
export function redactMsnRoom(state: MsnRoom): MsnRoom {
  if (state.phase === 'lobby' || state.phase === 'finished') return state;
  const hideHint = (h: MsnRoomHint): MsnRoomHint => (h.hide?.length ? { ...h, x: h.hide.includes('x') ? null : h.x, y: h.hide.includes('y') ? null : h.y } : h);
  return {
    ...state,
    picks: state.picks.map((v) => (v === null ? null : 0)),
    hints: state.hints.map(hideHint),
    log: state.log.map((l) => ({ ...l, hints: l.hints.map(hideHint) })),
  };
}

/** What the server needs for this step's hints: [front number, back number] per calling pair. A number shown in the
 *  problem is never allowed (the server refuses it too): such a pick is replaced by a random one. */
export function stepRequests(state: MsnRoom) {
  const p = problemOf(state);
  const fix = (n: number | null) => (p && (n === null || isProblemNumber(p, n)) ? randomPick(p) : n ?? 1);
  return state.callers.map(([f, b]) => ({ by: [f, b] as [number, number], x: fix(state.picks[f]), y: fix(state.picks[b]) }));
}
