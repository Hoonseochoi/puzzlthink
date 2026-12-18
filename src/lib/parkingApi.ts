// 주차장 뺏기: calls to the server (parking_* in supabase/migrations/20271228100000_parking.sql) and the practice
// progress kept in this browser. The server replays every run itself; the page only sends the move log.
import type { Level, Step } from './parking';
import { getSupabase } from './supabase';

export type ParkDay = {
  day: string; today: boolean; board: string; min: number; level: Level;
  holder: string | null; holderMoves: number | null; holderMs: number | null; holderAt: string | null;
  locked: boolean; lockedAt: string | null; attempts: number; clears: number; takeovers: number;
  replay: boolean; mine: boolean; myBest: number | null; myClears: number;
};
export type ParkOutcome = {
  ok: true; moves: number; min: number; ms: number; won: boolean; stolen: boolean; rival: string | null; locked: boolean; atMin: boolean;
  flag: 'fast' | 'rate' | null; late: boolean; rank: number | null; lots: number; total: number; view: ParkDay;
} | { ok: false; why: string };
export type ParkSteps = { board: string; steps: Step[]; moves: number; nickname: string };
export type ParkDayRow = { day: string; level: Level; min_moves: number; holder: string | null; holder_moves: number | null; locked: boolean; clears: number; takeovers: number; my_best: number | null; mine: boolean };
export type ParkRankRow = { rank: number; nickname: string; lots: number; locks: number; is_me: boolean; prev_rank: number | null };
export type ParkMe = { rank: number; lots: number; locks: number; total: number };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

export const parkToday = (day?: string) => rpc<ParkDay>('parking_today', day ? { p_day: day } : {});
export const parkStart = () => rpc<{ run: string; view: ParkDay }>('parking_start');
export const parkFinish = (run: string, steps: Step[]) => rpc<ParkOutcome>('parking_finish', { p_run: run, p_steps: steps });
export const parkSteps = (day: string, mine = false) => rpc<ParkSteps>('parking_steps', { p_day: day, p_mine: mine });
export const parkDays = (limit = 30) => rpc<ParkDayRow[]>('parking_days_list', { p_limit: limit });
export const parkRanking = (limit = 20) => rpc<ParkRankRow[]>('parking_ranking', { p_limit: limit });
export async function parkMe(): Promise<ParkMe | null> {
  const r = await rpc<ParkMe[]>('parking_me');
  return r.data?.[0] ?? null;
}
export const countParkPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'parking', p_mode: 'solo' }).then(() => {}, () => {}); };

// ─── practice (this browser only) ───────────────────────────────────────────────────────────────────────────────

export type PracticeBoard = { board: string; min: number };
export type PracticeSet = Record<Level, PracticeBoard[]>;
let practice: Promise<PracticeSet> | null = null;
/** The practice boards (src/lib/parkingPractice.json, built by scripts/parking/pool.ts), loaded on first use. */
export const loadPractice = () => (practice ??= import('./parkingPractice.json').then((m) => m.default as unknown as PracticeSet));

const STARS_KEY = 'puzzlthink_parking_stars';
/** Best stars per practice board ('level:index' → 1–3). */
export function readStars(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(STARS_KEY) ?? '{}') as Record<string, number>; } catch { return {}; }
}
export function saveStars(key: string, stars: number) {
  try {
    const all = readStars();
    if ((all[key] ?? 0) >= stars) return;
    all[key] = stars;
    localStorage.setItem(STARS_KEY, JSON.stringify(all));
  } catch { /* optional */ }
}

/** "12/18 (금)" style label of a KST day string. */
export function dayLabel(day: string, en: boolean) {
  const d = new Date(`${day}T00:00:00Z`);
  const wd = (en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['일', '월', '화', '수', '목', '금', '토'])[d.getUTCDay()];
  return en ? `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${wd})` : `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${wd})`;
}

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
