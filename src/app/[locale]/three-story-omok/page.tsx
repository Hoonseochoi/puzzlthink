import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import { hasTitleScreen } from '@/lib/gameTheme';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import ThreeStoryOmokGame from '@/components/threeStoryOmok/ThreeStoryOmokGame';
import TsoPreview from '@/components/threeStoryOmok/TsoPreview';
import { TsoTutorialSteps } from '@/components/threeStoryOmok/TsoTutorial';
import { TSO_ACCENT, TSO_INK } from '@/components/threeStoryOmok/copy';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/three-story-omok',
    title: korean ? '3층 오목 — 피의 게임X 데스매치, 룰 정리·온라인 무료 1:1' : 'Three-Story Omok — The Bloody Game X death match, play free online',
    description: korean
      ? '피의 게임X 3일차 데스매치 3층 오목을 방송 규칙대로 무료로. 삼각형 격자와 돌 25개, 1-2-2-1 기본 배치, 놓기와 옮겨 쌓기, 최대 3층, 위에서 본 정확히 5목·3층 다섯·이웃한 3층 셋, 3판 2선승. AI 쉬움부터 매우 어려움까지, 친구·공개방 1:1.'
      : 'Play Three-Story Omok from The Bloody Game X (day-3 death match) free, with the show’s rules: a triangular grid, 25 stones each, the 1-2-2-1 opening, place or move and stack up to three high, exactly five from above, five on the third level or three adjacent on top, best of three. Easy to very hard AI, friends or open rooms.',
    keywords: korean
      ? ['3층 오목', '3층오목', '피의 게임X 3층 오목', '피의게임X 3층 오목', '피의 게임X 데스매치', '피의게임X', '쌓는 오목', '쌓기 오목', '오목 변형', '3층 오목 규칙', '3층 오목 룰', '1:1 두뇌 게임']
      : ['Three-Story Omok', 'Bloody Game X', 'stacking gomoku', 'gomoku variant online', 'three story omok rules', '3층 오목'],
  });
}

export default async function ThreeStoryOmokPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const h = await getTranslations({ locale, namespace: 'Home' });
  const korean = locale !== 'en';
  const hero = hasTitleScreen('threeStoryOmok') ? <GameIntroHero locale={locale} id="threeStoryOmok" /> : (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="threeStoryOmok" />
      <TsoPreview />
    </div>
  );
  const faq = guideFaq('threeStoryOmok', locale);
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/three-story-omok', name: korean ? '3층 오목' : 'Three-Story Omok', alternateName: ['3층 오목', '3층오목', 'Three-Story Omok'], description: h('threeStoryOmokDescription'), genre: ['Board game', 'Abstract strategy', 'Gomoku', 'Stacking'], players: { min: 1, max: 2 }, show: 'bgx' }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: korean ? '3층 오목' : 'Three-Story Omok', path: '/three-story-omok' }]),
      ] }} />
      <GameGate game="threeStoryOmok" accent={TSO_ACCENT} ink={TSO_INK} tutorial={<TsoTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="threeStoryOmok" />}>
        <ThreeStoryOmokGame />
      </GameGate>
    </>
  );
}
