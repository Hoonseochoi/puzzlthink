import { ImageResponse } from 'next/og';
import { towerSvgUri } from '@/components/puzzleTower/towerSvg';
import { GameOgCard, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Puzzle Tower';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '퍼즐의 탑', sub: '100층, 31가지 게임. 힌트 없이 어디까지 오를까?', modes: ['슬리더링크', '히든 워드', '벽바둑 II', '안개 슬리더'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Puzzle Tower', sub: '100 floors, 31 games. How high can you climb, no hints?', modes: ['Slitherlink', 'Hidden Word', 'Wall Go II', 'Fog Slither'] },
};
/** Link preview: the round stone tower under the galaxy night, the same picture as the page's (towerSvg). */
export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '100F'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#f5c451" glow="rgba(245,196,81,0.3)" artBox={400} art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 400 }}>
        <img src={towerSvgUri()} width={380} height={380} alt="" style={{ borderRadius: 34 }} />
        <div style={{ display: 'flex', marginTop: 10, fontSize: 40, fontWeight: 900, letterSpacing: 8, color: '#ffe9a8', textShadow: '0 0 18px rgba(245,196,81,0.9)' }}>100F</div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('puzzle-tower', props, render);
}
