import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import StageApp from '@/components/puzzleStage/StageApp';
import StageSongList from '@/components/puzzleStage/StageSongList';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';
import { DUEL_IMAGE, duelPath } from '@/lib/stage/duelShare';
import { STAGE_PATH, albumPath, makePath, previewImage, readStageQuery } from '@/lib/stage/share';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Words people type (Google suggestions, 2026-12-28): 「웹 리듬게임 (사이트, 4키)」 「리듬게임 사이트」 「4키 리듬게임」 「키보드 리듬게임 사이트」 / "browser rhythm games 4 keys", "online rhythm games mobile".
// They lead the title: Google often drops what stands before a dash.
const SEO = {
  ko: {
    title: '웹 리듬게임 퍼즐스테이지 | 설치 없이 무료, PC·모바일 4키 리듬게임 사이트',
    description: '설치도 가입도 없이 브라우저에서 바로 하는 무료 4키 리듬게임. PC는 키보드 A·S·K·L, 휴대폰은 손가락으로 쳐요. 쉬움·중간·어려움 세 난이도, 100콤보 피버, 이어폰 싱크 맞추기, 곡별 랭킹이 있는 퍼즐스테이지(PUZZLSTAGE)예요.',
    keywords: ['웹 리듬게임', '리듬게임 사이트', '4키 리듬게임', '웹 리듬게임 4키', '무료 리듬게임', '키보드 리듬게임', '온라인 리듬게임', '모바일 웹 리듬게임', 'PC 리듬게임', '무설치 리듬게임', '리듬게임', '음악 게임', '퍼즐스테이지', 'PUZZLSTAGE'],
  },
  en: {
    title: 'Free Online Rhythm Game in Your Browser, 4 Keys, PC & Mobile | PUZZLSTAGE',
    description: 'Play a free 4 key rhythm game right in your browser: no download, no sign-up. Use A, S, K and L on a computer or your fingers on a phone. Easy, Normal and Hard charts, 100-combo fever, timing offset calibration and song rankings.',
    keywords: ['browser rhythm game', 'free online rhythm game', '4 key rhythm game', 'online rhythm game 4k', 'rhythm game no download', 'rhythm game website', 'mobile browser rhythm game', 'music game online', 'rhythm game', 'PUZZLSTAGE'],
  },
};

// 그냥 주소는 검색에 올라가는 한 장이에요. 음반이나 곡 신청으로 공유한 링크는 미리보기만 다르고 (미리 구워 둔 그림), 검색에는 그냥 주소로 모여요.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params, en = locale === 'en', { song, make, duel } = readStageQuery(await searchParams);
  const page = pageMetadata({ locale, path: STAGE_PATH, ...SEO[en ? 'en' : 'ko'] });
  if (duel && !make) {
    const t = await getTranslations({ locale, namespace: 'PuzzleStage' }), title = t('duelMetaTitle'), description = t('duelMetaText'), image = { url: `${SITE_URL}${DUEL_IMAGE}`, width: 1200, height: 630, alt: title, type: 'image/jpeg' };
    return { ...page, title, description, openGraph: { ...page.openGraph, title, description, url: `${SITE_URL}${duelPath(en)}`, images: [image] }, twitter: { card: 'summary_large_image', title, description, images: [image.url] } };
  }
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
  const { song, make, duel, popular } = readStageQuery(await searchParams);
  const tc = await getTranslations({ locale, namespace: 'Common' }), tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('puzzleStage', locale), name = tc('puzzleStage');
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: STAGE_PATH, name, alternateName: ['퍼즐스테이지', 'PUZZLSTAGE', 'Puzzle Stage'], description: tg('games.puzzleStage.tagline'), genre: ['Rhythm game', 'Music game'], players: { min: 1, max: 2 } }),
        ...(faq && !make ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: ko ? '오리지널' : 'Originals', path: '/originals' }, { name, path: STAGE_PATH }]),
      ] }} />
      <StageApp first={song?.id} make={make} duel={duel} popular={popular} article={<GameArticle locale={locale} game="puzzleStage" ads={false} extra={<StageSongList locale={locale} />} />} />
    </>
  );
}
