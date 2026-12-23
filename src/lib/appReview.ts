/**
 * The Play Store review ask, inside the app (UI: src/components/playApp/AppReviewAsk.tsx): who is still asked, and when.
 *  - The site cannot see who reviewed on Play, so tapping 리뷰 남기러 가기 or 이미 남겼어요 counts as written and ends every ask
 *    for good: on this device (REVIEWED_KEY) and, for a signed-in member, on the server too, so a reinstall or another
 *    phone does not ask again (app_review_mark / app_review_state, supabase/migrations/20280101001100_app_welcome.sql).
 *  - The popup asks at most once per KST day on a device.
 */
import { getSupabase } from './supabase';

const REVIEWED_KEY = 'ptk_app_review_done';
const DAY_KEY = 'ptk_app_review_day';
const syncedKey = (uid: string) => `ptk_app_review_synced:${uid}`;
const kstDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/** True without storage too: an ask that could never be turned off is not shown. */
export function reviewed(): boolean {
  try { return localStorage.getItem(REVIEWED_KEY) === '1'; } catch { return true; }
}
export const popupDueToday = () => { try { return !reviewed() && localStorage.getItem(DAY_KEY) !== kstDay(); } catch { return false; } };
export function markAskedToday() { try { localStorage.setItem(DAY_KEY, kstDay()); } catch { /* private mode */ } }

export function markReviewed(uid: string | null) {
  try { localStorage.setItem(REVIEWED_KEY, '1'); } catch { /* private mode */ }
  if (uid) void push(uid);
}

async function push(uid: string) {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { error } = await supabase.rpc('app_review_mark');
    if (!error) localStorage.setItem(syncedKey(uid), '1');
  } catch { /* sent again on the next visit */ }
}

/** Brings this device and the member's account in step: whichever knows "written" tells the other. */
export async function syncReviewed(uid: string) {
  try {
    if (reviewed()) { if (!localStorage.getItem(syncedKey(uid))) await push(uid); return; }
    const { data } = await getSupabase()?.rpc('app_review_state') ?? {};
    if (data === true) { localStorage.setItem(REVIEWED_KEY, '1'); localStorage.setItem(syncedKey(uid), '1'); }
  } catch { /* this device's own flag decides */ }
}
