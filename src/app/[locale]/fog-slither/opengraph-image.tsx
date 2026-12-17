import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Fog Slither';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '안개 슬리더', sub: '등불을 걸면 숫자가 안개 밖으로', modes: ['새로운 맵', '맵 뺏기', '연습 5·7·10'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Fog Slither', sub: 'Light a lamp, and the numbers come out of the fog', modes: ['New maps', 'Steal a map', 'Practice 5·7·10'] },
};

// A decorative 5×5 drawn by hand (not a pool board): a few numbers out of the fog and a lit path.
const NUMS: [number, number, string][] = [[1, 1, '3'], [2, 1, '1'], [1, 2, '2'], [3, 3, '0'], [2, 2, '2']];
const FOG = [[0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [4, 0], [3, 0], [2, 3]];
const PATH = 'M 36 116 L 116 116 L 116 196 L 196 196 L 196 116 L 276 116';

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123'));
  const cell = 80;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#ffb547" glow="rgba(255,181,71,0.28)" art={
      <div style={{ display: 'flex', position: 'relative', width: 392, height: 392, borderRadius: 18, overflow: 'hidden', background: 'linear-gradient(180deg, #0c1a2c, #14283f)', border: '3px solid #2a3d58' }}>
        {FOG.map(([x, y]) => <div key={`f${x}${y}`} style={{ position: 'absolute', left: 36 + x * cell - 10, top: 36 + y * cell - 10, width: cell + 20, height: cell + 20, borderRadius: 40, background: 'radial-gradient(circle, rgba(201,214,230,0.7), rgba(201,214,230,0))' }} />)}
        {NUMS.map(([x, y, v]) => <div key={`n${x}${y}`} style={{ position: 'absolute', left: 36 + x * cell, top: 36 + y * cell, width: cell, height: cell, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 900, color: '#f3efe4' }}>{v}</div>)}
        <svg width="392" height="392" viewBox="0 0 392 392" style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={PATH} fill="none" stroke="#ffb547" strokeOpacity="0.3" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <path d={PATH} fill="none" stroke="#fff1c9" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          {Array.from({ length: 36 }, (_, i) => <circle key={i} cx={36 + (i % 6) * cell} cy={36 + Math.floor(i / 6) * cell} r="5" fill="#7b8fae" />)}
        </svg>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('fog-slither', props, render);
}
