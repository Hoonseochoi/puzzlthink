import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import StageApp from '@/components/puzzleStage/StageApp';
import { SITE_URL } from '@/lib/seo';
import { albumPath, makePath, previewImage, readStageQuery } from '@/lib/stage/share';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// 시험판이라 검색에 안 올리고, 게임 목록에도 아직 없어요. 공유한 링크의 미리보기는 음반마다 달라요 (미리 구워 둔 그림).
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const en = (await params).locale === 'en', { song, make } = readStageQuery(await searchParams);
  const title = make ? (en ? 'Make a song for PUZZLSTAGE' : '여러분이 직접 퍼즐스테이지를 만들어 보세요!') : song ? `${en ? song.en.title : song.ko.title} | PUZZLSTAGE` : en ? 'PUZZLSTAGE (trial)' : 'PUZZLSTAGE 시험판';
  const description = make ? (en ? 'Send us a song you made with AI. We listen to it, and the ones we pick become stages.' : 'AI로 만든 노래를 보내 주세요. 듣고, 고른 곡은 게임으로 만들어요.') : en ? 'Tap the stones to the music. A free rhythm game in your browser.' : '노래에 맞춰 돌을 치는 무료 리듬게임이에요. 설치 없이 바로 해요.';
  const image = { url: `${SITE_URL}${previewImage(make ? null : song)}`, width: 1200, height: 630, alt: title };
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { type: 'website', siteName: 'PUZZLTHINK', title, description, ...(song || make ? { url: `${SITE_URL}${make || !song ? makePath(en) : albumPath(song, en)}` } : {}), images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default async function PuzzleStagePage({ params, searchParams }: Props) {
  setRequestLocale((await params).locale);
  const { song, make } = readStageQuery(await searchParams);
  return <StageApp first={song?.id} make={make} />;
}
