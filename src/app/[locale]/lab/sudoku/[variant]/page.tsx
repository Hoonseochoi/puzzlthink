// /[locale]/lab/sudoku/<variant>: one variant page of 스도쿠 연구소 (registry: src/content/sudoku-lab).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import LabVariantPage from '@/components/sudoku-lab/LabVariantPage';
import { labLocale, labVariants, variantBySlug, variantPath } from '@/content/sudoku-lab';
import { pageMetadata } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; variant: string }> };

export function generateStaticParams() {
  return labVariants().map((v) => ({ variant: v.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, variant } = await params;
  const v = variantBySlug(variant);
  if (!v) return {};
  const { meta } = v[labLocale(locale)];
  return pageMetadata({ locale, path: variantPath(v.slug), title: meta.title, description: meta.description, keywords: meta.keywords });
}

export default async function SudokuLabVariantRoute({ params }: Params) {
  const { locale, variant } = await params;
  const v = variantBySlug(variant);
  if (!v) notFound();
  setRequestLocale(locale);
  return <LabVariantPage variant={v} locale={locale} />;
}
