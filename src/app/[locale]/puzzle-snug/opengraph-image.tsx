import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { DEMO_BOARD, DEMO_FILL, DEMO_N, LOOK } from '@/components/puzzleSnug/SnugArt';
import { isLetter } from '@/lib/snug';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Puzzle Snug';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL · 스너그', title: '퍼즐 스너그', sub: '행성 조각을 별자리 모양에 꼭 맞게, 더 빨리 풀어 남의 맵 뺏기', modes: ['챌린지 맵 하루 30곳', '블랙홀 맵', '연습 · 튜토리얼'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL · SNUG', title: 'Puzzle Snug', sub: 'Fit the planet pieces snugly into the outline, steal maps with faster clears', modes: ['30 challenge maps a day', 'Black hole maps', 'Practice · Tutorial'] },
};
const ACCENT = '#b49bff';

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, ''));
  const cell = 62, pad = 18, side = DEMO_N * cell;
  const cells: { r: number; c: number; ch: string }[] = [];
  for (let i = 0; i < DEMO_N * DEMO_N; i++) cells.push({ r: Math.floor(i / DEMO_N), c: i % DEMO_N, ch: DEMO_FILL[i] });
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(150,120,255,0.3)" art={
      <div style={{ display: 'flex', position: 'relative', width: side + pad * 2, height: side + pad * 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: side + pad * 2, height: side + pad * 2, borderRadius: 28, background: 'linear-gradient(160deg, #1b1f5a 0%, #0b0f36 70%)', border: '3px solid rgba(180,155,255,0.5)', boxShadow: '0 0 50px rgba(150,120,255,0.25)' }} />
        {cells.map(({ r, c: col, ch }) => {
          if (ch === '#') return null;
          const x = pad + col * cell, y = pad + r * cell;
          if (!isLetter(ch)) return <div key={`${r}-${col}`} style={{ display: 'flex', position: 'absolute', left: x + 10, top: y + 10, width: cell - 20, height: cell - 20, borderRadius: 999, background: '#05071c' }} />;
          const look = LOOK[ch];
          const fixed = isLetter(DEMO_BOARD[r * DEMO_N + col]);
          return (
            <div key={`${r}-${col}`} style={{ display: 'flex', position: 'absolute', left: x + 4, top: y + 4, width: cell - 8, height: cell - 8, borderRadius: 999,
              background: `radial-gradient(circle at 34% 30%, ${look.hi} 0%, ${look.mid} 48%, ${look.lo} 100%)`, border: fixed ? '3px dashed rgba(255,255,255,0.55)' : '2px solid #120f1c', boxShadow: '0 4px 8px rgba(0,0,0,0.45)' }}>
              <div style={{ display: 'flex', position: 'absolute', left: 10, top: 9, width: 16, height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.7)' }} />
            </div>
          );
        })}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('puzzle-snug', props, render);
}
