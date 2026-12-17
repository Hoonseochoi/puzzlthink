import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Puzzle Tower';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '퍼즐의 탑', sub: '100층, 30가지 게임. 힌트 없이 어디까지 오를까?', modes: ['슬리더링크', '히든 워드', '벽바둑 II', '안개 슬리더'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Puzzle Tower', sub: '100 floors, 30 games. How high can you climb, no hints?', modes: ['Slitherlink', 'Hidden Word', 'Wallgo II', 'Fog Slither'] },
};
const BANDS = ['#9fb3c8', '#46d3b4', '#9b7bff', '#ffb547', '#ff4d5e'];

/** Link preview: the tower of five coloured bands with the gold beacon on top. */
export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '100F'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#f5c451" glow="rgba(245,196,81,0.3)" artBox={400} art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 99, background: 'radial-gradient(circle at 38% 32%, #fffbe6, #ffd35a 45%, #a8670c)', border: '4px solid #fff', boxShadow: '0 0 40px #ffe9a8, 0 0 90px rgba(245,196,81,0.7)' }} />
        <div style={{ display: 'flex', width: 0, height: 0, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderBottom: '34px solid #f5c451', marginTop: 4 }} />
        {Array.from({ length: 10 }, (_, k) => 9 - k).map((i) => (
          <div key={i} style={{ display: 'flex', width: 300 - i * 22, height: 22, marginTop: 4, borderRadius: 99, background: `linear-gradient(90deg, #0d0b16, ${BANDS[Math.floor(i / 2)]}, #0d0b16)`, border: '1px solid rgba(255,255,255,0.25)' }} />
        ))}
        <div style={{ display: 'flex', marginTop: 16, fontSize: 44, fontWeight: 900, letterSpacing: 8, color: '#ffe9a8', textShadow: '0 0 18px rgba(245,196,81,0.9)' }}>100F</div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('puzzle-tower', props, render);
}
