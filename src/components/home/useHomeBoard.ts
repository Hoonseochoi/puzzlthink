"use client";

import { useEffect, useState } from 'react';
import { rememberChart } from '@/lib/homeToday';
import { getSupabase } from '@/lib/supabase';
import { useNow } from '@/lib/useNow';
import { useAuth } from '../AuthProvider';

/** What home_board() answers (supabase/migrations/20280101001900_home_board.sql). */
export type HomeBoard = {
  day: string;
  /** Stats ids, most played first. */
  chart: string[];
  region: { ends: string } | null;
  /** Paint it has maps today; absent on an older database. */
  paintOpen?: boolean;
  /** 오늘의 하프 has started; absent on an older database. */
  halfOpen?: boolean;
  /** OX:실력과운 has a quiz today; absent on an older database. */
  oxOpen?: boolean;
  /** Who holds a chart game's #1 (stats id → nickname and their profile icon); absent on an older database. */
  tops?: Record<string, { name: string; stone: string | null }>;
  /** 누적 종합 랭킹's first three (nickname and their profile icon); absent on an older database. */
  total?: { name: string; stone: string | null }[];
  /** Today's own clears; null for a guest. */
  me: {
    cube: { ms: number | null; left: number } | null;
    /** 퍼즐하프: cuts made today and, after the tenth, the accuracy in hundredths; absent on an older database. */
    halfMe?: { n: number; acc: number | null } | null;
    /** OX:실력과운: today's run, questions passed so far; absent on an older database. */
    oxMe?: { score: number; over: boolean; void: boolean } | null;
    /** Paint it: today's stars painted, out of paintMaps; absent on an older database. */
    paint?: number; paintMaps?: number;
    prop: 'running' | 'clear' | 'giveup' | 'timeout' | null;
    parking: number; fog: number; region: number | null;
  } | null;
};

const REFRESH_MS = 120_000;
const kstDay = (at: number) => new Date(at + 9 * 3_600_000).toISOString().slice(0, 10);

/** A board as of now: another KST day's own marks are dropped. */
export const boardNow = (board: HomeBoard, now: number): HomeBoard => (!now || board.day === kstDay(now) ? board : { ...board, me: null });

/**
 * The home's one status request, after the first paint: the play order and what I have done today. undefined = not known
 * yet, null = not available (the page keeps its built-in order and shows no progress). Asked again when the tab comes
 * back after two minutes, and when the KST day turns (yesterday's marks are dropped at once). `on` = false asks nothing.
 */
export function useHomeBoard(on = true): HomeBoard | null | undefined {
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [got, setGot] = useState<{ uid: string | null; board: HomeBoard | null }>();
  const now = useNow();
  const today = now ? kstDay(now) : '';
  useEffect(() => {
    if (!ready || !on) return;
    let alive = true, at = 0;
    const load = () => {
      at = Date.now();
      const supabase = getSupabase();
      if (!supabase) { Promise.resolve().then(() => { if (alive) setGot({ uid, board: null }); }); return; }
      supabase.rpc('home_board').then(({ data, error }) => {
        if (!alive) return;
        // a failed refresh keeps what is on the page
        if (error || !data) setGot((v) => (v?.uid === uid ? v : { uid, board: null }));
        else { const next = data as HomeBoard; if (next.chart?.length) rememberChart(next.chart); setGot({ uid, board: next }); }
      }, () => { if (alive) setGot((v) => v ?? { uid, board: null }); });
    };
    load();
    const back = () => { if (document.visibilityState === 'visible' && Date.now() - at > REFRESH_MS) load(); };
    document.addEventListener('visibilitychange', back);
    return () => { alive = false; document.removeEventListener('visibilitychange', back); };
  }, [ready, uid, today, on]);
  if (!got) return undefined;
  const { board } = got;
  if (!board) return null;
  return got.uid === uid && (!today || board.day === today) ? board : { ...board, me: null };
}
