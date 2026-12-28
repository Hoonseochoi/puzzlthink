// 퍼즐스테이지의 순위: calls to stage_* (supabase/migrations/20280101005100_stage_rank.sql). Nothing here is called while RANK_ON is off.
// A ticket is given when a song starts, to guests as well; at the end it counts as one play. A member's run is sent whole with it;
// the server scores it again and says how it stands.
import { getSupabase } from './supabase';
import type { SongPlays } from './stage/popular';
import { chartData, type Proof } from './stage/rank';
import type { Diff, Song } from './stage/songs';

/** How the run just sent stands. `ranked` false = kept, but not in the ranking. `best`: it is my best one here. `rewards`: opened by it just now (skin:…, icon:…). */
export type StageTold = { ranked: boolean; score: number; /** 0.01 % */ acc: number; rank: number | null; players: number; best: boolean; /** places gained, null for my first */ up: number | null; /** points to the one above */ gap: number | null; /** 종합, for 어려움 */ overall: { rank: number; players: number } | null; rewards: string[] };
type Who = { rank: number; name: string; stone: string | null; me: boolean };
export type StageRow = Who & { score: number; acc: number; /** no miss */ full: boolean };
/** 종합: the best 어려움 score of every album, added up. */
export type StageTotalRow = Who & { score: number; albums: number };
export type StageBoard<R> = { open: boolean; players: number; ranking: R[]; me: R | null };
/** `mine`: my best 어려움 score of each album */
export type StageTotalBoard = StageBoard<StageTotalRow> & { mine: Record<string, number> };

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'network' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message || 'network' } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}
const FINAL = /rate|sign_in|permission denied|JWT|not_found|closed|chart|late|bad:/;
/** Asks again on a bad line. Safe: a run that was already taken in only says again how it stands. */
async function insist<T>(name: string, args: Record<string, unknown>, waits: number[]): Promise<T | null> {
  for (const wait of waits) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    const r = await rpc<T>(name, args);
    if (r.data || FINAL.test(r.error ?? '')) return r.data;
  }
  return null;
}

/** The song starts now. Null: this run cannot be counted or ranked. Asked twice at most, as the server measures how long the song took. */
export const stageStart = (song: Song, diff: Diff) => insist<string>('stage_start', { p_song: song.id, p_diff: diff, p_ver: chartData(song, diff).ver }, [0, 300]);
/** Played to the end: one play for the 인기차트. */
export const stageDone = (ticket: string) => rpc<null>('stage_done', { p_ticket: ticket });
export const stageFinish = (run: string, p: Proof) => insist<StageTold>('stage_finish', { p_run: run, p_hits: p.hits, p_keys: p.keys, p_pauses: p.pauses }, [0, 400, 1000, 2200, 4000]);
export const stageBoard = (song: Song, diff: Diff) => insist<StageBoard<StageRow>>('stage_board', { p_song: song.id, p_diff: diff }, [0, 500]);
export const stageTotal = () => insist<StageTotalBoard>('stage_total', {}, [0, 500]);
export const stagePopular = () => insist<{ week: string; songs: SongPlays[] }>('stage_popular', {}, [0, 500]);
