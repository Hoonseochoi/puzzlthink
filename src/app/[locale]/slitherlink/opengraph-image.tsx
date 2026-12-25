import { ImageResponse } from 'next/og';
import { OG_SIZE, SlitherSeasonArt, ogSeason, TrendOgCard, fontsFor, ogLocale, trendText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Slitherlink';

const COPY = {
  ko: { kicker: '유배지 그 퍼즐', hot: { christmas: '크리스마스 에디션', galaxy: '은하 에디션', none: '요즘 인기' }, title: '슬리더링크', sub: '숫자만큼 선을 이어 고리 하나 완성', modes: ['무료 · 매번 새 맵', '기록 랭킹 · 맵 뺏기', '친구 2~4명 대결'] },
  en: { kicker: 'From the show', hot: { christmas: 'Christmas edition', galaxy: 'Galaxy edition', none: 'Trending' }, title: 'Slitherlink', sub: 'Join the dots into one loop the numbers allow', modes: ['Free · a new board every time', 'Ranking · take boards', 'Race 2–4 friends'] },
};

const LOOK = {
  christmas: { accent: '#e23c52', glow: 'rgba(255,194,61,0.30)' },
  galaxy: { accent: '#e58bff', glow: 'rgba(214,70,255,0.40)' },
  none: { accent: '#8f7cff', glow: 'rgba(143,124,255,0.30)' },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const season = ogSeason() ?? 'none', copy = COPY[ogLocale((await params).locale)];
  const c = { ...copy, hot: copy.hot[season] };
  const fonts = await fontsFor(overText(over) + trendText(c) + '0123');
  return new ImageResponse(
    <TrendOgCard ratio={ratio} over={over} {...c} {...LOOK[season]} art={<SlitherSeasonArt size={430} />} />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg(`slitherlink-${ogSeason()}`, props, render);
}
