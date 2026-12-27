"use client";

// 게임 리뷰 (supabase/migrations/20280101001000_game_reviews.sql): stars and a short text per member per game, listed with
// the author's record in that game. Anyone can read; the server decides who may write (a member with a finished game of
// it), filters the text, works out the records and limits edits. The browser only shows the answer.
import { getSupabase } from '@/lib/supabase';
import { fmtCube } from '@/lib/cube/time';
import type { GameId } from '@/lib/stats';
import { accOf } from '@/lib/half/share';

export const REVIEW_MAX = 300;
/** Games that take stars only: a text could give 미스터리 사인's hidden rule away (the server refuses it too). */
export const STARS_ONLY: ReadonlySet<GameId> = new Set<GameId>(['mystery_sign']);

export type ReviewRecord = {
  kind: 'versus' | 'clears' | 'plays'; plays: number; wins: number;
  best: { t: 'ms' | 'acc' | 'score' | 'rooms' | 'mins'; v: number; level?: 'hard' | 'normal' | 'easy' } | null;
};
export type GameReview = {
  id: number; nickname: string | null; staff: boolean; stone: string | null; stars: number; body: string; at: number;
  mine: boolean; hidden: boolean; record: ReviewRecord | null;
};
export type MyGameReview = { id: number; stars: number; body: string; hidden: boolean; at: number };
export type GameReviewPage = {
  count: number; avg: number | null; dist: number[]; items: GameReview[]; next: number | null;
  me: { member: boolean; staff: boolean; can_write: boolean; banned_until: string | null; review: MyGameReview | null };
};
export type ReviewRefusal = 'login' | 'game' | 'play' | 'stars' | 'long' | 'notext' | 'rate' | 'banned'
  | 'profanity' | 'sexual' | 'phone' | 'rrn' | 'email' | 'contact' | 'link' | 'error';

async function call<T>(name: string, args: Record<string, unknown>): Promise<T | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error || !data ? null : (data as T);
  } catch { return null; }
}

export async function listGameReviews(game: GameId, limit: number, before: number | null = null): Promise<GameReviewPage | null> {
  const page = await call<GameReviewPage>('game_review_list', { p_game: game, p_limit: limit, p_before: before });
  return page && Array.isArray(page.items) && page.me ? page : null;
}

/**
 * Saves (or edits) my review. `justPlayed`: on a result screen the game's own result may still be on its way to the
 * server, so 'play' is tried again twice before it is believed.
 */
export async function saveGameReview(game: GameId, stars: number, body: string, justPlayed = false): Promise<ReviewRefusal | null> {
  for (let tries = justPlayed ? 3 : 1; ; tries--) {
    const r = await call<{ ok: boolean; reason?: ReviewRefusal }>('game_review_save', { p_game: game, p_stars: stars, p_body: body });
    if (r?.ok) return null;
    if (r?.reason !== 'play' || tries <= 1) return r?.reason ?? 'error';
    await new Promise((done) => window.setTimeout(done, 1500));
  }
}
export const deleteGameReview = async (game: GameId) => !!(await call<{ ok: boolean }>('game_review_delete', { p_game: game }))?.ok;
export const reportGameReview = async (id: number) => {
  const r = await call<{ ok: boolean; hidden?: boolean }>('game_review_report', { p_id: id });
  return { ok: !!r?.ok, hidden: !!r?.hidden };
};
/** Operators only (the server checks). */
export const hideGameReview = async (id: number, hidden: boolean) => !!(await call<{ ok: boolean }>('game_review_hide', { p_id: id, p_hidden: hidden }))?.ok;

function clock(ms: number): string {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
const LEVEL = { ko: { hard: '어려움', normal: '보통', easy: '쉬움' }, en: { hard: 'hard', normal: 'normal', easy: 'easy' } } as const;

/** "최고 0:48", "최고 4,200점", "최소 이동 12판": the best a member has done in a game. */
export function bestLine(game: GameId, b: NonNullable<ReviewRecord['best']>, en: boolean): string {
  const n = (x: number) => x.toLocaleString(en ? 'en-US' : 'ko-KR');
  if (b.t === 'ms') { const time = game === 'puzzle_cube' ? fmtCube(b.v) : clock(b.v); return en ? `best ${time}` : `최고 ${time}`; }
  if (b.t === 'acc') return en ? `best accuracy ${accOf(b.v)}` : `최고 정확도 ${accOf(b.v)}`; // 퍼즐하프
  if (b.t === 'rooms') return en ? `best ${n(b.v)} rooms` : `최고 ${n(b.v)}개 방`;
  if (b.t === 'mins') return en ? `${n(b.v)} in the fewest moves` : `최소 이동 ${n(b.v)}판`;
  const solved = game === 'mystery_sign' || game === 'equation_signal' || game === 'nemo_count' || game === 'ox_quiz'; // counted in problems, not points
  const level = b.level ? ` (${LEVEL[en ? 'en' : 'ko'][b.level]})` : '';
  return en ? `best ${n(b.v)}${solved ? ' solved' : ' pts'}${level}` : `최고 ${n(b.v)}${solved ? '문제' : '점'}${level}`;
}

/** "12전 8승 · 승률 67%", "24번 클리어 · 최고 0:48", "31판 · 최고 4,200점". Null when there is nothing to say. */
export function recordLine(game: GameId, r: ReviewRecord | null, en: boolean): string | null {
  if (!r || r.plays < 1) return null;
  const n = (x: number) => x.toLocaleString(en ? 'en-US' : 'ko-KR');
  const plays = en ? `${n(r.plays)} played` : `${n(r.plays)}판`;
  const parts = [
    r.kind === 'versus' ? (en ? `${n(r.plays)} played, ${n(r.wins)} won (${Math.round((r.wins / r.plays) * 100)}%)` : `${n(r.plays)}전 ${n(r.wins)}승 · 승률 ${Math.round((r.wins / r.plays) * 100)}%`)
      : r.kind === 'clears' && r.wins > 0 ? (en ? `${n(r.wins)} ${r.wins === 1 ? 'clear' : 'clears'}` : `${n(r.wins)}번 클리어`)
      : plays,
  ];
  if (r.best) parts.push(bestLine(game, r.best, en));
  return parts.join(' · ');
}
