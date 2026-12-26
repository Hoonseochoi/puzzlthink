import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { pageMetadata, thumbImages } from '@/lib/seo';
import HomeClient from '@/components/HomeClient';
import HomeToday, { type ShowCounts } from '@/components/home/HomeToday';
import type { LabPick } from '@/components/home/HomeLab';
import { labCategories, newestArticles } from '@/content/lab';
import JsonLd from '@/components/JsonLd';
import { GAMES } from '@/lib/gameCatalog';
import VisitCounter from '@/components/VisitCounter';
import RouteMessages from '@/i18n/RouteMessages';
import { buildWorlds } from '@/content/showHub';
import { HOME_TODAY } from '@/lib/homeToday';

const BASE_URL = 'https://www.puzzlthink.com';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Home' });
  return pageMetadata({ locale, path: '', title: t('metaTitle', { count: GAMES.length }), description: t('metaDescription', { count: GAMES.length }), keywords: t.raw('keywords') as string[] });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Home' });
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const shows = Object.fromEntries(buildWorlds(locale === 'en' ? 'en' : 'ko').map((w) => [w.id, w.playable.length])) as ShowCounts;
  // 퍼띵 연구소's newest columns for the home: titles and paths only, so the home's bundle never carries the articles.
  const lab: LabPick[] = newestArticles(labCategories(locale), 8).map((a) => ({
    key: a.key, path: a.path, title: a.title, tag: a.series?.title ?? '', cat: a.category === 'gameTheory' ? 'gameTheory' : 'devlog', date: a.date ? a.date.slice(5).replace('-', '.') : '',
  }));
  return (
    <RouteMessages route="" locale={locale}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'WebSite', name: 'PUZZLTHINK', url: `${BASE_URL}/${locale}`, image: thumbImages(locale, ''), description: t('metaDescription', { count: GAMES.length }), inLanguage: locale, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: BASE_URL, logo: `${BASE_URL}/logo.png`, email: 'contact@puzzlthink.com' } },
        { '@type': 'ItemList', name: t('seoTitle'), itemListElement: GAMES.map((game, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE_URL}/${locale}${game.href}`, name: tc(game.id) })) },
      ] }} />
      {HOME_TODAY ? <HomeToday shows={shows} lab={lab} /> : <>
      <HomeClient />
      {/* The long introduction lives on /about now; the home ends with the play counter. No ad here (12/21): on phones
          it was the eighth unit, under the whole game list and its feed rows, and on wide screens it came right after the
          `home` unit; few readers get that far. */}
      <section className="bg-[#f3f0e8] px-5 pb-10">
        <VisitCounter />
      </section>
      </>}
    </RouteMessages>
  );
}
