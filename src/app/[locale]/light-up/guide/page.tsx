import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import LogicGuidePage from '@/components/logic/LogicGuidePage';
import { GUIDE_COPY } from '@/lib/logicGuide';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = GUIDE_COPY.lightup[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: '/light-up/guide', title: c.metaTitle, description: c.metaDescription, keywords: c.keywords });
}

export default async function LightUpGuideRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LogicGuidePage game="lightup" locale={locale} />;
}
