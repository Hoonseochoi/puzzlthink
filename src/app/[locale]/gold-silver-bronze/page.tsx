import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import { hasTitleScreen } from '@/lib/gameTheme';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import GsbGame from '@/components/goldSilverBronze/GsbGame';
import GsbPreview from '@/components/goldSilverBronze/GsbPreview';
import { GsbTutorialSteps } from '@/components/goldSilverBronze/GsbTutorial';
import { GSB_ACCENT, GSB_INK } from '@/components/goldSilverBronze/copy';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/gold-silver-bronze',
    title: korean ? '금은동 게임 — 더 타임 호텔 금·은·동 게임, 룰 정리·온라인 무료' : 'Gold Silver Bronze — The Time Hotel’s weight bluffing game, play free online',
    description: korean
      ? '더 타임 호텔 체크아웃 게임·파이널의 금·은·동 게임을 바둑알로 무료로. 금 3g·은 2g·동 1g, 49g과 칩 40개, 선 3~12g·후 ±2g, 기본 베팅 3칩, 힛·스테이·다이, 금>은>동 족보, 킬 웨이트. AI 보통·어려움, 친구 방 2~4인, 한 기기 모드.'
      : "Play The Time Hotel's Gold, Silver, Bronze game free with go stones: gold 3 g, silver 2 g, bronze 1 g, 49 g and 40 chips each, the opener's 3–12 g and ±2 g to follow, a 3-chip ante, hit / stay / die, gold over silver over bronze, and kill weight. Normal and hard AI, friend rooms for 2–4, and a one-phone mode.",
    keywords: korean
      ? ['금은동 게임', '금은동', '금·은·동 게임', '금 은 동 게임', '더 타임 호텔 금은동', '더타임호텔 금은동', '더 타임 호텔', '더타임호텔', '더 타임 호텔 체크아웃 게임', '더 타임 호텔 파이널', '무게 블러핑 게임', '블러핑 게임 온라인', '두뇌 서바이벌 게임']
      : ['Gold Silver Bronze game', 'The Time Hotel', 'The Time Hotel game', 'weight bluffing game', 'bluffing game online', '금은동 게임'],
  });
}

export default async function GoldSilverBronzePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const h = await getTranslations({ locale, namespace: 'Home' });
  const korean = locale !== 'en';
  const hero = hasTitleScreen('goldSilverBronze') ? <GameIntroHero locale={locale} id="goldSilverBronze" /> : (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_260px]">
      <GameIntroHero locale={locale} id="goldSilverBronze" />
      <GsbPreview />
    </div>
  );
  const faq = guideFaq('goldSilverBronze', locale);
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/gold-silver-bronze', name: korean ? '금은동' : 'Gold Silver Bronze', alternateName: ['금은동', '금은동 게임', '금·은·동 게임', 'Gold Silver Bronze'], description: h('goldSilverBronzeDescription'), genre: ['Board game', 'Bluffing', 'Betting', 'Deduction'], players: { min: 1, max: 4 }, show: 'th' }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: korean ? '금은동' : 'Gold Silver Bronze', path: '/gold-silver-bronze' }]),
      ] }} />
      <GameGate game="goldSilverBronze" accent={GSB_ACCENT} ink={GSB_INK} tutorial={<GsbTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="goldSilverBronze" />}>
        <GsbGame />
      </GameGate>
    </>
  );
}
