// /originals: the PUZZLTHINK ORIGINAL tab (the phone tab bar's ORIGINAL) — games whose rules PUZZLTHINK made itself.
// Top: 퍼즐스테이지 (the rhythm game), 퍼즐의 탑 (the 100-floor climb), then the featured series 퍼즐 크라임 (mobile-web escape / deduction; its play button is supporters-first, see PuzzleCrimePlay).
// Below: every other original as a card grid, then what "original" means and the way to every game's description (/games).
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BookOpen, ChevronRight, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import StageBanner from '@/components/home/StageBanner';
import AdBand from '@/components/AdBand';
import SideStickyAd from '@/components/SideStickyAd';
import JsonLd from '@/components/JsonLd';
import { GamePreview } from '@/components/HomeClient';
import { FitTile } from '@/components/OpenMatchCard';
import { OriginalMark, PgDefs } from '@/components/propositionGo/PropParts';
import { CrimeTape, PuzzleCrimeWordmark, SupporterFirstBadge } from '@/components/puzzleCrime/CrimeParts';
import PuzzleCrimePlay from '@/components/puzzleCrime/PuzzleCrimePlay';
import TowerBanner from '@/components/puzzleTower/TowerBanner';
import PtRegionBanner from '@/components/slitherlink/region/PtRegionBanner';
import OwnerDraftCards from '@/components/sleepless/OwnerDraftCard';
import { ORIGINALS } from '@/lib/gameCatalog';
import { PUZZLE_CRIME_ART, PUZZLE_CRIME_EPISODES, PUZZLE_CRIME_PATH } from '@/lib/puzzleCrime';
import { SITE_URL, breadcrumbJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

const COPY = {
  ko: {
    metaTitle: 'PUZZLTHINK ORIGINAL — 퍼즐 크라임 방탈출과 PUZZLTHINK가 직접 만든 게임',
    metaDescription: 'PUZZLTHINK가 규칙부터 직접 만든 오리지널 게임. 바둑알 웹 리듬게임 「퍼즐스테이지」, 크라임씬·언록에서 영감받은 모바일 웹 방탈출 「퍼즐 크라임」, 히든 워드: 라이어, 명제 바둑, 뒤집기 오목, 마방진 스왑.',
    keywords: ['PUZZLTHINK 오리지널', '퍼즐 크라임', '모바일 방탈출', '창작 보드게임', '창작 퍼즐', '명제 바둑', '뒤집기 오목'],
    title: 'PUZZLTHINK ORIGINAL',
    lead: '어디서도 본 적 없는 게임을, 여기서 처음.',
    featured: 'FEATURED SERIES',
    crimeKicker: '모바일 웹 방탈출 · 추리',
    crimeTagline: '현장을 뒤지고, 휴대폰을 열고, 범인을 지목하라. 크라임씬·언록에서 영감받은 퍼즐 방탈출.',
    crimeChips: ['무료', '설치 없음', '60~80분', '1인'],
    crimeMore: '시리즈 소개',
    gamesTitle: '오리지널 게임',
    gamesLead: '방송도 고전도 아닌, PUZZLTHINK가 처음 만든 규칙.',
    intro: [
      'PUZZLTHINK의 게임 대부분은 두뇌 서바이벌 방송이나 오래된 퍼즐·보드게임을 웹에서 할 수 있게 옮긴 거예요. ORIGINAL 시리즈는 다릅니다. 규칙부터 PUZZLTHINK가 직접 만들었고, 여기서만 할 수 있어요.',
      '오리지널 게임은 바둑알 캐릭터가 주인공이에요. 새 오리지널이 나오면 이 페이지에 가장 먼저 올라와요.',
    ],
    play: '하러 가기', guide: '공략', allGames: '모든 게임 설명 보기', allGamesSub: '방송 게임·논리 퍼즐까지 전체 게임의 규칙과 소개',
  },
  en: {
    metaTitle: 'PUZZLTHINK ORIGINAL — Puzzle Crime escape games and games PUZZLTHINK made itself',
    metaDescription: 'Games whose rules PUZZLTHINK made: PUZZLSTAGE, a browser rhythm game with go stones; Puzzle Crime, a mobile-web escape room inspired by Crime Scene and Unlock!, plus Hidden Word: Liar, Proposition Go, Flip Omok and Magic Square Swap.',
    keywords: ['PUZZLTHINK original', 'Puzzle Crime', 'mobile escape room', 'original board game', 'original puzzle', 'Proposition Go', 'Flip Omok'],
    title: 'PUZZLTHINK ORIGINAL',
    lead: 'Games you have not seen anywhere else, first played here.',
    featured: 'FEATURED SERIES',
    crimeKicker: 'Mobile-web escape room · deduction',
    crimeTagline: 'Search the scene, unlock the phone, name the culprit. A puzzle escape game inspired by Crime Scene and Unlock!.',
    crimeChips: ['Free', 'No install', '60–80 min', 'Solo'],
    crimeMore: 'About the series',
    gamesTitle: 'Original games',
    gamesLead: 'Not from a show, not a classic: rules PUZZLTHINK made first.',
    intro: [
      'Most games on PUZZLTHINK bring brain-survival TV games or classic puzzles and board games to the web. The ORIGINAL series is different: PUZZLTHINK made the rules, and you can only play them here.',
      'The go-stone characters are the stars of every original. New originals appear on this page first.',
    ],
    play: 'Play', guide: 'Guide', allGames: 'Every game explained', allGamesSub: 'Rules and intros for every game, show games and logic puzzles included',
  },
} as const;

// 퍼즐 크라임 episodes are featured in the hero, not repeated in the grid (the catalog lists them as originals too).
const GRID = ORIGINALS.filter((g) => !PUZZLE_CRIME_EPISODES.some((e) => e.href === (g.href as string)));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: '/originals', title: c.metaTitle, description: c.metaDescription, keywords: [...c.keywords] });
}

export default async function OriginalsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const en = locale === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const th = await getTranslations({ locale, namespace: 'Home' });
  const ep1 = PUZZLE_CRIME_EPISODES[0];
  // EP.2 (owner 12/12): open to its supporters first, listed above EP.1 with its own tag and door
  const ep2 = PUZZLE_CRIME_EPISODES.find((e) => e.no === 2);
  return (
    <main className="min-h-screen bg-[radial-gradient(120%_50%_at_50%_0%,#22124f_0%,#0d0820_55%,#09060f_100%)] pb-24 text-[#eceff4]">
      <PgDefs />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}/originals`, image: thumbImages(locale, '/originals'),
          mainEntity: { '@type': 'ItemList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: en ? 'Puzzle Tower' : '퍼즐의 탑', url: `${SITE_URL}/${locale}/puzzle-tower` },
            { '@type': 'ListItem', position: 2, name: en ? 'Puzzle Crime' : '퍼즐 크라임', url: `${SITE_URL}/${locale}${PUZZLE_CRIME_PATH}` },
            ...GRID.map((g, i) => ({ '@type': 'ListItem', position: i + 3, name: tc(g.id), url: `${SITE_URL}/${locale}${g.href}` })),
          ] } },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: '/originals' }]),
      ] }} />

      <div className="relative mx-auto max-w-3xl px-4 pt-6 sm:px-5 sm:pt-10">
        <SideStickyAd clear />
        <header className="flex flex-col items-start">
          <h1 className="bg-[linear-gradient(100deg,#fff_10%,#ffe29a_40%,#c9b6ff_70%,#fff_95%)] bg-clip-text text-[34px] font-black leading-none tracking-[-0.05em] text-transparent sm:text-5xl">{c.title}</h1>
          <p className="mt-2 break-keep text-[15px] font-black text-white/75">{c.lead}</p>
        </header>

        {/* NEW: 퍼즐스테이지, the rhythm game (owner 12/28: at the very top) */}
        <StageBanner className="mt-6" />

        {/* 퍼즐의 탑, the 100-floor climb through the catalogue */}
        <TowerBanner className="mt-4" dark />

        {/* EVENT: 퍼즐띵크 지역대전, three originals on one weekly map */}
        <PtRegionBanner locale={locale} className="mt-4" />

        {/* FEATURED: 퍼즐 크라임 — the house that night, evidence tape, EP.1 and its (supporters-first) play button */}
        <section aria-labelledby="pc-title" className="relative isolate mt-6 overflow-hidden rounded-[26px] bg-[#0b0a0e] ring-1 ring-[#e8c77a]/35 shadow-[0_30px_80px_rgba(0,0,0,.55)]">
          <div className="absolute inset-0 -z-10">
            {/* eslint-disable-next-line @next/next/no-img-element -- the key visual, a fixed pre-sized webp */}
            <img src={`${PUZZLE_CRIME_ART}/key-night.webp`} alt="" width={760} height={1353} fetchPriority="high" decoding="async" className="pc-kenburns h-full w-full object-cover object-[62%_22%]" />
            <span className="pc-flicker absolute left-[56%] top-[16%] h-20 w-24 rounded-full bg-[#ffb648]/40 blur-3xl" />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,10,14,.25)_0%,rgba(11,10,14,.15)_30%,rgba(11,10,14,.88)_62%,#0b0a0e_100%)]" />
          </div>
          <CrimeTape locale={locale} className="top-[60px]" rotate={-6} />
          <div className="flex min-h-[560px] flex-col justify-end p-4 pt-32 sm:min-h-[600px] sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-black tracking-[0.3em] text-white/60">{c.featured}</span>
              <SupporterFirstBadge locale={locale} />
            </div>
            <p className="mt-3 text-[11.5px] font-black tracking-[0.06em] text-white/75">{c.crimeKicker}</p>
            <div id="pc-title" className="mt-2"><PuzzleCrimeWordmark locale={locale} as="h2" size="md" /></div>
            <p className="mt-2.5 break-keep text-[14px] font-bold leading-6 text-white/80">{c.crimeTagline}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {c.crimeChips.map((chip) => <li key={chip} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-black text-white/85 ring-1 ring-white/15 backdrop-blur">{chip}</li>)}
            </ul>

            {/* a draft episode: its card for the maker only, drawn in the browser (stage 'owner') */}
            <OwnerDraftCards locale={locale} className="mt-4" />
            {/* EP.2 file tab: open to every signed-in member (owner 12/17) */}
            {ep2 && <div data-play-hide="unreleased">
              <div className="relative mt-4 flex items-center gap-3 rounded-[16px] bg-[linear-gradient(170deg,#efe2c4,#e2d0a8)] p-2.5 text-[#2b2118] ring-2 ring-[#ffd98a]/70">
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
                <img src={ep2.cover.src} alt="" width={ep2.cover.w} height={ep2.cover.h} loading="lazy" decoding="async" className="h-[68px] w-[56px] shrink-0 rounded-[10px] object-cover ring-1 ring-black/15" style={{ objectPosition: ep2.cover.focus }} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-black tracking-[0.18em] text-[#7a5a2a]">CASE No. 002 · EP.2
                    {ep2.stage === 'testing' && <span className="rounded-full bg-[#1b1206] px-1.5 py-[1px] font-sans text-[9.5px] tracking-normal text-[#ffe29a]">{en ? 'Supporters first' : '후원자 우선 공개'}</span>}
                    <span className="rounded-full bg-[#b3261e] px-1.5 py-[1px] font-sans text-[9.5px] tracking-normal text-white">NEW</span>
                  </p>
                  <p className="mt-0.5 break-keep text-[15px] font-black leading-tight tracking-[-0.03em]">{en ? ep2.en.title : `「${ep2.ko.title}」`}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] font-black text-[#7a5a2a]">{en ? `${ep2.minutes} min · 1 player` : `${ep2.minutes}분 · 1인`}</p>
                </div>
              </div>
              <div className="mt-3"><PuzzleCrimePlay episode={ep2} /></div>
              <Link href={{ pathname: '/puzzle-mansion', hash: 'reviews' }} className="mt-2 flex items-center justify-center gap-1 text-[12.5px] font-black text-white/65 hover:text-white">{en ? 'EP.2 reviews' : 'EP.2 플레이 후기'}<ChevronRight size={14} /></Link>
            </div>}

            {/* EP.1 file tab */}
            <div className="mt-4 flex items-center gap-3 rounded-[16px] bg-[linear-gradient(170deg,#efe2c4,#e2d0a8)] p-2.5 text-[#2b2118]">
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
              <img src={`${PUZZLE_CRIME_ART}/study.webp`} alt="" width={720} height={1080} loading="lazy" decoding="async" className="h-[68px] w-[56px] shrink-0 rounded-[10px] object-cover object-[50%_40%] ring-1 ring-black/15" />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] font-black tracking-[0.18em] text-[#7a5a2a]">CASE No. 001 · EP.1</p>
                <p className="mt-0.5 break-keep text-[15px] font-black leading-tight tracking-[-0.03em]">{en ? ep1.en.title : `「${ep1.ko.title}」`}</p>
                <p className="mt-0.5 font-mono text-[10.5px] font-black text-[#7a5a2a]">{en ? `${ep1.minutes} min · 1 player` : `${ep1.minutes}분 · 1인`}</p>
              </div>
            </div>
            <div className="mt-3"><PuzzleCrimePlay episode={ep1} /></div>
            <Link href={PUZZLE_CRIME_PATH} className="mt-3 flex items-center justify-center gap-1 text-[13px] font-black text-[#e8c77a] hover:text-[#ffe29a]">{c.crimeMore}<ChevronRight size={15} /></Link>
          </div>
        </section>

        {/* every other original */}
        <section className="mt-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <OriginalMark size="sm" className="mb-2" />
              <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.gamesTitle}</h2>
              <p className="mt-0.5 break-keep text-[13px] font-bold text-white/50">{c.gamesLead}</p>
            </div>
            <span className="font-mono text-[11px] font-black text-[#c9b6ff]">{String(GRID.length).padStart(2, '0')}</span>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
            {GRID.map((g, i) => (
              <li key={g.id} className="group relative flex flex-col overflow-hidden rounded-[20px] bg-[linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02))] ring-1 ring-white/10 transition hover:ring-[#c9b6ff]/50">
                <Link href={g.href} className="relative block aspect-[4/3] overflow-hidden bg-[#17201e]">
                  <FitTile title={tc(g.id)} className="h-full w-full"><GamePreview id={g.id} /></FitTile>
                  <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,226,154,.16)_48%,rgba(201,182,255,.18)_54%,transparent_66%)]" />
                  <span className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9.5px] font-black tracking-[0.14em] text-[#ffe29a] backdrop-blur">No.{String(i + 1).padStart(2, '0')}</span>
                </Link>
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <h3 className="text-[16px] font-black leading-tight tracking-[-0.03em] sm:text-xl">{tc(g.id)}</h3>
                  <p className="mt-1 line-clamp-3 break-keep text-[12px] leading-[18px] text-white/55 sm:text-[13px] sm:leading-6">{th(`${g.id}Description`)}</p>
                  <div className="mt-auto flex gap-1.5 pt-3">
                    <Link href={g.href} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#b49cff] py-2 text-[12.5px] font-black text-[#12062e]"><Play size={12} className="fill-current" />{c.play}</Link>
                    {g.hasGuide && <Link href={`${g.href}/guide`} aria-label={`${tc(g.id)} ${c.guide}`} className="flex items-center justify-center rounded-full bg-white/10 px-3 py-2 text-[12.5px] font-black text-white/85">{c.guide}</Link>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* One ad after the grid (its tiles end in 플레이 / 공략 buttons, so a tall clear band above) and before the
            about-text, which keeps the 모든 게임 link below well away. */}
        <AdBand tone="dark" className="pt-32" />

        <section className="mt-12 space-y-3">
          {c.intro.map((p) => <p key={p} className="break-keep text-[14px] leading-7 text-white/60">{p}</p>)}
        </section>

        {/* the old 게임 tab's page: every game's description */}
        <Link href="/games" className="mt-6 flex items-center gap-3 rounded-[18px] bg-white/[.05] p-4 ring-1 ring-white/10 transition hover:bg-white/[.08]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10"><BookOpen size={18} /></span>
          <span className="min-w-0 flex-1">
            <b className="block text-[15px] font-black">{c.allGames}</b>
            <span className="block break-keep text-[12px] font-bold text-white/50">{c.allGamesSub}</span>
          </span>
          <ChevronRight size={18} className="text-white/40" />
        </Link>
      </div>
    </main>
  );
}
