// /[locale]/survival-games/<show>: one brain-survival show or season (src/content/shows), or an announced show that has
// not aired yet (src/content/shows/upcoming), which gets its own pre-release page.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import ShowPage from '@/components/shows/ShowPage';
import UpcomingShowPage from '@/components/shows/UpcomingShowPage';
import { SHOWS_UPCOMING, SHOWS_WRITTEN, showBySlug, showLocale, showPath, upcomingBySlug, upcomingPath } from '@/content/shows';
import { pageMetadata } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; show: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...SHOWS_WRITTEN, ...SHOWS_UPCOMING].map((show) => ({ show: show.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, show: slug } = await params;
  const show = showBySlug(slug);
  if (show) {
    const { meta } = show[showLocale(locale)];
    return pageMetadata({ locale, path: showPath(show), title: meta.title, description: meta.description, keywords: meta.keywords });
  }
  const upcoming = upcomingBySlug(slug);
  if (!upcoming) return {};
  const { meta } = upcoming[showLocale(locale)];
  return pageMetadata({ locale, path: upcomingPath(upcoming), title: meta.title, description: meta.description, keywords: meta.keywords });
}

export default async function ShowRoute({ params }: Params) {
  const { locale, show: slug } = await params;
  const show = showBySlug(slug);
  const upcoming = show ? null : upcomingBySlug(slug);
  if (!show && !upcoming) notFound();
  setRequestLocale(locale);
  return show ? <ShowPage show={show} locale={locale} /> : <UpcomingShowPage show={upcoming!} locale={locale} />;
}
