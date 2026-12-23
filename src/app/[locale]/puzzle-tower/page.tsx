import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import TowerHub from '@/components/puzzleTower/TowerHub';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

const COPY = {
  ko: {
    title: '퍼즐의 탑 — 100층 퍼즐·보드게임 도전 | PUZZLTHINK ORIGINAL',
    description: '슬리더링크, 노노그램, 히든 워드, 벽바둑 II, 안개 슬리더까지 31가지 게임으로 쌓은 100층 탑. 힌트 없이 한 층씩 올라 랭킹에 이름을 올리세요. 10층마다 아이콘, 5층마다 프로필 테두리.',
    keywords: ['퍼즐의 탑', '퍼즐 탑', '100층 퍼즐', '두뇌 게임 도전', '슬리더링크', '노노그램', 'PUZZLTHINK 오리지널'],
    name: '퍼즐의 탑',
  },
  en: {
    title: 'Puzzle Tower — a 100-floor puzzle and board game climb | PUZZLTHINK ORIGINAL',
    description: 'A 100-floor tower built from 31 games: Slitherlink, Nonogram, Hidden Word, Wall Go II, Fog Slither and more. Climb floor by floor with no hints and take your place in the ranking.',
    keywords: ['Puzzle Tower', '100 floor puzzle', 'brain game challenge', 'Slitherlink', 'Nonogram', 'PUZZLTHINK original'],
    name: 'Puzzle Tower',
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: '/puzzle-tower', title: c.title, description: c.description, keywords: [...c.keywords] });
}

/** 퍼즐의 탑: the tower, the ranking and the rewards (TowerHub); each floor is played at /puzzle-tower/play/<game>. */
export default async function PuzzleTowerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name: c.name, path: '/puzzle-tower' }])} />
      <TowerHub />
    </>
  );
}
