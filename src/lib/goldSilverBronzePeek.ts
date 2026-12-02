// 금은동 어려움: the opponents' counting help (remaining weight, gold/silver/bronze ranges, 추리 노트) is covered in a
// hard AI match. A signed-in member may open it for the rest of that match for 2, paid server-side like every 피스
// item: 현자의 징표 first, then this week's 피스 (gsb_use_item, supabase/migrations/20271218500000_gold_silver_bronze_peek.sql).
// A match where it was opened is an item game: no 어려움 certificate, no 피스, no 명예의 전당 win (the shared rules).
// Normal, one phone, the tutorial, friend rooms and open rooms never cover anything.
import type { GsbLevel } from './goldSilverBronzeAi';
import type { Wallet } from './pieceWallet';
import { getSupabase } from './supabase';

/** Keep in step with gsb_item_cfg() in the migration. */
export const GSB_PEEK = { item: 'peek', currency: 'piece', price: 2, cap: 1 } as const;

/** Whether a match covers the opponents' counting (before it is opened). */
export const gsbCovers = (mode: 'ai' | 'local' | 'tutorial', level: GsbLevel) => mode === 'ai' && level === 'hard';

/** How a price of `n` will be paid: tokens first, then this week's pieces. */
export function peekSplit(w: { pieces?: number | null; tokens?: number | null } | null, n: number = GSB_PEEK.price) {
  const tokens = Math.min(n, Math.max(0, w?.tokens ?? 0));
  return { tokens, pieces: n - tokens };
}

export type GsbPeekError = 'signin' | 'item' | 'level' | 'match' | 'funds' | 'network';
export type GsbPeekBuy = { ok: boolean; again?: boolean; error?: GsbPeekError; wallet?: Wallet };

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Opens the counting for one match. `nonce` is made once per confirmed tap: sending it again never charges twice. */
export async function buyGsbPeek(match: string, level: GsbLevel, move: number, nonce: string): Promise<GsbPeekBuy> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'network' };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { data, error } = await supabase.rpc('gsb_use_item', { p_match: match, p_item: GSB_PEEK.item, p_level: level, p_move: move, p_nonce: nonce });
    if (!error && data && typeof data === 'object') {
      const d = data as Record<string, unknown>;
      const wallet = 'pieces' in d ? { pieces: num(d.pieces), tokens: num(d.tokens), black_pieces: num(d.black_pieces) } : undefined;
      return d.ok === true ? { ok: true, again: d.again === true, wallet } : { ok: false, error: (d.error as GsbPeekError) ?? 'network', wallet };
    }
  }
  return { ok: false, error: 'network' };
}
