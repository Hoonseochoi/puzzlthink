// 슬리더링크 challenge: the server hands out the board (seed) and times the run, so records can't be typed in.
import { keepaliveRpc } from './keepaliveRpc';
import { STEAL_LIST_SIZE } from './myMaps';
import { getSupabase } from './supabase';

export { watchToken } from './keepaliveRpc';

export type SlitherRun = { run: string; challenge: string; seed: number; dots: number; limit_ms?: number; holder?: string };
/** `rank`/`total`/`maps`: my place by boards owned after a clear. */
export type FinishResult = { ok: boolean; ms: number; rank: number | null; total: number | null; maps?: number | null; flagged?: boolean; flag?: string | null; rival?: string | null; took_n?: number | null; lost_n?: number | null };
/** A player I have traded boards with: how often I took theirs, and they took mine. */
export type RivalRow = { nickname: string; took: number; lost: number; last_at: string };
/** One move for the server replay: edge changes, or a hint taken at (r, c). */
/** One move (`c`) or hint (`h`), with `t` = ms since the run started. */
export type ReplayStep = ({ c: [number, number][] } | { h: [number, number] }) & { t?: number };
/** Ranked by boards owned (맵 수집). `board`: one of their boards to try. */
export type RankRow = { rank: number; nickname: string; maps: number; is_me: boolean; board: string | null; board_ms: number | null; tried: boolean; prev_rank?: number | null };
export type BoardRow = { id: string; holder: string; holder_ms: number; first_name: string; attempts: number; takeovers: number; published_at: string; tried: boolean; mine?: boolean };

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.rpc(name, args);
  return { data: error ? null : (data as T), error: error ? error.message : null };
}

export const startNew = () => call<SlitherRun>('slither_start_new');
export const startBeat = (id: string) => call<SlitherRun>('slither_start_beat', { p_challenge: id });
/** A challenge hint costs one 경쟁전 piece, once per run: the server takes it before the hint is drawn. */
export const payHint = (run: string) => call<{ ok: boolean; error?: 'nopiece' | 'used'; pieces: number }>('slither_hint', { p_run: run });
/** My 피스 left in the running 경쟁전 week. */
export const fetchPieces = () => call<number>('my_pieces');
/** Spendable pieces (tokens + this week's pieces) and how many of them are tokens (spent first). */
export const fetchWallet = () => call<{ pieces: number; tokens: number }>('my_wallet');
/** Ends a run without a clear (give up, time up, leaving). */
export const finishRun = (run: string, cleared: boolean, hints: number) => call<FinishResult>('slither_finish', { p_run: run, p_cleared: cleared, p_hints: hints });
/** A clear: the server replays every move on its own copy of the board before it counts. */
export async function finishCleared(run: string, steps: ReplayStep[], clock?: number): Promise<{ data: FinishResult | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  // `clock`: the page's board clock at the clear; the server settles time away with it (slither_contact).
  const { data, error } = await supabase.functions.invoke('slither-finish', { body: { run, steps, ...(clock !== undefined ? { clock: Math.round(clock) } : {}) } });
  return { data: error ? null : (data as FinishResult), error: error ? error.message : null };
}
/**
 * The board of my unfinished run as numbers only (`clues` row by row, -1 for none). 대항전 runs get no seed, so the answer
 * never reaches the browser; the slither-finish Edge Function builds the board and sends this.
 */
export type RunBoard = { dots: number; clues: number[] };
export async function fetchRunBoard(run: string): Promise<{ data: RunBoard | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.functions.invoke('slither-finish', { body: { run, board: true } });
  const b = data as RunBoard | null;
  const ok = !error && b && Number.isInteger(b.dots) && Array.isArray(b.clues) && b.clues.length === (b.dots - 1) ** 2;
  return ok ? { data: b, error: null } : { data: null, error: error ? error.message : 'bad_board' };
}
/** A run to carry on: `elapsed` = ms the board has been open (pauses left out), `steps` = the moves saved at the last pause. */
export type SavedRun = SlitherRun & { kind: 'new' | 'beat' | 'region'; elapsed: number; paused: boolean; steps?: ReplayStep[]; moves?: number };

/**
 * Leaving the board: the run's clock stops on the server and the moves so far are kept with it.
 * Sent as a keepalive request the moment the page hides: a phone freezes or drops a normal request when the app goes to
 * the background, and then the server kept counting the time away (the clock on the board had stopped), so a clear
 * after a break looked like a long gap before the last move and was flagged (11/29). The normal request goes too (some
 * browsers refuse a keepalive request that needs a CORS preflight); slither_pause is idempotent, so two are harmless.
 * A save too big for keepalive stops the clock that way and leaves the moves to the normal request.
 * `keepalive` false: the normal request only (the page stays open, and one request keeps the order with what follows).
 * On a 대항전 run this reports a leave instead: the clock keeps running (rw_away).
 */
export function pauseRun(run: string, steps: ReplayStep[] | null, keepalive = true, clock?: number) {
  const c = clock !== undefined ? { p_clock: Math.round(clock) } : {};
  if (keepalive) keepaliveRpc('slither_pause', { p_run: run, p_steps: steps, ...c }, { p_run: run, p_steps: null, ...c });
  return call<{ ok: boolean; elapsed: number }>('slither_pause', { p_run: run, p_steps: steps, ...c });
}
/**
 * Back on the board: the clock runs again. Returns the run with its saved moves. `clock`: this page's board clock (the
 * server settles time away whose pause never reached it with it, see slither_contact); none when the page has none.
 */
export const resumeRun = (run: string, clock?: number) => call<SavedRun>('slither_resume', { p_run: run, ...(clock !== undefined ? { p_clock: Math.round(clock) } : {}) });
/** Heartbeat while the board is on screen (every BEAT_MS): keeps the server's time in step with the page's. */
export const beatRun = (run: string, clock: number) => call<{ ok: boolean; elapsed: number }>('slither_beat', { p_run: run, p_clock: Math.round(clock) });
export const BEAT_MS = 20_000;
/** My paused run, if any (not resumed by this). */
export const fetchSaved = () => call<SavedRun | null>('slither_current');
export const fetchRanking = (limit = 10) => call<RankRow[]>('slither_ranking', { p_limit: limit });
export const fetchRivals = (limit = 5) => call<RivalRow[]>('slither_rivals', { p_limit: limit });
export const fetchMe = () => call<{ rank: number; maps: number; total: number }[]>('slither_me');
export const fetchBoard = (id: string) => call<BoardRow[]>('slither_board', { p_id: id });
/** Link that opens one board ready to play ("○○님의 맵 해보기"). */
export const boardPath = (locale: string, id: string) => `/${locale}/slitherlink?mode=beat&board=${id}#play`;
/** One clear in a board's life: the first (NEW) and every takeover after, oldest first. */
export type HistoryRow = { nth: number; kind: 'new' | 'beat'; nickname: string; ms: number; at: string; is_me: boolean };
export const fetchHistory = (id: string) => call<HistoryRow[]>('slither_history', { p_id: id });
/** The longest records first, 30 at most; signed in, only boards I can still challenge. */
export const fetchBoards = (limit = STEAL_LIST_SIZE) => call<BoardRow[]>('slither_challenges_list', { p_limit: limit });

/** Counts a finished practice board (no record). */
export function countPractice() {
  getSupabase()?.rpc('count_play', { p_game: 'slitherlink', p_mode: 'solo' }).then(() => {});
}
