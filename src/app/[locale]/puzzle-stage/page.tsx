import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import StageApp from '@/components/puzzleStage/StageApp';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';
import { STAGE_PATH, albumPath, makePath, previewImage, readStageQuery } from '@/lib/stage/share';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const SEO = {
  ko: {
    title: '퍼즐스테이지(PUZZLSTAGE) — 무료 리듬게임, 설치 없이 바로 하는 웹 음악게임',
    description: '노래에 맞춰 바둑알을 치는 무료 리듬게임. 설치도 가입도 없이 휴대폰은 손가락으로, PC는 키보드로 바로 해요. 톡 치고, 길게 누르고, 튕기고, 따라가는 네 가지 돌과 쉬움 · 중간 · 어려움 세 난이도, 100콤보 피버, 15초 튜토리얼이 있어요.',
    keywords: ['리듬게임', '무료 리듬게임', '웹 리듬게임', '온라인 리듬게임', '모바일 리듬게임', '리듬게임 추천', '음악게임', 'PC 리듬게임', '건반 리듬게임', '퍼즐스테이지', 'PUZZLSTAGE'],
  },
  en: {
    title: 'PUZZLSTAGE — Free Online Rhythm Game, Play in Your Browser',
    description: 'A free rhythm game that runs in your browser, with nothing to install and no sign-up. Tap, hold, flick and slide go stones to the music with your fingers on a phone or four keys on a computer. Easy, Normal and Hard charts, 100-combo fever and a 15-second tutorial.',
    keywords: ['rhythm game', 'free online rhythm game', 'browser rhythm game', 'free rhythm game', 'music game online', 'rhythm game no download', 'mobile rhythm game', '4 key rhythm game', 'PUZZLSTAGE'],
  },
};

// 그냥 주소는 검색에 올라가는 한 장이에요. 음반이나 곡 신청으로 공유한 링크는 미리보기만 다르고 (미리 구워 둔 그림), 검색에는 그냥 주소로 모여요.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params, en = locale === 'en', { song, make } = readStageQuery(await searchParams);
  const page = pageMetadata({ locale, path: STAGE_PATH, ...SEO[en ? 'en' : 'ko'] });
  if (!song && !make) return page;
  const title = make ? (en ? 'Make a song for PUZZLSTAGE' : '여러분이 직접 퍼즐스테이지를 만들어 보세요!') : `${en ? song!.en.title : song!.ko.title} | PUZZLSTAGE`;
  const description = make ? (en ? 'Send us a song you made with AI. We listen to it, and the ones we pick become stages.' : 'AI로 만든 노래를 보내 주세요. 듣고, 고른 곡은 게임으로 만들어요.') : en ? 'Tap the stones to the music. A free rhythm game in your browser.' : '노래에 맞춰 돌을 치는 무료 리듬게임이에요. 설치 없이 바로 해요.';
  const image = { url: `${SITE_URL}${previewImage(make ? null : song)}`, width: 1200, height: 630, alt: title, type: 'image/jpeg' };
  return {
    ...page, title, description,
    openGraph: { ...page.openGraph, title, description, url: `${SITE_URL}${make ? makePath(en) : albumPath(song!, en)}`, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default async function PuzzleStagePage({ params, searchParams }: Props) {
  const { locale } = await params, ko = locale !== 'en';
  setRequestLocale(locale);
  const { song, make } = readStageQuery(await searchParams);
  const tc = await getTranslations({ locale, namespace: 'Common' }), tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('puzzleStage', locale), name = tc('puzzleStage');
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: STAGE_PATH, name, alternateName: ['퍼즐스테이지', 'PUZZLSTAGE', 'Puzzle Stage'], description: tg('games.puzzleStage.tagline'), genre: ['Rhythm game', 'Music game'], players: { min: 1, max: 1 } }),
        ...(faq && !make ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: ko ? '오리지널' : 'Originals', path: '/originals' }, { name, path: STAGE_PATH }]),
      ] }} />
      <StageApp first={song?.id} make={make} article={<GameArticle locale={locale} game="puzzleStage" ads={false} />} />
    </>
  );
}
