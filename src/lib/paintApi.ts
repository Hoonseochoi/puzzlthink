// Paint it: calls to the server (paint_* in supabase/migrations/20280101014500_paint_it.sql) and what this
// browser keeps (practice bests, the tutorial seen, where the painter stood on the star road). The server stamps each run's start
// when its map is first shown, replays the push list itself and keeps the time; the page only sends the pushes.
import type { Board, Dir } from './paint/engine';
import { getSupabase } from './supabase';

export type PaintLevel = 'hard' | 'galaxy';
export type PaintFlag = 'fast' | 'rate' | 'clock' | null;
export type MyRun = { state: 'open' | 'done'; startedAt: number; ms: number | null; pushes: number | null; score: number | null; flag: PaintFlag; counted: boolean; took: boolean };
/** A challenge map as the server shows it (never its board). */
export type PaintMap = {
  id: number; day: string; slot: number; level: PaintLevel; points: number; target: number; w: number; h: number;
  holder: string | null; stone: string | null; holderScore: number | null; holderMs: number | null; holderPushes: number | null; holderAt: string | null;
  attempts: number; clears: number; takeovers: number; mine: boolean; my: MyRun | null;
};
export type PaintRankRow = { rank: number; nickname: string; stone: string | null; points: number; maps: number; galaxy: number; me: boolean };
export type PaintLobby = {
  day: string; today: string; open: boolean; opensOn: string | null; closed: boolean; closesAt: number; now: number;
  maps: PaintMap[]; me: { rank: number | null; points: number; maps: number; galaxy: number } | null; players: number; graceMin: number;
  ranking: PaintRankRow[]; winner: { day: string; nickname: string; stone: string | null; points: number } | null; cleared: number;
};
export type PaintDay = { day: string; maps: number; held: number; mine: number; done: number };
export type PaintOutcome = {
  ok: true; ms: number; pushes: number; target: number; score: number; counted: boolean; won: boolean; stolen: boolean; rival: string | null;
  prevScore: number | null; flag: PaintFlag; points: number; badges: string[]; rank: number | null; prevRank: number | null; myPoints: number;
  players: number; day: string; map?: PaintMap;
} | { ok: false; why: string };
export type PaintRun = {
  id: string; map: PaintMap; board: Board; target: number; startedAt: number; now: number; over: boolean; outcome: PaintOutcome | null;
};
export type PracticeLevel = 'easy' | 'normal' | 'hard' | 'galaxy';
export const PRACTICE_LEVELS: PracticeLevel[] = ['easy', 'normal', 'hard', 'galaxy'];
export type PaintEvent = { kind: 'claim' | 'steal'; at: string; score: number | null; who: string | null; rival: string | null };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

export const paintLobby = (day?: string | null) => rpc<PaintLobby>('paint_lobby', day ? { p_day: day } : {});
export const paintDays = () => rpc<PaintDay[]>('paint_days', { p_limit: 60 });
export const paintStart = (map: number) => rpc<PaintRun>('paint_start', { p_map: map });
export const paintFinish = (run: string, steps: { d: Dir; t: number }[]) => rpc<PaintOutcome>('paint_finish', { p_run: run, p_steps: steps.map((s) => [s.d, s.t]) });
export const paintMapInfo = (map: number) => rpc<{ map: PaintMap; events: PaintEvent[] } | null>('paint_map', { p_map: map });
export const countPaintPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'paint_it', p_mode: 'solo' }).then(() => {}, () => {}); };

const BEST_KEY = 'puzzlthink_paint_best';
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
export const TUTORIAL_KEY = 'puzzlthink_paint_tutorial';
export const ROUTE_KEY = 'puzzlthink_paint_route';

/** "1:23.4" */
export function fmtMs(ms: number) {
  const t = Math.max(0, Math.round(ms / 100)), m = Math.floor(t / 600), s = Math.floor((t % 600) / 10), d = t % 10;
  return `${m}:${String(s).padStart(2, '0')}.${d}`;
}
/** "12/25" from "2026-12-25" */
export const dayLabel = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
