"use client";

// The 개발 blog frame around /devlog and every article: the support banner on top, a post list on the left that
// can be folded away (desktop) or opened as a drawer (phones), and the page in the middle. The list's folded
// state is remembered in this browser only.
import { type ReactNode, useEffect, useState } from 'react';
import { List, NotebookPen, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { BlogSupportBanner } from '@/components/SupportLink';
import { ListViews } from '@/components/article/ArticleViews';

export type BlogGroup = { id: string; label: string; items: { slug: string; title: string; date: string; accent: string }[] };

const UI = {
  ko: { list: '글 목록', home: '개발 blog 홈', fold: '목록 접기', unfold: '목록 펼치기', close: '닫기', count: (n: number) => `글 ${n}개` },
  en: { list: 'Posts', home: 'Dev blog home', fold: 'Hide the list', unfold: 'Show the list', close: 'Close', count: (n: number) => `${n} posts` },
} as const;
const FOLD_KEY = 'puzzlthink_blog_list_folded';

function PostList({ groups, active, onPick, locale }: { groups: BlogGroup[]; active: string | null; onPick?: () => void; locale: 'ko' | 'en' }) {
  return (
    <nav aria-label={UI[locale].list} className="space-y-5">
      <Link href="/devlog" onClick={onPick} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-black ${active === null ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'}`}>
        <NotebookPen size={14} className="text-[#ffcc4d]" />{UI[locale].home}
      </Link>
      {groups.map((g) => (
        <div key={g.id}>
          <p className="px-3 text-[10.5px] font-black tracking-[0.14em] text-white/35">{g.label}</p>
          <ul className="mt-1.5 space-y-0.5">
            {g.items.map((it) => {
              const on = it.slug === active;
              return (
                <li key={it.slug}>
                  <Link href={`/devlog/${it.slug}`} onClick={onPick} aria-current={on ? 'page' : undefined}
                    className={`flex gap-2.5 rounded-xl px-3 py-2 text-[13px] leading-5 transition ${on ? 'bg-white/10 font-black text-white' : 'font-bold text-white/55 hover:bg-white/[0.05] hover:text-white/85'}`}>
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: it.accent }} />
                    <span className="min-w-0"><span className="line-clamp-2 break-keep">{it.title}</span><ListViews section="devlog" slug={it.slug} locale={locale} /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function BlogShell({ groups, locale, children }: { groups: BlogGroup[]; locale: 'ko' | 'en'; children: ReactNode }) {
  const ui = UI[locale];
  const pathname = usePathname();
  const active = pathname.match(/\/devlog\/([^/?#]+)/)?.[1] ?? null;
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const [folded, setFolded] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    let saved = false;
    try { saved = localStorage.getItem(FOLD_KEY) === '1'; } catch { /* optional */ }
    const id = window.setTimeout(() => setFolded(saved), 0);
    return () => window.clearTimeout(id);
  }, []);
  const fold = (v: boolean) => { setFolded(v); try { localStorage.setItem(FOLD_KEY, v ? '1' : '0'); } catch { /* optional */ } };

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  return (
    <div className="min-h-screen bg-[#0a0b10] text-[#eceff4]">
      <BlogSupportBanner />

      {/* Phones and tablets: a bar that opens the list as a drawer. */}
      <div className="border-b border-white/[0.07] px-5 py-2.5 lg:hidden">
        <button type="button" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="blog-drawer"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 text-[12.5px] font-black text-white/80 hover:bg-white/10">
          <List size={14} />{ui.list}<span className="font-mono text-white/40">{total}</span>
        </button>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={ui.list}>
          <button type="button" aria-label={ui.close} onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/60" />
          <div id="blog-drawer" className="absolute inset-y-0 left-0 w-[84%] max-w-[320px] overflow-y-auto border-r border-white/10 bg-[#101119] px-3 pb-10 pt-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between px-2">
              <p className="text-[12px] font-black tracking-[0.1em] text-white/50">{ui.list} · {ui.count(total)}</p>
              <button type="button" onClick={() => setDrawer(false)} aria-label={ui.close} className="rounded-full p-1.5 text-white/60 hover:bg-white/10"><X size={18} /></button>
            </div>
            <PostList groups={groups} active={active} onPick={() => setDrawer(false)} locale={locale} />
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop: the list on the left, folded to a thin rail on request. */}
        <aside className={`hidden shrink-0 border-r border-white/[0.07] lg:block ${folded ? 'w-14' : 'w-72'}`}>
          <div className="sticky top-20 max-h-[calc(100dvh-5rem)] overflow-y-auto px-3 pb-10 pt-6">
            {folded ? (
              <button type="button" onClick={() => fold(false)} aria-label={ui.unfold} title={ui.unfold} className="mx-auto flex rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white"><PanelLeftOpen size={18} /></button>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between px-2">
                  <p className="text-[11px] font-black tracking-[0.12em] text-white/40">{ui.list} · {ui.count(total)}</p>
                  <button type="button" onClick={() => fold(true)} aria-label={ui.fold} title={ui.fold} className="rounded-lg p-1.5 text-white/45 hover:bg-white/10 hover:text-white"><PanelLeftClose size={16} /></button>
                </div>
                <PostList groups={groups} active={active} locale={locale} />
              </>
            )}
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
