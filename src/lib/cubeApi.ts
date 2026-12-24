// 퍼즐띵크 큐브: calls to the server (cube_* in supabase/migrations/20280101000800_puzzle_cube.sql and
// 20280101001200_daily_cube.sql) and what this browser keeps. The server deals the cube (today's cube, the same for
// everybody, or a numbered one before the daily cube starts), stamps the clock and replays every turn; the page only
// sends the turns.
import { getSupabase } from './supabase';
import type { DesignId } from './cube/designs';

/** A ranking row. `no` = the numbered cube (before the daily cube), `day` = the daily cube's day (KST, YYYY-MM-DD). */
export type CubeRow = { rank: number; name: string | null; stone: string | null; ms: number; no?: number | null; day?: string | null; turns?: number | null; solves?: number; me: boolean };
export type CubeRunRow = { no: number | null; day?: string | null; ms: number | null; turns: number | null; at: string; ended: 'solved' | 'bad' | 'giveup' | 'left' | 'slow'; flag: boolean };
/** 오늘의 큐브 in the lobby: off (with its first day, if set) or today's tries, 오늘 순위 and yesterday's top three. */
export type CubeDaily = { on: false; from: string | null } | {
  on: true; day: string; tries: number; left: number | null; open: boolean; nextAt: number;
  ranking: CubeRow[]; players: number; me: { rank: number; ms: number; turns: number } | null; best: { ms: number; turns: number } | null; yesterday: CubeRow[];
};
export type CubeToday = Extract<CubeDaily, { on: true }>;
/** The 3-day period, its ranking and what the caller holds (cube_lobby). Times are epoch ms, days KST. */
export type CubeLobby = {
  period: number; starts: string; ends: string; closesAt: number; now: number; ready: boolean; cubes: number;
  ranking: CubeRow[]; players: number; me: { rank: number; ms: number; no: number | null; day?: string | null; turns: number; solves: number } | null;
  last: CubeRow[]; designs: DesignId[]; best: { ms: number; no: number | null; day?: string | null } | null; solved: number; runs: CubeRunRow[];
  /** Missing on a server without the daily cube. */
  daily?: CubeDaily;
};
/** A daily start also says the day, the tries of a day and how many are left after this one; `resume` = an open try given back. */
export type CubeStart = { id: string; no: number | null; state: string; lookMs: number; day?: string; tries?: number; left?: number; resume?: boolean; error?: undefined }
  | { error: 'cooldown' | 'day_limit'; wait?: number; day?: string; tries?: number };
export type CubeOutcome = {
  ok: true; no: number | null; ms: number; turns: number; flag: boolean; period: number; prevMs: number | null; best: boolean; rank: number | null; prevRank: number | null;
  players: number; recordMs: number | null; recordBy: string | null; record: boolean; badges: string[];
  /** daily runs: the cube's day (`today` = still today), 오늘 순위 before and after, tries left */
  day?: string; today?: boolean; dayRank?: number | null; dayPrevRank?: number | null; dayPlayers?: number; dayPrevMs?: number | null; dayBest?: boolean; tries?: number; left?: number;
} | { ok: false; why: string; left?: number };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message || 'network' } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const cubeLobby = () => rpc<CubeLobby>('cube_lobby');
export const cubeStart = () => rpc<CubeStart>('cube_start');
export const cubeGiveup = (run: string) => rpc<{ ok: boolean }>('cube_giveup', { p_run: run });
export const cubeFinish = (run: string, steps: number[]) => rpc<CubeOutcome>('cube_finish', { p_run: run, p_steps: steps });
/** Today's cube again, for practice with no record: only once today's tries are used up. */
export const cubeDailyPractice = () => rpc<{ day: string; state: string; error?: undefined } | { error: 'off' | 'tries' }>('cube_daily_practice');
/** Tells the server the clock has started (`t0` = performance.now() then), again and again until it hears. */
export async function cubeGo(run: string, t0: number) {
  for (const wait of [0, 400, 1200, 3000, 6000]) {
    if (wait) await pause(wait);
    const r = await rpc<{ ok: boolean }>('cube_go', { p_run: run, p_ago: Math.max(0, Math.round(performance.now() - t0)) });
    if (!r.error) return;
  }
}
export const countCubePlay = () => { getSupabase()?.rpc('count_play', { p_game: 'puzzle_cube', p_mode: 'solo' }).then(() => {}, () => {}); };

// ── this browser ──
export const CUBE_TUTORIAL_KEY = 'puzzlthink_cube_tutorial';
const SET_KEY = 'puzzlthink_cube_set', BEST_KEY = 'puzzlthink_cube_best';
export type CubeSettings = { design: DesignId; marks: boolean; zones: boolean; sensitivity: number };
export const DEFAULT_SETTINGS: CubeSettings = { design: 'basic', marks: false, zones: false, sensitivity: 1 };
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? { ...d, ...JSON.parse(v) } : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* optional */ } };
export const readSettings = () => read(SET_KEY, DEFAULT_SETTINGS);
export const saveSettings = (s: CubeSettings) => write(SET_KEY, s);
/** Best practice solve of a full scramble without the guide, ms. */
export const readPracticeBest = () => read<{ ms: number | null }>(BEST_KEY, { ms: null }).ms;
export function savePracticeBest(ms: number) { const b = readPracticeBest(); if (b !== null && b <= ms) return false; write(BEST_KEY, { ms }); return true; }

export { fmtCube } from './cube/time';
