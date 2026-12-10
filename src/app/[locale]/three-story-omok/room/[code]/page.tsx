import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import ThreeStoryOmokRoomView from '@/components/threeStoryOmok/ThreeStoryOmokRoomView';
import { isRoomCode } from '@/lib/room';

export const metadata: Metadata = { title: '3층 오목 · ONLINE | PUZZLTHINK', robots: { index: false, follow: false } };

export default async function ThreeStoryOmokRoomPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isRoomCode(code)) notFound();
  setRequestLocale(locale);
  return <ThreeStoryOmokRoomView code={code} />;
}
