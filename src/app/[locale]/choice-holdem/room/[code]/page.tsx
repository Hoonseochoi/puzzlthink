import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import ChRoomView from '@/components/choiceHoldem/ChRoomView';
import { isRoomCode } from '@/lib/room';

export const metadata: Metadata = { title: '초이스 홀덤 · ONLINE | PUZZLTHINK', robots: { index: false, follow: false } };

export default async function ChoiceHoldemRoomPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isRoomCode(code)) notFound();
  setRequestLocale(locale);
  return <ChRoomView code={code} />;
}
