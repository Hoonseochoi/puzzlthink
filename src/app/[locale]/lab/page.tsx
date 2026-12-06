// /lab: 게임 연구소, one page that gathers every reading section of PUZZLTHINK (guides, game theory, dev notes,
// the board-game encyclopedia, the survival-show pages, and 스도쿠 연구소 once it lands). Counts and "latest" come
// from each section's registry through src/content/lab.ts. A reading page: no popups (LaunchPopup skips /lab),
// hidden in the Play app with the other article sections (src/lib/playApp.ts).
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, ChevronRight, Grid3x3, Library, Lightbulb, NotebookPen, Sigma, Tv } from 'lucide-react';
import { Link } from '@/i18n/routing';
import JsonLd from '@/components/JsonLd';
import LabMark from '@/components/LabMark';
import { LAB_PATH, type LabSectionId, labSections } from '@/content/lab';
import { SITE_URL, breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

type Loc = 'ko' | 'en';
const loc = (locale: string): Loc => (locale === 'en' ? 'en' : 'ko');

const COPY = {
  ko: {
    metaTitle: '게임 연구소 — 게임 공략·게임 이론·보드게임 백과·개발 노트를 한곳에 | PUZZLTHINK',
    metaDescription: 'PUZZLTHINK가 직접 쓴 글을 한곳에 모았어요. 게임별 공략, 실제 대국 데이터로 쓴 게임 이론, 보드게임 백과, 두뇌 서바이벌 예능 게임 정리, 게임과 AI를 만든 개발 노트까지.',
    keywords: ['게임 연구소', '게임 공략', '게임 이론', '보드게임 백과', '두뇌 서바이벌 게임', '데블스 플랜 게임', '개발 노트', 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: '게임 연구소',
    lead: '게임을 두고, 기록하고, 뜯어본 글을 한곳에 모았어요.',
    intro: [
      'PUZZLTHINK의 게임은 직접 만들고 직접 두어 본 것들이에요. 그 과정에서 쓴 글이 섹션마다 흩어져 있어서 여기 한데 모았어요. 게임 하나를 더 잘 두고 싶다면 공략부터, 왜 그 수가 좋은지 궁금하다면 게임 이론부터 읽어 보세요.',
      '모든 글은 사이트에서 실제로 돌아가는 규칙과 실제 대국 기록을 바탕으로 썼어요. 숫자에는 언제 잰 값인지 적었고, 바깥 자료는 글 끝에 출처를 남겼어요.',
    ],
    total: (sections: number, pages: number) => `섹션 ${sections}개 · 글 ${pages}편`,
    latest: '최근 글', all: '전체 보기',
  },
  en: {
    metaTitle: 'Game Lab — guides, game theory, the board-game encyclopedia and dev notes in one place',
    metaDescription: "Everything PUZZLTHINK has written, in one place: a guide for each game, game theory built on real play data, a board-game encyclopedia, the games of brain-survival shows, and notes on how the games and their AIs were made.",
    keywords: ['game lab', 'game guides', 'game theory', 'board game encyclopedia', 'brain survival show games', "Devil's Plan games", 'dev notes', 'PUZZLTHINK'],
    eyebrow: 'PUZZLTHINK GAME LAB', title: 'Game Lab',
    lead: 'What we wrote while playing, recording and taking our games apart, in one place.',
    intro: [
      'The games on PUZZLTHINK are ones we built and played ourselves, and the writing that came out of that was spread over several sections. This page gathers it. To play one game better, start with its guide; to see why a move is good, start with game theory.',
      'Every article is based on the rules as they actually run on the site and on real game records. Numbers carry the date they were taken, and outside sources are cited at the end of each article.',
    ],
    total: (sections: number, pages: number) => `${sections} sections · ${pages} articles`,
    latest: 'Latest', all: 'See all',
  },
} as const;

const SECTION: Record<LabSectionId, { icon: ReactNode; accent: string; ko: { title: string; desc: string; count: (n: number, sub?: number) => string }; en: { title: string; desc: string; count: (n: number, sub?: number) => string } }> = {
  guides: {
    icon: <Lightbulb size={18} />, accent: '#ff6b4a',
    ko: { title: '게임 공략', desc: '게임마다 따로 쓴 긴 공략. 애매한 규칙부터 첫 수, 끝내기까지.', count: (n) => `게임 ${n}개` },
    en: { title: 'Game guides', desc: 'A long guide for each game: the edge cases of the rules, openings and endgames.', count: (n) => `${n} games` },
  },
  gameTheory: {
    icon: <Sigma size={18} />, accent: '#7c5cff',
    ko: { title: '퍼즐의 게임이론', desc: '실제 대국 데이터와 직접 푼 균형으로 읽는 게임 이론.', count: (n) => `글 ${n}편` },
    en: { title: 'Game theory', desc: 'Game theory read through real play data and equilibria we solved ourselves.', count: (n) => `${n} articles` },
  },
  devlog: {
    icon: <NotebookPen size={18} />, accent: '#d99a12',
    ko: { title: '개발 노트', desc: '게임과 AI, 사이트를 어떻게 만들었는지 코드와 기록으로.', count: (n) => `글 ${n}편` },
    en: { title: 'Dev notes', desc: 'How the games, their AIs and the site were built, from the code and the records.', count: (n) => `${n} articles` },
  },
  boardGames: {
    icon: <Library size={18} />, accent: '#3b82f6',
    ko: { title: '보드게임 백과', desc: '장르와 계보, 용어까지. 보드게임과 퍼즐의 기본 지식.', count: (n) => `글 ${n}편` },
    en: { title: 'Board game encyclopedia', desc: 'Genres, lineages and terms: the basics of board games and puzzles.', count: (n) => `${n} articles` },
  },
  shows: {
    icon: <Tv size={18} />, accent: '#e0283a',
    ko: { title: '두뇌 서바이벌 예능', desc: '데블스 플랜·더 지니어스 등 방송에 나온 게임을 정리했어요.', count: (n, sub) => `방송 ${n}개 · 게임 ${sub ?? 0}개` },
    en: { title: 'Brain-survival shows', desc: "The games of The Devil's Plan, The Genius and other shows, written up.", count: (n, sub) => `${n} shows · ${sub ?? 0} games` },
  },
  sudoku: {
    icon: <Grid3x3 size={18} />, accent: '#12a594',
    ko: { title: '스도쿠 연구소', desc: '스도쿠 풀이 기법을 단계별로.', count: (n) => `글 ${n}편` },
    en: { title: 'Sudoku Lab', desc: 'Sudoku solving techniques, step by step.', count: (n) => `${n} articles` },
  },
};

// Rendered per request like the /devlog and /game-theory hubs: a scheduled article is counted the moment it goes
// live. Only registry reads, no data fetches, so a render is cheap.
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
  const sections = labSections(locale);
  // Articles only: the show cards' per-game rule pages (noindex retellings) are shown on their card, not added here.
  const pages = sections.reduce((n, s) => n + s.count, 0);

  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-8 text-[#17201e] sm:px-5 sm:pt-12">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}${LAB_PATH}`,
          hasPart: sections.map((s) => ({ '@type': 'CollectionPage', name: SECTION[s.id][l].title, url: `${SITE_URL}/${locale}${s.path}` })) },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: LAB_PATH }]),
      ] }} />
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-xs font-bold text-black/40 hover:text-black">← PUZZLTHINK</Link>

        <header className="mt-6 flex items-start gap-4 sm:gap-6">
          <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] bg-white shadow-[0_10px_30px_rgba(30,38,36,.08)] ring-1 ring-black/[0.07] sm:h-[96px] sm:w-[96px] sm:rounded-[28px]">
            <LabMark size={58} uid="lab-hero" className="sm:h-[74px] sm:w-[74px]" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#12a594]">{c.eyebrow}</p>
            <h1 className="mt-1.5 text-[34px] font-black leading-tight tracking-[-0.05em] sm:text-5xl">{c.title}</h1>
            <p className="mt-2 break-keep text-[15px] font-black text-black/70 sm:text-lg">{c.lead}</p>
          </div>
        </header>
        <div className="mt-5 max-w-3xl space-y-3">{c.intro.map((p) => <p key={p} className="break-keep text-[14.5px] leading-7 text-black/55">{p}</p>)}</div>
        <p className="mt-6 text-xs font-black tracking-[0.08em] text-black/40">{c.total(sections.length, pages)}</p>

        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {sections.map((s) => {
            const meta = SECTION[s.id];
            const m = meta[l];
            return (
              <section key={s.id} aria-labelledby={`lab-${s.id}`} className="flex flex-col rounded-[24px] border border-black/[0.07] bg-white p-5 shadow-[0_10px_30px_rgba(30,38,36,.05)]" style={{ ['--accent' as string]: meta.accent }}>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-(--accent)/12 text-(--accent)">{meta.icon}</span>
                  <h2 id={`lab-${s.id}`} className="min-w-0 flex-1 text-[19px] font-black tracking-[-0.03em]"><Link href={s.path} className="hover:text-(--accent)">{m.title}</Link></h2>
                  <span className="shrink-0 rounded-full bg-[#f3f0e8] px-2.5 py-1 font-mono text-[11px] font-black text-black/55">{m.count(s.count, s.sub)}</span>
                </div>
                <p className="mt-2.5 break-keep text-[13.5px] leading-6 text-black/55">{m.desc}</p>
                {s.items.length > 0 && (
                  <>
                    <h3 className="mt-4 text-[10.5px] font-black tracking-[0.12em] text-black/35">{c.latest}</h3>
                    <ul className="mt-1.5 divide-y divide-black/[0.06]">
                      {s.items.map((item) => (
                        <li key={item.path}>
                          <Link href={item.path} className="group flex items-center gap-2 py-2.5 text-[14px] font-bold text-black/75 hover:text-black">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-(--accent)" />
                            <span className="min-w-0 flex-1 truncate">{item.title}</span>
                            <ChevronRight size={14} className="shrink-0 text-black/25 transition group-hover:translate-x-0.5 group-hover:text-(--accent)" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Link href={s.path} className="mt-auto flex w-fit items-center gap-1 pt-4 text-[12.5px] font-black text-(--accent) hover:underline">{c.all}<ArrowRight size={13} /></Link>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
