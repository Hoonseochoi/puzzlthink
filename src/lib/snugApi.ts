// 퍼즐 스너그: calls to the server (snug_* in supabase/migrations/20280101000000_puzzle_snug.sql, days in …0200_puzzle_snug_days.sql) and what this browser
// keeps (practice bests, the tutorial seen). The server replays every challenge run itself; the page only sends the
// placement log.
import type { Step } from './snug';
import { getSupabase } from './supabase';

/** A challenge map as the server shows it (snug_map_view): never its board. A 블랙홀 shows as plain until owned. */
export type SnugMap = {
  id: number; day: string; slot: number; hole: boolean; points: number;
  holder: string | null; stone: string | null; holderMs: number | null; holderAt: string | null;
  attempts: number; clears: number; takeovers: number; mine: boolean; tried: boolean;
  myResult: 'clear' | 'fail' | 'open' | null; myMs: number | null; shape: string | null; outline: string | null; loose: number | null;
};
export type SnugRun = {
  id: string; map: SnugMap; kind: 'claim' | 'steal'; limitMs: number | null; board: string; pieces: string; shape: string; n: number;
  hole: boolean; startedAt: number; now: number; over: boolean; result: 'clear' | 'fail' | null; ended: string | null; ms: number;
  outcome: SnugOutcome | null; holder?: string | null;
};
export type SnugOutcome = {
  ok: true; kind: 'claim' | 'steal'; ms: number; won: boolean; stolen: boolean; rival: string | null; prevMs: number | null;
  flag: 'fast' | 'rate' | null; hole: boolean; points: number; badges: string[]; rank: number | null; prevRank: number | null;
  myPoints: number; maps: number; total: number; map?: SnugMap;
} | { ok: false; why: string };
export type SnugLost = { map: number; at: string; ms: number; taker: string; points: number; day: string; slot: number };
export type SnugLobby = {
  day: string; now: string; maps: SnugMap[]; free: number;
  me: { rank: number; points: number; maps: number; holes: number } | null; players: number;
  open: { run: string; map: number; startedAt: number } | null;
  holes: { map: number; slot: number; holder: string; ms: number }[]; lost: SnugLost[];
};
export type SnugFilter = 'steal' | 'free' | 'mine' | 'all';
/** A day that has maps (snug_days_index): 30 maps; free = no owner; mine = held by me; holes = 블랙홀 owned. */
export type SnugDay = { day: string; maps: number; free: number; mine: number; holes: number };
export type SnugDayMaps = { day: string; maps: SnugMap[]; free: number; mine: number; holes: SnugLobby['holes'] };
export type SnugEvent = { kind: 'claim' | 'steal'; at: string; ms: number | null; who: string | null; rival: string | null };
export type SnugRankRow = { rank: number; nickname: string; stone: string | null; points: number; maps: number; holes: number; best_ms: number | null; is_me: boolean; prev_rank: number | null };
export type PracticeLevel = 'intro' | 'easy' | 'normal' | 'hard';
export const PRACTICE_LEVELS: PracticeLevel[] = ['intro', 'easy', 'normal', 'hard'];
export type SnugPractice = { id: number; n: number; shape: string; level: PracticeLevel; board: string; pieces: string; answer: string };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

export const snugLobby = () => rpc<SnugLobby>('snug_lobby');
export const snugList = (filter: SnugFilter, offset = 0, limit = 40) => rpc<{ total: number; maps: SnugMap[] }>('snug_maps_list', { p_filter: filter, p_limit: limit, p_offset: offset });
export const snugDays = () => rpc<SnugDay[]>('snug_days_index', { p_limit: 120 });
export const snugDayMaps = (day: string) => rpc<SnugDayMaps>('snug_day_maps', { p_day: day });
export const snugMap = (id: number) => rpc<{ map: SnugMap; events: SnugEvent[] } | null>('snug_map', { p_map: id });
export const snugStart = (id: number) => rpc<SnugRun>('snug_start', { p_map: id });
export const snugCurrent = () => rpc<SnugRun | null>('snug_current');
export const snugGiveup = (run: string) => rpc<SnugRun>('snug_giveup', { p_run: run });
export const snugFinish = (run: string, steps: Step[]) => rpc<SnugOutcome>('snug_finish', { p_run: run, p_steps: steps });
export const snugRanking = (limit = 20) => rpc<SnugRankRow[]>('snug_ranking', { p_limit: limit });
export const snugPractice = (level: PracticeLevel) => rpc<SnugPractice>('snug_practice', { p_level: level });
export const countSnugPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'puzzle_snug', p_mode: 'solo' }).then(() => {}, () => {}); };

const BEST_KEY = 'puzzlthink_snug_best';
/** Best practice clear per level (ms), this browser only. */
export function readBest(): Partial<Record<PracticeLevel, number>> {
  try { return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as Partial<Record<PracticeLevel, number>>; } catch { return {}; }
}
export function saveBest(level: PracticeLevel, ms: number): boolean {
  try {
    const all = readBest();
    if (all[level] !== undefined && all[level]! <= ms) return false;
    all[level] = ms;
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}

export const TUTORIAL_KEY = 'puzzlthink_snug_tutorial';
export const EASY_KEY = 'puzzlthink_snug_easy';

/** "12/18 14:05" style label of a time, in KST. */
export function whenLabel(at: string) {
  const d = new Date(new Date(at).getTime() + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

// ── 대결 (friend / open rooms): snug_bt_* in supabase/migrations/20280101000100_puzzle_snug_battle.sql ──
export type BattleLevel = 'easy' | 'normal' | 'hard';
export const BATTLE_LEVELS: BattleLevel[] = ['easy', 'normal', 'hard'];
export type BattleSeat = { seat: number; name: string; filled: number; ms: number | null; gaveUp: boolean; flag: boolean; place: number | null; joined: boolean; at: number | null };
/** A battle as everyone sees it (snug_bt_view). `replay` only once it is over. Times are the server's epoch ms. */
export type BattleView = {
  id: string; level: BattleLevel; n: number; total: number; pieces: number; startsAt: number; endsAt: number; firstAt: number | null; now: number;
  over: boolean; winner: number | null; seats: BattleSeat[];
  replay: { board: string; pieces: string; logs: Record<string, Step[]> } | null;
};
export type BattleJoin = BattleView & { token: string; seat: number; board: string; pieces: string; steps: Step[] };
export type BattleStep = BattleView & { ok: boolean; why?: string; filled?: number; done?: boolean; flag?: string | null };
export const snugBtOpen = (room: string, sid: string, level: BattleLevel, names: string[]) =>
  rpc<BattleView>('snug_bt_open', { p_room: room, p_sid: sid, p_level: level, p_names: names });
export const snugBtJoin = (battle: string, seat: number, secret: string) => rpc<BattleJoin>('snug_bt_join', { p_battle: battle, p_seat: seat, p_secret: secret });
export const snugBtStep = (token: string, steps: Step[]) => rpc<BattleStep>('snug_bt_step', { p_token: token, p_steps: steps });
export const snugBtState = (battle: string) => rpc<BattleView>('snug_bt_state', { p_battle: battle });
export const snugBtGiveup = (token: string) => rpc<BattleView>('snug_bt_giveup', { p_token: token });
/** This browser's secret for its seat in a battle (made once, kept so a reload claims the same seat). */
export function battleSecret(battle: string): string {
  const key = `puzzlthink_snug_bt_${battle}`;
  try {
    let s = localStorage.getItem(key);
    if (!s) { s = crypto.randomUUID().replace(/-/g, ''); localStorage.setItem(key, s); }
    return s;
  } catch { return crypto.randomUUID().replace(/-/g, ''); }
}
