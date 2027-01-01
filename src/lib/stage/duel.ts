// 퍼즐스테이지 1:1 대결: the room (who picked what, who is ready, how it ended) and the sums of the tug bar. No songs and no DOM in
// here, so the home page's list of friend rooms does not carry the charts.
//
// Both play the same chart at the same time. While playing, each browser tells the other its score directly
// (src/components/puzzleStage/useDuelLive.ts); the room only learns the result of each, once. Leaving loses.
import { type BaseRoom, type Peer, bump, newSid, syncSeats } from '../room';
import { FEVER_BARS, FEVER_COMBO, GRADES, scoreOf, type Grade, type Judge, type Tally } from './play';

export const DUEL_CHANNEL = 'puzzle-stage-room', DUEL_HOST = 'puzzle-stage', DUEL_STORAGE = 'puzzlthink_stage_duel';
/** From both ready to the first moment of the song, ms: VS, 3, 2, 1. */
export const COUNTDOWN_MS = 4200;
/** After the song, this long for a result that is late on the line. */
const GRACE_MS = 9000;
const DIFFS = ['easy', 'normal', 'hard'] as const;
type Diff = (typeof DIFFS)[number];

export type DuelOut = { score: number; /** 0…1 */ acc: number; grade: Grade; combo: number; tally: Tally };
/** 'left': walked out of the song. */
export type DuelEnd = DuelOut | 'left';
/** `ids`: who sat in seat 0 and 1; `win`: the seat that won, null = a draw. */
export type DuelLast = { sid: string; duel: string; song: string; diff: Diff; ids: string[]; names: string[]; ends: DuelEnd[]; win: number | null };
export type DuelRoom = BaseRoom & {
  phase: 'lobby' | 'playing' | 'finished';
  song: string; diff: Diff;
  /** client ids */ ready: string[]; away: string[];
  /** the same id on the server (stage_duels) */ duel: string;
  /** the host's clock */ startAt: number;
  ends: (DuelEnd | null)[];
  /** games won in this room by client id, and how many were drawn */ wins: Record<string, number>; draws: number;
  last: DuelLast | null;
  /** the two who played the last one */ pair: string[];
};
export type DuelAction =
  | { t: 'pick'; song: string; diff: Diff }
  /** `secs`: how long the song is. Ready for this song at this difficulty, and for no other. */
  | { t: 'ready'; on: boolean; song: string; diff: Diff; secs: number }
  | { t: 'done'; sid: string; out: DuelOut }
  | { t: 'quit'; sid: string }
  | { t: 'timeout' };

export const isSongId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v);
const isDiff = (v: unknown): v is Diff => DIFFS.includes(v as Diff);

export const createDuelRoom = (host: Peer, song: string, diff: Diff): DuelRoom => ({
  sid: newSid(), v: 1, seats: [{ id: host.id, name: host.name }, null], phase: 'lobby', deadline: 0,
  song, diff, ready: [], away: [], duel: '', startAt: 0, ends: [null, null], wins: {}, draws: 0, last: null, pair: [],
});

const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(0, Math.round(v))) : 0);
function cleanOut(raw: unknown): DuelOut | null {
  const o = raw as DuelOut | null;
  if (!o || typeof o.score !== 'number' || typeof o.acc !== 'number' || !GRADES.includes(o.grade)) return null;
  const n = (j: Judge) => whole(o.tally?.[j], 9999);
  return { score: whole(o.score, 1e8), acc: Math.min(1, Math.max(0, o.acc)) || 0, grade: o.grade, combo: whole(o.combo, 9999), tally: { perfect: n('perfect'), great: n('great'), good: n('good'), miss: n('miss') } };
}

/** The seat that won, null for a draw. Whoever left has lost. */
export function winnerOf(ends: readonly (DuelEnd | null)[]): number | null {
  const [a, b] = ends.map((e) => (e && e !== 'left' ? e.score : -1));
  return a === b ? null : a > b ? 0 : 1;
}

function finish(s: DuelRoom): DuelRoom {
  const ends = s.ends.map((e): DuelEnd => e ?? 'left'), next = { ...s, phase: 'lobby' as const, deadline: 0, ready: [], away: [], ends: [null, null] };
  if (ends.every((e) => e === 'left')) return next; // nobody finished: as if it had not been played
  const win = winnerOf(ends), ids = s.seats.map((x) => x?.id ?? ''), winner = win === null ? '' : ids[win];
  return {
    ...next, phase: 'finished', wins: winner ? { ...s.wins, [winner]: (s.wins[winner] ?? 0) + 1 } : s.wins, draws: s.draws + (win === null ? 1 : 0),
    last: { sid: s.sid, duel: s.duel, song: s.song, diff: s.diff, ids, names: s.seats.map((x) => x?.name ?? ''), ends, win },
  };
}
/** Over as soon as both are in, or one is and the other is not here any more. */
const settle = (s: DuelRoom) => {
  const open = s.ends.flatMap((e, i) => (e ? [] : [i])), gone = (i: number) => s.away.includes(s.seats[i]?.id ?? '');
  return open.every((i) => gone(i)) ? finish(s) : s;
};

export function reduceDuelRoom(s: DuelRoom, a: DuelAction, seat: number | null, isHost: boolean): DuelRoom | null {
  if (a.t === 'timeout') return isHost && s.phase === 'playing' && Date.now() >= s.deadline ? bump(finish(s)) : null;
  const me = seat === null ? null : s.seats[seat];
  if (!me || seat === null) return null;
  if (a.t === 'pick') {
    if (s.phase === 'playing' || !isSongId(a.song) || !isDiff(a.diff) || (a.song === s.song && a.diff === s.diff)) return null;
    return bump<DuelRoom>({ ...s, phase: 'lobby', song: a.song, diff: a.diff, ready: [] });
  }
  if (a.t === 'ready') {
    if (s.phase === 'playing' || a.song !== s.song || a.diff !== s.diff) return null;
    const ready = [...s.ready.filter((id) => id !== me.id), ...(a.on ? [me.id] : [])];
    if (!s.seats.every((x) => x && ready.includes(x.id))) return bump<DuelRoom>({ ...s, phase: 'lobby', ready });
    const startAt = Date.now() + COUNTDOWN_MS, secs = Math.min(600, Math.max(10, Number(a.secs) || 0));
    return bump<DuelRoom>({ ...s, sid: newSid(), phase: 'playing', ready: [], away: [], ends: [null, null], duel: crypto.randomUUID(), pair: s.seats.map((x) => x!.id), startAt, deadline: startAt + secs * 1000 + GRACE_MS });
  }
  if (s.phase !== 'playing' || a.sid !== s.sid || s.ends[seat]) return null;
  const end = a.t === 'quit' ? 'left' : cleanOut(a.out);
  return end ? bump(settle({ ...s, ends: s.ends.map((e, i) => (i === seat ? end : e)) })) : null;
}

export function syncDuelSeats(s: DuelRoom, peers: Peer[]): DuelRoom {
  if (s.phase === 'playing') {
    const here = new Set(peers.map((p) => p.id)), away = s.seats.flatMap((x) => (x && !here.has(x.id) ? [x.id] : []));
    return away.join() === s.away.join() ? s : bump(settle({ ...s, away }));
  }
  // The result stays up when the friend leaves; the seats are free again all the same.
  const next = syncSeats({ ...s, phase: 'lobby' }, peers);
  if (next.seats === s.seats) return s;
  const ids = next.seats.flatMap((x) => (x ? [x.id] : []));
  const other = ids.length === 2 && s.pair.length === 2 && !ids.every((id) => s.pair.includes(id)); // another friend: the count starts again
  return { ...next, phase: other ? 'lobby' : s.phase, ready: s.ready.filter((id) => ids.includes(id)), ...(other ? { wins: {}, draws: 0, last: null, pair: [] } : {}) };
}

// ------------------------------------------------------------------ the tug bar
/** What one browser tells the other, a few times a second. */
export type DuelTick = { /** score */ s: number; /** combo */ c: number; /** in a fever */ f: boolean; /** judged so far */ n: number; /** last judgement */ j: Judge | null; /** accuracy, 0…1 */ a: number };
export function cleanTick(raw: unknown): DuelTick | null {
  const r = raw as DuelTick | null;
  if (!r || typeof r.s !== 'number' || typeof r.c !== 'number') return null;
  return { s: whole(r.s, 1e8), c: whole(r.c, 9999), f: r.f === true, n: whole(r.n, 9999), j: r.j && ['perfect', 'great', 'good', 'miss'].includes(r.j) ? r.j : null, a: Math.min(1, Math.max(0, Number(r.a) || 0)) };
}

/** How much of the bar is mine, 0.05…0.95. By how far apart we are next to what we have, so a lead shows at the start and at the end alike;
 *  `full` (the most the song gives) keeps the first few notes from throwing it about. */
export function shareOf(me: number, them: number, full: number): number {
  const d = (me - them) / (Math.max(me, them) * 0.5 + full * 0.03 || 1);
  return Math.min(0.95, Math.max(0.05, 0.5 + 0.5 * Math.tanh(2.2 * d)));
}
/** How fast the bar gives way, per second. Quicker when the one who pushes is in a fever. */
export const PUSH = 2.4, PUSH_FEVER = 7.5;
/** `dt` seconds later. */
export function pushed(now: number, goal: number, dt: number, mine: boolean, theirs: boolean): number {
  const k = (goal > now ? mine : theirs) ? PUSH_FEVER : PUSH;
  return now + (goal - now) * (1 - Math.exp(-k * Math.min(0.25, Math.max(0, dt))));
}
/** The most a chart can give: every stone PERFECT, in one combo. `times`: when each judgement falls, seconds. */
export function fullScore(times: readonly number[], barSec: number): number {
  let sum = 0, until = -Infinity;
  [...times].sort((a, b) => a - b).forEach((t, i) => { const combo = i + 1; if (combo % FEVER_COMBO === 0 && t >= until) until = t + FEVER_BARS * barSec; sum += scoreOf('perfect', combo, t < until); });
  return sum;
}
