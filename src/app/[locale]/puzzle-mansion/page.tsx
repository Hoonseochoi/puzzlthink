// /puzzle-mansion: 퍼즐 크라임 EP.2 「퍼즐 저택 살인사건」. Released behind its own door on the server (ms_episode_cfg 'ep2':
// supporters and the owner first → EP.1 reviewers → every signed-in member since 12/17). While it is being tested (stage 'testing' in
// lib/puzzleCrime) the page wears the 「EARLY ACCESS」 and 「후원자 우선 공개」 tags and stays out of search (noindex, not in the
// sitemap); it opens to search with stage 'open'.
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { TestingBadge } from '@/components/puzzleCrime/CrimeParts';
import { MansionRecords } from '@/components/puzzleMansion/MansionBoards';
import MansionEntry from '@/components/puzzleMansion/MansionEntry';
import MansionReviews from '@/components/puzzleMansion/MansionReviews';
import MansionTeaser from '@/components/puzzleMansion/MansionTeaser';
import { puzzleCrimeEpisode } from '@/lib/puzzleCrime';
import { pageMetadata } from '@/lib/seo';

const EP = puzzleCrimeEpisode(2)!;
const COPY = {
  ko: {
    title: '퍼즐 크라임 EP.2 — 퍼즐 저택 살인사건',
    description: '폭설로 고립된 산중턱의 퍼즐 저택. 방마다 퍼즐 자물쇠, 저택 사람 모두의 휴대폰, 그리고 정오까지 세 시간. PUZZLTHINK 오리지널 추리 방탈출 EP.2.',
    kicker: 'PUZZLTHINK ORIGINAL · 퍼즐 크라임 EP.2',
    lead: '12월 23일 아침, 밤새 내린 눈으로 길이 끊긴 안개봉 중턱의 퍼즐 저택. 초대장을 보낸 퍼즐그룹 최회장이 침실에서 숨진 채 발견됐다. 경찰은 정오에야 온다. 방마다 걸린 회장의 퍼즐 자물쇠를 풀고, 저택 사람 모두의 휴대폰을 열어, 세 시간 안에 진실에 닿아야 한다.',
    chips: ['1인 플레이', '모바일 웹', '3막 구성', '자동 저장'],
  },
  en: {
    title: 'Murder at the Puzzle Mansion · Puzzle Crime EP.2 — a free murder mystery escape game | PUZZLTHINK ORIGINAL',
    description: 'A mansion cut off by snow, its owner dead in bed, and three hours until the police arrive. Open the puzzle locks, get into every phone and prove who did it. A free murder mystery escape game in your browser, no download.',
    kicker: 'PUZZLTHINK ORIGINAL · PUZZLE CRIME EP.2',
    lead: 'The morning of December 23. Overnight snow has cut off the Puzzle Mansion, halfway up a mountain, and Chairman Choi of the Puzzle Group, the man who invited you, has been found dead in his bedroom. The police can’t get here before noon. Open the Chairman’s puzzle locks, get into every phone in the house, and reach the truth in three hours.',
    chips: ['Single player', 'Mobile web', 'Three acts', 'Autosave'],
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: '/puzzle-mansion', noIndex: EP.stage !== 'open', title: c.title, description: c.description });
}

export default async function PuzzleMansionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const en = locale === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  return (
    <main className="min-h-[70vh] bg-[#0d0b09] pb-16 text-white">
      <div className="relative mx-auto max-w-[620px] overflow-hidden sm:mt-6 sm:rounded-[24px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp (no text in it) */}
        <img src={EP.cover.src} alt={en ? EP.cover.en : EP.cover.ko} width={EP.cover.w} height={EP.cover.h} decoding="async" className="h-[300px] w-full object-cover object-[50%_38%] sm:h-[340px]" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,11,9,0)_35%,#0d0b09_100%)]" />
        {EP.stage === 'testing' && <TestingBadge locale={locale} className="absolute right-3 top-3" />}
      </div>
      <div className="relative mx-auto -mt-16 max-w-[620px] px-4">
        <p className="font-mono text-[10.5px] font-bold tracking-[0.22em] text-[#d4b06a]">{c.kicker}</p>
        <h1 className="mt-2 text-[30px] font-black tracking-[-0.04em] sm:text-[38px]">{en ? EP.en.title : EP.ko.title}</h1>
        <p className="mt-3 break-keep text-[14px] leading-7 text-white/70">{c.lead}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5 text-[12px] font-bold text-white/70">
          {c.chips.map((x) => <li key={x} className="rounded-full bg-white/8 px-3 py-1 ring-1 ring-white/10">{x}</li>)}
        </ul>
        {/* EP.2 trailer: real puzzles from the game, fast cuts */}
        <MansionTeaser className="mt-6" />
        <div id="enter" className="mt-6 scroll-mt-24"><MansionEntry /></div>
        {/* owner 12/13: records (four-step icon board) and the TRUE END ranking, as on EP.1's page */}
        <div id="ranking" className="scroll-mt-24"><MansionRecords /></div>
        <section id="reviews" className="mt-12 scroll-mt-20">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">{en ? 'Player reviews' : '플레이 후기'}</h2>
          <div className="mt-4"><MansionReviews /></div>
        </section>
      </div>
    </main>
  );
}
