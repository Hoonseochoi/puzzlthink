import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import ParkingGame from '@/components/parking/ParkingGame';
import { DEMO, LotPicture, ParkingTutorialSteps } from '@/components/parking/ParkingArt';
import { PARK_ACCENT } from '@/components/parking/VehicleArt';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/parking',
    title: korean ? '주차장 뺏기 — 꽉 막힌 주차장에서 빨간 차 빼기, 최소 수로 오늘의 주차장 차지 (무료 온라인)' : 'Parking Steal — slide the cars and get the red one out, claim today’s lot in the fewest moves (free online)',
    description: korean
      ? '차는 앞뒤로만 움직여요. 막아선 차들을 밀어 빨간 차를 출구로 빼내는 주차 퍼즐. 매일 모두에게 같은 「오늘의 주차장」이 열리고, 주인보다 적은 수로 빼면 주차장을 뺏어요. 최소 수로 빼면 잠금! 입문·보통·어려움·최고 난도 연습판까지 무료.'
      : 'Cars only roll forward and back. Slide the ones in the way and get the red car out of the exit. Everyone gets the same lot every day; get out in fewer moves than its holder to take it, and reach the fewest possible moves to lock it. Practice lots at four levels, free.',
    keywords: korean
      ? ['주차장 뺏기', '주차 퍼즐', '주차장 퍼즐', '차 빼기 게임', '빨간 차 빼기', '슬라이딩 퍼즐', '교통 체증 퍼즐', '논리 퍼즐', '퍼즐 게임 무료']
      : ['Parking Steal', 'parking puzzle', 'car parking puzzle', 'sliding block puzzle', 'traffic jam puzzle', 'unblock the car', 'logic puzzle', 'free puzzle game'],
  });
}

/** The hero's art when the title screen is off: the sample lot . */
function HeroArt() {
  return (
    <div className="mx-auto w-[260px] overflow-hidden rounded-[22px] border border-[#ffc83d]/25 shadow-[0_0_60px_rgba(255,200,61,0.16)] md:w-[300px]" aria-hidden>
      <LotPicture board={DEMO} />
    </div>
  );
}

export default async function ParkingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('parking', locale);
  const name = tc('parking');
  const hero = hasTitleScreen('parking') ? <GameIntroHero locale={locale} id="parking" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="parking" />
      <HeroArt />
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/parking', name, alternateName: ['주차장 뺏기', '주차 퍼즐', 'Parking Steal', 'Parking puzzle', 'Sliding block puzzle'], description: tg('games.parking.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/parking' }]),
      ] }} />
      <GameGate game="parking" accent={PARK_ACCENT} ink="#1d1606" tutorial={<ParkingTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="parking" />}>
        <ParkingGame />
      </GameGate>
    </>
  );
}
