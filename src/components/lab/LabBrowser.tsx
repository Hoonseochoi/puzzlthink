"use client";

// The 게임 연구소 browser (/lab): search, section tabs, series and game filters, newest/popular sort and a compact
// list with 더 보기. With no filter set it also shows the front: 새 글, the 개발 blog panel and the series tiles.
// Every article arrives from the server (src/content/lab.ts → labItems in the page) and is filtered here, so typing
// never waits on the network. The filters live in the URL (?c=devlog&s=devlog-ai&g=wallgo&q=…&sort=popular): the
// server renders the same state on a fresh load, and tabs and tiles are real links that work without JavaScript.
//
// Ads: the same AdBand ('list' unit, no new unit) as before, at most three on the page: one between the front and
// the list, and inside the list after the 10th and the 30th row. Each band keeps the ~150px clearance to the nearest
// control (src/components/AdBand.tsx): the list rows' meta line and the list heading are plain text.
import { Fragment, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, Flame, NotebookPen, Search, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import { ListViews } from '@/components/article/ArticleViews';
import { viewStat } from '@/lib/articleViews';
import { type LabCat, type LabCatMeta, type LabFilter, type LabGameMeta, type LabItem, type LabSeriesMeta, labDate, labQuery } from './labShared';

type Loc = 'ko' | 'en';

const UI = {
  ko: {
    search: '글 제목, 게임 이름, 키워드로 찾기', clear: '지우기', all: '전체', sections: '섹션',
    newTitle: '새 글', newBadge: 'NEW', minutes: (n: number) => `${n}분`,
    blogEyebrow: 'PUZZLTHINK DEV BLOG', blogTitle: '개발 blog', blogLead: '게임과 AI, 사이트를 만든 기록. 고수들의 비법도 여기 있어요.',
    blogAll: (n: number) => `개발 blog 글 ${n}편 모두 보기`, blogHome: '블로그 홈',
    seriesTitle: '연재 시리즈', seriesCount: (n: number) => `${n}편`,
    listTitle: '모든 글', results: (n: number) => `${n}편`, sortNew: '최신순', sortPopular: '인기순', loadingViews: '조회수 불러오는 중…',
    allGames: '모든 게임', gameLabel: '게임', seriesAllChip: '전체',
    more: (shown: number, total: number) => `더 보기 · ${shown} / ${total}`,
    empty: '조건에 맞는 글이 없어요.', reset: '필터 초기화', sectionHome: '섹션 홈', seriesHome: '시리즈 처음부터', searchFor: (q: string) => `“${q}” 검색 결과`,
  },
  en: {
    search: 'Search by title, game or keyword', clear: 'Clear', all: 'All', sections: 'Sections',
    newTitle: 'New', newBadge: 'NEW', minutes: (n: number) => `${n} min`,
    blogEyebrow: 'PUZZLTHINK DEV BLOG', blogTitle: 'Dev blog', blogLead: "How the games, their AIs and the site were built — and the masters' secrets.",
    blogAll: (n: number) => `All ${n} dev blog posts`, blogHome: 'Blog home',
    seriesTitle: 'Series', seriesCount: (n: number) => `${n}`,
    listTitle: 'All articles', results: (n: number) => `${n}`, sortNew: 'Newest', sortPopular: 'Popular', loadingViews: 'Loading views…',
    allGames: 'All games', gameLabel: 'Game', seriesAllChip: 'All',
    more: (shown: number, total: number) => `Show more · ${shown} / ${total}`,
    empty: 'No article matches.', reset: 'Reset filters', sectionHome: 'Section home', seriesHome: 'Series from the start', searchFor: (q: string) => `Results for “${q}”`,
  },
} as const;

/** Rows per page of the list (더 보기 adds as many). */
const PAGE = 20;
/** List rows after which an AdBand sits (only when enough rows follow; see the file header). */
const BAND_AFTER = [10, 30];
const DEVLOG_GOLD = '#ffcc4d';

type Props = {
  locale: Loc;
  items: LabItem[];
  categories: LabCatMeta[];
  series: LabSeriesMeta[];
  /** Series ids for the front's tiles, in order. */
  frontSeries: string[];
  games: LabGameMeta[];
  /** Keys of the 새 글 strip, newest first, and which of them carry the NEW badge. */
  newest: string[];
  fresh: string[];
  initial: LabFilter;
};

const active = (f: LabFilter) => !!(f.c || f.s || f.g || f.q.trim());

export default function LabBrowser({ locale, items, categories, series, frontSeries, games, newest, fresh, initial }: Props) {
  const ui = UI[locale];
  const href = (q: string) => `/${locale}/lab${q}`;
  const [f, setF] = useState<LabFilter>(initial);
  const [shown, setShown] = useState(PAGE);
  const [views, setViews] = useState<Map<string, number> | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollReq, setScrollReq] = useState(0);
  const firstRender = useRef(true);

  const cat = (id: LabCat) => categories.find((c) => c.id === id)!;
  const seriesById = useMemo(() => new Map(series.map((s) => [s.id, s])), [series]);
  const byKey = useMemo(() => new Map(items.map((a) => [a.k, a])), [items]);
  const gameName = useMemo(() => new Map(games.map((g) => [g.id, g.name])), [games]);

  // Keep the URL in step (no navigation: the server would render the same state).
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const url = `${window.location.pathname}${labQuery(f)}`;
    window.history.replaceState(window.history.state, '', url);
  }, [f]);

  // 인기순: every article's total, in one batched call (src/lib/articleViews.ts).
  const wantViews = f.sort === 'popular';
  useEffect(() => {
    if (!wantViews || views) return;
    let alive = true;
    Promise.all(items.map((a) => { const [sec, slug] = a.v.split('/'); return viewStat(sec, slug).then((s) => [a.k, s.views] as const); }))
      .then((rows) => { if (alive) setViews(new Map(rows)); });
    return () => { alive = false; };
  }, [wantViews, views, items]);

  const filtered = useMemo(() => {
    const tokens = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = items.filter((a) => (!f.c || a.c === f.c) && (!f.s || a.s === f.s) && (!f.g || a.g.includes(f.g)) && tokens.every((t) => a.q.includes(t)));
    if (f.sort === 'popular' && views) {
      const order = new Map(items.map((a, i) => [a.k, i]));
      return [...list].sort((a, b) => (views.get(b.k) ?? 0) - (views.get(a.k) ?? 0) || order.get(a.k)! - order.get(b.k)!);
    }
    return list;
  }, [items, f, views]);

  /** Changes filters; from the front, brings the list (now right under the tabs) into view. */
  const update = (next: Partial<LabFilter>, scroll = false) => {
    setF((prev) => ({ ...prev, ...next }));
    setShown(PAGE);
    if (scroll) setScrollReq((n) => n + 1);
  };
  useEffect(() => {
    if (!scrollReq) return;
    const el = listRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }, [scrollReq]);
  /** A link that sets filters in place (and still works as a plain link). */
  const filterLink = (next: Partial<LabFilter>) => {
    const target: LabFilter = { c: null, s: null, g: null, q: '', sort: f.sort, ...next };
    return {
      href: href(labQuery(target)),
      onClick: (e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        update(target, true);
      },
    };
  };

  const isFront = !active(f);
  const catSeries = f.c ? series.filter((s) => s.c === f.c) : [];
  const devlog = categories.find((c) => c.id === 'devlog');
  const devlogSeries = series.filter((s) => s.c === 'devlog');
  const devlogLatest = items.filter((a) => a.c === 'devlog').slice(0, 4);
  const visible = filtered.slice(0, shown);
  const bands = BAND_AFTER.filter((n) => visible.length >= n + 6);

  // The list's heading: what is being shown, and a link to the section's or series' own page.
  const sel = f.s ? seriesById.get(f.s) : undefined;
  const heading = sel ? sel.title : f.c ? cat(f.c).title : f.q.trim() ? ui.searchFor(f.q.trim()) : f.g ? gameName.get(f.g) ?? ui.listTitle : ui.listTitle;
  const headingLink = sel ? { href: sel.href, label: ui.seriesHome } : f.c ? { href: cat(f.c).href, label: f.c === 'devlog' ? ui.blogHome : ui.sectionHome } : null;

  return (
    <div>
      {/* search */}
      <form role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative mt-5">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/35" aria-hidden />
        <input type="search" name="q" value={f.q} onChange={(e) => update({ q: e.target.value })} placeholder={ui.search} aria-label={ui.search} enterKeyHint="search"
          className="h-12 w-full rounded-2xl border border-black/10 bg-white pl-11 pr-11 text-[15px] font-bold text-[#17201e] shadow-[0_4px_14px_rgba(30,38,36,.05)] outline-none placeholder:font-medium placeholder:text-black/35 focus:border-[#12a594] focus:ring-2 focus:ring-[#12a594]/20 [&::-webkit-search-cancel-button]:hidden" />
        {f.q && (
          <button type="button" onClick={() => update({ q: '' })} aria-label={ui.clear} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-black/40 hover:bg-black/5 hover:text-black">
            <X size={16} />
          </button>
        )}
      </form>

      {/* section tabs */}
      <nav aria-label={ui.sections} className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <a {...filterLink({ q: f.q })} aria-current={!f.c ? 'page' : undefined}
          className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-black transition ${!f.c ? 'bg-[#17201e] text-white' : 'bg-white text-black/60 ring-1 ring-black/[0.08] hover:text-black'}`}>
          {ui.all}<span className={`font-mono text-[11px] ${!f.c ? 'text-white/55' : 'text-black/35'}`}>{items.length}</span>
        </a>
        {categories.map((c) => {
          const on = f.c === c.id;
          const blog = c.id === 'devlog';
          return (
            <a key={c.id} {...filterLink({ c: c.id, q: f.q })} aria-current={on ? 'page' : undefined} style={{ ['--accent' as string]: c.accent }}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-black transition ${on ? (blog ? 'bg-[#0a0b10] text-[#ffcc4d] ring-1 ring-[#ffcc4d]/60' : 'bg-[#17201e] text-white')
                : blog ? 'bg-[#0a0b10] text-white ring-1 ring-[#ffcc4d]/40 hover:ring-[#ffcc4d]' : 'bg-white text-black/60 ring-1 ring-black/[0.08] hover:text-black'}`}>
              {blog ? <NotebookPen size={13} className="text-[#ffcc4d]" /> : <span className="h-2 w-2 rounded-full bg-(--accent)" />}
              {c.title}<span className={`font-mono text-[11px] ${on || blog ? 'text-white/45' : 'text-black/35'}`}>{c.count}</span>
            </a>
          );
        })}
      </nav>

      {isFront && (
        <>
          {/* 새 글 */}
          {newest.length > 0 && (
            <section aria-labelledby="lab-new" className="mt-7">
              <h2 id="lab-new" className="flex items-center gap-1.5 text-[18px] font-black tracking-[-0.03em]"><Flame size={17} className="text-[#ff6b4a]" />{ui.newTitle}</h2>
              <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {newest.map((k, i) => {
                  const a = byKey.get(k);
                  if (!a) return null;
                  return (
                    <li key={k} className={`w-[72%] shrink-0 snap-start sm:w-auto ${i >= 4 ? 'sm:hidden' : ''}`} style={{ ['--card' as string]: a.col }}>
                      <Link href={a.p} className="group flex h-full flex-col rounded-[18px] border border-black/[0.07] bg-white p-3.5 transition hover:border-black/15 hover:shadow-[0_10px_24px_rgba(30,38,36,.08)]">
                        <span className="flex items-center gap-1.5 text-[10.5px] font-black">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-(--card)" />
                          <span className="truncate text-black/50">{cat(a.c).tag}{a.s && seriesById.get(a.s) ? ` · ${seriesById.get(a.s)!.title}` : ''}</span>
                          {fresh.includes(k) && <span className="ml-auto shrink-0 rounded-full bg-[#ff6b4a] px-1.5 py-px font-mono text-[9px] tracking-[0.08em] text-white">{ui.newBadge}</span>}
                        </span>
                        <b className="mt-2 line-clamp-2 break-keep text-[14.5px] font-black leading-[1.35] tracking-[-0.02em] text-[#17201e] group-hover:underline">{a.t}</b>
                        <span className="mt-auto pt-2 font-mono text-[11px] font-bold text-black/35">{labDate(a.d)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* 개발 blog */}
          {devlog && (
            <section aria-labelledby="lab-blog" className="mt-8 overflow-hidden rounded-[24px] bg-[#0a0b10] p-5 text-[#eceff4] shadow-[0_16px_40px_rgba(10,11,16,.18)] sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#ffcc4d]"><NotebookPen size={12} />{ui.blogEyebrow}</p>
                  <h2 id="lab-blog" className="mt-1.5 text-[24px] font-black tracking-[-0.04em]">{ui.blogTitle}</h2>
                  <p className="mt-1 break-keep text-[13px] text-white/55">{ui.blogLead}</p>
                </div>
                <Link href={devlog.href} className="flex shrink-0 items-center gap-1 text-[12.5px] font-black text-[#ffcc4d] hover:underline">{ui.blogHome}<ArrowRight size={13} /></Link>
              </div>
              <ul className="-mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {devlogSeries.map((s) => (
                  <li key={s.id} className="shrink-0">
                    <a {...filterLink({ c: 'devlog', s: s.id })} className="flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[12.5px] font-black text-white/80 hover:border-[#ffcc4d]/70 hover:text-white">
                      {s.title}<span className="font-mono text-[11px] text-white/40">{s.n}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">
                {devlogLatest.map((a) => (
                  <li key={a.k} className="border-t border-white/[0.08]">
                    <Link href={a.p} className="group flex items-start gap-2.5 py-3">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: a.col }} />
                      <span className="min-w-0">
                        <b className="line-clamp-2 break-keep text-[14px] font-black leading-snug text-white/90 group-hover:text-[#ffcc4d]">{a.t}</b>
                        <span className="mt-0.5 block font-mono text-[11px] font-bold text-white/35">{labDate(a.d)}{a.s && seriesById.get(a.s) ? ` · ${seriesById.get(a.s)!.title}` : ''}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <a {...filterLink({ c: 'devlog' })} className="mt-2 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#ffcc4d] text-[13.5px] font-black text-[#0a0b10] transition hover:brightness-105">
                {ui.blogAll(devlog.count)}<ArrowRight size={14} />
              </a>
            </section>
          )}

          {/* 연재 시리즈 */}
          {frontSeries.length > 0 && (
            <section aria-labelledby="lab-series" className="mt-9">
              <h2 id="lab-series" className="text-[18px] font-black tracking-[-0.03em]">{ui.seriesTitle}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {frontSeries.map((id) => {
                  const s = seriesById.get(id);
                  if (!s) return null;
                  const c = cat(s.c);
                  return (
                    <li key={id} style={{ ['--accent' as string]: s.c === 'devlog' ? DEVLOG_GOLD : c.accent }}>
                      <a {...filterLink({ c: s.c, s: id })} className="group flex h-full flex-col rounded-[16px] border-l-4 border-(--accent) bg-white p-3 ring-1 ring-black/[0.06] transition hover:ring-black/15">
                        <span className="text-[10.5px] font-black text-black/40">{c.tag} · {ui.seriesCount(s.n)}</span>
                        <b className="mt-0.5 break-keep text-[14.5px] font-black leading-snug tracking-[-0.02em] text-[#17201e] group-hover:underline">{s.title}</b>
                        <span className="mt-1 line-clamp-2 break-keep text-[11.5px] leading-[1.45] text-black/45 max-sm:hidden">{s.lead}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* The band's bottom padding plus the list heading (text) keeps the sort buttons ~150px away. */}
          <AdBand className="pb-28 pt-36" />
        </>
      )}

      {/* the list */}
      <div ref={listRef} className={`scroll-mt-20 ${isFront ? '' : 'mt-6'}`}>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <h2 className="min-w-0 break-keep text-[20px] font-black tracking-[-0.03em]">
            {heading} <span className="font-mono text-[13px] font-bold text-black/35">{ui.results(filtered.length)}</span>
          </h2>
          {headingLink && <Link href={headingLink.href} className="flex shrink-0 items-center gap-1 text-[12.5px] font-black text-[#0f8a7b] hover:underline">{headingLink.label}<ArrowRight size={13} /></Link>}
        </div>
        {f.c && cat(f.c).desc && !f.s && <p className="mt-1 break-keep text-[13px] text-black/50">{cat(f.c).desc}</p>}
        {sel?.lead && <p className="mt-1 break-keep text-[13px] text-black/50">{sel.lead}</p>}

        {/* series chips of the chosen section */}
        {catSeries.length > 1 && (
          <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            <button type="button" onClick={() => update({ s: null })} aria-pressed={!f.s}
              className={`h-8 shrink-0 rounded-full px-3 text-[12.5px] font-black ${!f.s ? 'bg-[#12a594] text-white' : 'bg-white text-black/55 ring-1 ring-black/[0.08] hover:text-black'}`}>{ui.seriesAllChip}</button>
            {catSeries.map((s) => (
              <button key={s.id} type="button" onClick={() => update({ s: f.s === s.id ? null : s.id })} aria-pressed={f.s === s.id}
                className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12.5px] font-black ${f.s === s.id ? 'bg-[#12a594] text-white' : 'bg-white text-black/55 ring-1 ring-black/[0.08] hover:text-black'}`}>
                {s.title}<span className={`font-mono text-[11px] ${f.s === s.id ? 'text-white/60' : 'text-black/30'}`}>{s.n}</span>
              </button>
            ))}
          </div>
        )}

        {/* sort and game */}
        <div className="mt-3 flex items-center gap-2">
          <div role="group" className="flex shrink-0 rounded-full bg-black/[0.05] p-0.5">
            {(['new', 'popular'] as const).map((s) => (
              <button key={s} type="button" onClick={() => update({ sort: s })} aria-pressed={f.sort === s}
                className={`h-8 rounded-full px-3.5 text-[12.5px] font-black transition ${f.sort === s ? 'bg-white text-[#17201e] shadow-sm' : 'text-black/45 hover:text-black'}`}>
                {s === 'new' ? ui.sortNew : ui.sortPopular}
              </button>
            ))}
          </div>
          <select value={f.g ?? ''} onChange={(e) => update({ g: e.target.value || null })} aria-label={ui.gameLabel}
            className="h-9 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-3 text-[12.5px] font-black text-black/70 outline-none focus:border-[#12a594] sm:max-w-[240px] sm:flex-none">
            <option value="">{ui.allGames}</option>
            {games.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.n})</option>)}
          </select>
          {active(f) && (
            <button type="button" onClick={() => update({ c: null, s: null, g: null, q: '' })} className="ml-auto flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-black text-black/45 hover:bg-black/5 hover:text-black">
              <X size={13} />{ui.reset}
            </button>
          )}
        </div>
        {f.sort === 'popular' && !views && <p className="mt-2 text-[12px] font-bold text-black/40" aria-live="polite">{ui.loadingViews}</p>}

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-[18px] bg-white/70 p-8 text-center ring-1 ring-black/[0.06]">
            <p className="text-[14px] font-bold text-black/55">{ui.empty}</p>
            <button type="button" onClick={() => update({ c: null, s: null, g: null, q: '' })} className="mt-3 rounded-full bg-[#17201e] px-4 py-2 text-[13px] font-black text-white">{ui.reset}</button>
          </div>
        ) : (
          [0, ...bands].map((start, ri) => {
            const end = bands[ri] ?? visible.length;
            return (
              <Fragment key={`run-${start}`}>
                {ri > 0 && <AdBand key={`band-${start}`} className="pb-28 pt-36" />}
                <ul className={`${ri ? '' : 'mt-3'} divide-y divide-black/[0.07] overflow-hidden rounded-[18px] bg-white ring-1 ring-black/[0.06]`}>
                  {visible.slice(start, end).map((a) => <Row key={a.k} a={a} c={cat(a.c)} tag={!f.c} series={a.s ? seriesById.get(a.s) : undefined} gameName={gameName} locale={locale} />)}
                </ul>
              </Fragment>
            );
          })
        )}

        {visible.length < filtered.length && (
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-[#17201e] text-[14px] font-black text-white transition hover:bg-black">
            {ui.more(visible.length, filtered.length)}
          </button>
        )}
      </div>
    </div>
  );
}

/** One compact row: section tag (left out when a section is chosen) and series (text), the title (the link), then date, reading time, game and views. */
function Row({ a, c, tag, series, gameName, locale }: { a: LabItem; c: LabCatMeta; tag: boolean; series?: LabSeriesMeta; gameName: Map<string, string>; locale: Loc }) {
  const ui = UI[locale];
  const blog = a.c === 'devlog';
  const [section, slug] = a.v.split('/');
  const games = a.g.map((g) => gameName.get(g)).filter(Boolean).slice(0, 2).join(' · ');
  return (
    <li className="relative px-4 py-3 sm:px-5" style={{ ['--card' as string]: a.col }}>
      <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-(--card)" />
      {(tag || series) && <p className="mb-1 flex min-w-0 items-center gap-1.5 text-[11px] font-black">
        {tag && <span className={`shrink-0 rounded-full px-2 py-px ${blog ? 'bg-[#0a0b10] text-[#ffcc4d]' : 'bg-black/[0.05] text-black/60'}`}>{c.tag}</span>}
        {series && <span className="min-w-0 truncate text-black/40">{series.title}</span>}
      </p>}
      <Link href={a.p} className="block break-keep text-[15px] font-black leading-[1.4] tracking-[-0.02em] text-[#17201e] hover:underline hover:decoration-(--card) hover:decoration-2 hover:underline-offset-4 sm:text-[15.5px]">{a.t}</Link>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-bold text-black/35">
        {a.d && <time dateTime={a.d}>{labDate(a.d)}</time>}
        {a.m != null && <span className="flex items-center gap-0.5"><Clock size={10} aria-hidden />{ui.minutes(a.m)}</span>}
        {games && <span className="font-sans text-black/45">{games}</span>}
        <ListViews section={section} slug={slug} locale={locale} tone="light" />
      </p>
    </li>
  );
}
