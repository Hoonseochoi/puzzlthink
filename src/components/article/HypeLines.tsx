"use client";

/**
 * HYPE one-liners: the articles tagged HYPE now (article_hype: top 3 per section by views in the last 24 hours),
 * each as one line 「HYPE · title · 조회 2,310」 that opens the article. useHypeLines feeds the home 「고수들의 비법」
 * banner (mixed in between the columns); HypeLines is the slim strip on the masters hub. Fixed height, no ads.
 */
import { useEffect, useState } from 'react';
import { ChevronRight, Eye } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { formatViews, loadArticleIndex, loadHype } from '@/lib/articleViews';
import { HypePill } from './ArticleViews';

export type HypeLine = { key: string; path: string; title: string; views: number };

/** The current HYPE articles as lines (titles from /article-index.json), at most `max`. null until loaded. */
export function useHypeLines(locale: string, max = 5): HypeLine[] | null {
  const [lines, setLines] = useState<HypeLine[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadHype().then(async (items) => {
      if (!items.length) { if (alive) setLines([]); return; }
      const index = await loadArticleIndex();
      const out: HypeLine[] = [];
      for (const h of items) {
        const ref = index[`${h.section}/${h.slug}`];
        if (ref) out.push({ key: `${h.section}/${h.slug}`, path: ref.path, title: locale === 'en' ? ref.en : ref.ko, views: h.views });
        if (out.length >= max) break;
      }
      if (alive) setLines(out);
    });
    return () => { alive = false; };
  }, [locale, max]);
  return lines;
}

const ADVANCE_MS = 4000;

/** The masters hub's strip: one HYPE article at a time, turning every 4 s (pauses on hover). */
export default function HypeLines({ locale }: { locale: string }) {
  const lines = useHypeLines(locale);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = lines?.length ?? 0;
  useEffect(() => {
    if (paused || n < 2) return;
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') setI((v) => (v + 1) % n); }, ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [paused, n]);

  const en = locale === 'en';
  const box = 'flex h-11 items-center gap-2 overflow-hidden rounded-[14px] border border-[#ff4d6d]/30 bg-[linear-gradient(100deg,rgba(255,31,107,.12),rgba(255,255,255,.02)_60%)] px-3';
  if (!lines || !n) {
    return (
      <div className={box}>
        <HypePill />
        <span className="min-w-0 truncate text-[12.5px] font-bold text-white/45">{lines ? (en ? 'The most-read articles of the day show up here, one line each.' : '하루 조회수가 높은 글이 여기에 한 줄씩 떠요.') : ''}</span>
      </div>
    );
  }
  const line = lines[i % n];
  return (
    <Link href={line.path} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className={`${box} transition hover:border-[#ff4d6d]/60`}>
      <HypePill />
      <span key={line.key} className="flex min-w-0 flex-1 items-center gap-2 animate-[iconChip_.35s_ease-out] motion-reduce:animate-none">
        <span className="min-w-0 flex-1 truncate text-[13px] font-black text-white/90">{line.title}</span>
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-white/45"><Eye size={12} aria-hidden />{en ? '' : '조회 '}<span className="font-mono tabular-nums">{formatViews(line.views, locale)}</span></span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
        <span className="font-mono text-[9.5px] font-bold text-white/30">{(i % n) + 1}/{n}</span>
        <ChevronRight size={15} className="text-white/40" />
      </span>
    </Link>
  );
}
