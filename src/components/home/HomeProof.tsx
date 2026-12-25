"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { getSupabase } from '@/lib/supabase';
import type { LiveRoomRow } from '@/lib/openRooms';

const STORAGE_KEY = 'puzzlthink-visit-day'; // shared with the old home's VisitCounter

/**
 * The quiet line under the hero: games played today (KST) and matches under way. It took over from VisitCounter at the
 * page's foot, so it also records one visit per browser per KST day (`record_visit`, which takes the daily rank
 * snapshot too): it must stay mounted once on the home.
 */
export default function HomeProof({ live }: { live: LiveRoomRow[] | null }) {
  const t = useTranslations('HomeToday');
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    let seen = false;
    try { seen = localStorage.getItem(STORAGE_KEY) === day; } catch { /* optional */ }
    supabase.rpc('record_visit', { p_increment: !seen }).then(({ error }) => {
      if (!error && !seen) { try { localStorage.setItem(STORAGE_KEY, day); } catch { /* optional */ } }
    });
    let alive = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      supabase.rpc('play_totals').then(({ data, error }) => { if (alive && !error && data?.[0]) setToday(Number(data[0].today)); });
    };
    load();
    const id = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);
  const playing = (live ?? []).reduce((n, r) => n + r.open + r.friend, 0);
  return (
    <p className="flex h-[18px] items-center gap-2 text-[12.5px] font-extrabold leading-[18px] tracking-[-0.02em] text-black/60 lg:h-10 lg:text-[14px]">
      {today !== null && today > 0 && <>
        <i className="ml-[3px] h-[7px] w-[7px] shrink-0 rounded-full bg-[#19c37d] shadow-[0_0_0_3px_rgba(25,195,125,.2)]" />
        <span className="truncate">{t('proofPlays', { n: today.toLocaleString() })}{playing > 0 && ` · ${t('proofLive', { n: playing })}`}</span>
      </>}
    </p>
  );
}
