import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import ThreeDoorsGame from '@/components/threeDoors/ThreeDoorsGame';
import { TdTutorialSteps } from '@/components/threeDoors/TdTutorial';
import TdReads from '@/components/threeDoors/TdReads';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/three-doors',
    title: korean ? '3개의 문 — 몇 번째 방까지 갈 수 있을까? 운 테스트 게임 (확률·랭킹) 무료' : 'Three Doors — how many rooms can you get through? A free luck test with odds and rankings',
    description: korean
      ? '문 3개 중 2개는 퍼띵 바둑알, 1개는 헬 바둑알. 문을 열고 들어가면 또 문 3개. 헬 바둑알을 만날 때까지 몇 번째 방까지 가는지 겨루는 초간단 운 테스트예요. 끝나면 로또·동전·주사위로 본 내 확률, 친구에게 자랑하기, 오늘·전체 랭킹. PUZZLTHINK 오리지널.'
      : 'Two of three doors hide a lucky stone, one hides the hell stone. Walk through and three more doors wait. A pure luck test: see your odds compared with lotteries, coins and dice, brag to friends, and climb the daily and all-time rankings. A PUZZLTHINK original.',
    keywords: korean
      ? ['3개의 문', '세 개의 문', '운 테스트', '운빨 테스트', '운 게임', '확률 게임', '문 고르기', '퍼즐띵크 오리지널']
      : ['Three Doors', 'luck test', 'luck game', 'probability game', 'pick a door', 'PUZZLTHINK original'],
  });
}

export default async function ThreeDoorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('threeDoors', locale);
  const name = tc('threeDoors');
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/three-doors', name, alternateName: ['3개의 문', '세 개의 문', 'Three Doors', 'PUZZLTHINK ORIGINAL'], description: tg('games.threeDoors.tagline'), genre: ['Casual', 'Luck'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/three-doors' }]),
      ] }} />
      <GameGate game="threeDoors" accent="#ffcf7a" ink="#1f1406" tutorial={<TdTutorialSteps locale={locale} />} hero={<GameIntroHero locale={locale} id="threeDoors" />} guide={<GameArticle locale={locale} game="threeDoors" extra={<TdReads locale={locale} className="mt-8" />} />}>
        <ThreeDoorsGame />
      </GameGate>
    </>
  );
}
