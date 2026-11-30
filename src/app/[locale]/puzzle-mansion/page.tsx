// /puzzle-mansion: 퍼즐 크라임 EP.2 「퍼즐 저택 살인사건」. Built in phases and released behind its own door on the
// server (ms_episode_cfg 'ep2': off → early access → every member). Until it opens to everyone the page is kept out
// of search (noindex, not in the sitemap or the game lists: PUZZLE_CRIME_EPISODES lists it once `listed` is true).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import MansionEntry from '@/components/puzzleMansion/MansionEntry';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale, path: '/puzzle-mansion', noIndex: true,
    title: '퍼즐 크라임 EP.2 — 퍼즐 저택 살인사건',
    description: '폭설로 고립된 산중턱의 퍼즐 저택. 방마다 퍼즐 자물쇠, 저택 사람 모두의 휴대폰, 그리고 정오까지 세 시간. PUZZLTHINK 오리지널 추리 방탈출 EP.2 (준비 중).',
  });
}

export default async function PuzzleMansionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <main className="min-h-[70vh] bg-[#0d0b09] px-4 pb-16 pt-10 text-white">
      <div className="mx-auto max-w-[620px]">
        <p className="font-mono text-[10.5px] font-bold tracking-[0.22em] text-[#d4b06a]">PUZZLTHINK ORIGINAL · 퍼즐 크라임 EP.2</p>
        <h1 className="mt-2 text-[30px] font-black tracking-[-0.04em] sm:text-[38px]">퍼즐 저택 살인사건</h1>
        <p className="mt-3 break-keep text-[14px] leading-7 text-white/70">
          12월 23일 아침, 폭설로 길이 끊긴 안개봉 중턱의 퍼즐 저택. 초대장을 보낸 퍼즐그룹 최회장이 침실에서 숨진 채 발견됐다.
          경찰은 정오에야 온다. 방마다 걸린 회장의 퍼즐 자물쇠를 풀고, 저택 사람 모두의 휴대폰을 열어, 세 시간 안에 진실에 닿아야 한다.
        </p>
        <ul className="mt-4 flex flex-wrap gap-1.5 text-[12px] font-bold text-white/70">
          {['1인 플레이', '모바일 웹', '3막 구성', '엔딩 7종', '자동 저장'].map((c) => <li key={c} className="rounded-full bg-white/8 px-3 py-1 ring-1 ring-white/10">{c}</li>)}
        </ul>
        <div className="mt-6"><MansionEntry /></div>
      </div>
    </main>
  );
}
