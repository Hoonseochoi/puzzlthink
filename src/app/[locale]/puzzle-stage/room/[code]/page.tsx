import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import StageDuelRoom from '@/components/puzzleStage/StageDuelRoom';
import { isRoomCode } from '@/lib/room';
import { SITE_URL } from '@/lib/seo';
import { DUEL_IMAGE } from '@/lib/stage/duelShare';

type Props = { params: Promise<{ locale: string; code: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: 'PuzzleStage' });
  const title = t('duelMetaTitle'), description = t('duelMetaText'), image = { url: `${SITE_URL}${DUEL_IMAGE}`, width: 1200, height: 630, alt: title, type: 'image/jpeg' };
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images: [image] }, twitter: { card: 'summary_large_image', title, description, images: [image.url] } };
}

export default async function PuzzleStageRoomPage({ params }: Props) {
  const { locale, code } = await params;
  if (!isRoomCode(code)) notFound();
  setRequestLocale(locale);
  return <StageDuelRoom code={code} />;
}
