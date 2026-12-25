import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import { HitStayTutorialSteps } from '@/components/hitStay/HitStayTutorial';
import GameIntroHero from '@/components/GameIntroHero';
import { hasTitleScreen } from '@/lib/gameTheme';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import HitStayGame from '@/components/hitStay/HitStayGame';
import HitStayPreview from '@/components/hitStay/HitStayPreview';
import { HS_ACCENT, HS_INK } from '@/components/hitStay/copy';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/hit-stay',
    title: korean ? '힛스테이 (Hit,Stay) — 데블스플랜3 준결승 메인매치, 룰 정리·온라인 무료' : "Hit, Stay Card Game — The Devil's Plan 3 Rules, Play Free",
    description: korean
      ? '데블스 플랜: 데드 어게인(시즌 3) 준결승 메인매치 힛스테이를 무료로. 8면체 주사위가 정한 한계 숫자에 카드 합을 가장 가깝게, HIT 할지 STAY 할지 정하고 칩을 걸어 살아남으세요. AI 4명·친구·공개방 5인전.'
      : "Play the Hit, Stay card game online, free: the semifinal main match of The Devil's Plan 3. Get closest to the die's limit, hit or stay, and bet to outlast four rivals.",
    keywords: korean
      ? ['힛스테이', '힛 스테이', 'Hit Stay', 'Hit,Stay', 'HIT STAY 게임', '데블스 플랜 3', '데블스플랜3', '데블스 플랜 데드 어게인', '데블스 플랜 3 준결승', '데블스플랜3 준결승', '데블스 플랜 메인매치', '데블스 플랜 게임', '한계 숫자 게임', '베팅 카드 게임', '5인 카드 게임']
      : ['Hit, Stay', 'Hit Stay game', 'Hit Stay card game', "The Devil's Plan Hit, Stay", "Devil's Plan 3 Hit Stay rules", 'how to play Hit, Stay', 'Hit, Stay online', "The Devil's Plan Dead Again", "Devil's Plan semifinal", 'betting card game'],
  });
}

export default async function HitStayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const g = await getTranslations({ locale, namespace: 'HitStayGuide' });
  const korean = locale !== 'en';
  const hero = hasTitleScreen('hitStay') ? <GameIntroHero locale={locale} id="hitStay" /> : (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_260px]">
      <GameIntroHero locale={locale} id="hitStay" />
      <HitStayPreview />
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/hit-stay', name: korean ? 'Hit,Stay' : 'Hit, Stay', alternateName: ['힛스테이', '힛 스테이', 'Hit, Stay', 'Hit Stay', 'HIT, STAY'], description: g('intro'), genre: ['Card game', 'Betting', 'Party game'], players: { min: 1, max: 5 }, show: 'dp3' }),
        faqJsonLd(guideFaq('hitStay', locale)!), // the FAQ GameArticle shows below the board
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: korean ? 'Hit,Stay (힛스테이)' : 'Hit, Stay', path: '/hit-stay' }]),
      ] }} />
      <GameGate game="hitStay" accent={HS_ACCENT} ink={HS_INK} tutorial={<HitStayTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="hitStay" />}>
        <HitStayGame />
      </GameGate>
    </>
  );
}
