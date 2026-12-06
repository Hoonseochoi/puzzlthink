// /[locale]/game-theory/<slug>: one article of the 게임 이론 section (registry: src/content/game-theory).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import GTArticlePage from '@/components/game-theory/GTArticlePage';
import { articleBySlug, articlePath, gtArticles, gtLocale } from '@/content/game-theory';
import { pageMetadata } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; slug: string }> };

// Prerender what is live at build time. A scheduled article (publishAt) has no prerendered copy: its URL renders per
// request and 404s until it goes live (articleBySlug reads the clock). Unknown slugs 404 the same way.
export function generateStaticParams() {
  return gtArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = articleBySlug(slug);
  if (!article) return {};
  const { meta } = article[gtLocale(locale)];
  return pageMetadata({ locale, path: articlePath(slug), title: meta.title, description: meta.description, keywords: meta.keywords });
}

export default async function GameTheoryArticleRoute({ params }: Params) {
  const { locale, slug } = await params;
  const article = articleBySlug(slug);
  if (!article) notFound();
  setRequestLocale(locale);
  return <GTArticlePage article={article} locale={locale} />;
}
