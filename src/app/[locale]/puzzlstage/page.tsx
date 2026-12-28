import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import StageApp from '@/components/puzzleStage/StageApp';

// 시험판이라 검색에 안 올리고, 게임 목록에도 아직 없어요.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: locale === 'en' ? 'PUZZLSTAGE (trial)' : 'PUZZLSTAGE 시험판', robots: { index: false, follow: false } };
}

export default async function PuzzleStagePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <StageApp />;
}
