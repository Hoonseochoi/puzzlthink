// 산타의 빙판 배달: calls to the server (ice_* in supabase/migrations/20280101001300_ice_delivery.sql) and what this
// browser keeps (practice bests, the tutorial seen, where Santa stood on the route). The server stamps each run's start
// when its map is first shown, replays the push list itself and keeps the time; the page only sends the pushes.
import type { Board, Dir } from './ice/engine';
import { getSupabase } from './supabase';

export type IceLevel = 'hard' | 'space';
export type IceFlag = 'fast' | 'rate' | 'clock' | null;
export type MyRun = { state: 'open' | 'done'; startedAt: number; ms: number | null; pushes: number | null; score: number | null; flag: IceFlag; counted: boolean; took: boolean };
/** A challenge map as the server shows it (never its board). */
export type IceMap = {
  id: number; day: string; slot: number; level: IceLevel; points: number; target: number; w: number; h: number;
  holder: string | null; stone: string | null; holderScore: number | null; holderMs: number | null; holderPushes: number | null; holderAt: string | null;
  attempts: number; clears: number; takeovers: number; mine: boolean; my: MyRun | null;
};
export type IceRankRow = { rank: number; nickname: string; stone: string | null; points: number; maps: number; space: number; me: boolean };
export type IceLobby = {
  day: string; today: string; open: boolean; opensOn: string | null; closed: boolean; closesAt: number; now: number;
  maps: IceMap[]; me: { rank: number | null; points: number; maps: number; space: number } | null; players: number; graceMin: number;
  ranking: IceRankRow[]; winner: { day: string; nickname: string; stone: string | null; points: number } | null; cleared: number;
};
export type IceDay = { day: string; maps: number; held: number; mine: number; done: number };
export type IceOutcome = {
  ok: true; ms: number; pushes: number; target: number; score: number; counted: boolean; won: boolean; stolen: boolean; rival: string | null;
  prevScore: number | null; flag: IceFlag; points: number; badges: string[]; rank: number | null; prevRank: number | null; myPoints: number;
  players: number; day: string; map?: IceMap;
} | { ok: false; why: string };
export type IceRun = {
  id: string; map: IceMap; board: Board; target: number; startedAt: number; now: number; over: boolean; outcome: IceOutcome | null;
};
export type PracticeLevel = 'easy' | 'normal' | 'hard' | 'space';
export const PRACTICE_LEVELS: PracticeLevel[] = ['easy', 'normal', 'hard', 'space'];
export type IcePractice = { id: number; level: PracticeLevel; w: number; h: number; cells: string; start: number; target: number };
export type IceEvent = { kind: 'claim' | 'steal'; at: string; score: number | null; who: string | null; rival: string | null };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

export const iceLobby = (day?: string | null) => rpc<IceLobby>('ice_lobby', day ? { p_day: day } : {});
export const iceDays = () => rpc<IceDay[]>('ice_days', { p_limit: 60 });
export const iceStart = (map: number) => rpc<IceRun>('ice_start', { p_map: map });
export const iceFinish = (run: string, steps: { d: Dir; t: number }[]) => rpc<IceOutcome>('ice_finish', { p_run: run, p_steps: steps.map((s) => [s.d, s.t]) });
export const icePractice = (level: PracticeLevel) => rpc<IcePractice>('ice_practice', { p_level: level });
export const iceMapInfo = (map: number) => rpc<{ map: IceMap; events: IceEvent[] } | null>('ice_map', { p_map: map });
export const countIcePlay = () => { getSupabase()?.rpc('count_play', { p_game: 'ice_delivery', p_mode: 'solo' }).then(() => {}, () => {}); };

const BEST_KEY = 'puzzlthink_ice_best';
/** Best practice score per level (ms incl. penalties), this browser only. */
export function readBest(): Partial<Record<PracticeLevel, number>> {
  try { return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as Partial<Record<PracticeLevel, number>>; } catch { return {}; }
}
export function saveBest(level: PracticeLevel, score: number): boolean {
  try {
    const all = readBest();
    if (all[level] !== undefined && all[level]! <= score) return false;
    all[level] = score;
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}
export const TUTORIAL_KEY = 'puzzlthink_ice_tutorial';
export const ROUTE_KEY = 'puzzlthink_ice_route';

/** "1:23.4" */
export function fmtMs(ms: number) {
  const t = Math.max(0, Math.round(ms / 100)), m = Math.floor(t / 600), s = Math.floor((t % 600) / 10), d = t % 10;
  return `${m}:${String(s).padStart(2, '0')}.${d}`;
}
/** "12/25" from "2026-12-25" */
export const dayLabel = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
