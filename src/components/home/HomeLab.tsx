"use client";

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

const ROWS = 6;
const HYPE_MAX = 3;
const TAG = { devlog: '#ffd36e', gameTheory: '#c3b3ff' } as const;
const COPY = {
  ko: { title: '퍼띵 연구소', note: '칼럼 · 공략 · 게임 이론', all: '전체', fresh: '새 글', views: (n: string) => `조회 ${n}`, more: '연구소 글 전체 보기' },
  en: { title: 'PUZZLTHINK Lab', note: 'Columns · guides · game theory', all: 'All', fresh: 'New', views: (n: string) => `${n} views`, more: 'Browse every article' },
} as const;

/**
 * 퍼띵 연구소 on the home (owner 12/27): the day's HYPE articles first (article_hype, at most three), then the newest
 * columns. Always six rows (five on phones): the new articles are in the server HTML, and the HYPE rows take the top
 * places when they arrive, so nothing below moves.
 */
export default function HomeLab({ latest, className = '' }: { latest: LabPick[]; className?: string }) {
  const locale = useLocale();
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const hype = (useHypeLines(locale, HYPE_MAX) ?? []).slice(0, HYPE_MAX);
  const fresh = latest.filter((a) => !hype.some((h) => h.path === a.path)).slice(0, ROWS - hype.length);
  const row = 'flex h-[46px] items-center gap-2 px-3.5 transition hover:bg-white/[.06] active:bg-white/10 lg:h-[50px] lg:px-4';
  const title = 'min-w-0 flex-1 truncate text-[13px] font-black tracking-[-0.03em] lg:text-[14px]';
  const meta = 'shrink-0 font-mono text-[10px] font-bold text-white/45';
  return (
    <section className={className}>
      <SectionHead title={<span className="flex items-center gap-1.5"><LabMark size={24} uid="homelab" still />{c.title}</span>} note={c.note}
        action={<Link href="/lab" onClick={() => homeClick('lab', 'all')} className={`${MORE} text-black/60 hover:text-black`}>{c.all}<ChevronRight size={14} /></Link>} />
      <div className="mx-4 mt-3 overflow-hidden rounded-[22px] bg-[#17201e] text-white shadow-[0_10px_30px_rgba(23,32,30,.16)] sm:mx-6 lg:mx-0 lg:rounded-[26px]">
        <ul className="divide-y divide-white/[.07] lg:grid lg:grid-cols-2 lg:divide-y-0">
          {hype.map((h, i) => (
            <li key={`h:${h.key}`} className={`lg:border-b lg:border-white/[.07] ${i === ROWS - 1 ? 'max-lg:hidden' : ''}`}>
              <Link href={h.path} onClick={() => homeClick('lab', 'hype')} className={`${row} bg-[linear-gradient(100deg,rgba(255,31,107,.16),transparent_62%)]`}>
                <HypePill className="h-[18px] px-2 text-[9.5px]" />
                <span className={title}>{h.title}</span>
                <span className={meta}>{c.views(formatViews(h.views, locale))}</span>
              </Link>
            </li>
          ))}
          {fresh.map((a, i) => (
            <li key={a.key} className={`lg:border-b lg:border-white/[.07] ${hype.length + i === ROWS - 1 ? 'max-lg:hidden' : ''}`}>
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
