// 마슈 · 노노그램 challenge, the 슬리더링크 way: 새로운 맵 (clear a fresh board to own it) and 맵 뺏기 (beat its holder's
// time to take it over). The server hands out the board, times the run and replays the move log before a clear counts.
import { keepaliveRpc } from './keepaliveRpc';
import type { LogicGameId } from './logicPuzzles';
import { STEAL_LIST_SIZE } from './myMaps';
import { getSupabase } from './supabase';

export { watchToken } from './keepaliveRpc';
import type { LogicTrace } from './logicTrace';

export type LogicRun = { run: string; board: string; seed: number; size: number; limit_ms?: number; holder?: string };
export type LogicFinish = { ok: boolean; ms: number; rank: number | null; total: number | null; maps: number | null; flagged?: boolean; flag?: string | null; rival?: string | null; board?: string };
export type LogicRankRow = { rank: number; nickname: string; maps: number; best_ms: number; is_me: boolean; board: string | null; board_ms: number | null; tried: boolean; prev_rank: number | null };
export type LogicBoardRow = { id: string; holder: string; holder_ms: number; first_name: string; attempts: number; takeovers: number; published_at: string; tried: boolean; mine: boolean };
/** One change: [cell or edge index, value, ms since the run started]. */
export type LogicStep = [number, number, number];

async function call<T>(name: string, args: Record<string, unknown>): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.rpc(name, args);
  return { data: error ? null : (data as T), error: error ? error.message : null };
}

export const startNewMap = (game: LogicGameId) => call<LogicRun>('logic_start_new', { p_game: game });
export const startBeatMap = (board: string) => call<LogicRun>('logic_start_beat', { p_board: board });
/**
 * `steps` null = gave up or time up. `away`: no longer read by the server (leaving the board pauses the run, 12/04).
 * `trace`: the input trace kept with the run for review (see logicTrace.ts). If the call with it fails for any reason
 * but the run being gone (a lost connection, a payload refused), the run is sent again without the trace, still with
 * the page's clock: without it the server counts every second since the page's last call as board time (logic_contact)
 * and judges the run by its own clock alone, which can turn a 맵 뺏기 clear in the last seconds into a time-out (12/14).
 * `unsure`: the first call failed and the second found the run already finished, so the first one most likely reached the
 * server and its answer was lost on the way back: the page cannot tell the result (it is in the records).
 */
export async function finishMap(run: string, steps: LogicStep[] | null, away: [number, number][] = [], trace?: LogicTrace | null, clock?: number): Promise<{ data: LogicFinish | null; error: string | null; unsure?: boolean }> {
  const base = { p_run: run, p_steps: steps, p_away: away, ...(clock !== undefined ? { p_clock: Math.round(clock) } : {}) };
  const res = await call<LogicFinish>('logic_finish', trace ? { ...base, p_trace: trace.steps, p_signals: trace.signals } : base);
  if (!res.error || res.error === 'offline' || res.error.includes('not_found')) return res;
  const again = await call<LogicFinish>('logic_finish', base);
  return again.error?.includes('not_found') ? { ...again, unsure: true } : again;
}
/** A run to carry on: `elapsed` = ms the board has been open (pauses left out), `steps` = the moves saved at the last pause. */
export type LogicSaved = LogicRun & { game: LogicGameId; kind: 'new' | 'beat'; elapsed: number; paused: boolean; steps?: LogicStep[]; moves?: number };
/**
 * Leaving the board: the run's clock stops on the server and the moves so far are kept with it, so the run can be
 * carried on later (here or on another device). Sent as a keepalive request the moment the page hides, and as a normal
 * request too (logic_pause is idempotent). A save too big for keepalive stops the clock that way and leaves the moves
 * to the normal request.
 */
export function pauseMap(run: string, steps: LogicStep[] | null, clock: number) {
  const c = Math.round(clock);
  keepaliveRpc('logic_pause', { p_run: run, p_steps: steps, p_clock: c }, { p_run: run, p_steps: null, p_clock: c });
  return call<{ ok: boolean; elapsed: number }>('logic_pause', { p_run: run, p_steps: steps, p_clock: c });
}
/**
 * Back on the board: the clock runs again. Returns the run with its saved moves. `clock`: this page's board clock
 * (the server settles the time away with it, see logic_contact); none when the page has no clock for the run.
 */
export const resumeMap = (run: string, clock?: number) => call<LogicSaved>('logic_resume', { p_run: run, ...(clock !== undefined ? { p_clock: Math.round(clock) } : {}) });
/** Heartbeat while the board is on screen (every BEAT_MS): keeps the server's time in step with the page's. */
export const beatMap = (run: string, clock: number) => call<{ ok: boolean; elapsed: number }>('logic_beat', { p_run: run, p_clock: Math.round(clock) });
export const BEAT_MS = 20_000;
/** My paused run of this game, if any (not resumed by this). */
export const fetchLogicSaved = (game: LogicGameId) => call<LogicSaved | null>('logic_current', { p_game: game });
export const fetchLogicRanking = (game: LogicGameId, limit = 10) => call<LogicRankRow[]>('logic_ranking', { p_game: game, p_limit: limit });
export const fetchLogicMe = async (game: LogicGameId) => {
  const res = await call<{ rank: number; maps: number; total: number }[]>('logic_me', { p_game: game });
  return { data: res.data?.[0] ?? null, error: res.error };
};
/** 블록쌓기: fastest counted clear per player for one mode (기본 'blockstack' = two boards, 유리 'blockglass'). */
export type BlockTimeRow = { rank: number; nickname: string; ms: number; is_me: boolean; played_at: string };
export const fetchBlockTimes = (game: LogicGameId, limit = 10) => call<BlockTimeRow[]>('blockstack_times', { p_game: game, p_limit: limit });
/** 맵 뺏기: the longest records first, 30 at most; signed in, only maps I can still challenge. */
export const fetchLogicBoards = (game: LogicGameId, limit = STEAL_LIST_SIZE) => call<LogicBoardRow[]>('logic_boards_list', { p_game: game, p_limit: limit });
export const fetchLogicBoard = async (game: LogicGameId, id: string) => {
  const res = await call<LogicBoardRow[]>('logic_boards_list', { p_game: game, p_limit: 1, p_board: id });
  return { data: res.data?.[0] ?? null, error: res.error };
};
/** One clear in a board's life: the first (NEW) and every takeover after, oldest first. */
export type LogicHistoryRow = { nth: number; kind: 'new' | 'beat'; nickname: string; ms: number; at: string; is_me: boolean };
export const fetchLogicHistory = (id: string) => call<LogicHistoryRow[]>('logic_history', { p_id: id });
