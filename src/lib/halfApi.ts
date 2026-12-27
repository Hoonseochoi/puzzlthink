// 퍼즐하프: calls to the server (half_* in supabase/migrations/20280101003200_puzzle_half.sql) and what this browser keeps.
// The server hands out the day's shapes one at a time, cuts them with the same whole-number geometry (src/lib/half) and
// keeps the score; the page only sends the line.
import { getSupabase } from './supabase';
import type { Cut } from './half/geometry';

export type Level = 0 | 1 | 2 | 3;
/** A shape as the server or the practice list gives it. */
export type HalfShape = { idx: number; ko: string; en: string; level: Level; skin: string; rings: string; /** painted parts (shapeArt.ts readArt) */ art?: string | null };
/** A cut made. share = the left half's part and err = its distance from 50 %, in thousandths of a percent. */
export type HalfCut = { shape: HalfShape; cut: Cut; share: number; err: number; ms: number; exact: boolean };
export type HalfOutcome = { err: number; acc: number; ms: number; exact: number; flag: string | null; rank: number | null; players: number; prevAcc: number | null; avgs: (number | null)[] | null };
export type HalfRunView = { id: string; day: string; n: number; over: boolean; tol: number; closesAt: number; now: number; cuts: HalfCut[]; next: HalfShape | null; outcome: HalfOutcome | null };
export type HalfRow = { rank: number; name: string | null; stone: string | null; err: number; acc: number; ms: number; me: boolean; day?: string };
export type HalfLobby = {
  day: string; no: number | null; open: boolean; opensOn: string | null; tol: number; closesAt: number; now: number; names: Level[] | null;
  me: { n: number; over: boolean; err: number; acc: number | null; ms: number; rank: number | null } | null;
  late: { n: number; until: number } | null;
  players: number; ranking: HalfRow[]; yesterday: HalfRow[]; best: HalfRow[]; history: { day: string; acc: number; exact: number }[] | null; past: boolean;
};
export type HalfCutAnswer = { ok: true; idx: number; share: number; err: number; ms: number; exact: boolean; sum: number; badges: string[]; next: HalfShape | null; outcome: HalfOutcome | null } | { ok: false; why: string };

/** A neighbour in the solo ranking. */
export type HalfRival = { name: string; stone: string | null; cleared: number; acc: number };
/** 솔로: where I am, and the shape to cut now (idx = the number of the cut); null = no shape is left for now. */
export type HalfSolo = { total: number; cleared: number; cuts: number; acc: number | null; rank: number | null; /** an error up to this clears */ clear: number; tol: number; next: HalfShape | null;
  /** the one right above me; behind = the one right below, only while I am first */ ahead?: HalfRival | null; behind?: HalfRival | null };
export type HalfSoloAnswer = (HalfSolo & { ok: true; share: number; err: number; exact: boolean; cleared_now: boolean; badges?: string[] }) | { ok: false; why: string };
export type HalfSoloRow = { rank: number; name: string | null; stone: string | null; cleared: number; acc: number; me: boolean };
export type HalfSoloBoard = { open: boolean; total: number; players: number; clear: number; ranking: HalfSoloRow[]; me: { cleared: number; cuts: number; acc: number | null; rank: number | null } | null };

/** HELL: a shape as it is in the list (idx in a try = id). */
export type HalfHellShape = { id: number; ko: string; en: string; skin: string; rings: string; art: string | null };
/** Tries left today (null = signed out), when they come back, and for every shape I opened: cuts, best error, today's try. */
export type HalfHellState = { tries: number; tol: number; resets: number; now: number; left: number | null; mine: { id: number; n: number; best: number | null; today: 'open' | 'cut' | null }[] };
export type HalfHell = HalfHellState & { open: boolean; shapes: number };
export type HalfHellAnswer = (HalfHellState & { ok: true; share: number; err: number; exact: boolean; /** my best on this shape before */ was: number | null; badges: string[] }) | { ok: false; why: string };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message || 'network' } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}
const FINAL = /rate|sign_in|permission denied|JWT|not_found|not_ready|order|closed|cut/;

export const halfLobby = () => rpc<HalfLobby>('half_lobby');
let top3: Promise<HalfTop[]> | null = null;
export type HalfTop = { rank: number; name: string | null; stone: string | null; acc: number };
/** Today's first three, for the home banner (half_top3): asked once per page load, [] when nobody has finished or on a bad line. */
export const halfTop3 = () => (top3 ??= rpc<HalfTop[]>('half_top3').then((r) => (Array.isArray(r.data) ? r.data : [])));
/** Today's run (made by the first call), or `day` = yesterday's, still open for a few minutes after midnight. */
export const halfStart = (day?: string) => rpc<HalfRunView>('half_start', day ? { p_day: day } : {});
/** The shape is on the screen: its clock starts. */
export const halfShow = (run: string, idx: number) => { void rpc('half_show', { p_run: run, p_idx: idx }); };
/** Asks again and again on a bad line. For cuts: the server takes the same shape's cut only once. */
async function insist<T>(name: string, args: Record<string, unknown>): Promise<Rpc<T>> {
  let r: Rpc<T> = { data: null, error: 'network' };
  for (const wait of [0, 500, 1200, 2500]) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    r = await rpc<T>(name, args);
    if (r.data || FINAL.test(r.error ?? '')) break;
  }
  return r;
}
export const halfCut = (run: string, idx: number, cut: Cut, tool: 'swipe' | 'line') => insist<HalfCutAnswer>('half_cut', { p_run: run, p_idx: idx, p_cut: [...cut], p_tool: tool });
export const halfSoloBoard = () => rpc<HalfSoloBoard>('half_solo_board');
export const halfSoloStart = () => rpc<HalfSolo>('half_solo_start');
export const halfSoloCut = (no: number, cut: Cut, tool: 'swipe' | 'line') => insist<HalfSoloAnswer>('half_solo_cut', { p_no: no, p_cut: [...cut], p_tool: tool });
export const halfHell = () => rpc<HalfHell>('half_hell');
let hellShapes: Promise<HalfHellShape[]> | null = null;
/** The HELL shapes, asked for once per page load ([] on a bad line, and asked again the next time). */
export const halfHellList = () => (hellShapes ??= rpc<HalfHellShape[]>('half_hell_list').then((r) => { const all = Array.isArray(r.data) ? r.data : []; if (!all.length) hellShapes = null; return all; }));
/** Opens a HELL shape, turned by the server: this spends a try. The same shape on the same day gives the same try until it is cut. */
export const halfHellTake = (shape: number) => rpc<HalfHellState & { try: string; shape: HalfShape }>('half_hell_take', { p_shape: shape });
export const halfHellCut = (id: string, cut: Cut, tool: 'swipe' | 'line') => insist<HalfHellAnswer>('half_hell_cut', { p_try: id, p_cut: [...cut], p_tool: tool });
/** A day that is over, for a guest to try (yesterday's when no day is given); null before there is one. */
export const halfPast = (day?: string) => rpc<{ day: string; shapes: HalfShape[] } | null>('half_past', day ? { p_day: day } : {});
export const countHalfPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'puzzle_half', p_mode: 'solo' }).then(() => {}, () => {}); };

// ── this browser ──
const TOOL_KEY = 'puzzlthink_half_tool', SEEN_KEY = 'puzzlthink_half_seen', BEST_KEY = 'puzzlthink_half_practice';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };
export const readTool = (): 'swipe' | 'line' => (get(TOOL_KEY) === 'line' ? 'line' : 'swipe');
export const saveTool = (t: 'swipe' | 'line') => set(TOOL_KEY, t);
/** Whether the rules have been read once. */
export const rulesSeen = () => get(SEEN_KEY) === '1';
export const markRulesSeen = () => set(SEEN_KEY, '1');
/** Best practice error of each shape. */
export function readPractice(): Record<string, number> { try { const v = JSON.parse(get(BEST_KEY) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
export function savePractice(id: string, err: number): boolean { const all = readPractice(); if (all[id] !== undefined && all[id] <= err) return false; set(BEST_KEY, JSON.stringify({ ...all, [id]: err })); return true; }
