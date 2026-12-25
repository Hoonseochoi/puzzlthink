// 내 대전 기록 and 복기 (/records, /replay): the signed-in player's own games, from my_match_* in
// supabase/migrations/20280101002100_match_records.sql. The server answers for auth.uid() only; no user id is ever sent.
import { GAMES as CATALOG } from './gameCatalog';
import { statsId } from './openRooms';
import type { GameId } from './stats';
import { getSupabase } from './supabase';

export type MatchKind = 'ai' | 'friend' | 'open';
export type MatchResult = 'win' | 'loss' | 'draw';
export type KindRow = { kind: MatchKind; level: string | null; w: number; l: number; d: number };
export type GameRow = { game: GameId; n: number; last: string; streak: { result: MatchResult; n: number } | null; best: number; kinds: KindRow[] };
export type MatchSummary = { streak: { result: MatchResult; n: number } | null; best: number; form: MatchResult[]; games: GameRow[] };
export type MatchDetail = Record<string, string | number | boolean>;
export type MatchRow = { id: string; game: GameId; kind: MatchKind; result: MatchResult; at: string; detail: MatchDetail; replay: boolean };
export type MatchReplay = Omit<MatchRow, 'replay'> & { moves: unknown; legacy: unknown };

export const MATCH_PAGE = 20;
/** Fewest games before a game can be named "best win rate". */
export const BEST_RATE_MIN = 10;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('offline');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

export async function fetchMatchSummary(): Promise<MatchSummary> {
  const data = await call<MatchSummary & { error?: string }>('my_match_summary');
  if (!data || data.error) throw new Error(data?.error ?? 'empty');
  return data;
}

export async function fetchMatches(filter: { game: GameId | null; kind: MatchKind | null }, after?: MatchRow): Promise<MatchRow[]> {
  const rows = await call<MatchRow[]>('my_match_list', { p_game: filter.game, p_kind: filter.kind, p_at: after?.at ?? null, p_id: after?.id ?? null, p_limit: MATCH_PAGE });
  return rows ?? [];
}

/** One of my games with its moves; null when it is not mine or does not exist. */
export async function fetchMatchReplay(id: string): Promise<MatchReplay | null> {
  return UUID.test(id) ? call<MatchReplay | null>('my_match_moves', { p_result: id }) : null;
}

/** Name key (Common), page and colour of a game kept in game_results. */
const BY_STATS = new Map(CATALOG.flatMap((g) => { const id = statsId(g.id); return id ? [[id, { label: g.id, href: g.href, color: g.color }] as const] : []; }));
export const matchGame = (id: GameId) => BY_STATS.get(id) ?? null;

export const totals = (rows: KindRow[]) => rows.reduce((a, r) => ({ w: a.w + r.w, l: a.l + r.l, d: a.d + r.d }), { w: 0, l: 0, d: 0 });
export const ratePct = (r: { w: number; l: number; d: number }) => { const n = r.w + r.l + r.d; return n ? Math.round((r.w / n) * 100) : 0; };
