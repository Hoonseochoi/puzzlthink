// 퍼즐스테이지의 순위: calls to stage_* (supabase/migrations/20280101005100_stage_rank.sql). Nothing here is called while RANK_ON is off.
// A run is opened when its song starts and sent whole at the end; the server scores it again and says how it stands.
import { getSupabase } from './supabase';
import { chartData, type Proof } from './stage/rank';
import type { Grade } from './stage/play';
import type { Diff, Song } from './stage/songs';

/** How the run just sent stands. `ranked` false = kept, but not in the ranking. `best`: my best one here. `icons`: opened by it just now. */
export type StageTold = { ranked: boolean; score: number; /** 0.01 % */ acc: number; rank: number | null; players: number; best: boolean; icons: string[] };
type Who = { rank: number; name: string; stone: string | null; me: boolean };
export type StageRow = Who & { score: number; acc: number; /** no miss */ full: boolean };
/** 종합: the best 어려움 score of every album, added up. */
export type StageTotalRow = Who & { score: number; albums: number };
export type StageBoard<R> = { open: boolean; players: number; ranking: R[]; me: R | null };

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

/** The song starts now. Null: this run cannot be ranked. Asked twice at most, as the server measures how long the song took. */
export const stageStart = (song: Song, diff: Diff) => insist<string>('stage_start', { p_song: song.id, p_diff: diff, p_ver: chartData(song, diff).ver }, [0, 300]);
export const stageFinish = (run: string, p: Proof) => insist<StageTold>('stage_finish', { p_run: run, p_hits: p.hits, p_keys: p.keys, p_pauses: p.pauses }, [0, 400, 1000, 2200, 4000]);
export const stageBoard = (song: Song, diff: Diff) => insist<StageBoard<StageRow>>('stage_board', { p_song: song.id, p_diff: diff }, [0, 500]);
export const stageTotal = () => insist<StageBoard<StageTotalRow>>('stage_total', {}, [0, 500]);
/** My highest grade at each album and difficulty, of the runs the server has checked. */
export const stageMine = () => insist<{ song: string; diff: Diff; grade: Grade }[]>('stage_mine', {}, [0, 1500]);
