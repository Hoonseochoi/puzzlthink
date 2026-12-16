import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import { hasTitleScreen } from '@/lib/gameTheme';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import ChoiceHoldemGame from '@/components/choiceHoldem/ChoiceHoldemGame';
import ChoiceHoldemPreview from '@/components/choiceHoldem/ChoiceHoldemPreview';
import { ChoiceHoldemTutorialSteps } from '@/components/choiceHoldem/ChoiceHoldemTutorial';
import { CH_ACCENT, CH_INK } from '@/components/choiceHoldem/copy';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/choice-holdem',
    title: korean ? '초이스 홀덤 — 피의게임X 파이널 카드 게임, 룰 정리·온라인 무료' : "Choice Hold'em — The Bloody Game X final card game, rules and free online play",
    description: korean
      ? '피의 게임X(피의게임X) 파이널의 1:1 카드 게임 초이스 홀덤을 무료로. 1–5 숫자 카드 20장, 칩 20개, 공유 카드 3장. 선이 두 장을 앞면·뒷면으로 나누면 후가 골라 가져가요. 보이는 카드로 정확히 센 확률 패널, 성향이 다른 AI 7명(어려움 5·중간 2).'
      : "Play Choice Hold'em, the 1:1 card game from the final of The Bloody Game X, free: twenty cards of 1–5, 20 chips, three shared cards. The first player splits two cards face up and face down; the other chooses. Exact odds from the cards you can see, seven AI regulars (5 Hard, 2 Medium).",
    keywords: korean
      ? ['초이스 홀덤', '초이스홀덤', '피의게임X', '피의 게임X', '피의게임X 초이스 홀덤', '피의게임X 파이널', '피의 게임X 결승', '피의게임 초이스홀덤', '초이스 홀덤 룰', '초이스 홀덤 족보', '초이스 홀덤 확률', '초이스 홀덤 온라인', '홀덤 온라인 무료', '1-5 카드 홀덤', '카드 나누기 게임']
      : ["Choice Hold'em", 'Choice Holdem', 'The Bloody Game X', 'Bloody Game X final', "hold'em variant online", 'cut and choose card game', 'I cut you choose'],
  });
}

export default async function ChoiceHoldemPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const h = await getTranslations({ locale, namespace: 'Home' });
  const korean = locale !== 'en';
  const hero = hasTitleScreen('choiceHoldem') ? <GameIntroHero locale={locale} id="choiceHoldem" /> : (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_260px]">
      <GameIntroHero locale={locale} id="choiceHoldem" />
      <ChoiceHoldemPreview />
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/choice-holdem', name: korean ? '초이스 홀덤' : "Choice Hold'em", alternateName: ['초이스 홀덤', '초이스홀덤', "Choice Hold'em", 'Choice Holdem'], description: h('choiceHoldemDescription'), genre: ['Card game', 'Poker', 'Betting', 'Bluffing'], players: { min: 1, max: 2 }, show: 'bgx' }),
        faqJsonLd(guideFaq('choiceHoldem', locale)!), // the FAQ GameArticle shows below the board
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: korean ? '초이스 홀덤' : "Choice Hold'em", path: '/choice-holdem' }]),
      ] }} />
      <GameGate game="choiceHoldem" accent={CH_ACCENT} ink={CH_INK} tutorial={<ChoiceHoldemTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="choiceHoldem" />}>
        <ChoiceHoldemGame />
      </GameGate>
    </>
  );
}
