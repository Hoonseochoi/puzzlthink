// A database call that must leave the page at once, as it hides (슬리더링크 and the logic challenges' pause): a phone
// freezes or drops a normal request when the app goes to the background. The signed-in token is kept at hand so the
// request goes out with no await before it.
import { getSupabase } from './supabase';

let token: string | null = null;
let watching = false;
/** Starts keeping the token (call when a challenge board opens). */
export function watchToken() {
  const supabase = getSupabase();
  if (!supabase || watching) return;
  watching = true;
  supabase.auth.getSession().then(({ data }) => { token = data.session?.access_token ?? null; }, () => {});
  supabase.auth.onAuthStateChange((_e, session) => { token = session?.access_token ?? null; });
}
const KEEPALIVE_MAX = 60_000; // browsers cap a keepalive body at 64 KB

/**
 * Sends `rpc` as a keepalive request (fire and forget). `args` too big for keepalive are sent as `small` instead, when
 * given (the caller sends the full call as a normal request as well). Some browsers refuse a keepalive request that
 * needs a CORS preflight, so callers also send the normal request: the call must be idempotent.
 */
export function keepaliveRpc(rpc: string, args: Record<string, unknown>, small?: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !token || typeof fetch !== 'function') return;
  const full = JSON.stringify(args);
  const body = full.length <= KEEPALIVE_MAX ? full : small ? JSON.stringify(small) : null;
  if (!body) return;
  try {
    fetch(`${url}/rest/v1/rpc/${rpc}`, {
      method: 'POST', keepalive: true,
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
    }).catch(() => {});
  } catch { /* the caller's normal request still goes */ }
}
