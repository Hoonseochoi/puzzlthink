import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import GuidePage from '@/components/guide/GuidePage';
import { cubeArticle, cubeArticlePath, type CubeColumn } from '@/content/cube';
import { guideByGame, guideLocale } from '@/content/guides';
import { pageMetadata } from '@/lib/seo';
import CubeColumns, { CUBE_PRACTICE } from './CubeColumns';

type Props = { params: Promise<{ locale: string }> };

export async function cubeColumnMetadata(slug: CubeColumn['slug'], { params }: Props): Promise<Metadata> {
  const { locale } = await params, { meta } = cubeArticle(slug)![guideLocale(locale)];
  return pageMetadata({ locale, path: cubeArticlePath(slug), title: meta.title, description: meta.description, keywords: meta.keywords });
}

/** /puzzle-cube/formulas and /puzzle-cube/kinds: a cube column on the guide layout. */
export default async function CubeColumnPage({ slug, params }: Props & { slug: CubeColumn['slug'] }) {
  const { locale } = await params, a = cubeArticle(slug)!;
  setRequestLocale(locale);
  return <GuidePage guide={guideByGame('puzzleCube')!} locale={locale} column={{ slug, label: a.label[guideLocale(locale)], updated: a.updated, ko: a.ko, en: a.en }} more={<CubeColumns locale={locale} except={slug} />} playHref={CUBE_PRACTICE} />;
}
