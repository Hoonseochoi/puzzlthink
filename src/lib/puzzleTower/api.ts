// 퍼즐의 탑: the calls to the server (supabase/migrations/20271227100500_puzzle_tower.sql). The server hands out each
// floor (tower_start), judges the clear (tower_finish_*), and alone moves a player's highest floor.
import { keepaliveRpc } from '../keepaliveRpc';
import { getSupabase } from '../supabase';
import type { TowerChallenge, TowerGame } from './floors';

export type TowerKind = 'pool' | 'fog' | 'hw' | 'client';

/** One floor as the server keeps it. */
export type TowerFloorRow = { floor: number; game: TowerGame; size: number | null; level: string | null; limit_ms: number; challenge: TowerChallenge | null };

/** An attempt the server just started. */
export type TowerAttempt = {
  attempt: string; floor: number; game: TowerGame; size: number | null; level: string | null; limit_ms: number;
  challenge: TowerChallenge | null; seed: number | null; ref: string | null; kind: TowerKind; started_at: string; now: string;
};

/** How an attempt ended. */
export type TowerResult =
  | { ok: true; floor: number; best: number; rank: number | null; icon: string | null; border: number | null; passed: number; next: TowerFloorRow | null; ms?: number; misses?: number; me?: number; opp?: number; rooms?: number }
  | { ok: false; floor: number; why: 'board' | 'flag' | 'slow' | 'miss' | 'lost' | 'hint' | 'margin' | 'score' | 'place' | 'record' | 'left' | 'passes' | string; ms?: number; misses?: number; flagged?: boolean; best: number;
      /** 3개의 문 floors: the attempt's best run, in rooms passed in a row (the server's count). */
      rooms?: number };

export type TowerMe = {
  best: number; reached_at: string | null; attempts: number; clears: number; border_off: boolean; rank: number | null; climbers: number;
  nickname: string | null; stone: string | null; tries_here: number; last: { floor: number; result: string | null; at: string } | null;
};
export type TowerPlayer = { nickname: string; stone: string | null; is_me: boolean; at: string | null };
export type TowerViewFloor = { floor: number; count: number; passed: number | null; players: TowerPlayer[] };
export type TowerView = { center: number; floors: TowerViewFloor[] };
export type TowerRankRow = { rank: number; nickname: string; stone: string | null; best: number; reached_at: string; is_me: boolean };

type Res<T> = { data: T | null; error: string | null };

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<Res<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    if (error) return { data: null, error: error.message || error.code || 'error' };
    return { data: data as T, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'error' };
  }
}

export const towerStart = (floor: number) => call<TowerAttempt>('tower_start', { p_floor: floor });
export const towerAbandon = (attempt: string) => call<{ ok: boolean }>('tower_abandon', { p_attempt: attempt });
/** Leaving the page: the attempt ends as left, even while the page is going away. */
export const towerAbandonKeepalive = (attempt: string) => keepaliveRpc('tower_abandon', { p_attempt: attempt });
export const towerFinishPool = (attempt: string, steps: [number, number, number][], clock: number) =>
  call<TowerResult>('tower_finish_pool', { p_attempt: attempt, p_steps: steps, p_clock: Math.round(clock) });
export const towerFinishRef = (attempt: string) => call<TowerResult>('tower_finish_ref', { p_attempt: attempt });
export const towerFinishClient = (attempt: string, outcome: Record<string, unknown>, final = false) =>
  call<TowerResult | { wait: true }>('tower_finish_client', { p_attempt: attempt, p_outcome: outcome, p_final: final });
export const towerMe = () => call<TowerMe | null>('tower_me');
export const towerView = (center: number | null = null, per = 8) => call<TowerView>('tower_view', { p_center: center, p_per: per });
/** Everyone on one floor (the floor sheet), paged. */
export const towerFloor = (floor: number, limit = 60, offset = 0) => call<TowerViewFloor>('tower_floor', { p_floor: floor, p_limit: limit, p_offset: offset });
export const towerRanking = (limit = 50) => call<TowerRankRow[]>('tower_ranking', { p_limit: limit });
export const towerSetBorder = (on: boolean) => call<unknown>('tower_set_border', { p_on: on });
