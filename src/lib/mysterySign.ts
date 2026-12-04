// 미스터리 사인: the calls to the server, which alone knows the rules (msn_* in
// supabase/migrations/20271220000000_mystery_sign.sql). The rule set itself is private and is not in this repository:
// until it is installed, msn_ready() is false and the page says the game is being prepared.
//
// Challenge: a run of 50 calls. A call gives one hint (the player's number in front or behind, a random 1–99 on the
// other side); a wrong answer or a skip costs a call too. Score = problems solved (ties: fewer wrong answers, then who
// finished first). No time limit: a run waits on the server, and a signed-in player's run carries over to any device.
// Rooms (src/lib/mysterySignRoom.ts) get their problems and hints from msn_match_*.
import { getSupabase } from './supabase';

export const MSN_CALLS = 50;
export const MSN_MAX_NUMBER = 999_999;
/** The random partner number in the challenge is 1..99. */
export const MSN_PARTNER_MAX = 99;
export const MSN_MAX_HINTS = 16;

export type MsnLevel = 1 | 2 | 3;
/** One hint: x ★ y = c. `me`: which side was the player's own number (challenge). null = hidden by SECRET (rooms). */
export type MsnHint = { x: number | null; y: number | null; c: string; me?: 'x' | 'y' };
export type MsnProblem = { a: number; b: number; level: MsnLevel };
/** A problem being played (challenge). */
export type MsnCurrent = MsnProblem & { hints: MsnHint[]; wrongs: string[] };
/** A finished problem: with its answer, never its rule. `open`: the one left when the run ended. */
export type MsnDone = MsnCurrent & { answer: string; solved: boolean; open?: boolean };
export type MsnLast = { t: 'hint'; x: number; y: number; c: string } | { t: 'right'; answer: string } | { t: 'wrong'; guess: string } | { t: 'skip'; answer: string } | null;
export type MsnRun = {
  id: string; over: boolean; calls: number; maxCalls: number; solved: number; wrong: number; skipped: number; no: number;
  startedAt: number; endedAt: number | null; cur: MsnCurrent | null; done: MsnDone[]; last: MsnLast; recorded: boolean;
  error?: string; resumed?: boolean;
};

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

const RUN_KEY = 'puzzlthink_msn_run';
const KEY_KEY = 'puzzlthink_msn_key';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* optional */ } };

/** This browser's key: a signed-out player acts on their run with it. */
function browserKey() {
  let key = read(KEY_KEY);
  if (!key) { key = crypto.randomUUID(); write(KEY_KEY, key); }
  return key;
}

/** Whether the rules are installed on the server (null: could not tell, e.g. offline). */
export async function msnReady(): Promise<boolean | null> {
  const { data, error } = await rpc<boolean>('msn_ready');
  return error ? null : !!data;
}

/** The run this browser left unfinished, if any (to carry on after a reload). */
export const savedRunId = () => read(RUN_KEY);
export const forgetRun = () => write(RUN_KEY, null);

const settle = (res: Rpc<MsnRun>): MsnRun | { error: string } => {
  if (res.error || !res.data) return { error: res.error ?? 'network' };
  if (res.data.id) write(RUN_KEY, res.data.over ? null : res.data.id);
  if (!res.data.id && res.data.error) return { error: res.data.error };
  return res.data;
};

/** The signed-in player's run in progress, on any device (null: none, or signed out). */
export async function msnCurrent(): Promise<MsnRun | null> {
  const { data } = await rpc<MsnRun | null>('msn_current');
  return data && data.id ? data : null;
}
export const msnStart = async () => settle(await rpc<MsnRun>('msn_start', { p_key: browserKey() }));
export const msnView = async (run: string) => settle(await rpc<MsnRun>('msn_view', { p_run: run, p_key: browserKey() }));
export const msnCall = async (run: string, n: number, front: boolean) =>
  settle(await rpc<MsnRun>('msn_call', { p_run: run, p_n: n, p_front: front, p_key: browserKey() }));
export const msnGuess = async (run: string, answer: string) => settle(await rpc<MsnRun>('msn_guess', { p_run: run, p_answer: answer, p_key: browserKey() }));
export const msnSkip = async (run: string) => settle(await rpc<MsnRun>('msn_skip', { p_run: run, p_key: browserKey() }));
export const msnFinish = async (run: string) => settle(await rpc<MsnRun>('msn_finish', { p_run: run, p_key: browserKey() }));

// ---------------------------------------------------------------- rooms
export const msnMatchNew = (rounds: number, players: number) =>
  rpc<{ match?: string; problems?: MsnProblem[]; error?: string }>('msn_match_new', { p_rounds: rounds, p_players: players });
export const msnMatchHint = (match: string, round: number, x: number, y: number) =>
  rpc<{ c?: string; n?: number; error?: string }>('msn_match_hint', { p_match: match, p_round: round, p_x: x, p_y: y });
export const msnMatchCheck = (match: string, round: number, seat: number, guess: string) =>
  rpc<{ ok?: boolean; error?: string }>('msn_match_check', { p_match: match, p_round: round, p_seat: seat, p_guess: guess });
export const msnMatchChecks = (match: string, round: number) =>
  rpc<{ seat: number; at: number; ok: boolean }[]>('msn_match_checks', { p_match: match, p_round: round });
export const msnMatchClose = (match: string, round: number) => rpc<{ ok?: boolean }>('msn_match_close', { p_match: match, p_round: round });
export const msnMatchAnswers = (match: string) => rpc<(string | null)[]>('msn_match_answers', { p_match: match });

/** A typed number: digits only, 1..999999, no leading zero. */
export const validNumber = (text: string) => /^[1-9][0-9]{0,5}$/.test(text);
/** A typed answer: digits only (0 allowed), up to 24. */
export const validAnswer = (text: string) => /^[0-9]{1,24}$/.test(text);
/** Whether x ★ y would be the problem itself (both of its numbers in one hint), which the rules forbid. */
export const isProblemItself = (p: Pick<MsnProblem, 'a' | 'b'>, x: number, y: number) => (x === p.a && y === p.b) || (x === p.b && y === p.a);

// ---------------------------------------------------------------- 랭커들의 풀이
export type MsnTopProblem = { no: number; a: number; b: number; level: MsnLevel; answer: string; solved: boolean; open: boolean; hints: number; wrongs: number };
export type MsnTopRun = { rank: number; run: string; score: number; wrong: number; at: number; nickname: string | null; problems: MsnTopProblem[] };
export type MsnEvent = { seq: number; at: number; no: number; t: 'call' | 'right' | 'wrong' | 'skip' | 'end'; x: number | null; y: number | null; me: 'x' | 'y' | null; c: string | null; guess: string | null };
export type MsnReplay = { run: string; rank: number; score: number; wrong: number; nickname: string | null; problems: Omit<MsnTopProblem, 'hints' | 'wrongs'>[]; events: MsnEvent[] };

/** The top three runs of the challenge board with a per-puzzle summary (open to everyone, no rules). */
export async function msnTopRuns(): Promise<MsnTopRun[] | null> {
  const { data, error } = await rpc<MsnTopRun[]>('msn_top_runs', { p_limit: 3 });
  return error ? null : data ?? [];
}
/** One top-three run, step by step (null: not a current top-three run). */
export async function msnReplay(run: string): Promise<MsnReplay | null> {
  const { data } = await rpc<MsnReplay | null>('msn_replay', { p_run: run });
  return data && Array.isArray(data.events) ? data : null;
}
