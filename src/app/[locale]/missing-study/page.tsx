import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import MissingStudyGame from '@/components/missingStudy/MissingStudyGame';
import PuzzleCrimeGate from '@/components/missingStudy/PuzzleCrimeGate';
import { CrimeRecordsCard } from '@/components/missingStudy/Records';
import { CrimeReviews } from '@/components/missingStudy/Reviews';
import { TrueRankingCard } from '@/components/missingStudy/TrueRanking';
import Trailer, { trailerJsonLd } from '@/components/puzzleCrime/Trailer';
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
  const tr = await getTranslations({ locale, namespace: 'PuzzleCrimeReviews' });
  const faq = guideFaq('missingStudy', locale)!;
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
      gameJsonLd({ locale, path: '/missing-study', name: t('metaTitle'), alternateName: ['사라진 퍼즐 작가의 서재', '퍼즐 크라임 EP.1', "The Missing Puzzle Maker's Study", 'Puzzle Crime EP.1', 'PUZZLTHINK ORIGINAL'], description: t('metaDescription'), genre: ['Mystery', 'Escape room', 'Puzzle', 'Adventure'], players: { min: 1, max: 1 } }),
      faqJsonLd(faq),
      trailerJsonLd(locale),
      breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: t('metaTitle').split(' — ')[0], path: '/missing-study' }]),
    ] }} />
    {/* 퍼즐 크라임 is supporters-first for now: the page is public, the start buttons depend on puzzle_crime_open() */}
    <PuzzleCrimeGate hero={<><Trailer locale={locale} source="missing-study" className="-mx-4 mb-4 rounded-b-[24px] sm:mx-0 sm:rounded-[24px]" /><GameIntroHero locale={locale} id="missingStudy" /><CrimeRecordsCard /><TrueRankingCard className="mt-3" /></>} guide={<>
      {/* 플레이 후기: public to everyone, signed in or not. Plain HTML only, no Review / aggregateRating markup
          (Google treats a site's own reviews of its own game as self-serving). */}
      <section id="reviews" className="scroll-mt-20 border-t border-white/10 px-4 py-12 sm:px-5">
        <div className="mx-auto max-w-4xl">
          <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#e0a43a]">REVIEWS</p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.03em] sm:text-3xl">{tr('title')}</h2>
          <div className="mt-5 max-w-[620px]"><CrimeReviews /></div>
        </div>
      </section>
      <GameArticle locale={locale} game="missingStudy" />
    </>}>
      <MissingStudyGame />
    </PuzzleCrimeGate>
  </>;
}
