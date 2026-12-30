import { ImageResponse } from 'next/og';
import { eclipseSrc } from '@/components/hell/eclipseSvg';
import { GameOgCard, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK AI Hell Mode';

const COPY = {
  ko: { kicker: 'AI HELL MODE', title: 'AI 헬모드', sub: '매우 어려움. 이길 수 있는 사람만.', games: ['벽바둑 II', '벽바둑', '십이장기', '블라인드 오목', '3층 오목'], rule: '이기면 블랙피스를 받아요.' },
  en: { kicker: 'AI HELL MODE', title: 'AI Hell Mode', sub: 'Very Hard. Only if you can win.', games: ['Wall Go II', 'Wall Go', '12 Janggi', 'Blind Gomoku', '3-Story Omok'], rule: '1 win = 1 black piece' },
};

/** The emblem on its own night, which fills the card's stage at every size. */
const ART = (
  <div style={{ display: 'flex', position: 'relative', width: 440, height: 440 }}>
    <img alt="" src={eclipseSrc(undefined, true)} width={990} height={990} style={{ position: 'absolute', left: -275, top: -275 }} />
  </div>
);

/** Link preview: the hell emblem, a black stone eclipsing a sun of flames; the games as chips. */
export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const card = { kicker: c.kicker, title: c.title, sub: `${c.sub} ${c.rule}`, modes: c.games };
  const fonts = await fontsFor(overText(over) + ogText(card));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...card} accent="#ffb52e" glow="rgba(178,64,220,0.42)" artBox={400} art={ART} />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('hell', props, render);
}
