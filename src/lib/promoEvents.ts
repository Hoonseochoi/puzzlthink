"use client";

import { getSupabase } from '@/lib/supabase';

/** 퍼즐 크라임 promo counts (count_promo → promo_events_daily): banner taps and trailer plays. Counts only; never blocks. */
export type PromoEvent = 'banner_click' | 'trailer_play' | 'trailer_half' | 'trailer_end' | 'row_shown';

const sent = new Set<string>();
/** Counts once per page load for each event+source (a replay or a seek back does not count again). */
export function countPromo(event: PromoEvent, source: string, once = true) {
  const key = `${event}:${source}`;
  if (once && sent.has(key)) return;
  sent.add(key);
  try { getSupabase()?.rpc('count_promo', { p_event: event, p_source: source }).then(() => {}, () => {}); } catch { /* optional */ }
}
