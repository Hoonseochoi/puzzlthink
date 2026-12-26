// /ko/job/read/<slug>: one 취업띵크 article (registry: src/content/job/articles).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import JobArticlePage from '@/components/job/JobArticlePage';
import { JOB_ARTICLES, articleBySlug } from '@/content/job/articles';
import { jobMetadata, koOnly, readPath } from '@/content/job/paths';

type Params = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return JOB_ARTICLES.map((a) => ({ slug: a.slug }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  return a ? jobMetadata({ path: readPath(a.slug), ...a.meta }) : {};
}

export default async function JobReadPage({ params }: Params) {
  const { locale, slug } = await params;
  const a = articleBySlug(slug);
  if (!a) notFound();
  koOnly(locale, readPath(a.slug));
  setRequestLocale(locale);
  return <JobArticlePage article={a} />;
}
