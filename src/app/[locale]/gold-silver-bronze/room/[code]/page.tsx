import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import GsbRoomView from '@/components/goldSilverBronze/GsbRoomView';
import { isRoomCode } from '@/lib/room';

export const metadata: Metadata = { title: '금은동 · ONLINE | PUZZLTHINK', robots: { index: false, follow: false } };

export default async function GoldSilverBronzeRoomPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isRoomCode(code)) notFound();
  setRequestLocale(locale);
  return <GsbRoomView code={code} />;
}
