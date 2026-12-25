// /replay?id=<result>: 복기 of one of the signed-in player's own games, opened from 내 대전 기록 in /records. The page is
// the same HTML for everybody: the browser reads the id and asks the server for the game, which answers its owner only.
// Not in the sitemap and noindex. The guide tips for every game with a replay come along, as only the browser knows the game.
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ReplayClient from '@/components/replay/ReplayClient';
import { replayTips } from '@/lib/replay/tips';
import { pageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Replay' });
  return pageMetadata({ locale, path: '/replay', title: t('metaTitle'), description: t('metaDescription'), noIndex: true });
}

export default async function ReplayPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ReplayClient tips={replayTips(locale)} />;
}
