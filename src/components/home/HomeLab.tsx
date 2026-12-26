"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { formatViews } from '@/lib/articleViews';
import LabMark from '../LabMark';
import { HypePill } from '../article/ArticleViews';
import { useHypeLines } from '../article/HypeLines';
import { homeClick } from './homeClick';
import { MORE, SectionHead } from './HomeTiles';

/** A new article of the lab, as the home page (server) hands it over: nothing here pulls in the article registries. */
export type LabPick = { key: string; path: string; title: string; tag: string; cat: 'devlog' | 'gameTheory'; date: string };

const ROWS = 3;
const HYPE_MAX = 5;
const ADVANCE_MS = 4000;
const TAG = { devlog: '#ffd36e', gameTheory: '#c3b3ff' } as const;
const COPY = {
  ko: { title: '퍼띵 연구소', note: '칼럼 · 공략 · 게임 이론', all: '전체', fresh: '새 글', views: (n: string) => `조회 ${n}`, more: '연구소 글 전체 보기' },
  en: { title: 'PUZZLTHINK Lab', note: 'Columns · guides · game theory', all: 'All', fresh: 'New', views: (n: string) => `${n} views`, more: 'Browse every article' },
} as const;

/**
 * 퍼띵 연구소 on the home (owner 12/27): one HYPE row that turns through the day's HYPE articles (article_hype, every
 * 4 s, paused while hovered or touched), then the two newest columns. Always three rows: the new articles are in the
 * server HTML and the HYPE row takes the top place when it arrives, so nothing below moves.
 */
export default function HomeLab({ latest, className = '' }: { latest: LabPick[]; className?: string }) {
  const locale = useLocale();
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const hype = useHypeLines(locale, HYPE_MAX) ?? [];
  const n = hype.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || n < 2) return;
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') setI((v) => (v + 1) % n); }, ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [paused, n]);
  const h = n ? hype[i % n] : null;
  const fresh = latest.filter((a) => !hype.some((x) => x.path === a.path)).slice(0, h ? ROWS - 1 : ROWS);
  const row = 'flex h-[46px] items-center gap-2 px-3.5 transition hover:bg-white/[.06] active:bg-white/10 lg:h-[50px] lg:px-4';
  const title = 'min-w-0 flex-1 truncate text-[13px] font-black tracking-[-0.03em] lg:text-[14px]';
  const meta = 'shrink-0 font-mono text-[10px] font-bold text-white/45';
  return (
    <section className={className}>
      <SectionHead title={<span className="flex items-center gap-1.5"><LabMark size={24} uid="homelab" still />{c.title}</span>} note={c.note}
        action={<Link href="/lab" onClick={() => homeClick('lab', 'all')} className={`${MORE} text-black/60 hover:text-black`}>{c.all}<ChevronRight size={14} /></Link>} />
      <div className="mx-4 mt-3 overflow-hidden rounded-[22px] bg-[#17201e] text-white shadow-[0_10px_30px_rgba(23,32,30,.16)] sm:mx-6 lg:mx-0 lg:rounded-[26px]">
        <ul className="divide-y divide-white/[.07]">
          {h && (
            <li onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)} onTouchCancel={() => setPaused(false)}>
              <Link href={h.path} onClick={() => homeClick('lab', 'hype')} className={`${row} bg-[linear-gradient(100deg,rgba(255,31,107,.16),transparent_62%)]`}>
                <HypePill className="h-[18px] px-2 text-[9.5px]" />
                <span key={h.key} className={`${title} animate-[iconChip_.35s_ease-out] motion-reduce:animate-none`}>{h.title}</span>
                <span className={meta}>{c.views(formatViews(h.views, locale))}</span>
                {n > 1 && <span className="shrink-0 font-mono text-[9.5px] font-bold text-white/30">{(i % n) + 1}/{n}</span>}
              </Link>
            </li>
          )}
          {fresh.map((a) => (
            <li key={a.key}>
              <Link href={a.path} onClick={() => homeClick('lab', 'new')} className={row}>
                <span className="max-w-[92px] shrink-0 truncate rounded-full bg-white/[.09] px-2 py-[3px] text-[9.5px] font-black leading-none tracking-[-0.02em] lg:max-w-[120px]" style={{ color: TAG[a.cat] }}>{a.tag || c.fresh}</span>
                <span className={title}>{a.title}</span>
                {a.date && <span className={meta}>{a.date}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/lab" onClick={() => homeClick('lab', 'more')} className="flex h-11 items-center justify-center gap-1 bg-[#1fae8f]/20 text-[12.5px] font-black tracking-[-0.02em] text-[#8ff0d6] transition hover:bg-[#1fae8f]/30 lg:h-12 lg:text-[13.5px]">
          {c.more}<ChevronRight size={15} />
        </Link>
      </div>
    </section>
  );
}
