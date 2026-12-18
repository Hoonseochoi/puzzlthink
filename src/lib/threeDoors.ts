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

/** 「지옥의 네잎클로버」 (td-curse): this many ranked runs in a row ending at the first door. Same as td_curse_streak() in
 *  supabase/migrations/20271229100000_three_doors_curse.sql — change both together. */
export const TD_CURSE_STREAK = 5;
/** 1 in this many: (1/3)^streak → 3^streak (243 at 5). */
export const curseOneIn = (streak = TD_CURSE_STREAK) => Math.pow(3, streak);

// ─── odds ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 1 in this many players get past n rooms: (3/2)^n. */
export const oneIn = (rooms: number) => Math.pow(1.5, rooms);
/** Share of players who get past n rooms, in %: 100·(2/3)^n. */
export const topPercent = (rooms: number) => 100 * Math.pow(2 / 3, rooms);
/** The longest run of heads in a row that is no rarer than n rooms: 2^k ≤ 1.5^n. */
export const coinStreak = (rooms: number) => Math.floor((rooms * Math.log(1.5)) / Math.log(2) + 1e-9);
/** Rooms needed to be at least as rare as 1 in `x`. */
export const roomsFor = (x: number) => Math.ceil(Math.log(x) / Math.log(1.5) - 1e-9);

const KO_UNITS: [number, string][] = [[1e12, '조'], [1e8, '억'], [1e4, '만']];
/** 1 in X, readable: "1.5", "7.6", "130", "3,325", "814만", "6.4억". */
export function fmtOneIn(x: number, en: boolean): string {
  if (x < 10) return x.toFixed(1).replace(/\.0$/, '');
  if (x < 100_000 || (en && x < 10_000_000)) return Math.round(x).toLocaleString('en-US');
  if (en) {
    const [d, s] = x >= 1e12 ? [1e12, 'T'] : x >= 1e9 ? [1e9, 'B'] : [1e6, 'M'];
    return `${(x / d).toFixed(x / d < 10 ? 1 : 0).replace(/\.0$/, '')}${s}`;
  }
  for (const [d, s] of KO_UNITS) if (x >= d) return `${(x / d).toFixed(x / d < 10 ? 1 : 0).replace(/\.0$/, '')}${s}`;
  return Math.round(x).toLocaleString('en-US');
}
/** "상위 0.77%" style, with two significant digits (down to 0.0000…). */
export function fmtPercent(p: number): string {
  if (p >= 10) return p.toFixed(0);
  if (p >= 1) return p.toFixed(1).replace(/\.0$/, '');
  return p.toPrecision(2).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * Everyday odds to compare a run with. All exact (combinatorics), except the lightning figure, which is the US
 * National Weather Service's figure for one year (2013–2022 deaths + injuries): 1 in 1,509,000.
 */
export type Milestone = { id: string; x: number; ko: string; en: string };
/** In order of rarity (ascending x): beaten() and nextGoal() rely on it. */
export const MILESTONES: readonly Milestone[] = [
  { id: 'die6', x: 6, ko: '주사위 한 번에 6', en: 'rolling a 6' },
  { id: 'dice66', x: 36, ko: '주사위 두 개 모두 6', en: 'double six with two dice' },
  { id: 'lotto5', x: 8_145_060 / 182_780, ko: '로또 5등 (3개 일치)', en: 'Korean Lotto 5th prize' },
  { id: 'birthday', x: 365, ko: '처음 본 사람 생일 맞히기', en: "guessing a stranger's birthday" },
  { id: 'fullHouse', x: 2_598_960 / 3_744, ko: '포커 첫 5장 풀하우스', en: 'a full house in your first five cards' },
  { id: 'lotto4', x: 8_145_060 / 11_115, ko: '로또 4등 (4개 일치)', en: 'Korean Lotto 4th prize' },
  { id: 'six4', x: 1_296, ko: '주사위 6 네 번 연속', en: 'four sixes in a row' },
  { id: 'quads', x: 2_598_960 / 624, ko: '포커 첫 5장 포카드', en: 'four of a kind in your first five cards' },
  { id: 'lotto3', x: 8_145_060 / 228, ko: '로또 3등 (5개 일치)', en: 'Korean Lotto 3rd prize' },
  { id: 'straightFlush', x: 2_598_960 / 36, ko: '포커 첫 5장 스트레이트 플러시', en: 'a straight flush in your first five cards' },
  { id: 'royal', x: 2_598_960 / 4, ko: '포커 첫 5장 로열 스트레이트 플러시', en: 'a royal flush in your first five cards' },
  { id: 'lotto2', x: 8_145_060 / 6, ko: '로또 2등 (5개 + 보너스)', en: 'Korean Lotto 2nd prize' },
  { id: 'lightning', x: 1_509_000, ko: '1년 안에 벼락 맞기 (미국 기상청 추정)', en: 'being struck by lightning this year (US NWS estimate)' },
  { id: 'pension1', x: 5_000_000, ko: '연금복권720+ 1등', en: 'Korean Pension Lottery 720+ 1st prize' },
  { id: 'lotto1', x: 8_145_060, ko: '로또 1등 (6개 일치)', en: 'Korean Lotto 1st prize (6 of 45)' },
  { id: 'lotto1x2', x: 8_145_060 * 8_145_060, ko: '로또 1등 2주 연속', en: 'Korean Lotto 1st prize two weeks running' },
];
/** The rarest milestone a run of n rooms beats (as rare or rarer), or null below the first one. */
export const beaten = (rooms: number) => [...MILESTONES].reverse().find((m) => oneIn(rooms) >= m.x - 1e-9) ?? null;
/** The next milestone and the rooms it takes. */
export function nextGoal(rooms: number): { m: Milestone; rooms: number } | null {
  const m = MILESTONES.find((x) => oneIn(rooms) < x.x - 1e-9);
  return m ? { m, rooms: roomsFor(m.x) } : null;
}
/** A milestone first passed on exactly this room count (for the in-run toast). */
export const passedAt = (rooms: number) => MILESTONES.filter((m) => roomsFor(m.x) === rooms);
