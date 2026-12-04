import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import MysterySignRoomView from '@/components/mysterySign/MysterySignRoomView';
import { isRoomCode } from '@/lib/room';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return {
    title: korean ? '미스터리 사인 친구 방 — PUZZLTHINK' : 'Mystery Sign room — PUZZLTHINK',
    description: korean ? '링크만 누르면 바로 입장. 미스터리 사인을 친구 2~6명과 함께! 가입 없이 무료.' : 'Open the link to join. Play Mystery Sign with 2–6 friends, free and without an account.',
    robots: { index: false, follow: false },
  };
}

export default async function MysterySignRoomPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isRoomCode(code)) notFound();
  setRequestLocale(locale);
  return <MysterySignRoomView code={code} />;
}
