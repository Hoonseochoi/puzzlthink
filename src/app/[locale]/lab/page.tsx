// /lab: 게임 연구소, the magazine of everything PUZZLTHINK has written, as one searchable index (owner 12/22: "글들을
// 찾아서 볼 수 있게"). A short masthead, then the browser (src/components/lab/LabBrowser.tsx): search, section tabs with
// 개발 blog first, and — with no filter set — 새 글, the 개발 blog panel and the series tiles above a compact list of
// every article (newest or most viewed, filter by section, series and game, 더 보기). Articles come from each
// section's registry through src/content/lab.ts. The sections' own hubs (/devlog, /guides, /game-theory, …) stay the
// category pages and are linked from the list heading.
// A reading page: no popups (LaunchPopup skips /lab), hidden in the Play app with the other article sections
// (src/lib/playApp.ts). Share/like/comment belong to the article pages, not here.
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import LabMark from '@/components/LabMark';
import JobLink from '@/components/job/JobLink';
import LabBrowser from '@/components/lab/LabBrowser';
import { type LabCatMeta, type LabGameMeta, type LabItem, type LabSeriesMeta, labDate, parseLabFilter, searchText } from '@/components/lab/labShared';
import { CATEGORY_ACCENT, LAB_PATH, SERIES_ORDER, type LabCategoryId, allArticles, labCategories, labSeriesList, newestArticles } from '@/content/lab';
import { contentNow } from '@/lib/publishAt';
import { SITE_URL, breadcrumbJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

type Loc = 'ko' | 'en';
const loc = (locale: string): Loc => (locale === 'en' ? 'en' : 'ko');

const COPY = {
  ko: {
    metaTitle: '게임 연구소 — 개발 blog·게임 공략·게임 이론·보드게임 백과 글 모음 | PUZZLTHINK',
    metaDescription: 'PUZZLTHINK가 직접 쓴 글을 한곳에서 찾아 읽어요. 게임과 AI를 만든 개발 blog와 고수들의 비법, 게임별 공략, 실제 대국 데이터로 쓴 게임 이론, 보드게임 백과, 두뇌 서바이벌 예능 게임 정리까지 검색하고 골라 보세요.',
    keywords: ['게임 연구소', '개발 blog', '게임 공략', '게임 이론', '보드게임 백과', '두뇌 서바이벌 게임', '데블스 플랜 게임', '고수들의 비법', 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: '게임 연구소',
    lead: '개발 blog부터 공략·게임 이론까지, 직접 쓴 글을 한곳에서 찾아 읽어요.',
    about: '연구소에 대하여',
    intro: 'PUZZLTHINK의 게임은 직접 만들고 직접 두어 본 것들이에요. 그 과정에서 쓴 공략과 분석, 개발 기록을 여기 한데 묶었어요. 모든 글은 사이트에서 실제로 돌아가는 규칙과 실제 대국 기록을 바탕으로 썼고, 숫자에는 언제 잰 값인지, 바깥 자료에는 출처를 남겼어요.',
    total: (n: number) => `글 ${n}편`, updated: (d: string) => `${d} 업데이트`,
  },
  en: {
    metaTitle: 'Game Lab — dev blog, game guides, game theory and the board-game encyclopedia in one place',
    metaDescription: "Find and read everything PUZZLTHINK has written: the dev blog on building the games and their AIs, the masters' secrets, a guide for each game, game theory built on real play data, a board-game encyclopedia and the games of brain-survival shows — searchable and filterable.",
    keywords: ['game lab', 'dev blog', 'game guides', 'game theory', 'board game encyclopedia', 'brain survival show games', "Devil's Plan games", 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: 'Game Lab',
    lead: 'From the dev blog to guides and game theory: everything we wrote, easy to find.',
    about: 'About the lab',
    intro: 'The games on PUZZLTHINK are ones we built and played ourselves. The guides, analyses and build notes that came out of that are gathered here. Every article is based on the rules as they actually run on the site and on real game records; numbers carry the date they were taken, and outside sources are cited.',
    total: (n: number) => `${n} articles`, updated: (d: string) => `Updated ${d}`,
  },
} as const;

type CatCopy = { title: string; tag: string; desc: string };
const CATEGORY: Record<LabCategoryId, { ko: CatCopy; en: CatCopy }> = {
  devlog: {
    ko: { title: '개발 blog', tag: '개발 blog', desc: '게임과 AI, 사이트를 어떻게 만들었는지 코드와 플레이 기록으로. 랭커들의 공략 고수들의 비법도 여기에.' },
    en: { title: 'Dev blog', tag: 'Dev blog', desc: "How the games, their AIs and the site were built, from the code and real play records — plus the top players' playbooks." },
  },
  guides: {
    ko: { title: '게임 공략', tag: '공략', desc: '게임마다 따로 쓴 긴 공략. 애매한 규칙부터 첫 수, 끝내기까지.' },
    en: { title: 'Game guides', tag: 'Guide', desc: 'A long guide for each game: the edge cases of the rules, openings and endgames.' },
  },
  gameTheory: {
    ko: { title: '게임이론', tag: '게임이론', desc: '실제 대국 데이터와 직접 푼 균형으로 읽는 게임 이론.' },
    en: { title: 'Game theory', tag: 'Game theory', desc: 'Game theory read through real play data and equilibria we solved ourselves.' },
  },
  boardGames: {
    ko: { title: '보드게임 백과', tag: '백과', desc: '장르와 계보, 용어까지. 보드게임과 퍼즐의 기본 지식.' },
    en: { title: 'Board game encyclopedia', tag: 'Encyclopedia', desc: 'Genres, lineages and terms: the basics of board games and puzzles.' },
  },
  shows: {
    ko: { title: '서바이벌 예능', tag: '예능', desc: '데블스 플랜·더 지니어스 등 방송에 나온 게임을 시즌별로 정리했어요.' },
    en: { title: 'Survival shows', tag: 'Shows', desc: "The games of The Devil's Plan, The Genius and other shows, season by season." },
  },
  sudoku: {
    ko: { title: '스도쿠 연구소', tag: '스도쿠', desc: '스도쿠 풀이 기법을 단계별로.' },
    en: { title: 'Sudoku Lab', tag: 'Sudoku', desc: 'Sudoku solving techniques, step by step.' },
  },
  job: {
    ko: { title: '취업띵크', tag: '취업띵크', desc: 'GSAT · NCS 연습문제와 모의고사, 수험 글, 채용 일정.' },
    en: { title: 'Job test practice', tag: 'Job tests', desc: 'Korean aptitude-test practice (Korean only).' },
  },
};

/** 새 글 badge: published in the last week (KST days). */
const FRESH_DAYS = 7;

// Rendered per request like the /devlog and /game-theory hubs: a scheduled article joins the moment it goes live.
// Only registry reads (reading times are cached per article), no data fetches, so a render is cheap.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[loc(locale)];
  return pageMetadata({ locale, path: LAB_PATH, title: c.metaTitle, description: c.metaDescription, keywords: [...c.keywords] });
}

export default async function LabPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = loc(locale);
  const c = COPY[l];
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const initial = parseLabFilter(await searchParams);
  const categories = labCategories(locale);
  const articles = allArticles(categories);
  const seriesList = labSeriesList(categories, locale);
  const total = articles.length;
  const lastDay = articles.map((a) => a.date ?? '').sort().at(-1);

  // Game names (Common messages); an id without a name stays out of the filter.
  const gameNames = new Map<string, string>();
  for (const id of new Set(articles.flatMap((a) => a.games))) {
    const name = tc.has(id) ? tc(id) : '';
    if (name) gameNames.set(id, name);
  }
  const catMeta: LabCatMeta[] = categories.map((cat) => ({ id: cat.id, ...CATEGORY[cat.id][l], count: cat.articles.length, href: cat.href, accent: CATEGORY_ACCENT[cat.id] }));
  const items: LabItem[] = articles.map((a) => ({
    k: a.key, c: a.category, s: a.series?.id, p: a.path, t: a.title, d: a.date, m: a.minutes, col: a.color, g: a.games, v: a.views,
    q: searchText([a.title, a.series?.title, CATEGORY[a.category][l].title, ...a.games.flatMap((g) => [gameNames.get(g), g]), ...a.keywords]),
  }));
  const series: LabSeriesMeta[] = seriesList.map((s) => ({ id: s.id, c: s.category, title: s.title, lead: s.lead, href: s.href, n: s.count }));
  // At most 8 tiles: two even rows on desktop, four on phones.
  const frontSeries = SERIES_ORDER.filter((id) => (seriesList.find((s) => s.id === id)?.count ?? 0) >= 2).slice(0, 8);
  const gameCount = new Map<string, number>();
  for (const a of articles) for (const g of a.games) if (gameNames.has(g)) gameCount.set(g, (gameCount.get(g) ?? 0) + 1);
  const games: LabGameMeta[] = [...gameCount].map(([id, n]) => ({ id, name: gameNames.get(id)!, n }))
    .sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, l === 'ko' ? 'ko' : 'en'));
  const newest = newestArticles(categories, 8);
  const freshFrom = new Date(contentNow() + 9 * 3600e3 - FRESH_DAYS * 86400e3).toISOString().slice(0, 10);
  const fresh = newest.filter((a) => (a.date ?? '') >= freshFrom).map((a) => a.key);

  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-5 text-[#17201e] sm:px-5 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}${LAB_PATH}`, image: thumbImages(locale, LAB_PATH),
          hasPart: categories.map((cat) => ({ '@type': 'CollectionPage', name: CATEGORY[cat.id][l].title, url: `${SITE_URL}/${locale}${cat.href}` })),
          mainEntity: { '@type': 'ItemList', numberOfItems: total, itemListElement: articles.slice(0, 30).map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.title, url: `${SITE_URL}/${locale}${a.path}` })) } },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: LAB_PATH }]),
      ] }} />
      <div className="mx-auto max-w-5xl">
        {/* masthead */}
        <header className="flex items-center gap-3 sm:gap-4">
          <LabMark size={44} uid="lab-hero" className="shrink-0 sm:h-[56px] sm:w-[56px]" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#12a594]">{c.eyebrow}</p>
            <h1 className="text-[28px] font-black leading-none tracking-[-0.05em] sm:text-[40px]">{c.title}</h1>
          </div>
          <p className="shrink-0 text-right font-mono text-[10.5px] font-bold leading-[1.5] text-black/40 sm:text-[11px]">{c.total(total)}{lastDay && <><br />{c.updated(labDate(lastDay))}</>}</p>
        </header>
        <p className="mt-3 break-keep text-[14px] font-bold text-black/60 sm:text-[15px]">{c.lead}</p>

        <JobLink uid="job-lab" className="mt-4 sm:max-w-md" />

        <LabBrowser locale={l} items={items} categories={catMeta} series={series} frontSeries={frontSeries} games={games}
          newest={newest.map((a) => a.key)} fresh={fresh} initial={initial} />

        <section aria-labelledby="lab-about" className="mt-14 border-t border-black/10 pt-5">
          <h2 id="lab-about" className="text-[13px] font-black text-black/50">{c.about}</h2>
          <p className="mt-1.5 max-w-3xl break-keep text-[13px] leading-6 text-black/45">{c.intro}</p>
        </section>
      </div>
    </main>
  );
}
