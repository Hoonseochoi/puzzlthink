import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import MissingStudyGame from '@/components/missingStudy/MissingStudyGame';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'MissingStudy' });
  return pageMetadata({ locale, path: '/missing-study', title: t('metaTitle'), description: t('metaDescription'), keywords: t.raw('keywords') as string[] });
}

export default async function MissingStudyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'MissingStudy' });
  const faq = guideFaq('missingStudy', locale)!;
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
      gameJsonLd({ locale, path: '/missing-study', name: t('metaTitle'), alternateName: ['사라진 퍼즐 작가의 서재', "The Missing Puzzle Maker's Study", 'PUZZLTHINK ORIGINAL'], description: t('metaDescription'), genre: ['Mystery', 'Escape room', 'Puzzle', 'Adventure'], players: { min: 1, max: 1 } }),
      faqJsonLd(faq),
      breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: t('metaTitle').split(' — ')[0], path: '/missing-study' }]),
    ] }} />
    <GameGate game="missingStudy" accent="#e0a43a" ink="#2b2118" hero={<GameIntroHero locale={locale} id="missingStudy" />} guide={<GameArticle locale={locale} game="missingStudy" />}>
      <MissingStudyGame />
    </GameGate>
  </>;
}
