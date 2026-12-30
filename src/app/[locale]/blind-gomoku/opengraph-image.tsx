import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { STONE_SVG } from '@/components/blindGomoku/stoneArt';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Blind Gomoku';

const COPY = {
  ko: { kicker: '데블스 플랜 1', title: '블라인드 오목', sub: '똑같은 돌 아래 숨은 흑과 백, 기억으로 5목', modes: ['AI 1:1', '친구 1:1'] },
  en: { kicker: "The Devil's Plan 1", title: 'Blind Gomoku', sub: 'Identical stones, hidden sides — win by memory', modes: ['AI 1:1', 'Friend 1:1'] },
};

const C = 'covered', B = 'black', W = 'white';
const ART = [C, null, C, C, null, B, C, W, C, C, B, null, W, null, C, B] as const;
// The whole board as one picture, with an empty edge around it: the card scales its art up, and separate images were cut at
// the edge of their unscaled box.
const at = (i: number) => 62 + i * 85.4;
const face = (f: keyof typeof STONE_SVG, i: number) => `<g transform='translate(${at(i % 4) - 38} ${at(Math.floor(i / 4)) - 38}) scale(1.58)'>${STONE_SVG[f].replaceAll("id='g'", `id='g${i}'`).replaceAll('url(#g)', `url(#g${i})`)}</g>`;
const BOARD = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='920' height='920' viewBox='-40 -40 460 460'><defs><linearGradient id='b' x2='1' y2='1'><stop stop-color='#469a89'/><stop offset='1' stop-color='#226150'/></linearGradient></defs><rect x='3' y='3' width='374' height='374' rx='24' fill='url(#b)' stroke='#e6b45e' stroke-width='6'/><path d='${[0, 1, 2, 3].map((i) => `M${at(i)} 24V356M24 ${at(i)}H356`).join('')}' stroke='#0e3c33' stroke-width='2.4' opacity='.8'/>${ART.map((f, i) => (f ? face(f, i) : '')).join('')}</svg>`)}`;

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, ''));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#ffd166" glow="rgba(255,209,102,0.25)" art={
    <img src={BOARD} width={460} height={460} alt="" style={{ flexShrink: 0 }} />
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('blind-gomoku', props, render);
}
