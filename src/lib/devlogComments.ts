"use client";

// 개발 노트 comments (supabase/migrations/20271219600000_devlog_comments.sql). Anyone can read; members can write,
// delete their own and report others. Every rule (the word and personal-info filter kept from the closed 라운지, writing bans, rate limits,
// repeats, report → hide) is enforced by the database; the browser only shows the reason.
import { getSupabase } from '@/lib/supabase';

export const COMMENT_MAX = 500;

export type DevlogComment = {
  id: number; nickname: string | null; staff: boolean; body: string; at: number; mine: boolean;
  /** The member a 고수 칼럼 is about, commenting under it (20271231100000_column_subjects.sql); `stone` is theirs. */
  is_subject?: boolean; stone?: string | null;
};
export type DevlogCommentPage = { count: number; items: DevlogComment[]; me: { member: boolean; staff: boolean; bannedUntil: number | null } };
export type CommentRefusal =
  | 'login' | 'slug' | 'empty' | 'long' | 'banned' | 'fast' | 'rate' | 'repeat'
  | 'profanity' | 'sexual' | 'phone' | 'rrn' | 'email' | 'contact' | 'link' | 'error';

const isComment = (x: unknown): x is DevlogComment => {
  const c = x as DevlogComment | null;
  return !!c && typeof c.id === 'number' && typeof c.body === 'string';
};

export async function listComments(slug: string, after = 0, limit = 100): Promise<DevlogCommentPage | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('devlog_comment_list', { p_slug: slug, p_limit: limit, p_after: after });
  if (error || !data) return null;
  const until = typeof data.me?.banned_until === 'string' ? Date.parse(data.me.banned_until) || null : null;
  return {
    count: Number(data.count) || 0,
    items: Array.isArray(data.items) ? (data.items as unknown[]).filter(isComment) : [],
    me: { member: !!data.me?.member, staff: !!data.me?.staff, bannedUntil: until },
  };
}

export async function postComment(slug: string, body: string): Promise<{ ok: true; id: number } | { ok: false; reason: CommentRefusal; waitMs: number | null }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'error', waitMs: null };
  const { data, error } = await supabase.rpc('devlog_comment_post', { p_slug: slug, p_body: body });
  if (error || !data) return { ok: false, reason: error?.code === '42501' ? 'login' : 'error', waitMs: null };
  if (data.ok) return { ok: true, id: Number(data.id) };
  return { ok: false, reason: (data.reason as CommentRefusal) ?? 'error', waitMs: typeof data.wait_ms === 'number' ? data.wait_ms : null };
}

export async function deleteComment(id: number): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('devlog_comment_delete', { p_id: id });
  return !error && !!data?.ok;
}

export async function reportComment(id: number): Promise<{ ok: boolean; hidden: boolean }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, hidden: false };
  const { data, error } = await supabase.rpc('devlog_comment_report', { p_id: id });
  return { ok: !error && !!data?.ok, hidden: !!data?.hidden };
}

/** The calls a comment list makes, so another page can use the same list with its own RPCs (미스터리 사인: msn_comment_*). */
export type CommentApi = {
  list: () => Promise<DevlogCommentPage | null>;
  post: (body: string) => ReturnType<typeof postComment>;
  remove: (id: number) => Promise<boolean>;
  report: (id: number) => Promise<{ ok: boolean; hidden: boolean }>;
};
export const devlogApi = (slug: string): CommentApi => ({
  list: () => listComments(slug), post: (body) => postComment(slug, body), remove: deleteComment, report: reportComment,
});

/** The same comment rules on any table whose RPCs follow the devlog ones: `${prefix}_list/_post/_delete/_report`. */
export function rpcCommentApi(prefix: string): CommentApi {
  const call = async (name: string, args: Record<string, unknown>) => {
    const supabase = getSupabase();
    if (!supabase) return { data: null, error: { code: 'offline' } };
    return supabase.rpc(name, args);
  };
  return {
    list: async () => {
      const { data, error } = await call(`${prefix}_list`, { p_limit: 100, p_after: 0 });
      if (error || !data) return null;
      const until = typeof data.me?.banned_until === 'string' ? Date.parse(data.me.banned_until) || null : null;
      return { count: Number(data.count) || 0, items: Array.isArray(data.items) ? (data.items as unknown[]).filter(isComment) : [], me: { member: !!data.me?.member, staff: !!data.me?.staff, bannedUntil: until } };
    },
    post: async (body) => {
      const { data, error } = await call(`${prefix}_post`, { p_body: body });
      if (error || !data) return { ok: false, reason: error?.code === '42501' ? 'login' : 'error', waitMs: null };
      if (data.ok) return { ok: true, id: Number(data.id) };
      return { ok: false, reason: (data.reason as CommentRefusal) ?? 'error', waitMs: typeof data.wait_ms === 'number' ? data.wait_ms : null };
    },
    remove: async (id) => { const { data, error } = await call(`${prefix}_delete`, { p_id: id }); return !error && !!data?.ok; },
    report: async (id) => { const { data, error } = await call(`${prefix}_report`, { p_id: id }); return { ok: !error && !!data?.ok, hidden: !!data?.hidden }; },
  };
}
