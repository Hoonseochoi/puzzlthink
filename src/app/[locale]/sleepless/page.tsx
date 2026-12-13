// /sleepless: 퍼즐 크라임 EP.3 while it is a draft for the maker only (stage 'owner' in lib/puzzleCrime, door 'off' on
// the server). The page carries nothing of the episode: its metadata is neutral and kept out of search (noindex, not in
// the sitemap), and the title, picture and game appear in the browser for the maker only (SleeplessEntry).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import SleeplessEntry from '@/components/sleepless/SleeplessEntry';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({ locale, path: '/sleepless', noIndex: true, title: locale === 'en' ? 'Coming soon' : '준비 중', description: locale === 'en' ? 'This page is not open yet.' : '아직 열리지 않은 페이지예요.' });
}

export default async function SleeplessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <main className="min-h-[70vh] bg-[#070b14] pb-16 text-white"><SleeplessEntry /></main>;
}
