// /lab: 게임 연구소, the magazine of everything PUZZLTHINK has written. One front page that reads as a whole: a cover
// story, a reading path for newcomers, the series worth following, then a row per category (공략 · 게임이론 · 개발 노트 ·
// 보드게임 백과 · 서바이벌 예능 · 스도쿠 연구소 once it lands). Articles come from each section's registry through
// src/content/lab.ts. The sections' own hubs (/guides, /game-theory, …) are the category pages; "전체 보기" goes there.
// A reading page: no popups (LaunchPopup skips /lab), hidden in the Play app with the other article sections
// (src/lib/playApp.ts). Share/like/comment belong to the article pages, not here.
import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, BookOpen, Clock, Grid3x3, Library, Lightbulb, NotebookPen, Sigma, Tv } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import LabMark from '@/components/LabMark';
import LabArticleCard, { labDate } from '@/components/lab/LabArticleCard';
import LabCoverArt from '@/components/lab/LabCoverArt';
import { CATEGORY_ACCENT, LAB_PATH, type LabCategoryId, coverStory, labCategories, labSeries, readingPath } from '@/content/lab';
import { SITE_URL, breadcrumbJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

type Loc = 'ko' | 'en';
const loc = (locale: string): Loc => (locale === 'en' ? 'en' : 'ko');

const COPY = {
  ko: {
    metaTitle: '게임 연구소 — 게임 공략·게임 이론·보드게임 백과·개발 노트 매거진 | PUZZLTHINK',
    metaDescription: 'PUZZLTHINK가 직접 쓴 글을 한 권의 매거진으로 모았어요. 게임별 공략, 실제 대국 데이터로 쓴 게임 이론, 보드게임 백과, 두뇌 서바이벌 예능 게임 정리, 게임과 AI를 만든 개발 노트까지.',
    keywords: ['게임 연구소', '게임 공략', '게임 이론', '보드게임 백과', '두뇌 서바이벌 게임', '데블스 플랜 게임', '개발 노트', 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: '게임 연구소',
    lead: '게임을 두고, 기록하고, 뜯어본 글을 한 권의 매거진으로.',
    intro: 'PUZZLTHINK의 게임은 직접 만들고 직접 두어 본 것들이에요. 그 과정에서 쓴 공략과 분석, 개발 기록을 여기 한데 묶었어요. 모든 글은 사이트에서 실제로 돌아가는 규칙과 실제 대국 기록을 바탕으로 썼고, 숫자에는 언제 잰 값인지, 바깥 자료에는 출처를 남겼어요.',
    total: (n: number) => `글 ${n}편`, updated: (d: string) => `${d} 업데이트`,
    cover: 'COVER STORY', read: '읽기', minutes: (n: number) => `${n}분`,
    pathTitle: '처음이라면, 이 순서로', pathLead: '게임 고르기부터 사이트가 만들어진 이야기까지 여섯 편이면 연구소가 한눈에 들어와요.',
    seriesTitle: '연재 시리즈', seriesLead: '한 주제를 여러 편에 걸쳐 쓴 글들이에요. 처음부터 차례로 읽으면 좋아요.', seriesCount: (n: number) => `${n}편`, seriesAll: '시리즈 전체',
    all: '전체 보기', nav: '카테고리',
  },
  en: {
    metaTitle: 'Game Lab — a magazine of game guides, game theory, the board-game encyclopedia and dev notes',
    metaDescription: 'Everything PUZZLTHINK has written, as one magazine: a guide for each game, game theory built on real play data, a board-game encyclopedia, the games of brain-survival shows, and notes on how the games and their AIs were made.',
    keywords: ['game lab', 'game guides', 'game theory', 'board game encyclopedia', 'brain survival show games', "Devil's Plan games", 'dev notes', 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: 'Game Lab',
    lead: 'What we wrote while playing, recording and taking our games apart — as one magazine.',
    intro: 'The games on PUZZLTHINK are ones we built and played ourselves. The guides, analyses and build notes that came out of that are gathered here. Every article is based on the rules as they actually run on the site and on real game records; numbers carry the date they were taken, and outside sources are cited.',
    total: (n: number) => `${n} articles`, updated: (d: string) => `Updated ${d}`,
    cover: 'COVER STORY', read: 'Read', minutes: (n: number) => `${n} min`,
    pathTitle: 'New here? Read in this order', pathLead: 'Six articles, from picking a game to how the site was built, give you the whole lab at a glance.',
    seriesTitle: 'Series', seriesLead: 'Topics written over several articles. Best read from the start.', seriesCount: (n: number) => `${n} articles`, seriesAll: 'Whole series',
    all: 'See all', nav: 'Categories',
  },
} as const;

type CatCopy = { title: string; tag: string; desc: string; count: (n: number, sub?: number) => string };
const CATEGORY: Record<LabCategoryId, { icon: ReactNode; ko: CatCopy; en: CatCopy }> = {
  guides: {
    icon: <Lightbulb size={18} />,
    ko: { title: '게임 공략', tag: '공략', desc: '게임마다 따로 쓴 긴 공략. 애매한 규칙부터 첫 수, 끝내기까지.', count: (n) => `게임 ${n}개` },
    en: { title: 'Game guides', tag: 'Guide', desc: 'A long guide for each game: the edge cases of the rules, openings and endgames.', count: (n) => `${n} games` },
  },
  gameTheory: {
    icon: <Sigma size={18} />,
    ko: { title: '게임이론', tag: '게임이론', desc: '실제 대국 데이터와 직접 푼 균형으로 읽는 게임 이론.', count: (n) => `글 ${n}편` },
    en: { title: 'Game theory', tag: 'Game theory', desc: 'Game theory read through real play data and equilibria we solved ourselves.', count: (n) => `${n} articles` },
  },
  devlog: {
    icon: <NotebookPen size={18} />,
    ko: { title: '데이터 분석 · 개발 노트', tag: '개발 노트', desc: '게임과 AI, 사이트를 어떻게 만들었는지 코드와 플레이 기록으로.', count: (n) => `글 ${n}편` },
    en: { title: 'Data & dev notes', tag: 'Dev notes', desc: 'How the games, their AIs and the site were built, from the code and real play records.', count: (n) => `${n} articles` },
  },
  boardGames: {
    icon: <Library size={18} />,
    ko: { title: '보드게임 백과', tag: '백과', desc: '장르와 계보, 용어까지. 보드게임과 퍼즐의 기본 지식.', count: (n) => `글 ${n}편` },
    en: { title: 'Board game encyclopedia', tag: 'Encyclopedia', desc: 'Genres, lineages and terms: the basics of board games and puzzles.', count: (n) => `${n} articles` },
  },
  shows: {
    icon: <Tv size={18} />,
    ko: { title: '두뇌 서바이벌 예능', tag: '서바이벌 예능', desc: '데블스 플랜·더 지니어스 등 방송에 나온 게임을 시즌별로 정리했어요.', count: (n, sub) => `방송 ${n}개 · 게임 ${sub ?? 0}개` },
    en: { title: 'Brain-survival shows', tag: 'Shows', desc: "The games of The Devil's Plan, The Genius and other shows, season by season.", count: (n, sub) => `${n} shows · ${sub ?? 0} games` },
  },
  sudoku: {
    icon: <Grid3x3 size={18} />,
    ko: { title: '스도쿠 연구소', tag: '스도쿠', desc: '스도쿠 풀이 기법을 단계별로.', count: (n) => `글 ${n}편` },
    en: { title: 'Sudoku Lab', tag: 'Sudoku', desc: 'Sudoku solving techniques, step by step.', count: (n) => `${n} articles` },
  },
};

/** Cards per category row (phones show the first four). */
const ROW = 6;

// Rendered per request like the /devlog and /game-theory hubs: a scheduled article joins the moment it goes live.
// Only registry reads (reading times are cached per article), no data fetches, so a render is cheap.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[loc(locale)];
  return pageMetadata({ locale, path: LAB_PATH, title: c.metaTitle, description: c.metaDescription, keywords: [...c.keywords] });
}

export default async function LabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = loc(locale);
  const c = COPY[l];
  const categories = labCategories(locale);
  const cover = coverStory(categories);
  const path = readingPath(categories, locale);
  const series = labSeries(categories, locale);
  const total = categories.reduce((n, cat) => n + cat.count, 0);
  const lastDay = categories.flatMap((cat) => cat.articles.map((a) => a.date ?? '')).sort().at(-1);
  const tag = (id: LabCategoryId) => CATEGORY[id][l].tag;

  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-6 text-[#17201e] sm:px-5 sm:pt-10">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}${LAB_PATH}`, image: thumbImages(locale, LAB_PATH),
          hasPart: categories.map((cat) => ({ '@type': 'CollectionPage', name: CATEGORY[cat.id][l].title, url: `${SITE_URL}/${locale}${cat.href}` })),
          mainEntity: { '@type': 'ItemList', itemListElement: [cover, ...path.map((p) => p.article)].filter(Boolean).map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a!.title, url: `${SITE_URL}/${locale}${a!.path}` })) } },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: LAB_PATH }]),
      ] }} />
      <div className="mx-auto max-w-6xl">
        {/* masthead */}
        <header className="border-b-2 border-[#17201e] pb-4">
          <div className="flex items-end gap-3 sm:gap-4">
            <LabMark size={56} uid="lab-hero" className="shrink-0 sm:h-[72px] sm:w-[72px]" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#12a594]">{c.eyebrow}</p>
              <h1 className="text-[34px] font-black leading-none tracking-[-0.06em] sm:text-[56px]">{c.title}</h1>
            </div>
            <p className="hidden shrink-0 text-right font-mono text-[11px] font-bold leading-5 text-black/45 sm:block">{c.total(total)}<br />{lastDay && c.updated(labDate(lastDay))}</p>
          </div>
          <p className="mt-3 break-keep text-[15px] font-black text-black/70 sm:text-lg">{c.lead}</p>
        </header>
        <nav aria-label={c.nav} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {categories.map((cat) => (
            <a key={cat.id} href={`#${cat.id}`} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-black text-black/65 ring-1 ring-black/[0.08] hover:text-black" style={{ ['--accent' as string]: CATEGORY_ACCENT[cat.id] }}>
              <span className="h-2 w-2 rounded-full bg-(--accent)" />{CATEGORY[cat.id][l].title}
            </a>
          ))}
        </nav>

        {/* cover story */}
        {cover && (
          <section aria-labelledby="lab-cover" className="mt-3 grid overflow-hidden rounded-[28px] bg-[#17201e] text-white shadow-[0_20px_50px_rgba(23,32,30,.18)] md:grid-cols-[1.15fr_1fr]">
            <Link href={cover.path} tabIndex={-1} aria-hidden="true" className="relative block aspect-[4/3] md:aspect-auto md:min-h-[340px]">
              <LabCoverArt color={cover.color} uid="lab-cover" className="absolute inset-0 h-full w-full" />
            </Link>
            <div className="flex flex-col p-6 sm:p-8">
              <p className="font-mono text-[10.5px] font-bold tracking-[0.22em] text-[#5fe0c0]">{c.cover}</p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-black">
                <span className="rounded-full px-2.5 py-1 text-white" style={{ background: CATEGORY_ACCENT[cover.category] }}>{tag(cover.category)}</span>
                {cover.series && <span className="text-white/55">{cover.series.title}</span>}
              </p>
              <h2 id="lab-cover" className="mt-3 break-keep text-[26px] font-black leading-[1.2] tracking-[-0.04em] sm:text-[34px]"><Link href={cover.path} className="hover:underline hover:decoration-[#5fe0c0] hover:underline-offset-4">{cover.title}</Link></h2>
              <p className="mt-3 break-keep text-[14.5px] leading-7 text-white/65">{cover.lead}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="flex items-center gap-2 font-mono text-[11.5px] font-bold text-white/45">{cover.date && <time dateTime={cover.date}>{labDate(cover.date)}</time>}<span className="flex items-center gap-1"><Clock size={12} />{c.minutes(cover.minutes)}</span></span>
                <Link href={cover.path} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#5fe0c0] px-4 py-2.5 text-[13px] font-black text-[#17201e] transition hover:translate-x-0.5">{c.read}<ArrowRight size={14} /></Link>
              </div>
            </div>
          </section>
        )}
        <p className="mt-6 max-w-3xl break-keep text-[14px] leading-7 text-black/55">{c.intro}</p>

        {/* reading path for newcomers */}
        {path.length > 2 && (
          <section aria-labelledby="lab-path" className="mt-10">
            <h2 id="lab-path" className="flex items-center gap-2 text-[22px] font-black tracking-[-0.04em]"><BookOpen size={20} className="text-[#12a594]" />{c.pathTitle}</h2>
            <p className="mt-1 break-keep text-[13.5px] text-black/50">{c.pathLead}</p>
            <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {path.map(({ article: a, why }, i) => (
                <li key={a.key} style={{ ['--accent' as string]: CATEGORY_ACCENT[a.category] }}>
                  <Link href={a.path} className="group flex h-full items-start gap-3 rounded-[18px] bg-white/70 p-3.5 ring-1 ring-black/[0.06] transition hover:bg-white">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#17201e] font-mono text-[13px] font-black text-white">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="text-[10.5px] font-black text-(--accent)">{tag(a.category)} · {c.minutes(a.minutes)}</span>
                      <b className="mt-0.5 line-clamp-2 block break-keep text-[14.5px] font-black leading-snug group-hover:underline">{a.title}</b>
                      <span className="mt-0.5 block break-keep text-[12px] text-black/45">{why}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* series */}
        {series.length > 0 && (
          <section aria-labelledby="lab-series" className="mt-12">
            <h2 id="lab-series" className="text-[22px] font-black tracking-[-0.04em]">{c.seriesTitle}</h2>
            <p className="mt-1 break-keep text-[13.5px] text-black/50">{c.seriesLead}</p>
            <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {series.map((s) => (
                <li key={s.id} className="w-[78%] shrink-0 snap-start sm:w-auto" style={{ ['--accent' as string]: CATEGORY_ACCENT[s.category] }}>
                  <div className="flex h-full flex-col rounded-[20px] border-t-4 border-(--accent) bg-white p-4 shadow-[0_6px_20px_rgba(30,38,36,.04)]">
                    <p className="flex items-center justify-between gap-2 text-[10.5px] font-black"><span className="text-(--accent)">{tag(s.category)}</span><span className="font-mono text-black/40">{c.seriesCount(s.articles.length)}</span></p>
                    <h3 className="mt-1.5 text-[17px] font-black tracking-[-0.03em]">{s.title}</h3>
                    <p className="mt-1 line-clamp-2 break-keep text-[12.5px] leading-5 text-black/50">{s.lead}</p>
                    <ol className="mt-3 space-y-1.5">
                      {s.articles.slice(0, 3).map((a, i) => (
                        <li key={a.key}><Link href={a.path} className="flex gap-2 text-[13px] font-bold leading-snug text-black/75 hover:text-black hover:underline"><span className="font-mono text-black/30">{String(i + 1).padStart(2, '0')}</span><span className="line-clamp-1">{a.title}</span></Link></li>
                      ))}
                    </ol>
                    <Link href={s.href} className="mt-auto flex w-fit items-center gap-1 pt-3 text-[12px] font-black text-(--accent) hover:underline">{c.seriesAll}<ArrowRight size={12} /></Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* one row per category */}
        {categories.map((cat, ci) => {
          const m = CATEGORY[cat.id][l];
          const cards = cat.articles.filter((a) => a.key !== cover?.key).slice(0, ROW);
          return (
            <Fragment key={cat.id}>
            <section id={cat.id} aria-labelledby={`lab-${cat.id}`} className="mt-12 scroll-mt-20" style={{ ['--accent' as string]: CATEGORY_ACCENT[cat.id] }}>
              <div className="flex items-end justify-between gap-3 border-b border-black/10 pb-3">
                <div className="min-w-0">
                  <h2 id={`lab-${cat.id}`} className="flex items-center gap-2 text-[22px] font-black tracking-[-0.04em]">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-(--accent)/15 text-(--accent)">{CATEGORY[cat.id].icon}</span>{m.title}
                  </h2>
                  <p className="mt-1.5 break-keep text-[13px] text-black/50">{m.desc} <span className="font-mono font-bold text-black/35">· {m.count(cat.count, cat.sub)}</span></p>
                </div>
                <Link href={cat.href} className="flex shrink-0 items-center gap-1 text-[12.5px] font-black text-(--accent) hover:underline">{c.all}<ArrowRight size={13} /></Link>
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((a, i) => (
                  <li key={a.key} className={i >= 4 ? 'max-sm:hidden' : ''}><LabArticleCard article={a} tag={m.tag} minutesLabel={c.minutes} /></li>
                ))}
              </ul>
            </section>
            {/* A unit after every 2nd category row (about two phone screens), never after the last. The band clears the
                row's cards above and the next row's 전체 보기 link, level with its title, below. */}
            {ci % 2 === 0 && ci < categories.length - 1 && <AdBand className="pb-28 pt-36" />}
            </Fragment>
          );
        })}
      </div>
    </main>
  );
}
