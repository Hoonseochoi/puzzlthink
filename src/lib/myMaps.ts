// 맵 뺏기 lists show the 30 longest records the player can still challenge (20280101000900_steal_lists_longest_first.sql).
// Their own maps and the ones they already tried come from my_maps_list instead.
import { getSupabase } from './supabase';

/** Rows in a 맵 뺏기 list; the server never sends more. */
export const STEAL_LIST_SIZE = 30;

export type MyMapsKind = 'mine' | 'tried';
export type MyMapRow = { id: string; holder: string; holder_ms: number; first_name: string; attempts: number; takeovers: number; published_at: string; tried: boolean; mine: boolean };

/** My maps, or the maps I tried and do not hold, the latest run first. `game`: a logic game id, 'slitherlink' or 'fog_slither' (`size`: only its maps of that size). */
export async function fetchMyMaps(game: string, kind: MyMapsKind, limit = 30, size?: number): Promise<MyMapRow[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('my_maps_list', { p_game: game, p_kind: kind, p_limit: limit, ...(size ? { p_n: size } : {}) });
  return error ? null : (data as MyMapRow[]);
}
