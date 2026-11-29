"use client";

// 퍼즐 크라임 player reviews (20271215600000_missing_study_reviews.sql). Anyone can read them; members who finished the
// episode at least once can write one (one per episode, edits replace it). The server filters the text and limits
// edits; the browser only shows why a save was refused.
import { getSupabase } from '@/lib/supabase';

export type ReviewItem = { nickname: string; stars: number; body: string; spoiler: boolean; at: number; mine: boolean };
export type ReviewPage = { count: number; avg: number | null; dist: number[]; items: ReviewItem[] };
export type MyReview = { member: boolean; eligible: boolean; review: { stars: number; body: string; spoiler: boolean; hidden: boolean; at: number } | null };
export type ReviewRefusal = 'login' | 'run' | 'stars' | 'long' | 'rate' | 'banned' | 'profanity' | 'sexual' | 'phone' | 'rrn' | 'email' | 'contact' | 'link' | 'error';

export const REVIEW_MAX = 200;

export async function reviewList(episode: string, limit: number, offset: number): Promise<ReviewPage | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('ms_review_list', { p_episode: episode, p_limit: limit, p_offset: offset });
  if (error || !data) return null;
  const d = data as ReviewPage;
  return { count: Number(d.count) || 0, avg: d.avg == null ? null : Number(d.avg), dist: (d.dist ?? []).map(Number), items: d.items ?? [] };
}

export async function myReview(episode: string): Promise<MyReview | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('ms_review_mine', { p_episode: episode });
  return error || !data ? null : (data as MyReview);
}

export async function saveReview(episode: string, stars: number, body: string, spoiler: boolean): Promise<{ ok: true } | { ok: false; reason: ReviewRefusal }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'error' };
  const { data, error } = await supabase.rpc('ms_review_save', { p_episode: episode, p_stars: stars, p_body: body, p_spoiler: spoiler });
  if (error || !data) return { ok: false, reason: 'error' };
  const d = data as { ok: boolean; reason?: ReviewRefusal };
  return d.ok ? { ok: true } : { ok: false, reason: d.reason ?? 'error' };
}

// Pages showing reviews (the intro list, the result prompt) refresh when one is saved anywhere on the page.
const listeners = new Set<() => void>();
export function onReviewSaved(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function reviewSaved() { listeners.forEach((fn) => fn()); }
