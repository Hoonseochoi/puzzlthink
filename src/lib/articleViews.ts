"use client";

// 조회수 and HYPE (supabase/migrations/20271231130000_article_views.sql). Pages stay prerendered: everything loads in
// the browser after render. An article page counts itself once (article_view_hit: at most once per visitor per
// article per KST day, bots ignored, keyed by the member or the hearts' guest token, hashed in the database). Lists
// ask for many totals in one call (article_view_counts), batched across the components that render in the same tick.
import { getSupabase } from '@/lib/supabase';
import { heartDevice } from '@/lib/articleEngage';

export type ViewStat = { views: number; hype: boolean };
export type HypeItem = { section: string; slug: string; views24h: number; views: number };

const key = (section: string, slug: string) => `${section}/${slug}`;
const stats = new Map<string, Promise<ViewStat>>();
let queue: { k: string; resolve: (s: ViewStat) => void }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  const batch = queue;
  queue = [];
  timer = null;
  const got = new Map<string, ViewStat>();
  const supabase = getSupabase();
  if (supabase) {
    for (let i = 0; i < batch.length; i += 300) {
      try {
        const { data } = await supabase.rpc('article_view_counts', { p_keys: batch.slice(i, i + 300).map((b) => b.k) });
        if (Array.isArray(data)) for (const r of data as { section: string; slug: string; views: number; hype: boolean }[]) got.set(key(r.section, r.slug), { views: Number(r.views) || 0, hype: !!r.hype });
      } catch { /* the lists show no count */ }
    }
  }
  for (const b of batch) b.resolve(got.get(b.k) ?? { views: 0, hype: false });
}

/** One article's total views and HYPE flag (cached for the page load; requests in the same tick share one call). */
export function viewStat(section: string, slug: string): Promise<ViewStat> {
  const k = key(section, slug);
  let p = stats.get(k);
  if (!p) {
    p = new Promise<ViewStat>((resolve) => { queue.push({ k, resolve }); });
    stats.set(k, p);
    timer ??= setTimeout(flush, 0);
  }
  return p;
}

/** Counts this visit (the database decides whether it is new today) and returns the article's total, or null. */
export async function hitView(section: string, slug: string): Promise<number | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return (await viewStat(section, slug)).views;
  try {
    const { data, error } = await supabase.rpc('article_view_hit', { p_section: section, p_slug: slug, p_device: heartDevice() });
    if (error || !data) return null;
    const n = Number(data.count) || 0;
    const prev = stats.get(key(section, slug));
    const hype = prev ? (await prev).hype : (await viewStat(section, slug)).hype;
    stats.set(key(section, slug), Promise.resolve({ views: n, hype }));
    return n;
  } catch { return null; }
}

let hypePromise: Promise<HypeItem[]> | null = null;
/** The articles tagged HYPE now (top 3 per section by views in the last 24 hours, at least 20 each), most viewed first. */
export function loadHype(): Promise<HypeItem[]> {
  hypePromise ??= (async () => {
    const supabase = getSupabase();
    if (!supabase) return [];
    try {
      const { data } = await supabase.rpc('article_hype', { p_limit: 12 });
      if (!Array.isArray(data)) return [];
      return (data as { section: string; slug: string; views_24h: number; views: number }[])
        .filter((r) => r && typeof r.section === 'string' && typeof r.slug === 'string')
        .map((r) => ({ section: r.section, slug: r.slug, views24h: Number(r.views_24h) || 0, views: Number(r.views) || 0 }));
    } catch { return []; }
  })();
  return hypePromise;
}

export const formatViews = (n: number, locale: string) => n.toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR');

export type ArticleRef = { path: string; ko: string; en: string };
let indexPromise: Promise<Record<string, ArticleRef>> | null = null;
/** Title and path of every reading article by 'section/slug' (the static /article-index.json), fetched when needed. */
export function loadArticleIndex(): Promise<Record<string, ArticleRef>> {
  indexPromise ??= fetch('/article-index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return indexPromise;
}
