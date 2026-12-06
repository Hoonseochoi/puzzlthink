// Article footer data (supabase/migrations/20271220250000_article_engage.sql): comments and hearts for any
// (section, slug). Comments use the 개발 노트 rules and list (DevlogComments); hearts are one per member, or one per
// guest device (a random token kept in localStorage — only its hash is stored). Every rule is in the database.
import { getSupabase } from '@/lib/supabase';
import type { CommentApi, CommentRefusal, DevlogComment, DevlogCommentPage } from '@/lib/devlogComments';

/** Where an article lives. New sections need no migration: '^[a-z][a-z0-9-]{1,23}$'. */
export type ArticleSection = 'devlog' | 'game-theory' | 'guide' | 'board-games' | 'show' | 'show-game' | 'lab-sudoku' | (string & {});

/** The database's slug pattern. A nested page joins its parts with '--' (a show game: '<show>--<game>'). */
export const ARTICLE_SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const articleSlug = (...parts: string[]) => parts.join('--');

const isComment = (x: unknown): x is DevlogComment => {
  const c = x as DevlogComment | null;
  return !!c && typeof c.id === 'number' && typeof c.body === 'string';
};

/** The comment list's calls for one article. Delete and report go by comment id (the devlog functions serve every section). */
export function articleCommentApi(section: ArticleSection, slug: string): CommentApi {
  const call = async (name: string, args: Record<string, unknown>) => {
    const supabase = getSupabase();
    if (!supabase) return { data: null, error: { code: 'offline' } };
    return supabase.rpc(name, args);
  };
  return {
    list: async (): Promise<DevlogCommentPage | null> => {
      const { data, error } = await call('article_comment_list', { p_section: section, p_slug: slug, p_limit: 100, p_after: 0 });
      if (error || !data) return null;
      const until = typeof data.me?.banned_until === 'string' ? Date.parse(data.me.banned_until) || null : null;
      return {
        count: Number(data.count) || 0,
        items: Array.isArray(data.items) ? (data.items as unknown[]).filter(isComment) : [],
        me: { member: !!data.me?.member, staff: !!data.me?.staff, bannedUntil: until },
      };
    },
    post: async (body) => {
      const { data, error } = await call('article_comment_post', { p_section: section, p_slug: slug, p_body: body });
      if (error || !data) return { ok: false, reason: error?.code === '42501' ? 'login' : 'error', waitMs: null };
      if (data.ok) return { ok: true, id: Number(data.id) };
      const reason = data.reason === 'section' ? 'slug' : (data.reason as CommentRefusal) ?? 'error';
      return { ok: false, reason, waitMs: typeof data.wait_ms === 'number' ? data.wait_ms : null };
    },
    remove: async (id) => { const { data, error } = await call('devlog_comment_delete', { p_id: id }); return !error && !!data?.ok; },
    report: async (id) => { const { data, error } = await call('devlog_comment_report', { p_id: id }); return { ok: !error && !!data?.ok, hidden: !!data?.hidden }; },
  };
}

// ── Hearts ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const DEVICE_KEY = 'pt-heart-device';
let memoryToken: string | null = null;

/** This browser's guest token (43 random base64url characters). Kept in localStorage; per tab when that is blocked. */
export function heartDevice(): string {
  try {
    const kept = window.localStorage.getItem(DEVICE_KEY);
    if (kept && /^[A-Za-z0-9_-]{32,64}$/.test(kept)) return kept;
  } catch { /* private mode */ }
  if (!memoryToken) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    memoryToken = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  try { window.localStorage.setItem(DEVICE_KEY, memoryToken); } catch { /* keep it for this tab */ }
  return memoryToken;
}

export type HeartState = { count: number; mine: boolean };
export type HeartRefusal = 'rate' | 'busy' | 'device' | 'error';

export async function getHeart(section: ArticleSection, slug: string): Promise<HeartState | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('article_heart_get', { p_section: section, p_slug: slug, p_device: heartDevice() });
  if (error || !data) return null;
  return { count: Number(data.count) || 0, mine: !!data.mine };
}

export async function setHeart(section: ArticleSection, slug: string, on: boolean): Promise<{ ok: true; count: number; on: boolean } | { ok: false; reason: HeartRefusal }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'error' };
  const { data, error } = await supabase.rpc('article_heart_set', { p_section: section, p_slug: slug, p_on: on, p_device: heartDevice() });
  if (error || !data) return { ok: false, reason: 'error' };
  if (!data.ok) return { ok: false, reason: (['rate', 'busy', 'device'].includes(data.reason) ? data.reason : 'error') as HeartRefusal };
  return { ok: true, count: Number(data.count) || 0, on: !!data.on };
}
