"use client";

// Who gets the one-time popup for the 3개의 문 data column (src/components/threeDoors/TdColumnPopup.tsx): a signed-in member
// with a recorded run that passed at least one room. Such a run is a 'win' row in game_results (td_end writes 'win' when
// rooms > 0), which a member may read for themselves (RLS "results: read own", index game_results_user_idx on user_id, game),
// so one row is asked for and no new function is needed. The answer stays on this device, per member:
//   yes          passed a room (also written by the result screen, with no question asked)
//   no:<time>    not yet; asked again a day later (they may have played on another device)
//   done         shown, or the column was opened: never again here
import { getSupabase } from '@/lib/supabase';

/** The column, as am_column_subject() is asked about it. */
export const TD_COLUMN_ARTICLE = 'game-theory/three-doors-real-runs';
export const TD_COLUMN_PATH = `/${TD_COLUMN_ARTICLE}`;
/** The popup ends by itself at this moment: 14 days after shipping on 2026-12-27. ONE LINE to move if it ships later. */
const ENDS_AT = Date.parse('2027-01-11T00:00:00+09:00');
const KEY = 'puzzlthink:td-column-popup:';
const ASK_AGAIN_MS = 24 * 3600_000;

export const tdColumnPopupOpen = (now = Date.now()) => now < ENDS_AT;

/** null: no storage (private mode), where it could never be turned off, so it never shows. */
function read(uid: string): string | null {
  try { return localStorage.getItem(KEY + uid) ?? ''; } catch { return null; }
}
function write(uid: string, value: string) {
  try { localStorage.setItem(KEY + uid, value); } catch { /* read() says null then */ }
}

export const tdColumnPopupDone = (uid: string) => { const v = read(uid); return v === null || v === 'done'; };
export const finishTdColumnPopup = (uid: string) => { if (tdColumnPopupOpen()) write(uid, 'done'); };
/** The result screen saw a recorded run that passed a room. */
export function noteTdPassed(uid: string) {
  if (tdColumnPopupOpen() && !tdColumnPopupDone(uid)) write(uid, 'yes');
}

/** Whether this member has passed a room, from this device's memory or, at most once a day, from their own records. */
export async function hasPassedTdRoom(uid: string): Promise<boolean> {
  const v = read(uid);
  if (v === 'yes') return true;
  if (v === null || v === 'done' || (v.startsWith('no:') && Date.now() - Number(v.slice(3)) < ASK_AGAIN_MS)) return false;
  const supabase = getSupabase();
  if (!supabase) return false;
  try {
    const { data, error } = await supabase.from('game_results').select('id').eq('user_id', uid).eq('game', 'three_doors').eq('result', 'win').limit(1);
    if (error || !Array.isArray(data)) return false; // unknown: asked again on the next page
    if (!tdColumnPopupDone(uid)) write(uid, data.length ? 'yes' : `no:${Date.now()}`);
    return data.length > 0;
  } catch { return false; }
}
