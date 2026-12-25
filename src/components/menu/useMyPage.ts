"use client";

import { useEffect, useState } from 'react';
import type { ReviewRecord } from '@/lib/gameReviews';
import { rememberChart } from '@/lib/homeToday';
import type { GameId, GameMode, GameResult } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from '../AuthProvider';
import type { HomeBoard } from '../home/useHomeBoard';

/** One of the games played most: `s` played alone (n games, w cleared), `v` against someone. */
export type MyGame = { game: GameId; n: number; kind: ReviewRecord['kind']; best: ReviewRecord['best']; s: { n: number; w: number }; v: { w: number; l: number; d: number } };
export type MyResult = { game: GameId; mode: GameMode | 'open'; result: GameResult; at: string };
/** What my_menu_page() answers (supabase/migrations/20280101002200_my_menu_page.sql). */
export type MyPage = {
  total: { n: number; w: number; l: number; d: number; clears: number };
  top: MyGame[]; recent: MyResult[];
  /** Icon ids held now, newest first. */
  icons: string[];
  /** Seconds played. */
  play: number;
  board: HomeBoard;
};

/** An answer this young is shown as it is; an older one is shown at once and asked again behind it. */
const FRESH_MS = 30_000;
/** No answer after this long: the menu shows the layout that needs none, and a late answer waits for the next opening. */
const PATIENCE_MS = 6_000;
let kept: { uid: string; at: number; page: MyPage } | null = null;
let asking: { uid: string; answer: Promise<MyPage | null> } | null = null;

/** Asks for my page; a second call while the first is on its way shares its answer. */
function ask(uid: string): Promise<MyPage | null> {
  if (asking?.uid === uid) return asking.answer;
  const read = async () => {
    try {
      const { data, error } = (await getSupabase()?.rpc('my_menu_page')) ?? { data: null, error: null };
      const page = data as MyPage | null;
      if (error || !page?.board || !Array.isArray(page.top)) return null;
      kept = { uid, at: Date.now(), page };
      if (page.board.chart?.length) rememberChart(page.board.chart);
      return page;
    } catch { return null; } finally { asking = null; }
  };
  const answer = read();
  asking = { uid, answer };
  return answer;
}

/**
 * The member's side of the phone menu, asked once when the menu opens and kept in memory while the page lives.
 * undefined = on its way, null = none (a guest, or the function could not be read).
 */
export function useMyPage(): MyPage | null | undefined {
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [got, setGot] = useState<{ uid: string; page: MyPage | null } | null>(kept);
  useEffect(() => {
    if (!uid || (kept?.uid === uid && Date.now() - kept.at < FRESH_MS)) return;
    let alive = true, late = false;
    // what is on screen stays when asking again fails
    const none = () => { if (alive) setGot((v) => (v?.uid === uid && v.page ? v : { uid, page: null })); };
    const timer = window.setTimeout(() => { late = true; none(); }, PATIENCE_MS);
    ask(uid).then((page) => {
      window.clearTimeout(timer);
      if (!page) none();
      else if (alive) setGot((v) => (late && !v?.page ? v : { uid, page }));
    });
    return () => { alive = false; window.clearTimeout(timer); };
  }, [uid]);
  if (!uid) return ready ? null : undefined;
  return got?.uid === uid ? got.page : kept?.uid === uid ? kept.page : undefined;
}
