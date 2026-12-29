import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import { WallGoTutorialSteps } from '@/components/WallGoTutorial';
import WallGoGame from '@/components/WallGoGame';
import WallDemo from '@/components/wallgo/WallDemo';
import { WALLGO_ACCENT } from '@/components/wallgoTheme';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import JsonLd from '@/components/JsonLd';
import WallGoSeriesLink from '@/components/WallGoSeriesLink';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'WallGo' });
  return pageMetadata({ locale, path: '/wallgo-2', title: t('v2MetaTitle'), description: t('v2MetaDescription'), keywords: t.raw('v2Keywords') as string[] });
}

/** 벽바둑 II — 데블스플랜3 감옥매치 10화. Same screens and rooms as 벽바둑, with square/round pieces. */
export default async function WallGo2Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'WallGo' });
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const faq = guideFaq('wallgo2', locale)!; // the FAQ GameArticle shows below the board
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/wallgo-2', name: tc('wallgo2'), alternateName: ['벽바둑 2', '벽바둑2', '벽바둑 II', 'Wall Go 2', 'Wallgo II'], description: t('v2MetaDescription'), genre: ['Strategy', 'Board game'], players: { min: 1, max: 3 }, show: 'dp3' }),
        faqJsonLd(faq),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: tc('wallgo2'), path: '/wallgo-2' }]),
      ] }} />
      <GameGate game="wallgo2" accent={WALLGO_ACCENT[2]} tone="light" tutorialKey="puzzlthink_wallgo2_tutorial_seen" hero={<GameIntroHero locale={locale} id="wallgo2" tone="light" art={<WallDemo variant={2} />} />} tutorial={<WallGoTutorialSteps variant={2} />} guide={<GameArticle locale={locale} game="wallgo2" extra={<WallGoSeriesLink locale={locale} to="wallgo" />} />}>
        <WallGoGame variant={2} />
      </GameGate>
    </>
  );
}
