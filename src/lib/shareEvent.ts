"use client";

/**
 * 공유 이벤트 (supabase/migrations/20280101000500_share_event.sql): share PUZZLTHINK on Threads or X tagging @puzzlthink,
 * paste the post's link, get the A-tier icon ev-share-a 「소문 바둑알」; posts the operator picks as 우수 게시글 also get the
 * S-tier ev-share 「입소문 바둑알」 (20280101000600_share_event_tiers.sql). The page side is src/components/ShareEvent.tsx.
 *
 *  - SHARE_EVENT_END is the page's copy of the end (the database's is share_event_end()): after it the popup and the
 *    home strip stop showing and claims are refused; icons already granted stay.
 *  - "Seen" (the popup was closed or acted on) is kept per member in the database (share_event_mark_seen) and per
 *    browser in localStorage, so a guest sees it once too.
 *  - One state per page load, shared by the popup, the home strip and the icon collection (subscribe / snapshot).
 */
import { getSupabase } from '@/lib/supabase';
import { shareSocial, type SocialChannel } from '@/lib/socialShare';

/** 2027-01-04 23:59:59 KST. */
export const SHARE_EVENT_END = Date.UTC(2027, 0, 4, 14, 59, 59);
export const SHARE_EVENT_HANDLE = '@puzzlthink';
export const shareEventOpen = (now = Date.now()) => now <= SHARE_EVENT_END;

/** The share text: names the site, tags @puzzlthink and #퍼즐띵크; the link (home) goes in the intent's url. */
export function shareEventText(en: boolean): string {
  return en
    ? `Daily puzzles, AI and friend matches — I've been playing on PUZZLTHINK. Come play! ${SHARE_EVENT_HANDLE} #퍼즐띵크 #PUZZLTHINK`
    : `매일 새 퍼즐에 AI·친구 대전까지, 요즘 퍼즐띵크에서 놀아요. 같이 해요! ${SHARE_EVENT_HANDLE} #퍼즐띵크`;
}

/** Opens X's or Threads' composer with the event text and the home link (utm-tagged and counted like other shares). */
export function shareForEvent(channel: SocialChannel, en: boolean) {
  shareSocial(channel, { text: shareEventText(en), url: en ? '/en' : '/ko', kind: 'invite' });
}

/** The same check as share_event_parse(), for instant feedback: X /status/ links and Threads /post/ links. */
export function postLinkKind(raw: string): SocialChannel | null {
  const u = raw.trim().replace(/^(?!https?:\/\/)/i, 'https://');
  if (/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i|i\/web)\/status(?:es)?\/\d{5,25}(?:[/?#].*)?$/i.test(u)) return 'x';
  if (/^https?:\/\/(?:www\.)?threads\.(?:com|net)\/@[A-Za-z0-9._]{1,30}\/post\/[A-Za-z0-9_-]{5,20}(?:[/?#].*)?$/i.test(u)) return 'threads';
  return null;
}

export type ShareEventStatus = 'none' | 'checking' | 'pending' | 'granted' | 'retry';
/** status 'granted' = the A icon is held; hasS = picked as 우수 게시글 (the S icon). */
export type ShareEventState = { status: ShareEventStatus; reason: string | null; channel: SocialChannel | null; seen: boolean; ended: boolean; hasA: boolean; hasS: boolean };
export type ClaimError = 'ended' | 'invalid' | 'taken' | 'busy' | 'rate' | 'failed';

const STATUSES: ShareEventStatus[] = ['none', 'checking', 'pending', 'granted', 'retry'];
function toState(data: unknown): ShareEventState | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const status = STATUSES.includes(d.status as ShareEventStatus) ? (d.status as ShareEventStatus) : 'none';
  return {
    status,
    reason: typeof d.reason === 'string' ? d.reason : null,
    channel: d.channel === 'x' || d.channel === 'threads' ? d.channel : null,
    seen: d.seen === true,
    ended: d.ended === true,
    hasA: d.has_a === true || status === 'granted',
    hasS: d.has_s === true,
  };
}

// ─── the shared state ─────────────────────────────────────────────────────────────────────────────────────────
type Entry = { uid: string; state: ShareEventState | null };
let entry: Entry | null = null;
let loading: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const put = (uid: string, state: ShareEventState | null) => { entry = { uid, state }; emit(); };

export function subscribeShareEvent(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** The member's state; undefined while loading, null when it could not be read. */
export function shareEventSnapshot(uid: string | null): ShareEventState | null | undefined {
  if (!uid) return null;
  return entry?.uid === uid ? entry.state : undefined;
}

/** Reads (and on the server side settles) the member's state. */
export async function loadShareEvent(uid: string, force = false): Promise<ShareEventState | null> {
  if (!force && (entry?.uid === uid || loading === uid)) return entry?.uid === uid ? entry.state : null;
  const supabase = getSupabase();
  if (!supabase) { put(uid, null); return null; }
  loading = uid;
  try {
    const { data, error } = await supabase.rpc('share_event_me');
    const state = error ? null : toState(data);
    put(uid, state);
    return state;
  } catch { put(uid, null); return null; } finally { if (loading === uid) loading = null; }
}

/** Sends a post link. Returns the new state or why it was refused. */
export async function claimShareEvent(uid: string, url: string): Promise<{ state?: ShareEventState; error?: ClaimError }> {
  const supabase = getSupabase();
  if (!supabase) return { error: 'failed' };
  try {
    const { data, error } = await supabase.rpc('share_event_claim', { p_url: url.trim() });
    if (error) return { error: 'failed' };
    const err = (data as { error?: string } | null)?.error;
    if (err) return { error: (['ended', 'invalid', 'taken', 'busy', 'rate'] as const).find((e) => e === err) ?? 'failed' };
    const state = toState(data);
    if (!state) return { error: 'failed' };
    put(uid, state);
    return { state };
  } catch { return { error: 'failed' }; }
}

// ─── seen ─────────────────────────────────────────────────────────────────────────────────────────────────────
const SEEN_KEY = 'pt_share_event_seen_v1';
export function seenLocally(): boolean {
  try { return window.localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}
/** The popup was closed or used: remembered in this browser, and for a member in the database. */
export function markShareEventSeen(uid: string | null) {
  try { window.localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode: it may show again */ }
  if (!uid) return;
  if (entry?.uid === uid && entry.state) put(uid, { ...entry.state, seen: true });
  getSupabase()?.rpc('share_event_mark_seen').then(() => {}, () => {});
}

// ─── opening the dialog from anywhere (home strip, icon collection) ─────────────────────────────────────────────
export const SHARE_EVENT_OPEN_EVENT = 'puzzlthink:share-event-open';
export const openShareEvent = (step: 'intro' | 'claim' = 'intro') =>
  window.dispatchEvent(new CustomEvent<{ step: 'intro' | 'claim' }>(SHARE_EVENT_OPEN_EVENT, { detail: { step } }));

// "로그인하고 인증하기" was tapped just before the sign-in redirect: reopen the claim step after it.
const PENDING_KEY = 'pt_share_event_claim_after_login';
export function markClaimAfterLogin() { try { window.sessionStorage.setItem(PENDING_KEY, '1'); } catch { /* ignore */ } }
export function takeClaimAfterLogin(): boolean {
  try { const v = window.sessionStorage.getItem(PENDING_KEY) === '1'; window.sessionStorage.removeItem(PENDING_KEY); return v; } catch { return false; }
}
