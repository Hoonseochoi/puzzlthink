// 3개의 문 (three_doors): the server plays every room (td_*, supabase/migrations/20271228110000_three_doors.sql).
// The 헬 door is drawn on the server when a door is picked, so this file only carries picks and results, plus the odds
// math the screens show. Every odds figure is exact: reaching room n+1 (n rooms passed) has probability (2/3)^n.
import { getSupabase } from './supabase';

export type TdEnd = 'hell' | 'left' | null;
export type TdRun = {
  run: string; rooms: number; over: boolean; end: TdEnd; ranked: boolean; recorded: boolean; gap: number;
  startedAt: number; reachedAt: number; today?: number; cap?: number;
};
/** badge: the icon this pick just earned and the player did not have (td-5 … td-20, td-curse; ranked runs only).
 *  curse / curseNeed / curseHave: on a ranked run that ended in room 1, the streak of first-door 헬 endings. */
export type TdPick = TdRun & { pass: boolean; door: number; hell: number; badge?: string | null; curse?: number; curseNeed?: number; curseHave?: boolean };
export type TdRankRow = { rank: number; rooms: number; at: number; nickname: string | null };
export type TdRanking = { rows: TdRankRow[]; total: number; me: { rank: number; rooms: number; at: number } | null };
export type TdMe = { best: number | null; today: number | null; rankAll: number | null; rankDay: number | null; runsToday: number; cap: number };
/** How a run ended, for the result screen. */
export type TdFinal = {
  run: string; rooms: number; ranked: boolean; recorded: boolean; picked: number; hell: number; bestBefore: number | null;
  /** The first-door streak toward 지옥의 네잎클로버, when this run ended in room 1. */
  curse?: { n: number; need: number; have: boolean; earned: boolean } | null;
};
export type TdCard = { rooms: number; end: TdEnd; at: number; nickname: string | null };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    if (error) return { data: null, error: error.message };
    const err = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : null;
    return err ? { data: data as T, error: err } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

const KEY_KEY = 'puzzlthink_td_key';
/** This browser's key: a signed-out player acts on their run with it. */
function browserKey(): string {
  try {
    let key = localStorage.getItem(KEY_KEY);
    if (!key) { key = crypto.randomUUID(); localStorage.setItem(KEY_KEY, key); }
    return key;
  } catch { return crypto.randomUUID(); }
}

export const tdStart = () => rpc<TdRun>('td_start', { p_key: browserKey() });
export const tdPick = (run: string, door: number) => rpc<TdPick & { wait?: number }>('td_pick', { p_run: run, p_door: door, p_key: browserKey() });
export const tdLeave = (run: string) => rpc<TdRun>('td_leave', { p_run: run, p_key: browserKey() });
export const tdRanking = (period: 'day' | 'all', limit = 20) => rpc<TdRanking>('td_ranking', { p_period: period, p_limit: limit });
export const tdMe = () => rpc<TdMe | null>('td_me');

// ─── odds ─── (pure math in ./threeDoorsOdds, shared with the 운과 확률 articles; TD_CURSE_STREAK and curseOneIn too)
export * from './threeDoorsOdds';
