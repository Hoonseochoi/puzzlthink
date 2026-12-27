'use client';

// 퍼즐의 탑, floor 100: the offer of a tribute column (supabase/migrations/20280101004000_tower_tribute.sql).
// Only a player at the top is ever asked about, so nobody else's pages make a call: the tower notes "ask me" on the device
// (askTowerTribute) and TowerTributePopup picks it up, on this page or a later one, until the player has answered.
import { getSupabase } from '../supabase';

export type TributeState = 'none' | 'ask' | 'yes' | 'no';
export const TRIBUTE_EVENT = 'puzzlthink:tower-tribute';
const KEY = 'puzzlthink_tower_tribute';
const LATER_MS = 20 * 60 * 60 * 1000;

type Note = { uid: string; at: number };
const read = (): Note | null => {
  try { const n = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Note | null; return n && typeof n.uid === 'string' && typeof n.at === 'number' ? n : null; } catch { return null; }
};
const write = (n: Note | null) => { try { if (n) localStorage.setItem(KEY, JSON.stringify(n)); else localStorage.removeItem(KEY); } catch { /* asked again from the tower */ } };

/** The player stands on floor 100: ask, unless they said "later" a short while ago. */
export function askTowerTribute(uid: string) {
  if (read()?.uid !== uid) write({ uid, at: 0 });
  window.dispatchEvent(new Event(TRIBUTE_EVENT));
}
export const tributeDue = (uid: string) => { const n = read(); return !!n && n.uid === uid && Date.now() >= n.at; };
export const tributeLater = (uid: string) => write({ uid, at: Date.now() + LATER_MS });
export const tributeAnswered = () => write(null);

/** null: could not ask (try again later). */
export async function tributeMe(): Promise<{ state: TributeState; nickname: string | null } | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('tower_tribute_me');
    return error || !data ? null : (data as { state: TributeState; nickname: string | null });
  } catch { return null; }
}

/** Saves the answer; with `wants`, the nickname and icon become the player's own. Returns the server's error, or null. */
export async function tributeSave(wants: boolean, nickname?: string, stone?: string | null): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return 'offline';
  try {
    const { error } = await supabase.rpc('tower_tribute_save', { p_wants: wants, p_nickname: nickname ?? null, p_stone: stone ?? null });
    return error ? error.message || 'error' : null;
  } catch (e) { return e instanceof Error ? e.message : 'error'; }
}
