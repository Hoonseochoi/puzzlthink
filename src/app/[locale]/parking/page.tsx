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
    title: korean ? '오늘의 주차장 — 네온 주차장에서 하이퍼카 빼기, 적은 수로 남의 주차장 뺏기 (무료 온라인)' : 'Today’s Parking Lot — get the hypercar out of the neon lot, steal lots in fewer moves (free online)',
    description: korean
      ? '차는 앞뒤로만 움직여요. 막아선 미래 차들을 밀어 하이퍼카를 빛의 게이트로 빼내는 주차 퍼즐. 새 주차장이 하루 30곳 열리고, 주인보다 적은 수로 빼면 주차장과 점수를 뺏어요. 최소 수로 빼면 잠금, 30곳 중 3곳은 숨겨진 「히든 스테이지 : 헬모드」! 로그인 없이 솔로 모드도. PUZZLTHINK 오리지널, 무료.'
      : 'Cars only roll forward and back. Slide the futuristic cars aside and drive the hypercar out through the light gate. Thirty new lots open every day; get out in fewer moves than the owner to steal the lot and its points, hit the fewest to lock it, and find the 3 hidden Hell Mode stages among them. Solo mode without signing in, too. A PUZZLTHINK original, free.',
    keywords: korean
      ? ['오늘의 주차장', '주차장 뺏기', '주차 퍼즐', '주차장 퍼즐', '차 빼기 게임', '슬라이딩 퍼즐', '교통 체증 퍼즐', '논리 퍼즐', '퍼즐 게임 무료', 'PUZZLTHINK 오리지널']
      : ['Today’s Parking Lot', 'parking puzzle', 'car parking puzzle', 'sliding block puzzle', 'traffic jam puzzle', 'unblock the car', 'logic puzzle', 'free puzzle game', 'PUZZLTHINK original'],
  });
}

/** The hero's art when the title screen is off: the sample lot. */
function HeroArt() {
  return (
    <div className="mx-auto w-[260px] overflow-hidden rounded-[22px] border border-[#ff4fd8]/30 shadow-[0_0_60px_rgba(255,79,216,0.18)] md:w-[300px]" aria-hidden>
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
        gameJsonLd({ locale, path: '/parking', name, alternateName: ['주차장 뺏기', '주차 퍼즐', 'Parking puzzle', 'Sliding block puzzle', 'PUZZLTHINK ORIGINAL'], description: tg('games.parking.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name, path: '/parking' }]),
      ] }} />
      <GameGate game="parking" accent={PARK_ACCENT} ink="#07080d" tutorial={<ParkingTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="parking" />}>
        <ParkingGame />
      </GameGate>
    </>
  );
}
