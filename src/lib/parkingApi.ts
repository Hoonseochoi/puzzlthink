// 오늘의 주차장: calls to the server (parking_* in supabase/migrations/20271228100000_parking.sql) and the practice
// progress kept in this browser. The server replays every run itself; the page only sends the move log.
import type { Level, LotLevel, Step } from './parking';
import { getSupabase } from './supabase';

/** A lot as the server shows it (parking_lot_view). A hidden stage (hell) shows as plain hard until it has an owner. */
export type ParkLot = {
  id: number; board: string; min: number; level: LotLevel; day: string; hell: boolean; points: number;
  holder: string | null; stone: string | null; holderMoves: number | null; holderMs: number | null; holderAt: string | null;
  locked: boolean; lockedAt: string | null; attempts: number; clears: number; takeovers: number;
  mine: boolean; claimed: boolean; myClaim: boolean; expiresAt: string | null; replay: boolean; myBest: number | null;
};
/** New lots left today (of 30), and how many of those are hidden stages (of 3). */
export type ParkLeft = { all: number; hell: number };
export type ParkRun = { ok: true; run: string; kind: 'claim' | 'steal' | 'play'; lot: ParkLot; left: ParkLeft; now: string };
export type ParkNew = ParkRun | { ok: false; why: 'sold_out' | 'claim_open'; lot?: ParkLot; left: ParkLeft };
export type ParkOutcome = {
  ok: true; kind: 'claim' | 'steal' | 'play'; moves: number; min: number; ms: number; won: boolean; stolen: boolean; rival: string | null;
  locked: boolean; atMin: boolean; flag: 'fast' | 'rate' | null; expired: boolean; hell: boolean; points: number; badges: string[];
  rank: number | null; prevRank: number | null; myPoints: number; lots: number; total: number; lot: ParkLot;
} | { ok: false; why: string };
export type ParkLost = { lot: number; at: string; moves: number; taker: string; points: number; level: LotLevel };
export type ParkLobby = {
  left: ParkLeft; now: string; claim: ParkLot | null;
  me: { rank: number; points: number; lots: number; locks: number; hells: number } | null; players: number;
  counts: Record<ParkFilter, number>; hells: { lot: number; holder: string }[];
  lost: ParkLost[]; pick: ParkLot | null;
};
export type ParkFilter = 'all' | 'free' | 'mine' | 'steal' | 'hell';
export type ParkEvent = { kind: 'claim' | 'steal' | 'lock' | 'hell'; at: string; moves: number | null; who: string | null; rival: string | null };
export type ParkSteps = { board: string; steps: Step[]; moves: number; nickname: string };
export type ParkRankRow = { rank: number; nickname: string; stone: string | null; points: number; lots: number; locks: number; hells: number; is_me: boolean; prev_rank: number | null };
export type ParkHellRow = { lot: number; nickname: string; stone: string | null; moves: number; at: string; stolen: boolean };
export type ParkMe = { rank: number; points: number; lots: number; locks: number; hells: number; total: number };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

export const parkLobby = () => rpc<ParkLobby>('parking_lobby');
export const parkList = (filter: ParkFilter, level: LotLevel | null = null, limit = 60, offset = 0) =>
  rpc<{ total: number; lots: ParkLot[] }>('parking_lots_list', { p_filter: filter, p_level: level, p_limit: limit, p_offset: offset });
export const parkLot = (id: number) => rpc<{ lot: ParkLot; events: ParkEvent[] } | null>('parking_lot', { p_lot: id });
/** 새로운 맵: one of today's new lots (maybe a hidden stage), held for you for 30 minutes. */
export const parkNew = () => rpc<ParkNew>('parking_new');
/** Claims a free lot from the list (30 minutes). */
export const parkClaim = (id: number) => rpc<ParkNew>('parking_claim', { p_lot: id });
/** A run on a lot someone owns (or a retry of your claim). */
export const parkStart = (id: number) => rpc<ParkRun>('parking_start', { p_lot: id });
export const parkDrop = () => rpc<{ ok: boolean; left: ParkLeft }>('parking_drop');
export const parkFinish = (run: string, steps: Step[]) => rpc<ParkOutcome>('parking_finish', { p_run: run, p_steps: steps });
export const parkSteps = (id: number, mine = false) => rpc<ParkSteps>('parking_steps', { p_lot: id, p_mine: mine });
export const parkRanking = (limit = 20) => rpc<ParkRankRow[]>('parking_ranking', { p_limit: limit });
export const parkHells = (limit = 30) => rpc<ParkHellRow[]>('parking_hells', { p_limit: limit });
export async function parkMe(): Promise<ParkMe | null> {
  const r = await rpc<ParkMe[]>('parking_me');
  return r.data?.[0] ?? null;
}
// ─── 솔로 챌린지 (members; supabase/migrations/20271231160000_parking_solo_challenge.sql) ─────────────────────────────────────────

/** The caller's solo challenge record: boards cleared at the fewest (mins), cleared at all, rank (null until one min). */
export type SoloStand = { mins: number; clears: number; rank: number | null; players: number; total: number; next: number | null };
/** One board of the numbered list: its fewest moves and the caller's best (null if not cleared). */
export type SoloCell = { no: number; min: number; best: number | null };
export type SoloRun = { ok: true; run: string; no: number; board: string; min: number; best: number | null; total: number; now: string };
export type SoloOutcome = ({
  ok: true; no: number; moves: number; min: number; ms: number; flag: 'fast' | 'rate' | 'below_min' | null; atMin: boolean; prevBest: number | null;
  best: number | null; improved: boolean; newMin: boolean; prevMins: number; prevRank: number | null;
} & SoloStand) | { ok: false; why: string };
export type SoloRankRow = { rank: number; nickname: string; stone: string | null; mins: number; clears: number; is_me: boolean };

export const SOLO_PAGE = 100;
export const soloList = (offset: number, limit = SOLO_PAGE) => rpc<{ total: number; boards: SoloCell[] }>('parking_solo_list', { p_offset: offset, p_limit: limit });
export const soloMe = () => rpc<SoloStand | null>('parking_solo_me');
export const soloStart = (no: number) => rpc<SoloRun>('parking_solo_start', { p_no: no });
export const soloFinish = (run: string, steps: Step[]) => rpc<SoloOutcome>('parking_solo_finish', { p_run: run, p_steps: steps });
export const soloRanking = (limit = 10) => rpc<SoloRankRow[]>('parking_solo_ranking', { p_limit: limit });

export const countParkPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'parking', p_mode: 'solo' }).then(() => {}, () => {}); };

// ─── 솔로 모드 practice boards (this browser only) ───────────────────────────────────────────────────────────────────────────────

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

/** "12/18 14:05" style label of a time, in KST. */
export function whenLabel(at: string) {
  const d = new Date(new Date(at).getTime() + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
