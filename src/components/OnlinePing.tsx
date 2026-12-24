"use client";

import { useEffect } from 'react';
import { getSupabase } from '@/lib/supabase';

const CLIENT_KEY = 'puzzlthink_client_id'; // shared with friend rooms: one id per browser
const PING_MS = 120_000; // the server counts browsers seen in the last 240 s

function browserId() {
  try {
    let id = localStorage.getItem(CLIENT_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(CLIENT_KEY, id); }
    return id;
  } catch { return crypto.randomUUID(); }
}

/**
 * Draws nothing. Each open, visible browser pings a tiny database function every 2 minutes so the owner's private
 * dashboard can chart how many are online (online_snapshots, scripts/dashboard/collect.py); the site itself has shown the
 * count nowhere since 2026-12-25. No Realtime connection is used. Hidden tabs stop pinging and drop off.
 */
export default function OnlinePing() {
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const id = browserId();
    const ping = () => { if (document.visibilityState === 'visible') void supabase.rpc('online_ping', { p_id: id }).then(() => undefined, () => undefined); };
    ping();
    const timer = window.setInterval(ping, PING_MS);
    document.addEventListener('visibilitychange', ping);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', ping); };
  }, []);
  return null;
}
