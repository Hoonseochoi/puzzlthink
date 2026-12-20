// /puzzle-crime: the series page of 퍼즐 크라임, PUZZLTHINK ORIGINAL's mobile-web escape / deduction games.
// The page is for search ("크라임씬 게임", "크라임씬 해보기", "방탈출 게임", "추리 게임", "모바일 방탈출", "언록 같은 게임"):
// it says plainly that the series is inspired by shows and games like 크라임씬 and Unlock!, and that it is an unofficial, original game.
// All text is server HTML; only the play button asks the database whether this visitor may play (members, since 11/29).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ChevronRight, Fingerprint, Heart, Puzzle, Search, Smartphone, Target } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import { CaseFileCard, CrimeTape, PuzzleCrimeWordmark, SealedFile, SupporterFirstBadge } from '@/components/puzzleCrime/CrimeParts';
import PlayPreview from '@/components/puzzleCrime/PlayPreview';
import Trailer, { trailerJsonLd } from '@/components/puzzleCrime/Trailer';
import PuzzleCrimePlay from '@/components/puzzleCrime/PuzzleCrimePlay';
import { CrimeReviews } from '@/components/missingStudy/Reviews';
import MansionReviews from '@/components/puzzleMansion/MansionReviews';
import { TrueRankingCard } from '@/components/missingStudy/TrueRanking';
import { MansionRankingCard } from '@/components/puzzleMansion/MansionBoards';
import { PUZZLE_CRIME_ART, PUZZLE_CRIME_EPISODES, PUZZLE_CRIME_PATH } from '@/lib/puzzleCrime';
import OwnerDraftCards from '@/components/sleepless/OwnerDraftCard';
import { SITE_NAME, SITE_URL, breadcrumbJsonLd, faqJsonLd, pageMetadata } from '@/lib/seo';

const COPY = {
  ko: {
    metaTitle: '퍼즐 크라임 — 크라임씬·언록 같은 무료 모바일 방탈출 추리 게임',
    metaDescription: '크라임씬처럼 현장을 뒤지고, 언록처럼 단서를 조합해 잠금을 여는 PUZZLTHINK 오리지널 퍼즐 방탈출. 설치 없이 모바일 브라우저에서 무료로, 혼자 60~80분. 크라임씬 게임을 직접 해보고 싶었다면 EP.1 「사라진 퍼즐 작가의 서재」부터.',
    keywords: ['퍼즐 크라임', '크라임씬 게임', '크라임씬게임', '크라임씬 해보기', '방탈출 게임', '추리 게임', '모바일 방탈출', '웹 방탈출', '온라인 방탈출', '무료 방탈출 게임', '언록 같은 게임', '혼자 하는 추리 게임', '사라진 퍼즐 작가의 서재', 'PUZZLTHINK 오리지널'],
    kicker: 'PUZZLTHINK ORIGINAL · 모바일 웹 방탈출 · 추리',
    tagline: '현장을 뒤지고, 휴대폰을 열고, 범인을 지목하라.',
    chips: ['무료', '설치 없음', '한 편 60~80분', '1인 플레이', '자동 저장'],
    introTitle: '크라임씬과 언록에서 영감받은 퍼즐 방탈출',
    intro: [
      '퍼즐 크라임은 PUZZLTHINK가 직접 만든 추리 방탈출 시리즈예요. 크라임씬처럼 사건 현장을 샅샅이 뒤져 용의자들의 거짓말을 가려내고, 언록(Unlock!) 같은 방탈출 카드게임처럼 찾은 단서를 서로 맞춰 자물쇠와 비밀번호를 풀어요.',
      '방송을 보면서 "나도 크라임씬 한번 해보고 싶다" 생각했다면, 여기선 친구를 모을 필요도 방탈출 카페를 예약할 필요도 없어요. 휴대폰 브라우저로 들어와 혼자 60~80분, 한 사건을 끝까지 풀 수 있어요.',
    ],
    stepsTitle: '이렇게 풀어요',
    steps: [
      { t: '현장 조사', d: '서재 곳곳을 눌러 확대하고, 서랍·쓰레기통·책장 속 증거를 모아요.' },
      { t: '휴대폰 잠금 해제', d: '사라진 사람의 휴대폰을 열어 메신저·사진·문자·앱 기록을 뒤져요.' },
      { t: '퍼즐 풀기', d: '숫자 자물쇠, 암호, 슬리더링크·노노그램 같은 논리 퍼즐이 다음 문을 막고 있어요.' },
      { t: '증거 조합', d: '따로 놓고 보면 평범한 단서 둘을 겹치면 거짓말이 드러나요.' },
      { t: '범인 지목', d: '실종인지 사고인지 누군가의 짓인지, 증거를 골라 보고서를 내면 결말이 갈려요.' },
    ],
    casesTitle: '사건 파일',
    casesLead: '에피소드마다 다른 사건, 다른 용의자. 한 편씩 따로 즐길 수 있어요.',
    rankingTitle: '추리 랭킹',
    rankingLead: 'EP.1에서 TRUE END에 도달한 탐정만 · 등급 높은 순',
    reviewsTitle: '플레이 후기',
    reviewsLead: '사건을 끝까지 푼 탐정들의 한마디',
    gateTitle: '지금 회원 무료 공개',
    support: '개발자 응원하기',
    gateBody: '제작자가 끝까지 풀어 보고 다듬어서 이제 모두에게 열었어요. 구글 로그인 한 번이면 회원 누구나 무료로 플레이할 수 있고, 진행 기록과 탐정 등급, 엔딩 수집이 계정에 남아요. 재밌게 하셨다면 개발자를 응원해 주세요.',
    likeTitle: '이런 분께 잘 맞아요',
    like: [
      '크라임씬을 보며 "나도 해보고 싶다" 했던 분: 혼자서 크라임씬 해보기',
      '언록·이그짓(EXIT) 같은 방탈출 보드게임, 방탈출 카페를 좋아하는 분',
      '휴대폰 하나로 혼자 하는 추리 게임, 웹 방탈출을 찾는 분',
      '논리 퍼즐(슬리더링크·노노그램)을 이미 즐기는 분',
    ],
    faqTitle: '자주 묻는 질문',
    faq: [
      { q: '퍼즐 크라임은 어떤 게임인가요?', a: '사건 현장과 휴대폰 속 단서를 모으고, 퍼즐로 잠금을 풀고, 증거를 조합해 범인을 지목하는 모바일 웹 방탈출·추리 게임이에요. PUZZLTHINK가 직접 만든 오리지널 시리즈예요.' },
      { q: '크라임씬 게임처럼 혼자서도 할 수 있나요?', a: '네. 크라임씬게임은 보통 여럿이 역할을 나눠 하지만, 퍼즐 크라임은 혼자 탐정이 되어 현장과 휴대폰을 뒤지는 1인용이에요. 크라임씬에서 영감을 받았을 뿐 방송과는 관계없는 별개의 게임이에요.' },
      { q: '언록(Unlock!) 같은 방탈출 게임인가요?', a: '단서를 조합해 자물쇠와 비밀번호를 푸는 흐름은 언록 같은 방탈출 카드게임에서 영감을 받았어요. 카드 대신 휴대폰 화면 속 서재와 휴대폰을 직접 눌러 조사해요.' },
      { q: '얼마나 걸리고, 돈이 드나요?', a: '한 편에 60~80분이고 무료예요. 진행은 자동으로 저장돼서 중간에 나갔다가 이어 할 수 있어요.' },
      { q: '앱을 설치해야 하나요?', a: '아니요. 휴대폰·태블릿·PC 브라우저에서 바로 열려요. 화면은 휴대폰 세로에 맞춰 만들었어요.' },
      { q: '로그인해야 하나요?', a: '네, 구글 로그인 한 번이면 회원 누구나 무료로 플레이할 수 있어요. 진행 기록, 탐정 등급, 엔딩 수집과 명탐정 아이콘이 계정에 남아요. 새 에피소드는 후원자와 바로 앞 에피소드에 후기를 남긴 회원에게 먼저 열릴 수 있어요. 지금 EP.1과 EP.2는 회원 누구나 플레이할 수 있어요.' },
      { q: '막히면 힌트가 있나요?', a: '돋보기 힌트로 다음에 볼 곳을 짚어 줘요. 답을 바로 알려 주지는 않아서, 스스로 풀었다는 손맛은 남아요.' },
    ],
    more: '다른 PUZZLTHINK ORIGINAL 게임', allGames: '모든 게임 설명 보기',
    unofficial: '퍼즐 크라임은 PUZZLTHINK가 만든 창작 게임으로, 크라임씬·언록(Unlock!) 등 방송·게임의 제작사와 관계가 없는 비공식 오리지널 작품이에요. 해당 이름은 비교를 위해서만 썼어요.',
    breadcrumb: '퍼즐 크라임',
  },
  en: {
    metaTitle: 'Puzzle Crime — a free mobile escape room & detective game inspired by Crime Scene and Unlock!',
    metaDescription: 'Search the scene like in Crime Scene, combine clues and crack locks like in Unlock!: a PUZZLTHINK original puzzle escape game. Free in your mobile browser, no install, 60–80 minutes solo. Start with EP.1 “The Missing Puzzle Maker’s Study”.',
    keywords: ['Puzzle Crime', 'crime scene game', 'escape room game', 'online escape room', 'mobile escape room', 'detective game', 'mystery game', 'games like Unlock', 'browser escape game', 'PUZZLTHINK original'],
    kicker: 'PUZZLTHINK ORIGINAL · mobile escape room · deduction',
    tagline: 'Search the scene. Unlock the phone. Name the culprit.',
    chips: ['Free', 'No install', '60–80 min', 'Single player', 'Autosave'],
    introTitle: 'A puzzle escape game inspired by Crime Scene and Unlock!',
    intro: [
      'Puzzle Crime is PUZZLTHINK’s own detective escape series. Like the show Crime Scene, you search a scene and catch the suspects’ lies; like escape card games such as Unlock!, you put clues together to open locks and passcodes.',
      'No friends to gather, no escape room to book: open it in your phone’s browser and solve a whole case on your own in 60–80 minutes.',
    ],
    stepsTitle: 'How it plays',
    steps: [
      { t: 'Search the scene', d: 'Tap around the study to zoom in and collect evidence from drawers, the bin and the shelves.' },
      { t: 'Unlock the phone', d: 'Open the missing person’s phone and dig through chats, photos, texts and app logs.' },
      { t: 'Solve puzzles', d: 'Number locks, ciphers and logic puzzles like Slitherlink and Nonograms stand in your way.' },
      { t: 'Combine evidence', d: 'Two ordinary clues laid on top of each other expose a lie.' },
      { t: 'Accuse', d: 'Missing, accident or murder? Pick your evidence, file the report and the ending follows.' },
    ],
    casesTitle: 'Case files',
    casesLead: 'Each episode is its own case with its own suspects. Play them in any order.',
    rankingTitle: 'Deduction ranking',
    rankingLead: 'Only detectives who reached the TRUE END of EP.1 · highest grade first',
    reviewsTitle: 'Player reviews',
    reviewsLead: 'From detectives who solved the case',
    gateTitle: 'Now free for members',
    support: 'Cheer the dev',
    gateBody: 'The maker has played it through and polished it, and it is now open to everyone. Sign in with Google once and any member plays for free; your progress, detective grade and endings stay with your account. If you enjoyed it, cheer the dev on.',
    likeTitle: 'You will like it if',
    like: [
      'you watched Crime Scene and wanted to solve one yourself',
      'you love escape board games like Unlock! or EXIT, or escape rooms',
      'you want a solo detective game or a browser escape room on your phone',
      'you already enjoy logic puzzles like Slitherlink and Nonograms',
    ],
    faqTitle: 'FAQ',
    faq: [
      { q: 'What is Puzzle Crime?', a: 'A mobile-web escape and detective game: gather clues from a crime scene and a phone, solve puzzles to open locks, combine evidence and name the culprit. It is an original series made by PUZZLTHINK.' },
      { q: 'Can I play it alone, like a Crime Scene game?', a: 'Yes. Crime Scene style games are usually played in a group, but Puzzle Crime is single-player: you are the detective. It is inspired by the show and not connected to it.' },
      { q: 'Is it an escape game like Unlock!?', a: 'Combining clues to open locks and passcodes is inspired by escape card games like Unlock!. Instead of cards, you tap through a study and a phone on your screen.' },
      { q: 'How long does it take, and is it free?', a: '60–80 minutes per episode, and free. Progress saves itself, so you can leave and come back.' },
      { q: 'Do I need to install anything?', a: 'No. It opens in any phone, tablet or PC browser, and is designed for a phone held upright.' },
      { q: 'Do I need to sign in?', a: 'Yes, sign in with Google once and any member plays for free. Your progress, detective grade, endings and the detective icon stay with your account. New episodes may open first to supporters and to members who reviewed the episode before. EP.1 and EP.2 are open to every member now.' },
      { q: 'Are there hints?', a: 'The magnifier points you to where to look next. It never gives the answer away, so the solve is still yours.' },
    ],
    more: 'More PUZZLTHINK ORIGINAL games', allGames: 'Every game explained',
    unofficial: 'Puzzle Crime is an original game by PUZZLTHINK. It is unofficial and not affiliated with the makers of Crime Scene, Unlock! or any other show or game named here; those names are used for comparison only.',
    breadcrumb: 'Puzzle Crime',
  },
} as const;

const STEP_ICONS = [Search, Smartphone, Puzzle, Fingerprint, Target];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const base = pageMetadata({ locale, path: PUZZLE_CRIME_PATH, title: c.metaTitle, description: c.metaDescription, keywords: [...c.keywords] });
  const image = { url: `${SITE_URL}${PUZZLE_CRIME_ART}/og.jpg`, width: 1200, height: 630, alt: c.metaTitle };
  return { ...base, openGraph: { ...base.openGraph, images: [image] }, twitter: { ...base.twitter, images: [image.url] } };
}

export default async function PuzzleCrimePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const en = locale === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const ep1 = PUZZLE_CRIME_EPISODES[0];
  const url = `${SITE_URL}/${locale}${PUZZLE_CRIME_PATH}`;
  // structured data: only episodes open to everyone (one in testing keeps its page out of search)
  const episodes = PUZZLE_CRIME_EPISODES.filter((e) => e.href && e.stage === 'open').map((e) => ({
    '@type': 'VideoGame', name: (en ? e.en : e.ko).title, description: (en ? e.en : e.ko).logline, url: `${SITE_URL}/${locale}${e.href}`,
    episodeNumber: e.no, inLanguage: locale, genre: ['Mystery', 'Escape room', 'Puzzle', 'Detective'], gamePlatform: ['Web browser', 'Mobile'],
    playMode: 'SinglePlayer', numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 1 }, timeRequired: 'PT40M',
    isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' }, image: `${SITE_URL}${PUZZLE_CRIME_ART}/study.webp`,
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  }));

  return (
    <main className="min-h-screen bg-[#0b0a0e] text-[#eceae4]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': ['VideoGameSeries', 'CreativeWorkSeries'], '@id': `${url}#series`, name: c.breadcrumb, alternateName: en ? ['퍼즐 크라임', 'PUZZLE CRIME'] : ['Puzzle Crime', 'PUZZLE CRIME', '퍼즐크라임'],
          description: c.metaDescription, url, inLanguage: locale, genre: ['Mystery', 'Escape room', 'Puzzle', 'Detective'], gamePlatform: ['Web browser', 'Mobile'],
          playMode: 'SinglePlayer', isAccessibleForFree: true, image: `${SITE_URL}${PUZZLE_CRIME_ART}/og.jpg`,
          publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL }, creator: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
          hasPart: episodes },
        faqJsonLd([...c.faq]),
        trailerJsonLd(locale),
        breadcrumbJsonLd(locale, [{ name: SITE_NAME, path: '' }, { name: 'PUZZLTHINK ORIGINAL', path: '/originals' }, { name: c.breadcrumb, path: PUZZLE_CRIME_PATH }]),
      ] }} />

      {/* the trailer first (owner 11/29), then the hero */}
      <Trailer locale={locale} source="puzzle-crime" />

      {/* hero: the house on the night it happened, evidence tape, the series mark and the play button */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- the key visual, a fixed pre-sized webp */}
          <img src={`${PUZZLE_CRIME_ART}/key-night.webp`} alt="" width={760} height={1353} fetchPriority="high" decoding="async" className="pc-kenburns h-full w-full object-cover object-[60%_28%]" />
          <span className="pc-flicker absolute left-[58%] top-[24%] h-24 w-28 rounded-full bg-[#ffb648]/40 blur-3xl" />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,10,14,.55)_0%,rgba(11,10,14,.2)_30%,rgba(11,10,14,.85)_68%,#0b0a0e_100%)]" />
        </div>
        <CrimeTape locale={locale} className="top-[78px]" rotate={-5} />
        <div className="mx-auto flex min-h-[600px] max-w-3xl flex-col justify-end px-5 pb-8 pt-36 sm:min-h-[680px]">
          <nav aria-label="breadcrumb" className="absolute left-5 top-5 text-[11px] font-bold text-white/55 sm:left-[max(20px,calc(50%-364px))]">
            <Link href="/originals" className="hover:text-white">PUZZLTHINK ORIGINAL</Link> <span className="text-white/30">/</span> {c.breadcrumb}
          </nav>
          <p className="text-[11.5px] font-black tracking-[0.06em] text-white/75">{c.kicker}</p>
          <div className="mt-3"><PuzzleCrimeWordmark locale={locale} as="h1" /></div>
          <p className="mt-3 break-keep text-[17px] font-black leading-snug text-white/90 sm:text-[19px]">{c.tagline}</p>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {c.chips.map((chip) => <li key={chip} className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-black text-white/85 ring-1 ring-white/15 backdrop-blur">{chip}</li>)}
          </ul>
          <div className="mt-5 rounded-[20px] bg-black/45 p-3.5 ring-1 ring-[#e8c77a]/30 backdrop-blur-md">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[13px] font-black text-white"><span className="font-mono text-[#e8c77a]">EP.{ep1.no}</span> {en ? ep1.en.title : `「${ep1.ko.title}」`}</p>
              <SupporterFirstBadge locale={locale} />
            </div>
            <PuzzleCrimePlay episode={ep1} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 pb-24">
        {/* what it is (the search copy) */}
        <section className="mt-6">
          <h2 className="break-keep text-[24px] font-black leading-tight tracking-[-0.04em] sm:text-[28px]">{c.introTitle}</h2>
          <div className="mt-3 space-y-3">{c.intro.map((p) => <p key={p} className="break-keep text-[15px] leading-7 text-white/70">{p}</p>)}</div>
        </section>

        {/* play preview: real screens (puzzles mid-solve) and a short muted gameplay loop */}
        <PlayPreview locale={locale} />

        {/* how it plays: five steps as numbered evidence tags */}
        <section className="mt-12">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.stepsTitle}</h2>
          <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {c.steps.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <li key={s.t} className="relative flex gap-3 overflow-hidden rounded-[18px] bg-white/[.04] p-4 ring-1 ring-white/10">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5c400] text-[#111]"><Icon size={19} strokeWidth={2.4} /></span>
                  <span className="min-w-0">
                    <span className="font-mono text-[10px] font-black tracking-[0.2em] text-[#e8c77a]">STEP {String(i + 1).padStart(2, '0')}</span>
                    <b className="block text-[16px] font-black tracking-[-0.03em] text-white">{s.t}</b>
                    <span className="mt-0.5 block break-keep text-[13px] leading-6 text-white/60">{s.d}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {/* One ad between how it plays (text only above it) and the case files, whose cards the band below keeps
            ~150px away. Nothing of the episodes' play is on this page. */}
        <AdBand placement="inline" tone="dark" className="mt-12 pb-10" />

        {/* case files: every episode */}
        <section className="mt-12" id="episodes">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.casesTitle}</h2>
          <p className="mt-1 break-keep text-[13.5px] text-white/55">{c.casesLead}</p>
          {/* a draft episode: its card for the maker only, drawn in the browser (stage 'owner') */}
          <OwnerDraftCards locale={locale} className="mt-4" />
          {/* one episode: its file and the sealed next one side by side; two: the files side by side, the sealed one below */}
          <div className={`mt-4 grid gap-4 ${PUZZLE_CRIME_EPISODES.length % 2 ? 'sm:grid-cols-[1fr_.72fr]' : 'sm:grid-cols-2'}`}>
            {/* an episode open to supporters first is not in the Play app yet (PLAY_APP_HIDE.unreleased): there the
                sealed file is the next one after the released episodes */}
            {PUZZLE_CRIME_EPISODES.map((e) => <div key={e.no} data-play-hide={e.stage === 'testing' ? 'unreleased' : undefined}><CaseFileCard locale={locale} episode={e} /></div>)}
            <div data-play-hide="unreleased" className={PUZZLE_CRIME_EPISODES.length % 2 ? '' : 'sm:col-span-2'}><SealedFile locale={locale} no={PUZZLE_CRIME_EPISODES.length + 1} /></div>
            <div className="play-only"><SealedFile locale={locale} no={PUZZLE_CRIME_EPISODES.filter((e) => e.stage === 'open').length + 1} /></div>
          </div>
        </section>

        {/* 추리 랭킹: TRUE END runs only, by grade (top 5 and my place; the full board is in the game's ranking sheet) */}
        <section className="mt-12 scroll-mt-20" id="ranking">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.rankingTitle}</h2>
          <p className="mt-1 break-keep text-[13.5px] text-white/55">{c.rankingLead}</p>
          {/* newest episode first (owner 12/13: EP.2 gets its board too) */}
          <MansionRankingCard className="mt-4" />
          <TrueRankingCard className="mt-3" label="EP.1" />
        </section>

        {/* player reviews of each episode, newest episode first (compact lists; the full ones are on the episode pages). Plain HTML, no Review markup. */}
        <section className="mt-12 scroll-mt-20" id="reviews">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.reviewsTitle}</h2>
          <p className="mt-1 break-keep text-[13.5px] text-white/55">{c.reviewsLead}</p>
          <div data-play-hide="unreleased">
            <p className="mt-5 font-mono text-[11px] font-black tracking-[0.2em] text-[#e8c77a]">EP.2</p>
            <div className="mt-2"><MansionReviews compact /></div>
          </div>
          <p className="mt-8 font-mono text-[11px] font-black tracking-[0.2em] text-[#e8c77a]">EP.1</p>
          <div className="mt-2"><CrimeReviews compact /></div>
        </section>

        {/* open to members (11/29): how to play, and the support link */}
        <section id="supporters-first" className="relative mt-12 scroll-mt-20 overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#1b1206,#2a1a08)] p-5 ring-1 ring-[#e8c77a]/35">
          <SupporterFirstBadge locale={locale} />
          <h2 className="mt-3 text-[20px] font-black tracking-[-0.04em] text-[#ffe29a]">{c.gateTitle}</h2>
          <p className="mt-2 break-keep text-[13.5px] leading-6 text-white/70">{c.gateBody}</p>
          {/* the site's support flow (CTEE + 후원 확인 요청) is on the icons page; hidden in the Play app like every support CTA */}
          <Link data-play-hide="support" href={{ pathname: '/icons', hash: 'supporter' }} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#ff6b4a] px-4 py-2.5 text-[13px] font-black text-white transition hover:bg-[#ff5530]"><Heart size={14} fill="currentColor" />{c.support}</Link>
        </section>

        <section className="mt-12">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.likeTitle}</h2>
          <ul className="mt-3 space-y-2">
            {c.like.map((l) => <li key={l} className="flex gap-2.5 break-keep text-[14px] leading-6 text-white/75"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#f5c400]" />{l}</li>)}
          </ul>
        </section>

        {/* A second unit near the end (the first sits above the case files, ~4 phone screens up): the 이런 분께 list
            (text) above it, and its bottom band keeps the first FAQ row ~150px away. */}
        <AdBand placement="inline" tone="dark" className="mt-12 pb-14" />

        <section className="mt-12">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{c.faqTitle}</h2>
          <div className="mt-3 divide-y divide-white/10 overflow-hidden rounded-[18px] bg-white/[.04] ring-1 ring-white/10">
            {c.faq.map((f) => (
              <details key={f.q} className="group px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-black text-white [&::-webkit-details-marker]:hidden">{f.q}<ChevronRight size={16} className="shrink-0 text-white/40 transition group-open:rotate-90" /></summary>
                <p className="mt-2 break-keep text-[13.5px] leading-6 text-white/65">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-12 flex flex-wrap gap-2">
          <Link href="/originals" className="flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#1a0f3a,#2c1470)] px-4 py-2.5 text-[13px] font-black text-[#ffe29a] ring-1 ring-[#c9b6ff]/50">{c.more}<ChevronRight size={14} /></Link>
          <Link href="/games" className="flex items-center gap-1 rounded-full bg-white/10 px-4 py-2.5 text-[13px] font-black text-white/80 ring-1 ring-white/15">{c.allGames}<ChevronRight size={14} /></Link>
        </div>
        <p className="mt-8 break-keep text-[11px] leading-5 text-white/35">{c.unofficial}</p>
      </div>
    </main>
  );
}
