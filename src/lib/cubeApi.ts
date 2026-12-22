// 퍼즐띵크 큐브: calls to the server (cube_* in supabase/migrations/20280101000800_puzzle_cube.sql) and what this browser
// keeps. The server deals the numbered cube, stamps the clock and replays every turn; the page only sends the turns.
import { getSupabase } from './supabase';
import type { DesignId } from './cube/designs';

export type CubeRow = { rank: number; name: string | null; stone: string | null; ms: number; no: number; turns?: number | null; solves?: number; me: boolean };
export type CubeRunRow = { no: number; ms: number | null; turns: number | null; at: string; ended: 'solved' | 'bad' | 'giveup' | 'left' | 'slow'; flag: boolean };
/** The 3-day period, its ranking and what the caller holds (cube_lobby). Times are epoch ms, days KST. */
export type CubeLobby = {
  period: number; starts: string; ends: string; closesAt: number; now: number; ready: boolean; cubes: number;
  ranking: CubeRow[]; players: number; me: { rank: number; ms: number; no: number; turns: number; solves: number } | null;
  last: CubeRow[]; designs: DesignId[]; best: { ms: number; no: number } | null; solved: number; runs: CubeRunRow[];
};
export type CubeStart = { id: string; no: number; state: string; lookMs: number; error?: undefined } | { error: 'cooldown' | 'day_limit'; wait?: number };
export type CubeOutcome = {
  ok: true; no: number; ms: number; turns: number; flag: boolean; period: number; prevMs: number | null; best: boolean; rank: number | null; prevRank: number | null;
  players: number; recordMs: number | null; recordBy: string | null; record: boolean; badges: string[];
} | { ok: false; why: string };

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
