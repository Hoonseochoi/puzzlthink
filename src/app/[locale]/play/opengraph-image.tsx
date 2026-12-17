import { ImageResponse } from 'next/og';
import { GameOgCard, SudokuMini, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Sudoku';

const COPY = {
  ko: { title: '스도쿠', kicker: '무료 온라인 스도쿠', sub: '쉬움부터 어려움까지, 막히면 푸는 요령 가이드', modes: ['쉬움 · 보통 · 어려움', '가입 없이 바로'] },
  en: { title: 'Sudoku', kicker: 'Free online Sudoku', sub: 'Easy to hard, with a solving guide when you get stuck', modes: ['Easy · Medium · Hard', 'No sign-up'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#6f9bff" glow="rgba(75,123,255,0.3)" artBox={400} art={<SudokuMini size={380} />} />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('play', props, render);
}
