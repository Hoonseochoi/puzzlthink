"use client";

/**
 * 조회수 and the HYPE pill for reading articles (src/lib/articleViews.ts). Both load after render into a fixed-size
 * slot, so a prerendered page never shifts.
 *
 *   <ArticleViews section="guide" slug="wallgo" locale={locale} />   top of an article: counts this visit, shows 「조회 1,234」
 *   <ListViews section="devlog" slug={a.slug} locale={locale} />     a list item: the total and, when tagged, HYPE
 *
 * section/slug are the same keys as ArticleEngage's hearts and comments.
 */
import { useEffect, useState } from 'react';
import { Eye, Flame } from 'lucide-react';
import { type ViewStat, formatViews, hitView, viewStat } from '@/lib/articleViews';

export function HypePill({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[linear-gradient(120deg,#ff1f6b,#ff7a2f)] px-1.5 py-px font-mono text-[9px] font-black leading-[14px] tracking-[0.1em] text-white shadow-[0_0_10px_rgba(255,60,90,.45)] ${className}`}>
      <Flame size={9} strokeWidth={3} aria-hidden />HYPE
    </span>
  );
}

/** Top of an article: records this visit once per page load and shows the total (with HYPE when tagged). */
export default function ArticleViews({ section, slug, locale, className = '' }: { section: string; slug: string; locale: string; className?: string }) {
  const [stat, setStat] = useState<ViewStat | null>(null);
  useEffect(() => {
    let alive = true;
    hitView(section, slug).then(async (n) => {
      const s = await viewStat(section, slug);
      if (alive) setStat({ views: n ?? s.views, hype: s.hype });
    });
    return () => { alive = false; };
  }, [section, slug]);
  const label = locale === 'en' ? 'Views' : '조회';
  return (
    <span className={`inline-flex min-w-[84px] items-center gap-1 text-[11px] font-bold text-white/45 ${className}`} aria-live="polite">
      <Eye size={13} aria-hidden />
      <span>{label}</span>
      <span className="font-mono tabular-nums text-white/70">{stat ? formatViews(stat.views, locale) : '–'}</span>
      {stat?.hype && <HypePill className="ml-1" />}
    </span>
  );
}

/** A list item's count: the total and the HYPE pill. Renders an empty fixed-height slot until it loads. */
export function ListViews({ section, slug, locale, className = '', tone = 'dark' }: { section: string; slug: string; locale: string; className?: string; tone?: 'dark' | 'light' }) {
  const [stat, setStat] = useState<ViewStat | null>(null);
  useEffect(() => {
    let alive = true;
    viewStat(section, slug).then((s) => { if (alive) setStat(s); });
    return () => { alive = false; };
  }, [section, slug]);
  const color = tone === 'light' ? 'text-black/40' : 'text-white/40';
  return (
    <span className={`inline-flex h-4 items-center gap-1 text-[10.5px] font-bold ${color} ${className}`} title={locale === 'en' ? 'Views' : '조회수'}>
      {stat && stat.views > 0 && <><Eye size={11} aria-hidden /><span className="font-mono tabular-nums">{formatViews(stat.views, locale)}</span></>}
      {stat?.hype && <HypePill />}
    </span>
  );
}
