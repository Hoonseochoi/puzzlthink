import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import LookTrial from '@/components/wallgoLook/LookTrial';
import type { TitleWords } from '@/components/wallgoLook/LookTitle';
import { GENRE, GENRE_LABEL } from '@/lib/gameGenre';

// Looks on trial for 벽바둑 and 벽바둑 II: linked from nowhere, out of the sitemap, and not to be indexed.
export const metadata: Metadata = { title: 'Wall Go', robots: { index: false, follow: false } };

export default async function WallGoLookPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Games' });
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const en = await getTranslations({ locale: 'en', namespace: 'Common' });
  const words = (id: 'wallgo' | 'wallgo2'): TitleWords => ({
    name: tc(id), en: en(id), kind: GENRE_LABEL[GENRE[id]][locale === 'en' ? 'en' : 'ko'],
    hook: t.has(`games.${id}.hook`) ? t.rich(`games.${id}.hook`, { b: (s) => <b>{s}</b> }) : t(`games.${id}.tagline`),
    facts: [{ label: t('players'), value: t(`games.${id}.players`) }, { label: t('pace'), value: t(`games.${id}.pace`) }, { label: t('level'), value: t(`games.${id}.level`) }],
  });
  return <LookTrial words={{ 1: words('wallgo'), 2: words('wallgo2') }} />;
}
