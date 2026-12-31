import { useSyncExternalStore } from 'react';
import { isHardClear } from './hardClear';
import { isHellClear } from './hell';
import type { GameId, GameMode, GameResult } from './stats';

/**
 * The piece a signed-out player's last game earned (owner, 12/31: AI 대전 = 피스, 퍼즐 = 퍼즐피스, 헬 모드 = 블랙피스). reportGame keeps
 * that game, and signing in saves it (flushPendingGame): only then does the server pay the piece.
 */
export type PieceKind = 'piece' | 'puzzle' | 'black';

/** Solo runs that pay from a score up (the same numbers as piece_win_source). */
const FROM_SCORE: Partial<Record<GameId, number>> = { equation_signal: 3, equation_tower: 15, gyulhap: 10, hexagon: 5, three_doors: 10, nemo_count: 5 };
/** Any win over the AI pays, whatever its level. */
const ANY_LEVEL: readonly GameId[] = ['hit_stay', 'four_three'];
/** Solo games a signed-out player's own page reports, every clear of which pays (맵 puzzles need a member to start a paying map). */
const EVERY_CLEAR: readonly GameId[] = ['sudoku', 'merge2048'];

/** What a finished game pays, or null. The server decides (piece_win_source, is_hard_clear, is_hell_clear); this only words the offer, so when in doubt it is null. */
export function pieceFor(game: GameId, mode: GameMode, result: GameResult, detail: Record<string, unknown>): PieceKind | null {
  if (result !== 'win' || mode === 'friend' || detail.items || detail.flag || detail.voided || detail.mode === 'practice' || detail.mode === 'free') return null;
  if (mode === 'ai') return isHellClear(game, mode, result, detail) ? 'black' : isHardClear(game, mode, result, detail) || ANY_LEVEL.includes(game) ? 'piece' : null;
  if (game === 'puzzle_stage') return detail.rank === 'S' || detail.rank === 'A' ? 'puzzle' : null;
  const from = FROM_SCORE[game];
  if (from !== undefined) return Number(detail.score ?? detail.correct ?? 0) >= from ? 'puzzle' : null;
  return EVERY_CLEAR.includes(game) ? 'puzzle' : null;
}

/** offer: signing in would bring it · saving · got · full: saved, but today's pieces of this game were used up · failed: the server refused the game */
export type GuestPiece = { game: GameId; kind: PieceKind; state: 'offer' | 'saving' | 'got' | 'full' | 'failed' };
let now: GuestPiece | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function setGuestPiece(next: GuestPiece | null) {
  if (now === next) return;
  now = next;
  listeners.forEach((l) => l());
}
export const useGuestPiece = (): GuestPiece | null => useSyncExternalStore(subscribe, () => now, () => null);

type Rpc = { rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
/** How many of this kind the member has now: for 퍼즐피스 today's of this game. Null if the server did not say. */
export async function countPieces(supabase: Rpc, kind: PieceKind, game: GameId): Promise<number | null> {
  try {
    const { data, error } = kind === 'puzzle' ? await supabase.rpc('my_puzzle_pieces', { p_game: game }) : await supabase.rpc('my_wallet');
    const n = (data as Record<string, unknown> | null)?.[kind === 'puzzle' ? 'today' : kind === 'black' ? 'black_pieces' : 'pieces'];
    return error || n === undefined || n === null || !Number.isFinite(Number(n)) ? null : Number(n);
  } catch { return null; }
}
