import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import BlockStackGame from '@/components/logic/BlockStackGame';
import { LOGIC } from '@/lib/logicPuzzles';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'BlockStackGuide' });
  return pageMetadata({ locale, path: '/block-stack', title: t('metaTitle'), description: t('metaDescription'), keywords: t.raw('keywords') as string[] });
}

export default async function BlockStackPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'BlockStackGuide' });
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const faq = guideFaq('blockstack', locale)!; // the FAQ GameArticle shows below the board
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
      gameJsonLd({ locale, path: '/block-stack', name: t('metaTitle'), alternateName: t.raw('alternateNames') as string[], description: t('metaDescription'), genre: ['Puzzle', 'Logic', 'Spatial reasoning'], players: { min: 1, max: 4 } }),
      faqJsonLd(faq),
      breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: tc('blockstack'), path: '/block-stack' }]),
    ] }} />
    <GameGate game="blockstack" accent={LOGIC.blockstack.accent} ink={LOGIC.blockstack.ink} hero={<GameIntroHero locale={locale} id="blockstack" />} guide={<GameArticle locale={locale} game="blockstack" />}>
      <BlockStackGame />
    </GameGate>
  </>;
}
