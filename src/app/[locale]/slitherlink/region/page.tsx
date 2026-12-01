import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import RegionWar from '@/components/slitherlink/region/RegionWar';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'RegionWar' });
  return pageMetadata({ locale, path: '/slitherlink/region', title: t('metaTitle'), description: t('metaDescription') });
}

export default async function SlitherRegionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'RegionWar' });
  const s = await getTranslations({ locale, namespace: 'Slitherlink' });
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: s('title'), path: '/slitherlink' }, { name: t('title'), path: '/slitherlink/region' }]) }} />
    <RegionWar />
  </>;
}
