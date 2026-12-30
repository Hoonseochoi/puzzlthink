import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { pageMetadata } from '@/lib/seo';
import { RECORDS_NEW } from '@/lib/recordsUi';
import RecordsClient from '@/components/RecordsClient';
import RecordsHome from '@/components/records/RecordsHome';


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Records' });
  return pageMetadata({ locale, path: '/records', title: t('metaTitle'), description: t('metaDescription') });
}

export default async function RecordsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return RECORDS_NEW ? <RecordsHome /> : <RecordsClient />;
}
