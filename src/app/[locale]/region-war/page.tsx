import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import RegionWar from '@/components/slitherlink/region/RegionWar';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'RegionWar' });
  return pageMetadata({ locale, path: '/region-war', title: t('metaTitle'), description: t('metaDescription') });
}

/** 「퍼즐띵크 지역대전」 (until 12/2026 the slitherlink-only 지역대항전 at /slitherlink/region, which src/proxy.ts sends here). */
export default async function RegionWarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'RegionWar' });
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: t('title'), path: '/region-war' }]) }} />
    <RegionWar />
  </>;
}
